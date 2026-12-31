"""Grantless Docker build controls. No gateway data, mounts or daemon changes."""
import gzip
import json
import os
from pathlib import Path
import platform
import re
import subprocess as sp
import sys
import tarfile
import tempfile

sys.path.append(str(Path(__file__).resolve().parent))
from image_layers import RUNTIME, ID, Stop, digest, inspect, layers, need, read_layer, safe_name

FIELDS = {'Backing Filesystem':'backing','Native Overlay Diff':'native',
          'Using metacopy':'metacopy','userxattr':'userxattr',
          'driver-type':'snapshotter','Supports d_type':'dtype'}
ROOT = 'opt/selqiro-layer-test/'
# Only the selected same-mode file changes place. Fix its timestamp as well.
# A real data change, an untouched peer, new directories and deletions give
# independent controls. All commands are confined to the build stage.
RECIPE = """FROM """+RUNTIME+"""
USER root
RUN --network=none set -eu; mkdir /opt/selqiro-layer-test; cd /opt/selqiro-layer-test; \
    printf same > a; printf same > b; chmod 0644 a b; touch -d @1000000000 a b; \
    printf start > state; printf gone > x; printf gone > y
RUN --network=none set -eu; cd /opt/selqiro-layer-test; \
    printf control > state
RUN --network=none set -eu; cd /opt/selqiro-layer-test; \
    printf same > a; chmod 0644 a; touch -d @1000000000 a; \
    printf first > state; mkdir one; rm x
RUN --network=none set -eu; cd /opt/selqiro-layer-test; \
    printf same > b; chmod 0644 b; touch -d @1000000000 b; \
    printf second > state; mkdir two; rm y
"""


def docker(*args,timeout=25):
    result = sp.run(['docker',*args],capture_output=True,timeout=timeout,check=True)
    return result.stdout.decode().strip()


def short(value):
    need(type(value) is str and re.fullmatch(r'[A-Za-z0-9+._:/-]{1,72}',value),'field')
    return value


def environment():
    fields = json.loads(docker('info','--format','{{json .DriverStatus}}'))
    env = {v:None for v in FIELDS.values()}
    for key,value in fields:
        if key in FIELDS:
            name = FIELDS[key]
            need(env[name] is None,'duplicate')
            env[name] = short(value)
    versions = docker('version','--format','{{.Server.Version}} {{.Client.Version}}').split()
    need(len(versions)==2,'versions')
    builder = docker('buildx','inspect','default')
    need(re.search(r'^Driver:\s+docker\s*$',builder,re.M),'driver')
    kit = re.search(r'^\s*BuildKit(?: version)?:\s+(\S+)',builder,re.M|re.I)
    env.update(engine=short(versions[0]),client=short(versions[1]),
               driver=short(docker('info','--format','{{.Driver}}')),
               buildx=short(docker('buildx','version').split()[1]),
               kit=short(kit[1]) if kit else None,kernel=short(platform.release()),
               runner=short(os.environ.get('ImageVersion','unreported')))
    print('BUILD_ENV '+json.dumps(env,sort_keys=True,separators=(',',':')),flush=True)
    return env


def classify(rows):
    need(len(rows)==4,'stages')
    setup = rows[0]
    for key in ('a','b'):
        item = setup.get(ROOT+key)
        need(item and item[:5]==['30',0,0,0o644,4] and item[7]==digest(b'same'),'setup')
    result = []
    for i,(selected,state) in enumerate((('',b'control'),('a',b'first'),('b',b'second')),1):
        layer = rows[i]
        statefile = layer.get(ROOT+'state')
        need(statefile and statefile[0]=='30' and statefile[7]==digest(state),'real_change')
        for key in ('a','b'):
            if ROOT+key in layer:
                need(key==selected and layer[ROOT+key]==setup[ROOT+key],'wrong_peer')
        opaque = deleted = 0
        if selected:
            folder,old = ('one','x') if i==2 else ('two','y')
            need(layer[ROOT+folder][0]=='35','directory')
            removal = layer.get(ROOT+'.wh.'+old)
            need(removal and removal[0]=='30' and removal[7]==digest(b''),'deletion')
            deleted = 1
            marker = layer.get(ROOT+folder+'/.wh..wh..opq')
            if marker:
                need(marker[0]=='30' and marker[7]==digest(b''),'opaque')
                opaque = 1
        result.append([int(bool(selected) and ROOT+selected in layer),opaque,deleted])
    return dict(control=result[0],rewrite_a=result[1],rewrite_b=result[2],
                changed=3,unexpected_peer=0)


def inspect_probe(path,base):
    with tarfile.open(path,'r:') as tar:
        files = {safe_name(t.name):t for t in tar}
        need(len(files)==len(tar.getmembers()),'duplicates')
        def data(name):
            item = files[name]
            need(item.isfile() and item.size<=4*1024**2,'manifest')
            return tar.extractfile(item).read()
        manifest, = json.loads(data('manifest.json'))
        config = json.loads(data(manifest['Config']))
        ids,names = config['rootfs']['diff_ids'],manifest['Layers']
        need(len(names)==len(ids)==len(base)+4 and ids[:-4]==base,'parent')
        rows = []
        for i in range(-4,0):
            with tar.extractfile(files[names[i]]) as src:
                source = gzip.GzipFile(fileobj=src) if src.peek(2)[:2]==b'\x1f\x8b' else src
                rows.append(read_layer(source,ids[i],{'findings':[],'index':i}))
        return classify(rows)


def probe():
    base = layers(inspect(RUNTIME))
    with tempfile.TemporaryDirectory() as name:
        tmp = Path(name)
        (tmp/'Dockerfile').write_text(RECIPE)
        (tmp/'empty').mkdir()
        args = ['--network=none','-f',str(tmp/'Dockerfile'),str(tmp/'empty')]
        docker('build','--iidfile',str(tmp/'image'),*args,timeout=120)
        image = (tmp/'image').read_text().strip()
        need(re.fullmatch(ID,image),'id')
        dest = tmp/'local.tar'
        docker('image','save','-o',str(dest),image,timeout=150)
        local = inspect_probe(dest,base)
        dest.unlink()
        print('BUILD_CONTROL '+json.dumps(local,sort_keys=True,separators=(',',':')),flush=True)
        # Request the Docker archive directly from the same existing builder.
        # Do not switch builders, run an image or grant privileges on failure.
        run = sp.run(['docker','buildx','build','--builder','default','--output',
                      'type=docker,dest='+str(dest),*args],capture_output=True,timeout=150)
        if run.returncode:
            known = re.search(rb'(not supported|does not support|unsupported|not implemented|'
                              rb'not currently supported)',run.stderr,re.I)
            print('BUILD_DIRECT '+('unsupported' if known else 'failed'))
            return
        need(dest.is_file() and not dest.is_symlink(),'archive')
        direct = inspect_probe(dest,base)
        print('BUILD_DIRECT '+json.dumps(direct,sort_keys=True,separators=(',',':')))


if __name__=='__main__':
    try:
        need(len(sys.argv)==1,'arguments')
        environment()
        probe()
    except Exception as exc:
        tb = exc.__traceback__
        while tb.tb_next:
            tb = tb.tb_next
        name = str(exc) if isinstance(exc,Stop) else type(exc).__name__
        print('BUILD_STOP',tb.tb_lineno,name if re.fullmatch(r'[A-Za-z0-9_]{1,50}',name) else 'invalid')
        sys.exit(1)
