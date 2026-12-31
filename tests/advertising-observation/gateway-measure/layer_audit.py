"""Grantless audit of one build. The pinned admission policy is never updated."""
from collections import Counter
import json
from pathlib import Path
import sys

sys.path.append(str(Path(__file__).resolve().parent))
import image_gate
from image_inventory import packages, role_files, reason
from image_layers import Stop, collect, fingerprint, need
from layer_witness import witness

# Original failed job 164083843071. Only 12 and 15 had per-entry observations.
HISTORICAL = '5e216702762ab244e1fbe09bd4a4a34df0dec649514f0582229cda215e085194'
COUNTS = {
    12: {'etc':14,'opt':4,'roles':14}, 14: {'etc':1,'opt':103},
    15: {'etc':14}, 16: {'etc':3,'var':84,'usr':289},
    17: {'etc':1,'opt':4,'roles':45}, 20: {'etc':1,'opt':18},
}
DELTA = {12:1,14:1,15:1,16:20,17:1,20:2}


def summary(rows):
    return {'entries':len(rows),'sha256':fingerprint(rows)}


def sample(added):
    return fingerprint([[n,i,fingerprint(p)[:12],fingerprint(layer[p])[:12]]
                        for n in (12,15) for layer in [added[n-9]]
                        for i,p in enumerate(sorted(layer))])


def check_raw(report,added,approved):
    need(len(added)==12 and len(report['layers'])==20,'length')
    need([summary(v) for v in added]==report['layers'][8:],'unbound')
    if report==approved:
        image_gate.compare(report,approved)
        return False
    try:
        image_gate.compare(report,approved)
    except Stop as exc:
        need(str(exc)=='layer_12','first_difference')
    else:
        raise Stop('unexpected_acceptance')
    changes = {i:x['entries']-y['entries'] for i,(x,y) in
               enumerate(zip(report['layers'],approved['layers']),1) if x!=y}
    need(changes==DELTA,'different_pattern')
    need(sample(added)==HISTORICAL,'different_sample')
    need(all(Counter(k.split('/')[0] for k in added[i-9])==COUNTS[i]
             for i in DELTA),'different_groups')
    need({k:v for k,v in report.items() if k!='layers'}==
         {k:v for k,v in approved.items() if k!='layers'},'inventory')
    return True


def explain(drift,entries,scopes,visible):
    need(set(scopes)==set(visible)==set(DELTA),'evidence')
    counts = Counter(e['layer'] for e in entries)
    need(all(counts[n]+scopes[n]==(delta if drift else 0)
             for n,delta in DELTA.items()),'unaccounted')
    need(len(entries)==(14 if drift else 0) and sum(scopes.values())==(12 if drift else 0),
         'coverage')
    changes = sum(bool(x['differences']) for x in entries)
    return dict(raw='denied' if drift else 'exact',extra=len(entries)+sum(scopes.values()),
                repeated=len(entries)-changes,different=changes,opaque=sum(scopes.values()),
                common_deletions=12,visible=visible,
                historical_sample=HISTORICAL if drift else None)


def audit(image,context):
    approved = image_gate.policy()
    need(approved['context']==context,'context')
    layers = []
    def observe(i,rows):
        need(i==len(layers)+1,'layer_sequence')
        layers.append(rows)
    report,added,captured,ids = collect(image,context,observe=observe)
    need(len(layers)==len(ids)==20,'missing_layers')
    report['base_markers'] = sorted(captured['findings'])
    report.update(packages(captured))
    files = role_files(added)
    report.update(files=len(files),files_sha256=fingerprint(files))
    original = fingerprint(report)
    drift = check_raw(report,added,approved)
    print('RAW_REVIEW',original,int(not drift),int(sample(added)==HISTORICAL),1)
    conclusion = explain(drift,*witness(layers,report['layers'],drift))
    if drift:
        image_gate_denied = False
        try:
            image_gate.compare(report,approved)
        except Stop as exc:
            image_gate_denied = str(exc)=='layer_12'
        need(image_gate_denied,'raw_changed')
    need(fingerprint(report)==original,'inventory_mutated')
    return dict(conclusion,catalog=image_gate.PIN,inventory=original,
                chain=fingerprint(ids),entries=sum(x['entries'] for x in report['layers']),
                grants=0,role_starts=0)


if __name__=='__main__':
    try:
        need(len(sys.argv)==3,'arguments')
        result = audit(*sys.argv[1:])
        print('LAYER_AUDIT '+json.dumps(result,sort_keys=True,separators=(',',':')))
    except Exception as error:
        print(reason(error))
        sys.exit(1)
