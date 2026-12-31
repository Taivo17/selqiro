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
from image_layers import RUNTIME, ID, digest, fingerprint, inspect, layers, need, read_layer, safe_name

FIELDS = {'Backing Filesystem':'backing','Native Overlay Diff':'native',
          'Using metacopy':'metacopy','userxattr':'userxattr',
          'driver-type':'snapshotter','Supports d_type':'dtype'}
ROOT = 'opt/selqiro-layer-test/'
# Rewrite only one of two equal files per step. Fix its timestamp as well.
# A real data change, an untouched peer, new directories and deletions give
# independent controls. All commands are confined to the build stage.
RECIPE = """FROM """+RUNTIME+"""
USER root
RUN --network=none set -eu; mkdir /opt/selqiro-layer-test; cd /opt/selqiro-layer-test; \
    printf same > a; printf same > b; chmod 0644 a b; touch -d @1000000000 a b; \
    mkdir prior_a prior_b; touch -d @1000000000 prior_a prior_b; \
    printf start > state; printf gone > x; printf gone > y
RUN --network=none set -eu; cd /opt/selqiro-layer-test; \
    printf control > state
RUN --network=none set -eu; cd /opt/selqiro-layer-test; \
    printf same > a; chmod 0644 a; touch -d @1000000000 a; \
    printf first > state; mkdir one; rm x; rmdir prior_a; mkdir prior_a; touch -d @1000000000 prior_a
RUN --network=none set -eu; cd /opt/selqiro-layer-test; \
    printf same > b; chmod 0644 b; touch -d @1000000000 b; \
    printf second > state; mkdir two; rm y; rmdir prior_b; mkdir prior_b; touch -d @1000000000 prior_b
"""


def docker(*args,timeout=25):
    result = sp.run(['docker',*args],capture_output=True,timeout=timeout,check=True)
    return result.stdout.decode().strip()


def short(value):
    need(type(value) is str and re.fullmatch(r'[A-Za-z0-9+._:/-]{1,72}',value),'field')
    return value


def environment():
    need(not any(k in os.environ for k in ('BUILDX_BUILDER','DOCKER_HOST','DOCKER_CONTEXT',
                                           'DOCKER_BUILDKIT','BUILDKIT_HOST')),'override')
    need(docker('context','show')=='default','docker_context')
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
    mode = Path('/sys/module/overlay/parameters/redirect_dir').read_text().strip()
    need(mode in ('Y','N'),'redirect_dir')
    env.update(redirect_dir=mode,engine=short(versions[0]),client=short(versions[1]),
               driver=short(docker('info','--format','{{.Driver}}')),
               buildx=short(docker('buildx','version').split()[1]),
               kit=short(kit[1]) if kit else None,kernel=short(platform.release()),
               runner=short(os.environ.get('ImageVersion','unreported')))
    print('BUILD_ENV '+json.dumps(env,sort_keys=True,separators=(',',':')),flush=True)
    return env


def check_names(layer,allowed,stage,*,exact=False):
    extra = set(layer)-allowed-{'etc','opt',ROOT.rstrip('/')}
    need(not extra and (not exact or allowed<=set(layer)),stage)


