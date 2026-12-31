"""Read-only, layer-ordered comparison of ordinary entries. No authority to run an image."""
from image_layers import digest, need

DIRECTORY, FILE = '35', '30'
NORMALIZED = {'etc/shadow', 'etc/shadow-'}  # Their day field is normalized by the inventory.


def parents(key):
    while '/' in key:
        key = key.rsplit('/',1)[0]
        yield key


def marker(key):
    return key.rsplit('/',1)[-1].startswith('.wh.')


class LayerIndex:
    def __init__(self):
        self.depth = 0
        self.visible = {}

    def observe(self, number, rows):
        need(number==self.depth+1, 'layer_order')
        removed, opaque, leaves = set(),set(),set()
        for key,row in rows.items():
            # A tar archive may describe its own root. It remains in the
            # raw commitment, but can never count as a duplicate path.
            if key=='.':
                need(row[0]==DIRECTORY and not row[5], 'root_type')
                continue
            parts = key.split('/')
            need(not any(p in ('','.','..') for p in parts)
                 and not any(p.startswith('.wh.') for p in parts[:-1]),'ambiguous_path')
            if marker(key):
                scope,_,name = key.rpartition('/')
                # Both POSIX regular-file encodings must contain exactly zero bytes.
                need(row[0] in (FILE,'00') and row[4]==0 and not row[5]
                     and row[7]==digest(b''),'whiteout')
                if name=='.wh..wh..opq':
                    opaque.add(scope)
                else:
                    target = name[4:]
                    need(target not in ('','.','..') and not target.startswith('.wh.'),'whiteout_name')
                    removed.add(scope+'/'+target if scope else target)
            elif row[0]!=DIRECTORY:
                leaves.add(key)

        # Whiteouts only hide LOWER entries. Apply them regardless of tar order.
        lower = self.visible
        if '' in opaque:
            lower.clear()
        elif removed or opaque or leaves:
            buried = removed | opaque | leaves
            for key in list(lower):
                if key in removed or any(parent in buried for parent in parents(key)):
                    del lower[key]

        matches,store = {},{}
        for key,row in rows.items():
            if key=='.' or marker(key) or any(p in leaves or (p not in rows and p in lower
                                  and lower[p][1][0]!=DIRECTORY) for p in parents(key)):
                continue
            store[key] = (number,row)
            if key in NORMALIZED or row[0] not in (FILE,DIRECTORY) or row[5]:
                continue
            if key not in lower or lower[key][1]!=row:
                continue
            # A link or file at an ancestor is not a directory traversal proof.
            if any(p in leaves or (p in lower and lower[p][1][0]!=DIRECTORY) for p in parents(key)):
                continue
            matches[key] = lower[key][0]
        lower.update(store)
        self.depth = number
        return matches
