"""Read the exact Docker image without running it or extracting an archive."""
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess as sp
import tarfile
import tempfile


RUNTIME = 'node@sha256:d1ad65ef0c4244223de9fb5fb5752cf756231585484fd1de67e1d66e156ca4c5'
ID = r'sha256:[a-f0-9]{64}'
STATUS = 'var/lib/dpkg/status'
LOCK = 'opt/driver/node_modules/.package-lock.json'
# Only complete private key headers, not source code mentioning a format.
PRIVATE = re.compile(rb'-----BEGIN (?:OPENSSH |RSA |EC |DSA |ENCRYPTED )?PRIVATE KEY-----\r?\n[A-Za-z0-9+/]{40}')
CREDENTIAL = {'.netrc','.npmrc','.env','id_rsa','id_ed25519','credentials.json'}
USERS = rb'(?:broker|opener|gateway|analyzer|keyowner|canary|control)'


class Stop(RuntimeError):
    """Fixed check name only. Never include a filename or file content."""


def need(test, check):
    if not test:
        raise Stop(check)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(value):
    return digest(json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False).encode())


def context_digest(root):
    paths = sorted(root.rglob('*'))
    need(paths and all(not p.is_symlink() and (p.is_dir() or p.is_file()) for p in paths), 'context')
    return fingerprint([(p.relative_to(root).as_posix(),p.stat().st_mode,
                         digest(p.read_bytes()) if p.is_file() else '') for p in paths])


def inspect(ref):
    raw = sp.run(['docker','image','inspect',ref], capture_output=True,timeout=20,check=True)
    objects = json.loads(raw.stdout)
    need(not raw.stderr and len(objects)==1,'inspect')
    return objects[0]


def layers(obj):
    fs = obj['RootFS']
    ids = fs['Layers']
    need(obj['Architecture']=='amd64' and obj['Os']=='linux' and fs['Type']=='layers'
         and 0 < len(ids) <= 64 and all(re.fullmatch(ID,i) for i in ids),'platform')
    return ids


def safe_name(path):
    if path.startswith('./'):
        path = path[2:]
    need(path and not path.startswith('/') and '..' not in path.split('/')
         and not any(ord(c)<32 for c in path),'path')
    return path


def finding(captured,reason,path):
    # Inventory-only diagnostics, no file contents. Identify distribution libraries only.
    public = 'other'
    if re.fullmatch(r'usr/lib/x86_64-linux-gnu/lib[A-Za-z0-9._+-]{1,60}\.so(?:\.[0-9]+)*',path):
        public = path.rsplit('/',1)[1]
    elif path.startswith('usr/share/doc/'):
        public = 'documentation'
    elif path.startswith('usr/local/lib/node_modules/'):
        public = 'bundled_module'
    elif path.startswith('usr/local/bin/'):
        public = 'local_tool'
    elif path.startswith('usr/bin/'):
        public = 'distribution_tool'
    if path.startswith(('usr/','opt/')) and re.fullmatch('[a-zA-Z0-9._+/@-]{1,140}',path):
        public = path
    item = (captured['index'],reason,public)
    if item not in captured['findings']:
        captured['findings'].add(item)
        print('A2_FLAG layer=%d category=%s class=%s' % item)


def file_hash(stream, name, size, captured):
    need(0 <= size <= 1024**3, 'size')
    keep = name in (STATUS,LOCK,'etc/shadow','etc/shadow-')
    need(not keep or size < 16*1024**2,'metadata_size')
    data = bytearray()
    sha = hashlib.sha256()
    previous = b''
    remaining = size
    pem = False
    elf = False
    while remaining:
        block = stream.read(min(remaining, 256*1024))
        need(block,'incomplete')
        if PRIVATE.search(previous+block):
            pem = True
        if remaining==size:
            elf = block.startswith(b'\x7fELF')
        previous = block[-144:]
        sha.update(block)
        if keep:
            data.extend(block)
        remaining -= len(block)
    if pem or name.endswith('/.npmrc'):
        finding(captured,'key' if pem else 'npm',name)
        print(f'A2_FLAG elf={int(elf)} size={size} sha256={sha.hexdigest()}')
    if name in (STATUS,LOCK):
        captured[name] = bytes(data)
    if name in ('etc/shadow','etc/shadow-'):
        # useradd writes the current day. Only the day of a locked fixture
        # account is volatile. Keep every other field, including the lock.
        stable = re.sub(rb'^('+USERS+rb':!:)[0-9]{5}:',rb'\g<1>00000:',bytes(data),flags=re.M)
        return digest(stable)
    return sha.hexdigest()


