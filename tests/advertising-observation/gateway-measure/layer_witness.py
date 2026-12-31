"""Non-authoritative comparison of layer entries and declared removal targets."""
from collections import Counter
import json

from image_layers import fingerprint, need, digest
from layer_origin import marker, LayerIndex, FILE, DIRECTORY, NORMALIZED, parents
from layer_reference import COMMON, DELETIONS, OPAQUE, ORDINARY


def deletion_scope(n,rows,lower,drift):
    ordinary,opaque = [],[]
    headers = Counter()
    # This map is only for tracking the scope of deletions. The real rows,
    # including every link field, remain untouched in the raw comparison.
    scope = rows.copy()
    for path,row in rows.items():
        if not marker(path):
            continue
        need(n==16 and row[0] in (FILE,'00') and row[4]==0 and row[7]==digest(b''),'marker_bytes')
        folder,_,base = path.rpartition('/')
        if base=='.wh..wh..opq':
            need(drift and folder and folder in rows and rows[folder][0]==DIRECTORY
                 and folder not in lower and not any(p.startswith(folder+'/') for p in lower),
                 'hidden_lower')
            opaque.append(fingerprint(path))
        else:
            target = path[:-len(base)]+base[4:]
            need(target in lower and target not in rows,'delete_target')
            ordinary.append(fingerprint(path))
        headers[(row[0],row[1],row[2],row[3],bool(row[5]),len(row[6]))] += 1
        # No link is followed. Only the marker name defines a removal
        # target for this separate in-memory projection. No archive is applied.
        scope[path] = [FILE,0,0,0,0,'',{},digest(b'')]
    if n==16:
        need(len(ordinary)==12 and fingerprint(sorted(ordinary))==DELETIONS,'deletion_set')
        need((len(opaque)==12 and fingerprint(sorted(opaque))==OPAQUE) if drift
             else not opaque,'opaque_set')
        print('MARKER_SCOPE',json.dumps(dict(deletions=len(ordinary),opaque=len(opaque),
            prior_hidden=0,headers=sorted(headers.items())),separators=(',',':')))
    return scope,len(opaque)


def copies(n,rows,lower,drift):
    candidates = set(ORDINARY[n]) if drift else set()
    extra = {p for p in rows if fingerprint(p) in candidates}
    need(len(extra)==len(candidates),'additional_paths')
    common = sorted(fingerprint(p)+fingerprint([p,v]) for p,v in rows.items()
                    if not marker(p) and p not in extra)
    need(fingerprint(common)==COMMON[n],'common_records')
    result = []
    fields = ('kind','uid','gid','mode','size','link','attributes','content')
    for p in sorted(extra):
        row = rows[p]
        need(not marker(p) and p not in NORMALIZED and row[0] in (FILE,DIRECTORY)
             and not row[5] and not any(x in lower and lower[x][1][0]!=DIRECTORY
             for x in parents(p)),'comparison_type')
        prior,old = lower.get(p,(0,None))
        changes = [k for k,a,b in zip(fields,old,row) if a!=b] if old else ['new']
        result.append(dict(layer=n,kind='file' if row[0]==FILE else 'dir',lower=prior,
                           size=row[4],differences=changes,entry=fingerprint(p),
                           binding=fingerprint([p,prior,old,row])))
    return result


def replay(n,lower,reference):
    # Compare observed extra entries to the last visible object at that
    # same path, even if this build did not repeat the record. Never
    # construct a layer from a witness or count an absent path as equal.
    matched = set()
    for path,(prior,row) in lower.items():
        key = fingerprint(path)
        if key not in reference:
            continue
        need(key not in matched and prior<n and path not in NORMALIZED and not marker(path)
             and row[0] in (FILE,DIRECTORY) and not row[5] and
             not any(p in lower and lower[p][1][0]!=DIRECTORY for p in parents(path)),'prior')
        result = dict(layer=n,kind='file' if row[0]==FILE else 'dir',lower=prior,
                      size=row[4],entry=key,record=fingerprint([path,row]))
        result['identical'] = result['record']==reference[key]
        print('REPLAY_ROW',json.dumps(result,sort_keys=True,separators=(',',':')))
        if result['identical']:
            matched.add(key)
    need(matched==reference.keys(),'prior_missing_or_changed')
    return len(matched)


def witness(layers,commitments,drift):
    need(len(layers)==len(commitments)==20,'witness_length')
    index,entries,scopes,visible = LayerIndex(),[],{},{}
    for n,rows in enumerate(layers,1):
        need(fingerprint(rows)==commitments[n-1]['sha256'],'witness_binding')
        if n in COMMON:
            current = copies(n,rows,index.visible,drift)
            entries.extend(current)
            for x in current:
                print('ORIGIN_ROW',json.dumps(x,sort_keys=True,separators=(',',':')))
            scope,opaque = deletion_scope(n,rows,index.visible,drift)
            need(replay(n,index.visible,ORDINARY[n])==len(ORDINARY[n]),'replay')
            matches = index.observe(n,scope)
            need(all(x['differences'] or x['entry'] in {fingerprint(k) for k in matches}
                     for x in current),'invisible_copy')
            scopes[n] = opaque
            visible[n] = fingerprint({k:v for k,(_,v) in index.visible.items()})
        else:
            index.observe(n,rows)
    return entries,scopes,visible
