"""Build-time evidence only. No gateway, working data or network requests."""
import json
from pathlib import Path
import re
import sys

sys.path.append(str(Path(__file__).resolve().parent))
from image_layers import LOCK, STATUS, Stop, collect, fingerprint, need


PACKAGES = {
    'iproute2':'6.15.0-1', 'strace':'6.13+ds-1', 'libbpf1':'1:1.5.0-3',
    'libmnl0':'1.0.5-3', 'libtirpc-common':'1.3.6+ds-1', 'libtirpc3t64':'1.3.6+ds-1',
    'libxtables12':'1.8.11-2', 'libcap2-bin':'1:2.75-10+deb13u1+b3', 'libunwind8':'1.8.1-0.1',
}


def packages(captured):
    deb = {}
    for paragraph in captured[STATUS].decode().strip().split('\n\n'):
        info = dict(re.findall(r'^(Package|Version|Status|Architecture): (.+)$',paragraph,re.M))
        if info.get('Status') == 'install ok installed':
            name = info['Package']
            need(name not in deb, 'package_duplicate')
            deb[name] = [info['Architecture'],info['Version']]
    need(len(deb)>100 and all(deb.get(k,[None,None])[1]==v for k,v in PACKAGES.items()),'debian')
    npm = {}
    for path,spec in json.loads(captured[LOCK])['packages'].items():
        need(re.fullmatch(r'node_modules/(?:@embedded-postgres/)?[a-z0-9._-]+',path)
             and re.fullmatch('[a-z0-9.+-]{1,48}',spec['version'])
             and spec['resolved'].startswith('https://registry.npmjs.org/')
             and spec['integrity'].startswith('sha512-'), 'npm_source')
        npm[path[13:]] = spec['version']
    need(npm.get('pg')=='8.16.3' and npm.get('@embedded-postgres/linux-x64')=='17.6.0-beta.15'
         and len(npm)==15,'npm')
    return {'deb_count':len(deb),'deb_sha256':fingerprint(deb),'npm':npm}


def role_files(added):
    # The entire base is independently pinned. These additional explicit
    # checks concern only the newly installed roles, observers and fixtures.
    files = {}
    for layer in added:
        for name, row in layer.items():
            if name.startswith(('roles/','opt/')):
                need('/.wh.' not in name,'role_whiteout')
                files[name] = row
    def exact(name,kind,uid,gid,mode):
        need(name in files and files[name][:4]==[kind,uid,gid,mode],'file_rights')
    for exe in ('meter','watch','calibration'):
        exact('opt/'+exe,'30',0,0,0o555)
    for uid in (12001,12002,12003,12004):
        path = 'roles/'+str(uid)
        exact(path,'35',0,uid,0o550)
        exact(path+'/start','30',0,0,0o555)
        exact(path+'/worker.cjs','30',0,0,0o444)
        exact(path+'/join','30',0,0,0o755)
        exact(path+('/guard' if uid==12002 else '/guard.node'),'30',0,0,
              0o555 if uid==12002 else 0o755)
    exact('opt/driver','35',0,1000,0o550)
    exact('opt/approval','35',1000,1000,0o500)
    for name,row in files.items():
        if name.startswith('opt/approval/'):
            exact(name,row[0],1000,1000,0o500 if row[0]=='35' else 0o400)
            need(row[0] in ('30','35'),'approval_kind')
        if name.startswith('opt/fixture/'):
            exact(name,'30',0,0,0o444)
    return files


def inventory(image, context):
    report,added,captured,ids = collect(image,context)
    report['base_markers'] = sorted(captured['findings'])
    report.update(packages(captured))
    files = role_files(added)
    report.update(files=len(files),files_sha256=fingerprint(files))
    return report,added,ids


def reason(error):
    name = str(error) if isinstance(error,Stop) else type(error).__name__
    tb = error.__traceback__
    stage = 'inventory'
    while tb:
        frame = tb.tb_frame.f_code
        if Path(frame.co_filename).stem in ('image_inventory','image_layers','image_gate'):
            stage = frame.co_name+'_'+str(tb.tb_lineno)
        tb = tb.tb_next
    if not re.fullmatch('[a-zA-Z0-9_]{1,64}',name):
        name='invalid'
    return f'A2_STOP stage={stage} check={name} grants=0'


def compare_observer(previous,candidate,root):
    from image_gate import policy,compare,context_digest
    approved = policy()
    before,old,_ = inventory(previous,approved['context'])
    # Report only fixed categories and metadata counts on a mismatch.
    # No path or file contents are logged. Never accept a different baseline.
    for i,(a,b) in enumerate(zip(before['layers'],approved['layers']),1):
        if a==b or i<9:
            continue
        rows = old[i-9]
        classes = ('etc','opt','roles','var','usr','home','run','tmp')
        def category(p):
            first = p.split('/')[0]
            return first if first in classes else 'other'
        groups = {c:sum(category(p)==c for p in rows) for c in (*classes,'other')}
        print('INHERIT_DIFF',i,len(rows),b['entries'],groups)
        if len(rows)<100:
            for n,p in enumerate(sorted(rows)):
                row = rows[p]
                print('INHERIT_ENTRY',i,n,category(p),row[0],row[1],row[2],oct(row[3]),
                      row[4],len(row[6]),fingerprint(p)[:12],fingerprint(row)[:12])
                if len(rows)>b['entries'] and fingerprint({k:v for k,v in rows.items() if k!=p})==b['sha256']:
                    print('INHERIT_EXTRA',i,n)
    compare(before,approved)
    current,new,_ = inventory(candidate,context_digest(root))
    allowed = {'layers','context','files_sha256'}
    need(current.keys()==approved.keys() and
         all(current[k]==v for k,v in approved.items() if k not in allowed),'metadata')
    need(len(new)==len(old)==12 and len(current['layers'])==20,'layer_count')
    changed = {}
    hashes = set()
    for i,(a,b) in enumerate(zip(old,new),9):
        if a==b:
            continue
        need(a.keys()==b.keys() and [p for p in a if a[p]!=b[p]]==['opt/watch'],'scope')
        x,y = a['opt/watch'],b['opt/watch']
        need(x[:4]==y[:4] and x[5:7]==y[5:7] and 0<y[4]<200000 and
             x[7]!=y[7] and re.fullmatch('[a-f0-9]{64}',y[7]),'rights')
        hashes.add(y[7])
        changed[i] = current['layers'][i-1]['sha256']
    need(set(changed)=={17,20} and len(hashes)==1,'observer')
    print('INHERIT_INVENTORY '+json.dumps(dict(grants=0,context=current['context'],
          files_sha256=current['files_sha256'],layers=changed,watch=hashes.pop()),sort_keys=True))


if __name__=='__main__':
    try:
        compare_observer(sys.argv[1],sys.argv[2],Path(sys.argv[3]))
    except Exception as error:
        print(reason(error))
        sys.exit(1)