class Reader:
    def __init__(self, src):
        self.src = src
        self.sha = hashlib.sha256()

    def read(self, n):
        block = self.src.read(n)
        self.sha.update(block)
        return block


def read_layer(src, expected, captured, base=False):
    """Verify the uncompressed diff ID and scan all entries, including hidden files."""
    reader = Reader(src)
    records = {}
    with tarfile.open(fileobj=reader,mode='r|',bufsize=128*1024) as archive:
        for item in archive:
            path = safe_name(item.name)
            need(path not in records and len(records)<400000,'duplicate')
            if path.split('/')[-1] in CREDENTIAL:
                finding(captured,'credential_path',path)
            need(item.isfile() or item.isdir() or item.islnk() or item.issym(), 'special')
            attrs = {k:v for k,v in item.pax_headers.items() if k not in ('mtime','atime','ctime')}
            if not base:
                if item.mode & 0o6000 or any('security.capability' in k for k in attrs) or (
                        not item.issym() and item.mode & 2):
                    finding(captured,'privilege',path)
            sha = ''
            if item.isfile():
                with archive.extractfile(item) as f:
                    sha = file_hash(f,path,item.size,captured)
            records[path] = [item.type.hex(),item.uid,item.gid,item.mode,item.size,item.linkname,attrs,sha]
    while reader.read(256*1024):
        pass
    need('sha256:'+reader.sha.hexdigest()==expected,'diff_id')
    return records


def config_for(archive, paths, image, ids):
    def content(path,limit):
        info = paths[path]
        need(info.isfile() and 0 < info.size <= limit,'manifest')
        return archive.extractfile(info).read()

    manifests = json.loads(content('manifest.json',1024*1024))
    need(len(manifests)==1,'manifest')
    row = manifests[0]
    config = content(row['Config'],8*1024**2)
    need('sha256:'+digest(config)==image,'config_id')
    cfg = json.loads(config)
    need(cfg['os']=='linux' and cfg['architecture']=='amd64' and
         cfg['rootfs']=={'type':'layers','diff_ids':ids}, 'config_layers')
    spec = cfg['config']
    need(spec['User']=='node' and spec['Entrypoint']==['/usr/bin/sleep','300']
         and not any(spec.get(k) for k in ('Volumes','OnBuild','Healthcheck','Cmd','ExposedPorts')),
         'config_user')
    history = [{k:v for k,v in entry.items() if k!='created'} for entry in cfg['history']]
    need(sum(not entry.get('empty_layer') for entry in history)==len(ids),'history')
    names = row['Layers']
    need(len(names)==len(ids) and all(paths[p].isfile() for p in names),'archive_layers')
    return names,fingerprint(spec),fingerprint(history)


def collect(image,root):
    need(re.fullmatch(ID,image),'image')
    parent = inspect(RUNTIME)
    obj = inspect(image)
    base,ids = layers(parent),layers(obj)
    need(obj['Id']==image and ids[:len(base)]==base and len(ids)==len(base)+12,'ancestry')
    report = dict(runtime=RUNTIME,parent=parent['Id'],base=base,context=context_digest(root))
    captured, added, summaries = {'findings':set()},[],[]
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/'image.tar'
        sp.run(['docker','image','save','-o',str(path),image],capture_output=True,timeout=180,check=True)
        with tarfile.open(path,'r:') as archive:
            paths = {safe_name(t.name):t for t in archive}
            need(len(paths)==len(archive.getmembers()),'archive_duplicates')
            names,report['config'],report['history'] = config_for(archive,paths,image,ids)
            for i,(name,expected) in enumerate(zip(names,ids)):
                try:
                    captured['index'] = i+1
                    with archive.extractfile(paths[name]) as raw:
                        reader = gzip.GzipFile(fileobj=raw) if raw.peek(2)[:2]==b'\x1f\x8b' else raw
                        entries = read_layer(reader,expected,captured,i<len(base))
                    summaries.append({'entries':len(entries),'sha256':fingerprint(entries)})
                    if i<len(base):
                        print('A2_FLAG base_rights=%d special=%d writable=%d' % (i+1,
                              sum(bool(r[3]&0o6000) or any('security.capability' in k for k in r[6]) for r in entries.values()),
                              sum(r[0]!='32' and bool(r[3]&2) for r in entries.values())))
                    if i>=len(base):
                        added.append(entries)
                except Stop as exc:
                    raise Stop('layer_'+str(i+1)+'_'+str(exc)) from None
    report['layers'] = summaries
    return report,added,captured,ids
