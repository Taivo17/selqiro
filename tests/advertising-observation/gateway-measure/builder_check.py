"""Grantless builder experiment. No launcher, credentials or retry path."""
import json
from pathlib import Path
import re
import subprocess as sp
import sys

sys.path.append(str(Path(__file__).resolve().parent))
import image_gate
from builder_probe import environment, probe
from image_layers import ID, RUNTIME, Stop, context_digest, fingerprint, need
from layer_audit import audit

# Match the tested builder, never a cloud/provider label by itself. A future
# runner update needs new evidence. No daemon or kernel options are changed.
PROFILE = dict(driver='overlay2',backing='extfs',dtype='true',metacopy='false',
               snapshotter=None,userxattr='false',engine='28.0.4',client='28.0.4',
               buildx='v0.39.1',kit='v0.20.2',runner='20261129.29.1',
               kernel='7.0.0-1020-azure',native='false')
BLOCKED = dict(PROFILE,kernel='7.0.0-1018-aws',native='true')
CONTROL = dict(control=[0,0,0],rewrite_a=[0,0,1],rewrite_b=[0,0,1],
               changed=3,unexpected_peer=0,replaced=[0,0],delete_mode=[0,0])


def select(env,observed):
    settings = env.copy()
    need(settings.pop('redirect_dir',None) in ('Y','N'),'kernel_parameter')
    if settings==BLOCKED:
        need(observed['rewrite_a']==observed['rewrite_b']==[1,0,1] and
             observed['changed']==3 and observed['unexpected_peer']==0 and
             observed['control']==[0,0,0],'blocked_probe')
        return False
    need(settings==PROFILE,'builder')
    need(fingerprint(observed)==fingerprint(CONTROL),'storage_control')
    return True


def output(kind,data):
    print(kind,json.dumps(data,sort_keys=True,separators=(',',':')),flush=True)


def same(env):
    need(environment()==env,'builder_changed')


def build(stage,context,env,index):
    source = stage/'build'
    iid = stage/('build-'+str(index))
    need(not iid.exists() and not iid.is_symlink(),'stale')
    same(env)
    need(context_digest(source)==context,'before')
    sp.run(['docker','build','--builder','default','--no-cache','--build-arg','RUNTIME='+RUNTIME,
            '--iidfile',str(iid),'-f',str(source/'Dockerfile'),str(source)],
           check=True,timeout=210)
    need(iid.is_file() and not iid.is_symlink(),'iid')
    image = iid.read_text().strip()
    need(re.fullmatch(ID,image),'image')
    need(context_digest(source)==context,'after')
    same(env)
    print('MEASURE_IMAGE',image,flush=True)
    result = audit(image,context)
    output('LAYER_AUDIT',result)
    approved = image_gate.policy()
    need(result['raw']=='exact' and result['inventory']==fingerprint(approved)
         and result['catalog']==image_gate.PIN and result['extra']==0
         and result['grants']==result['role_starts']==0,'denied')
    # Independently re-read the saved image, including hidden layers, through
    # the original A2 verifier and its five rejection controls. Discard its
    # message. No ticket, container or execution result is produced here.
    image_gate.verify(image,context)
    return image,result


def compare(stage,context,env,observed,execute=build):
    if not select(env,observed):
        return 'blocked_native',0
    first,a = execute(stage,context,env,1)
    second,b = execute(stage,context,env,2)
    need(first!=second and a['chain']!=b['chain'],'reused')
    need({k:v for k,v in a.items() if k!='chain'}==
         {k:v for k,v in b.items() if k!='chain'},'pair')
    return 'exact_pair',2


def main():
    need(len(sys.argv)==4 and sys.argv[3]==RUNTIME,'arguments')
    stage,context = Path(sys.argv[1]),sys.argv[2]
    need(context==image_gate.policy()['context'],'context')
    env = environment()
    observed = probe()
    same(env)
    outcome,count = compare(stage,context,env,observed)
    same(env)
    output('BUILD_RESULT',dict(outcome=outcome,builds=count,context=context,
                               rejection_checks=count*5,grants=0,role_starts=0))
    print('BUILD_CLASS',outcome)


if __name__=='__main__':
    try:
        main()
    except Exception as exc:
        tb = exc.__traceback__
        while tb.tb_next:
            tb = tb.tb_next
        name = str(exc) if isinstance(exc,Stop) else type(exc).__name__
        print('BUILD_STOP',tb.tb_lineno,name if re.fullmatch(r'[A-Za-z0-9_]{1,50}',name) else 'invalid')
        sys.exit(1)
