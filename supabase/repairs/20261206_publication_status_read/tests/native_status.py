"""Run focused real PostgreSQL status/receipt and two-session lock tests.

A new private Unix-socket cluster is created and stopped in finally. There is
no TCP listener, credential access, production connection or provider action.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

from fixture import build_fixture, catalog_sql

HERE = Path(__file__).resolve().parent

def sha(value):
    return hashlib.sha256(value if isinstance(value, bytes) else value.encode()).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--postgres-bin', required=True, type=Path)
    parser.add_argument('--node', required=True, type=Path)
    parser.add_argument('--pg-module', required=True, type=Path)
    parser.add_argument('--source-root', required=True, type=Path)
    parser.add_argument('--output-dir', required=True, type=Path)
    args = parser.parse_args()
    if os.geteuid() == 0:
        raise SystemExit('Run the disposable fixture as an unprivileged user.')
    args.output_dir.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix='status-native-', dir=args.output_dir)).resolve()
    socket = Path(tempfile.mkdtemp(prefix='selqiro-status-', dir='/tmp'))
    os.chmod(socket, 0o700)
    data = run/'data'
    commands = []
    started = False
    def command(label, argv, timeout=30):
        result = subprocess.run([str(x) for x in argv], capture_output=True, timeout=timeout)
        (run/(label+'.stdout')).write_bytes(result.stdout)
        (run/(label+'.stderr')).write_bytes(result.stderr)
        commands.append({'label':label, 'exit_code':result.returncode,
            'stdout_sha256':sha(result.stdout), 'stderr_sha256':sha(result.stderr)})
        if result.returncode:
            raise RuntimeError(label+': '+result.stderr.decode(errors='replace')[-4000:])
        return result
    fixture, provenance, definitions = build_fixture(args.source_root)
    (run/'fixture.sql').write_text(fixture)
    receipt = (HERE.parent/'01_receipt.sql').read_text()
    actor = (HERE.parent/'02_status_actor.sql').read_text()
    config = {'socket':str(socket), 'port':5432, 'pg_module':str(args.pg_module.resolve()),
        'output_dir':str(args.output_dir.resolve()), 'run_dir':str(run),
        'fixture_sql':str(run/'fixture.sql'), 'catalog_sql':catalog_sql(),
        'receipt_before':definitions['listing_publication_private.final_receipt']['definition'],
        'journey_before':definitions['public.get_my_listing_publication_journey_v2']['definition'],
        'receipt_after':receipt, 'actor_after':actor,
        'receipt_scoped_only':receipt.replace('SET join_collapse_limit=1 AS $f$', 'AS $f$'),
        'retained_functions':provenance,
        'module_sha256':{'01_receipt.sql':sha(receipt), '02_status_actor.sql':sha(actor)}}
    (run/'config.json').write_text(json.dumps(config))
    try:
        command('initdb',[args.postgres_bin/'initdb','-D',data,'-U','postgres','--encoding=UTF8','--locale=C','--auth-local=trust','--auth-host=reject'])
        command('start',[args.postgres_bin/'pg_ctl','-D',data,'-l',run/'postgres.log','-o',
            "-c listen_addresses='' -k "+str(socket)+' -p 5432','-w','start'])
        started = True
        result = command('suite',[args.node,HERE/'native_runner.cjs',run/'config.json'],timeout=150)
        print(result.stdout.decode())
    finally:
        if started:
            command('stop',[args.postgres_bin/'pg_ctl','-D',data,'-m','fast','-w','stop'])
        (args.output_dir/'native-processes.json').write_text(json.dumps({
            'commands':commands,'run_directory':str(run),'private_unix_socket':str(socket),
            'tcp_listener':False,'cluster_stopped':started and commands[-1]['label']=='stop',
            'production_access':False,'credential_reads':0,'external_network_requests':0},indent=2)+'\n')
        socket.rmdir()

if __name__ == '__main__':
    main()
