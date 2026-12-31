"""Verify the complete build-only transcript before recording a matrix vote."""
import json
from pathlib import Path
import re
import sys

sys.path.append(str(Path(__file__).resolve().parent))
import image_gate
from builder_check import select
from image_layers import ID, Stop, fingerprint, need

# Same fourteen reference copies, marker scope and six visible projections
# on all six exact builds in the independent comparison 53001211667.
WITNESS = '16be8e268da38ad5683baaf6477eee380cd7199201c67949b90d1563ee134c09'
VISIBLE = '68ae4290530f12c45d6e502463c3c5a6183867594fcb663c844468d1743e8db7'


def unique(pairs):
    row = dict(pairs)
    need(len(row)==len(pairs),'duplicate')
    return row


def read_pair(text):
    need(0<len(text)<=65536 and text.isascii() and text.endswith('\n'),'length')
    lines = iter(text[:-1].split('\n'))

    def raw(key):
        name,sep,value = next(lines,'').partition(' ')
        need(name==key and sep and value,'sequence')
        return value

    def read(key):
        row = json.loads(raw(key),object_pairs_hook=unique)
        need(type(row) is dict,'object')
        return row

    def expect(key,expected):
        need(fingerprint(read(key))==fingerprint(expected),'mismatch')

    catalog = image_gate.policy()
    inventory = fingerprint(catalog)
    env = read('BUILD_ENV')
    sample = raw('BUILD_SAMPLE')
    control = read('BUILD_CONTROL')
    expect('BUILD_ENV',env)
    allowed = select(env,control,sample)
    count,outcome = (2,'exact_pair') if allowed else (0,'blocked_native')
    images,chains = [],[]
    for _ in range(count):
        expect('BUILD_ENV',env)
        expect('BUILD_ENV',env)
        image = raw('MEASURE_IMAGE')
        need(re.fullmatch(ID,image) and image not in images,'image')
        images.append(image)
        need(raw('RAW_REVIEW')==inventory+' 1 0 1','review')
        evidence = [next(lines,'') for _ in range(15)]
        need(fingerprint(sorted(evidence))==WITNESS,'witness')
        report = read('LAYER_AUDIT')
        chain = report.pop('chain',None)
        need(type(chain) is str and re.fullmatch('[a-f0-9]{64}',chain)
             and chain not in chains,'chain')
        chains.append(chain)
        need(fingerprint(report.pop('visible',None))==VISIBLE,'visible')
        expected = dict(raw='exact',inventory=inventory,catalog=image_gate.PIN,
                        entries=sum(r['entries'] for r in catalog['layers']),
                        extra=0,repeated=0,different=0,opaque=0,common_deletions=12,
                        historical_sample=None,grants=0,role_starts=0)
        need(fingerprint(report)==fingerprint(expected),'audit')
        expect('BUILD_RECHECK',dict(image=image,chain=chain,checks=5,grants=0))
    expect('BUILD_ENV',env)
    expect('BUILD_RESULT',dict(outcome=outcome,builds=count,context=catalog['context'],
                               rejection_checks=count*5,grants=0,role_starts=0))
    need(next(lines,None) is None,'trailing')
    return outcome,tuple(zip(images,chains))


def verify(text):
    return read_pair(text)[0]


if __name__=='__main__':
    try:
        need(len(sys.argv)==2,'arguments')
        with Path(sys.argv[1]).open('rb') as stream:
            print(verify(stream.read(65537).decode('ascii')))
    except Exception as exc:
        reason = str(exc) if isinstance(exc,Stop) else 'invalid'
        print('RECEIPT_STOP',reason,file=sys.stderr)
        sys.exit(1)
