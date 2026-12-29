"""Assemble the existing direct recheck fixture inside the private build tree."""
import hashlib
import re
from pathlib import Path


GATEWAY = Path('tests/advertising-observation/gateway')
# Same order as redirectBudget.mjs through the direct recheck. The status
# function also consults fixture_renewal. The caller stages destinationHold.
ORDER = ('accountBudget', 'lookupWindow', 'destinationHold', 'redirectRecovery',
         'statusLimits', 'redirectStatus', 'redirectCase', 'reviewHold',
         'independentCheck', 'redirectRenewal')
FILES = tuple(str(GATEWAY / (name + '.sql')) for name in ORDER if name != 'destinationHold')
ACCOUNT_SHA256 = '8672e9da2c9d9fbb4c6784eef4169491a1b63cba0af2fe041a9fd1a44135dcf3'

# The shared fixture also supports TCP and dynamically named directories.
# This staged copy accepts only the owner's Unix socket and fixed cluster.
OWNER_GUARD = """DO $guard$
BEGIN
 IF (inet_server_addr() IS NULL AND inet_client_addr() IS NULL
     AND session_user='fixture' AND current_database()='postgres'
     AND current_setting('listen_addresses')=''
     AND current_setting('port')='5432'
     AND current_setting('unix_socket_permissions')='0700'
     AND current_setting('unix_socket_directories')='/tmp/db-owner'
     AND current_setting('data_directory')='/tmp/db-owner/data'
     AND current_setting('transaction_isolation')='read committed') IS NOT TRUE
 THEN RAISE EXCEPTION 'disposable_fixture_required'; END IF;
END;
$guard$;
"""


def assemble(root):
    base = root / GATEWAY
    data = (base / 'accountBudget.sql').read_bytes()
    if hashlib.sha256(data).hexdigest() != ACCOUNT_SHA256:
        raise SystemExit('unexpected account budget guard')
    prefix, end, account = data.decode('utf-8').partition('\n$guard$;\n')
    if not end or prefix.count('DO $guard$') != 1 or not account.lstrip().startswith('LOCK TABLE '):
        raise SystemExit('unexpected account budget boundary')
    parts = [OWNER_GUARD, (root / 'redirect-table.sql').read_text('utf-8'), account]
    parts.extend((base / (name + '.sql')).read_text('utf-8') for name in ORDER[1:])
    sql = '\n'.join(parts)
    # Pinned redirectRecovery.mjs routeSchema values. Only these two
    # synthetic routes are available. No caller-supplied URL is accepted.
    for token, url, count in (
        ('__SOURCE__', b'https://shop.example.com/offer', 3),
        ('__TARGET__', b'https://shop.example.com/final', 5),
        ('__OTHER_SOURCE__', b'https://store.example.com/offer', 1),
        ('__OTHER_TARGET__', b'https://store.example.com/final', 2),
    ):
        if sql.count(token) != count:
            raise SystemExit('unexpected recovery route template')
        sql = sql.replace(token, hashlib.sha256(url).hexdigest())
    if sql.count('__TRACE_MS__') != 3:
        raise SystemExit('unexpected recovery trace template')
    sql = sql.replace('__TRACE_MS__', str(10 * 60 * 1000))
    if re.search(r'__[A-Z_]+__', sql):
        raise SystemExit('unresolved recovery template')
    with (root / 'review-schema.sql').open('x', encoding='utf-8') as output:
        output.write(sql)
