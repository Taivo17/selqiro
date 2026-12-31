"""Independent, content-free comparison across ephemeral builds. Never a grant."""
import json
from image_layers import fingerprint, need, digest
from layer_origin import marker, LayerIndex, FILE, DIRECTORY

# These lengths come from the historical failure, not from the measured input.
SIZES = {12:32,14:104,15:14,16:376,17:50,20:19}


def emit_membership(number, rows):
    # A name commitment and a commitment to the whole entry. No names,
    # account records, raw data, link targets or other strings from the tar.
    need(len(rows)<=SIZES[number], 'witness_size')
    tokens = [fingerprint(p)+fingerprint([p,rows[p]]) for p in sorted(rows)]
    for start in range(0,len(tokens),16):
        print('ENTRY_SET',number,start,''.join(tokens[start:start+16]))


def marker_evidence(n,rows,lower):
    for p,r in rows.items():
        if not marker(p):
            continue
        directory,_,key = p.rpartition('/')
        opaque = key=='.wh..wh..opq'
        target = directory if opaque else p[:-len(key)]+key[4:]
        old = lower.get(target)
        data = dict(layer=n,kind=r[0],bytes=r[4],opaque=opaque,link=bool(r[5]),
                    empty=r[7]==digest(b''),entry=fingerprint(p),
                    previous=old[0] if old else 0,
                    previous_kind=old[1][0] if old else None,
                    prior_children=sum(k.startswith(target+'/') for k in lower),
                    replaced=target in rows)
        print('MARKER_CHECK',json.dumps(data,sort_keys=True,separators=(',',':')))


def witness(layers,commitments):
    need(len(layers)==len(commitments)==20,'witness_length')
    for n in SIZES:
        rows = layers[n-1]
        need(fingerprint(rows)==commitments[n-1]['sha256'],'witness_binding')
        emit_membership(n,rows)
    index,matches = LayerIndex(),{}
    for n,rows in enumerate(layers,1):
        if n in SIZES:
            marker_evidence(n,rows,index.visible)
        matches[n] = index.observe(n,rows)
        if n in SIZES:
            visible = {k:v for k,(_,v) in index.visible.items()}
            print('VISIBLE_CHECK',n,len(visible),fingerprint(visible))
            ordinary = [fingerprint(k) for k in matches[n] if rows[k][0]==FILE]
            directories = [fingerprint(k) for k in matches[n] if rows[k][0]==DIRECTORY]
            for field,items in (('files',ordinary),('dirs',directories)):
                for start in range(0,len(items),32):
                    print('LOWER_MATCH',n,field,start,''.join(sorted(items)[start:start+32]))
    return matches
