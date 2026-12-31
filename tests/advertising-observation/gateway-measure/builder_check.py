"""Grantless builder experiment. No launcher, credentials or retry path."""
import json
import os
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
               kernel='7.0.0-1020-azure',native='false',redirect_dir='Y')
BLOCKED = dict(PROFILE,kernel='7.0.0-1018-aws',native='true',redirect_dir='N')
CONTROL = dict(control=[0,0,0],rewrite_a=[0,0,1],rewrite_b=[0,0,1],
               changed=3,unexpected_peer=0,replaced=[0,0],delete_mode=[0,0],etc_layers=[])
NATIVE = dict(CONTROL,rewrite_a=[1,0,1],rewrite_b=[1,0,1],
              replaced=[1,1],delete_mode=[0o600,0o600],etc_layers=[0,1,2,3])


# Complete four-layer sample commitments from the grantless run 53001211667.
SAMPLE = 'e84374e6f766316bc8acfc06458bdb4756b94145c487c13dc0fbf75159210357'
BLOCKED_SAMPLE = 'bbcdc7caee35fce88192f171937d25740d119ecd10cfbff3da29db3a48ea1e49'


def select(env,observed,sample):
    if env==BLOCKED:
        need(sample==BLOCKED_SAMPLE,'native_sample')
        need(fingerprint(observed)==fingerprint(NATIVE),'blocked_probe')
        return False
    need(env==PROFILE,'builder')
    need(sample==SAMPLE,'sample')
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
           stdout=sp.DEVNULL,check=True,timeout=210)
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
    check_readback(image_gate.verify(image,context),result)
    output('BUILD_RECHECK',dict(image=image,chain=result['chain'],checks=5,grants=0))
    return image,result


def check_readback(receipt,result):
    policy = image_gate.policy()
    expected = (f"A2_PASS layers={len(policy['layers'])} base={len(policy['base'])} "
                f"entries={result['entries']} deb={policy['deb_count']} "
                f"npm={len(policy['npm'])} files={policy['files']} "
                "missing_stop=1 changed_stop=1 unexpected_stop=1 mode_stop=1 hidden_stop=1 "
                f"control_grants=0 catalog={image_gate.PIN} chain={result['chain']}\n")
    need(receipt==expected.encode(),'readback')


def compare(stage,context,env,observed,sample,execute=build):
    need(image_gate.TICKET not in os.environ,'inherited_ticket')
    if not select(env,observed,sample):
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
    observed,sample = probe()
    same(env)
    outcome,count = compare(stage,context,env,observed,sample)
    same(env)
    output('BUILD_RESULT',dict(outcome=outcome,builds=count,context=context,
                               rejection_checks=count*5,grants=0,role_starts=0))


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
