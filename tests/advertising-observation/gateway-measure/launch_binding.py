"""Bind a single fresh local build pair to exactly one offline launch."""
from dataclasses import dataclass
import os
from pathlib import Path
import re
import subprocess as sp

from builder_check import check_readback, same, PROFILE
from builder_receipt import read_pair
import image_gate
from image_layers import ID, Stop, need


@dataclass(frozen=True)
class Proof:
    first: str
    image: str
    chain: str


def parse(data):
    need(0<len(data)<=131072 and data.isascii() and data.endswith(b'\n'),'stream')
    rows = data.decode('ascii')[:-1].split('\n')
    need(rows[:3]==['PRIVATE_LOG_UNIT_PASS invalid=67','RESTART_UNIT_PASS invalid=16',
                   'BUILD_STREAM'],'prefix')
    need(rows[-2:]==['STAGE_REMOVED build_tree=1','BUILD_CLASS exact_pair'],'stage')
    target = rows[-3].removeprefix('BUILD_TARGET ')
    need(rows[-3]=='BUILD_TARGET '+target and re.fullmatch(ID,target),'target')
    outcome,pair = read_pair('\n'.join(rows[3:-3])+'\n')
    need(outcome=='exact_pair' and len(pair)==2,'evidence')
    return Proof(pair[0][0],*pair[1]),target


def fresh():
    # No external receipt path, inherited handle, tag, image argument or retry.
    need(image_gate.TICKET not in os.environ,'inherited_ticket')
    result = sp.run(['/bin/bash',str(Path(__file__).with_name('container.sh')),'--layers-only'],
                    stdin=sp.DEVNULL,stdout=sp.PIPE,timeout=600)
    need(result.returncode==0,'builder')
    if result.stdout.endswith(b'STAGE_REMOVED build_tree=1\nBUILD_CLASS blocked_native\n'):
        print('BIND_STOP incompatible_builder=1 grants=0',flush=True)
        raise Stop('incompatible')
    return parse(result.stdout)


def checked(proof,target,launch):
    need(image_gate.TICKET not in os.environ,'inherited_ticket')
    need(type(proof) is Proof,'missing_proof')
    need(re.fullmatch(ID,proof.first) and re.fullmatch(ID,proof.image)
         and proof.first!=proof.image and re.fullmatch('[a-f0-9]{64}',proof.chain),'proof')
    need(target==proof.image,'substitution')
    catalog = image_gate.policy()
    try:
        # Re-read by immutable image ID immediately before the supervisor,
        # including its temporary storage and restart checks.
        receipt = image_gate.verify(target,catalog['context'])
        check_readback(receipt,dict(chain=proof.chain,
                       entries=sum(row['entries'] for row in catalog['layers'])))
        same(PROFILE)
    except Exception as error:
        print(image_gate.reason(error))
        raise
    return launch(target,receipt)


def controls(proof,target):
    # The first image also passed the full catalog. It still cannot replace
    # the second one. No test control is allowed to call the real supervisor.
    calls = []
    def forbidden(*args):
        calls.append(True)
        raise Stop('control_launched')
    for candidate,image,reason in ((None,target,'missing_proof'),
                                   (proof,proof.first,'substitution')):
        try:
            checked(candidate,image,forbidden)
        except Stop as exc:
            need(str(exc)==reason and not calls,'wrong_stop')
        else:
            raise Stop('control_not_stopped')


def execute(launch):
    proof,target = fresh()
    need(proof is not None and target==proof.image,'pair_target')
    controls(proof,target)
    print('BIND_CONTROLS missing_stop=1 swapped_stop=1 supervisor_calls=0 grants=0',flush=True)
    print('BIND_PAIR first='+proof.first+' selected='+proof.image+' chain='+proof.chain,flush=True)
    print('STAGE_REMOVED build_tree=1',flush=True)
    return checked(proof,target,launch)
