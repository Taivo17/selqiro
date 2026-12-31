"""The fixed runner must finish A2 before it can create a gateway trial."""
import json
import os
from pathlib import Path
import re
import sys

sys.path.append(str(Path(__file__).resolve().parent))
from image_inventory import inventory, reason
from image_layers import ID, Stop, context_digest, digest, fingerprint, need


PIN = 'd4cbc264c43b4f612d75fa27672d481bbeb16033e89529819f63014653a96406'
CATALOG = Path(__file__).with_name('image_catalog.json')
TICKET = 'SELQIRO_CHECKED_IMAGE'


def policy():
    data = CATALOG.read_bytes()
    need(digest(data)==PIN,'catalog')
    return json.loads(data)


def compare(actual, approved):
    # Compare in order, never as a set or just the final merged filesystem.
    need(actual.keys()==approved.keys(),'fields')
    need(len(actual['layers'])==len(approved['layers']),'layer_count')
    for n,(got,want) in enumerate(zip(actual['layers'],approved['layers']),1):
        need(got==want, 'layer_'+str(n))
    need(actual==approved,'inventory')


def controls(report, added, approved):
    # Alter private records from the actual image. Never modify a layer,
    # grant authority to a negative fixture or change the approved catalog.
    target = 'opt/meter'
    last = max(i for i,entries in enumerate(added) if target in entries)
    prior = min(i for i,entries in enumerate(added) if target in entries)
    need(prior<last, 'hidden_control')
    for case in ('missing','changed','unexpected','mode','hidden'):
        i = prior if case=='hidden' else last
        entries = added[i].copy()
        row = entries[target].copy()
        if case=='missing':
            del entries[target]
        elif case=='unexpected':
            need('opt/unexpected' not in entries,'duplicate_control')
            entries['opt/unexpected'] = row
        else:
            if case=='mode':
                row[3] |= 0o002
            else:
                row[-1] = digest(b'changed test input')
            entries[target] = row
        index = len(report['base'])+i
        changed = report['layers'].copy()
        changed[index] = {'entries':len(entries),'sha256':fingerprint(entries)}
        try:
            compare(dict(report,layers=changed),approved)
        except Stop as exc:
            need(str(exc)=='layer_'+str(index+1),'wrong_rejection')
        else:
            raise Stop('control_accepted')
    compare(report,approved)


def ticket(image):
    need(re.fullmatch(ID,image),'image')
    return fingerprint([image,PIN])


def require_ticket(image):
    # Continuity guard between trusted runner subprocesses, not a credential.
    need(os.environ.get(TICKET)==ticket(image),'image_receipt')


def grant_check(trial):
    try:
        need(not trial.stopped and trial.watch.roots_verified
             and trial.verified_image and trial.verified_image==trial.control_image,'role_receipt')
        require_ticket(trial.verified_image)
    except Exception:
        trial.stopped = True
        raise


def diagnose_layers(report,added,approved):
    # Only bounded classifications. Never export a file, account, path or
    # raw error. Keep comparison exact even if a discrepancy is recognized.
    for i,layer in enumerate(added,9):
        expected = approved['layers'][i-1]
        if report['layers'][i-1]==expected:
            continue
        fixed = ('etc','opt','roles','var','usr','home','run','tmp')
        def group(path):
            top = path.split('/')[0]
            return top if top in fixed else 'other'
        counts = {c:sum(group(p)==c for p in layer) for c in (*fixed,'other')}
        print('A2_DIFF',i,len(layer),expected['entries'],counts)
        if i not in (12,15) or len(layer)>64:
            continue
        for n,p in enumerate(sorted(layer)):
            row = layer[p]
            print('A2_ENTRY',i,n,group(p),row[0],row[1],row[2],oct(row[3]),
                  row[4],len(row[6]),fingerprint(p)[:12],fingerprint(row)[:12])
            if len(layer)>expected['entries'] and fingerprint({k:v for k,v in layer.items() if k!=p})==expected['sha256']:
                print('A2_EXTRA',i,n)


def verify(image,context):
    approved = policy()
    need(context==approved['context'],'context')
    report,added,ids = inventory(image,context)
    try:
        compare(report,approved)
    except Stop:
        diagnose_layers(report,added,approved)
        raise
    controls(report,added,approved)
    entries = sum(layer['entries'] for layer in report['layers'])
    return (f"A2_PASS layers={len(ids)} base={len(report['base'])} entries={entries} "
            f"deb={report['deb_count']} npm={len(report['npm'])} files={report['files']} "
            "missing_stop=1 changed_stop=1 unexpected_stop=1 mode_stop=1 hidden_stop=1 "
            f"control_grants=0 catalog={PIN} chain={fingerprint(ids)}\n").encode()


if __name__ == '__main__':
    try:
        need(len(sys.argv)==2,'arguments')
        context = context_digest(Path(sys.argv[1]))
        need(context==policy()['context'],'context')
        print(context)
    except Exception as error:
        print(reason(error))
        sys.exit(1)
