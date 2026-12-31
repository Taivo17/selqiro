"""Grantless audit of one build. The pinned admission policy is never updated."""
from collections import Counter
import json
from pathlib import Path
import sys

sys.path.append(str(Path(__file__).resolve().parent))
import image_gate
from image_inventory import packages, role_files, reason
from image_layers import Stop, collect, fingerprint, need
from layer_origin import DIRECTORY, FILE, parents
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


def extra_entries(layer, matches, expected):
    # Propose only lower-identical ordinary leaves and their redundant
    # directories. Never remove the parent of an unexplained entry.
    required = set(layer)-matches.keys()
    ancestors = {p for k in required for p in parents(k)}
    extra = matches.keys()-ancestors
    kept = {p:v for p,v in layer.items() if p not in extra}
    result = summary(kept)
    return extra,result,result==expected


def details(i,rows,extra,matches):
    files = sum(rows[p][0]==FILE for p in extra)
    dirs = sum(rows[p][0]==DIRECTORY for p in extra)
    need(files+dirs==len(extra) and all(0<matches[p]<i for p in extra),'scope')
    return dict(layer=i,files=files,dirs=dirs,bytes=sum(rows[p][4] for p in extra),
                lower=sorted(Counter(matches[p] for p in extra).items()),
                distinct_groups=sorted(Counter(p.split('/')[0] for p in extra).items()),
                evidence=fingerprint([[p,rows[p],matches[p]] for p in sorted(extra)]))


def examine(report,added,matches,approved):
    need(len(added)==12 and len(report['layers'])==20,'length')
    need([summary(v) for v in added]==report['layers'][8:],'unbound')
    if report==approved:
        image_gate.compare(report,approved)
        return dict(state='clean',extra=0,raw='exact',layers=[])
    # Confirm the complete, untouched inventory fails the ordinary check.
    try:
        image_gate.compare(report,approved)
    except Stop as exc:
        need(str(exc)=='layer_12','different_drift')
    else:
        raise Stop('unexpected_acceptance')
    changes = {i:x['entries']-y['entries'] for i,(x,y) in
               enumerate(zip(report['layers'],approved['layers']),1) if x!=y}
    need(changes==DELTA,'different_pattern')
    need(sample(added)==HISTORICAL,'different_sample')
    reduced = dict(report,layers=report['layers'].copy())
    layers = []
    unique = set()
    for i,delta in DELTA.items():
        rows = added[i-9]
        need(Counter(k.split('/')[0] for k in rows)==COUNTS[i],'different_groups')
        extra,kept,restored = extra_entries(rows,matches[i],approved['layers'][i-1])
        print('LAYER_CHECK',i,len(rows),delta,len(matches[i]),len(extra),int(restored))
        if not restored:
            # Hashes only, for comparing build records. No file names or data.
            for path in sorted(extra):
                print('LAYER_CANDIDATE',i,matches[i][path],rows[path][0],
                      fingerprint(path)[:16],fingerprint(rows[path])[:16])
        item = details(i,rows,extra,matches[i])
        unique.update(extra)
        layers.append(dict(item,raw=report['layers'][i-1],kept=kept))
        reduced['layers'][i-1] = kept
    # A diagnostic reconstruction is useful only if all 20 layer commitments,
    # package sets, configuration, history, file counts and findings agree.
    image_gate.compare(reduced,approved)
    need(report!=approved and sum(x['files']+x['dirs'] for x in layers)==26,'not_denied')
    return dict(state='repeated',extra=26,raw='denied',layers=layers,
                distinct_paths=len(unique),historical_sample=HISTORICAL)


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
    # Even if the lower-layer reader cannot interpret a marker, the
    # commitments allow two fresh builds to be compared independently.
    if report!=approved:
        try:
            image_gate.compare(report,approved)
        except Stop as exc:
            need(str(exc)=='layer_12','first_difference')
        else:
            raise Stop('unexpected_acceptance')
        need(sample(added)==HISTORICAL and all(
            Counter(k.split('/')[0] for k in added[i-9])==COUNTS[i]
            for i in DELTA),'sample')
    print('RAW_REVIEW',original,int(report==approved),int(sample(added)==HISTORICAL),
          int(all(report[k]==approved[k] for k in approved if k!='layers')))
    matches = witness(layers,report['layers'])
    conclusion = examine(report,added,matches,approved)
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
