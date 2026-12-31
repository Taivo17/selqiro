"""A3. Inventory the synthetic namespace without making a network request."""
import json
import os
from pathlib import Path
import re
import secrets

from cleanup_run import tagged
from driver import Trial
from image_gate import TICKET, ticket
from measurement_evidence import require


def inventory_only(image):
    label = 'selqiro.offline='+secrets.token_hex(16)
    os.environ.update(SELQIRO_TRIAL_LABEL=label, SELQIRO_CHECKED_IMAGE=ticket(image))
    trial = Trial(Path('.'),'routes')
    try:
        trial.prepare_network(image)
        require(not trial.grants and not hasattr(trial,'roles'),'scope')
        require(trial.owner('ls','/sys/class/net')=='lo','unexpected interface')
        data = {}
        for family in ('4','6'):
            for table,command in [('routes','route show table all'),('rules','rule show'),
                                  ('addresses','address show')]:
                rows = json.loads(trial.owner('ip','-j','-'+family,*command.split()))
                if table=='addresses':
                    rows=[(row['ifname'],row['addr_info']) for row in rows]
                data['v'+family+'_'+table]=rows
        data['settings'] = trial.owner('/bin/bash','-ec',"""
            for key in ipv4/ip_forward ipv6/conf/{all,lo}/{forwarding,disable_ipv6}; do
                cat /proc/sys/net/$key
            done
            for name in nft iptables-save ip6tables-save python3; do
                if command -v "$name" >/dev/null; then echo "$name"; fi
            done
            for file in ip_tables_names ip6_tables_names; do
                if [ -e "/proc/net/$file" ]; then echo "$file"; fi
            done""").splitlines()
        # Only known, local fixture constants can enter this one-time receipt.
        out = json.dumps(data,sort_keys=True,separators=(',',':'))
        require(len(out)<5000 and re.fullmatch(r'[A-Za-z0-9._:/, +{}\[\]"-]+',out),'format')
        require(set(re.findall(r'\d+\.\d+\.\d+\.\d+',out)) <=
                {'127.0.0.0','127.0.0.1','127.255.255.255','169.254.77.77'},'addresses')
    finally:
        trial.remove()
    require(not tagged(label) and not tagged(label,True),'cleanup')
    return ('A3_INVENTORY grants=0 roles=0 fixtures=0 clean=1 '+out+'\n').encode()