def classify(rows):
    need(len(rows)==4,'stages')
    setup = rows[0]
    # Account for the exact parent-directory copy previously identified in
    # the denied inventory. Never permit this evidence on a selected builder.
    copies = []
    for i,layer in enumerate(rows):
        if 'etc' in layer:
            need(fingerprint(['etc',layer['etc']])==
                 '998bceb22b802b0c968d81444ec6dfaa6bdc2ecf70cd42b7bbc348028f938ede',
                 'etc_metadata')
            copies.append(i)
    expected = {ROOT+k for k in ('a','b','state','x','y','prior_a','prior_b')}
    check_names(setup,expected,'probe_setup',exact=True)
    for key,value in (('state',b'start'),('x',b'gone'),('y',b'gone')):
        item = setup[ROOT+key]
        need(item[0]=='30' and item[7]==digest(value),'seed')
    for key in ('a','b'):
        item = setup.get(ROOT+key)
        need(item and item[:5]==['30',0,0,0o644,4] and item[7]==digest(b'same'),'setup')
        prior = setup.get(ROOT+'prior_'+key)
        need(prior and prior[:5]==['35',0,0,0o755,0],'prior')
    result = []
    replaced, modes = [], []
    for i,(selected,state) in enumerate((('',b'control'),('a',b'first'),('b',b'second')),1):
        layer = rows[i]
        statefile = layer.get(ROOT+'state')
        need(statefile and statefile[0]=='30' and statefile[7]==digest(state),'real_change')
        for key in ('a','b'):
            if ROOT+key in layer:
                need(key==selected and layer[ROOT+key]==setup[ROOT+key],'wrong_peer')
        opaque = deleted = 0
        allowed = {ROOT+'state'}
        if selected:
            folder,old = ('one','x') if i==2 else ('two','y')
            need(layer[ROOT+folder][0]=='35','directory')
            removal = layer.get(ROOT+'.wh.'+old)
            need(removal and removal[0]=='30' and removal[7]==digest(b''),'deletion')
            deleted = 1
            modes.append(removal[3])
            marker = layer.get(ROOT+folder+'/.wh..wh..opq')
            if marker:
                need(marker[0]=='30' and marker[7]==digest(b''),'opaque')
                opaque = 1
            previous = ROOT+'prior_'+selected
            tomb = previous+'/.wh..wh..opq'
            if previous in layer:
                need(layer[previous]==setup[previous],'replaced_dir')
            if tomb in layer:
                need(previous in layer and layer[tomb][0]=='30' and
                     layer[tomb][7]==digest(b''),'tomb')
            replaced.append(int(tomb in layer))
            allowed.update({ROOT+selected,ROOT+folder,ROOT+'.wh.'+old,
                            ROOT+folder+'/.wh..wh..opq',previous,tomb})
        check_names(layer,allowed,'unexpected')
        result.append([int(bool(selected) and ROOT+selected in layer),opaque,deleted])
    return dict(control=result[0],rewrite_a=result[1],rewrite_b=result[2],
                changed=3,unexpected_peer=0,replaced=replaced,delete_mode=modes,etc_layers=copies)


def inspect_probe(path,base,image):
    with tarfile.open(path,'r:') as tar:
        files = {safe_name(t.name):t for t in tar}
        need(len(files)==len(tar.getmembers()),'duplicates')
        def data(name):
            item = files[name]
            need(item.isfile() and item.size<=4*1024**2,'manifest')
            return tar.extractfile(item).read()
        manifest, = json.loads(data('manifest.json'))
        raw = data(manifest['Config'])
        need('sha256:'+digest(raw)==image,'probe_config')
        config = json.loads(raw)
        ids,names = config['rootfs']['diff_ids'],manifest['Layers']
        need(len(names)==len(ids)==len(base)+4 and ids[:-4]==base,'parent')
        rows = []
        for i in range(-4,0):
            with tar.extractfile(files[names[i]]) as src:
                source = gzip.GzipFile(fileobj=src) if src.peek(2)[:2]==b'\x1f\x8b' else src
                rows.append(read_layer(source,ids[i],{'findings':[],'index':i}))
        print('BUILD_SAMPLE',fingerprint(rows),flush=True)
        try:
            return classify(rows),fingerprint(rows)
        except Exception:
            for i,layer in enumerate(rows):
                print('BUILD_RECORDS',i,len(layer),sorted(fingerprint([p,r])
                      for p,r in layer.items())[:16])
            raise


def probe():
    from image_gate import policy
    parent = inspect(RUNTIME)
    base = layers(parent)
    approved = policy()
    need(base==approved['base'] and parent['Id']==approved['parent'],'probe_parent')
    with tempfile.TemporaryDirectory() as name:
        tmp = Path(name)
        (tmp/'Dockerfile').write_text(RECIPE)
        (tmp/'empty').mkdir()
        args = ['--no-cache','--network=none','-f',str(tmp/'Dockerfile'),str(tmp/'empty')]
        docker('build','--builder','default','--iidfile',str(tmp/'image'),*args,timeout=120)
        image = (tmp/'image').read_text().strip()
        need(re.fullmatch(ID,image),'id')
        dest = tmp/'local.tar'
        docker('image','save','-o',str(dest),image,timeout=150)
        local,sample = inspect_probe(dest,base,image)
        dest.unlink()
        print('BUILD_CONTROL '+json.dumps(local,sort_keys=True,separators=(',',':')),flush=True)
        return local,sample
