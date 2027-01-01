"""Generate the three reviewed SQL templates. Default mode verifies only."""
import argparse
import hashlib
from pathlib import Path

SOURCE = Path(__file__).resolve().parent
DESTINATION = SOURCE.parent


def function_pins(checks, body):
    for name in ['rpc', 'sweep', 'change', 'visible', 'page']:
        delimiter = f'${name}$'
        marker = f'@{name}@'
        if body.count(delimiter) != 2 or checks.count(marker) != 1:
            raise ValueError(f'Unexpected function or pin layout for {name}')
        function = body.split(delimiter)[1]
        checks = checks.replace(marker, hashlib.sha256(function.encode('utf-8')).hexdigest())
    return checks


def render():
    body = (SOURCE / 'body.sql').read_text(encoding='utf-8')
    checks = function_pins((SOURCE / 'checks.sql').read_text(encoding='utf-8'), body)
    if checks.count('installation AS') != 1:
        raise ValueError('Missing installation verification')
    preconditions = checks.split('installation AS')[0].rstrip().rstrip(',')
    for stage in ['preflight', 'verify']:
        expression = 'result' if stage == 'preflight' else "CASE WHEN result='applied' THEN result ELSE 'stop' END"
        yield stage, (
            '-- Read-only. Same checks as release.sql. Do not retry a write on an ambiguous response.\n'
            + checks
            + f"SELECT '{stage}'::text AS stage,'__RUN_NONCE__'::text AS run_nonce,"
            + f"{expression} AS result,cleanup FROM installation;\n"
        )
    yield 'release', f"""-- One additive transaction. Run preflight.sql first and verify.sql independently after commit.
BEGIN;
SET LOCAL search_path=pg_catalog;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='25s';
DO $before$
DECLARE state text;
BEGIN
{preconditions}
 SELECT CASE WHEN src.ok AND os.ns IS NULL AND os.signatures=0 AND os.trigger_oid IS NULL
   AND s.mode IN ('on_access','empty') THEN 'ready' ELSE 'stop' END
 INTO state FROM source_ok src CROSS JOIN schedule s CROSS JOIN objects os;
 IF state IS DISTINCT FROM 'ready' THEN RAISE EXCEPTION 'SAVED_BASELINE_UNRECOGNIZED'; END IF;
END;
$before$;

{body}
-- No extension installation. Only use an existing, verified pg_cron scheduler.
DO $schedule$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_extension WHERE extname='pg_cron') THEN
  PERFORM cron.schedule('selqiro_saved_listings_expiry_v1','*/10 * * * *','SELECT saved_listings_private.sweep(2000)');
 END IF;
END;
$schedule$;
DO $after$
DECLARE state text;
BEGIN
{checks} SELECT result INTO state FROM installation;
 IF state IS DISTINCT FROM 'applied' THEN RAISE EXCEPTION 'SAVED_INSTALL_VERIFY_FAILED'; END IF;
END;
$after$;
NOTIFY pgrst,'reload schema';
COMMIT;
SELECT 'release'::text AS stage,'__RUN_NONCE__'::text AS run_nonce,'applied'::text AS result,
 CASE WHEN EXISTS(SELECT 1 FROM pg_catalog.pg_extension WHERE extname='pg_cron') THEN 'pg_cron' ELSE 'on_access' END AS cleanup;
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='Verify generated SQL without writing')
    mode.add_argument('--write', action='store_true', help='Rebuild all three local SQL templates')
    args = parser.parse_args()
    outputs = list(render())
    for name, sql in outputs:
        path = DESTINATION / f'{name}.sql'
        if path.is_symlink() or sql.count('__RUN_NONCE__') != 1:
            raise ValueError(f'Unrecognized file or nonce layout for {name}')
        encoded = sql.encode('utf-8')
        if args.write:
            path.write_bytes(encoded)
        if path.read_bytes() != encoded:
            raise SystemExit(f'SQL mismatch in {path.name}')
        print(f'{path.name} {hashlib.sha256(encoded).hexdigest()}')


if __name__ == '__main__':
    main()
