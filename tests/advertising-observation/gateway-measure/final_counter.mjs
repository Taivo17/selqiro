// Isolated test receiver. No case selector or client-supplied counter labels.
export const source = 'shop.example.com';
export const final = 'other.example.com';

function check(ok) {
  if (!ok) throw new Error('incomplete receiver evidence');
}

export class Counts {
  #source = 0;
  #final = 0;
  #base;
  #open = 0;
  #closed = 0;
  #done = false;

  // One exact request per TLS connection, including bytes after the headers.
  // Match SNI, HTTP Host and path on the wire before advancing a counter.
  start(name) {
    check(!this.#done && this.#open === this.#closed && this.#open < 2);
    check(name === final || name === source);
    check(this.#open === 0 ? !this.#base : !!this.#base);
    this.#open++;
    const bytes = Buffer.from('GET /offer HTTP/1.1\r\nHost: '+name+'\r\nConnection: close\r\n\r\n');
    let offset = 0, closed = false;
    return {
      data: chunk => {
        check(!closed && Buffer.isBuffer(chunk) && chunk.length > 0);
        check(chunk.equals(bytes.subarray(offset,offset+chunk.length)));
        offset += chunk.length;
        if (offset !== bytes.length) return false;
        if (name === final) this.#final++;
        else this.#source++;
        return true;
      },
      close: () => {
        check(!closed && offset === bytes.length);
        closed = true;
        this.#closed++;
      }
    };
  }

  baseline() {
    check(!this.#base && this.#open === 1 && this.#closed === 1 &&
          this.#source === 0 && this.#final === 1);
    this.#base = Object.freeze({source:this.#source,final:this.#final});
    return 'FINAL_CONTROL tcp=1 tls=1 final_get='+this.#base.final;
  }

  finish() {
    check(!this.#done && this.#base && this.#open === 2 && this.#closed === 2);
    this.#done = true;
    const a = this.#source - this.#base.source, b = this.#final - this.#base.final;
    check(a >= 0 && b >= 0 && a+b === 1);
    return 'FINAL_COUNT baseline='+this.#base.final+' total='+this.#final+
      ' source_get='+a+' final_get='+b;
  }
}
