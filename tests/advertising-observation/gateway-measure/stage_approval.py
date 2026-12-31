"""Stage only the approved, local PostgreSQL test dependencies in the build tree."""
import hashlib
import io
from pathlib import Path
import subprocess
import sys
import tarfile

sys.path.append(str(Path(__file__).resolve().parent))
import stage_review


BASE = '58c8ca412f1577c7345b7296f3df9b983dc8a214'
BRIDGE = 'tests/advertising-observation/sql/fixture.mjs'
BUDGET = 'tests/advertising-observation/gateway/redirectBudget.mjs'
SQL = {
    'drafts': '00_schema 01_context 02_draft 03_media 04_cleanup',
    'review': '00_schema 01_context 02_owner 03_admin_read 04_decision',
    'review-ai': '00_schema 01_validation 02_context 03_wrappers 04_claim 05_finish_read',
    'mobile-image': '00_schema 01_drafts 02_media 03_review 04_ai_validation',
    'link-safety': '00_schema 01_helpers 02_claim 03_finish_read',
    'review-decision': 'changes', 'banner': 'changes', 'review-hardening': 'changes',
    'lookup-budget': 'changes', 'observation': 'candidate',
}
FILES = (
    *stage_review.FILES,
    *(f'tests/advertising-{name}/sql/fixture.mjs' for name in
      ('server', 'review', 'review-decision', 'review-ai', 'mobile-image',
       'link-safety', 'review-hardening', 'observation')),
    'tests/advertising-server/sql/auth-role.sql',
    'tests/advertising-server/sql/native-runtime.mjs',
    'tests/advertising-observation/gateway/destinationHold.sql',
    BUDGET,
    'supabase/releases/profile-location-v1/changes.sql',
    'supabase/releases/discovery-location-v1/00_core.sql',
    'supabase/releases/discovery-location-v1/01_centers.sql',
    *(f'supabase/releases/advertising-{name}-v1/{part}.sql'
      for name, parts in SQL.items() for part in parts.split()),
)


def checked(data, digest):
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit('unexpected approval fixture source')
    return data.decode('utf-8')


def dependencies(root):
    archive = subprocess.check_output(['git', 'archive', '--format=tar', BASE, '--', *FILES])
    root.mkdir()
    pending = set(FILES)
    with tarfile.open(fileobj=io.BytesIO(archive), mode='r:') as tar:
        for entry in tar:
            if entry.isdir():
                continue
            if not entry.isfile() or entry.name not in pending:
                raise SystemExit('unexpected approval fixture entry')
            pending.remove(entry.name)
            data = tar.extractfile(entry).read()
            dest = root / entry.name
            if entry.name == BRIDGE:
                text = checked(data, '2e3eba79b943743cab1ec11df4843ab62b046a74a9ccd888ea45d38ec807f363')
                if text.count('async function installTestBridge(db) {') != 1:
                    raise SystemExit('missing observation bridge')
                data += b'\nexport {installTestBridge};\n'
            if entry.name == BUDGET:
                text = checked(data, 'f19977bb1fab5765419d430b1a71d216435be7f8ae1db7e2fc71586037ce3013')
                start, end = 'const setup = `', '`;\n\nconst validId ='
                if text.count(start) != 1 or text.count(end) != 1:
                    raise SystemExit('ambiguous redirect DDL')
                ddl = text.split(start)[1].split(end)[0]
                if ddl.count('${targetHash}') != 2 or '`' in ddl or '\\' in ddl:
                    raise SystemExit('unexpected redirect DDL')
                target = hashlib.sha256(b'https://shop.example.com/final').hexdigest()
                data = ddl.replace('${targetHash}', target).encode('utf-8')
                dest = root / 'redirect-table.sql'
            dest.parent.mkdir(parents=True, exist_ok=True)
            with dest.open('xb') as f:
                f.write(data)
    if pending:
        raise SystemExit('incomplete approval fixture')


def instrument(owner):
    text = checked(owner.read_bytes(), '9b4289095d8eb4ddd3199b429dadb360d023f4b040c8da3c24022942ccf2da76')
    # Reuse the already verified db-check socket. Do not emit a receipt
    # until both the connection close and the owner's arrival audit succeed.
    edits = [
        ('log_line_prefix=fixture-",', """log_line_prefix=fixture-"+(await import('/opt/approval/private_log.mjs')).pgPrivacy,"""),
        ('    assert.equal(arrivals(),8);', """    const [count,recovery]=process.argv.slice(3);
    assert.ok(process.argv.length===5 && ['0','1'].includes(recovery));
    assert.ok(['2','3','6','8','12','14'].includes(count));
    assert.equal(arrivals(),Number(count));
    const {scanLog}=await import('/opt/approval/private_log.mjs');
    assert.equal(scanLog(db,Number(count),recovery==='1'),true);
    receipt='LOG_DB_CLEAN';"""),
        ('async function database() {', """let stage='owner', receipt='OK';
async function database(index,action=process.argv[4]) {"""),
        ("  assert.equal(op,'db-check');", """  if(op==='db-restart') {
    assert.equal(process.argv.length,3);
    await (await import('/opt/approval/restart_owner.mjs')).restartFixture(
      {ctl,data,db,socket,arrivals,file});
    return;
  }
  assert.equal(op,'db-check');"""),
        ('const expected=Number(process.argv[3]);', 'const expected=index??Number(process.argv[3]);'),
        ('assert.equal(arrivals(),expected+1);',
         "assert.equal(arrivals(),expected+1+(['prepare_pair','arm_pair'].includes(action)?2:0));"),
        ('  else await database();', r"""  else {
    await database();
    const paired=receipt==='AUTH PAIRED';
    if(receipt==='AUTH ARMED'||paired) {
      assert.deepEqual(process.argv.slice(2),paired?['db-check','4','arm_pair']:['db-check','2','arm']);
      const action=await (await import('/opt/approval/pending.mjs')).awaitDecision(paired);
      await database(paired?9:5,action);
      assert.equal(receipt,action==='deny'?'AUTH HELD':'AUTH CURRENT');
      process.stdin.destroy();
    }
  }"""),
        ("    assert.deepEqual(rows,[{ok:true}]);", """    assert.deepEqual(rows,[{ok:true}]);
    if(process.argv.length!==4) {
      assert.equal(process.argv.length,5);
      stage='approval';
      receipt=await (await import('/opt/approval/approval.mjs')).runApproval(client,action);
      stage='receipt';
      assert.ok(['AUTH CURRENT','AUTH STALE','AUTH HELD','AUTH PENDING','AUTH ARMED',
        'AUTH PREPARED','AUTH RESTRICTED','AUTH READ_APPROVED','AUTH READ_PENDING',
        'AUTH AUDIT_APPROVED','AUTH AUDIT_PENDING',
        'AUTH FINAL','AUTH DISTINCT','AUTH DISTINCT_PENDING','AUTH DISTINCT_HELD',
        'AUTH UNIQUE','AUTH PAIRED','AUTH REMOVED','AUTH REVOKED',
        'RECHECK EARLY','RECHECK PAIRED_RUNNING','RECHECK FINISHED','RECHECK AWAITING_PRIVATE','RECHECK THREAT',
        'RECHECK FAILED','RECHECK CONFIRMED','RECHECK UNPROVEN'].includes(receipt));
      if(['prepare','prepare_review','prepare_pair','prepare_final','prepare_distinct','prepare_admin','recover'].includes(action)) receipt+=' PROBED';
      stage='close';
    }"""),
        (r"  process.stdout.write('OK\n');", r"  process.stdout.write(receipt+'\n');"),
        ("} catch { process.exit(61); }", r"""} catch(error) {
  if(op==='db-restart') {
    const line=String(error?.stack??'').match(/\/opt\/approval\/restart_owner\.mjs:(\d{1,5}):\d+/)?.[1]??'0';
    process.stderr.write('RESTART_STOP line='+line+'\n',()=>process.exit(61));
  } else if(op==='db-check' && process.argv.length>4) {
    const sqlstate=typeof error?.code==='string' && /^[A-Z0-9]{5}$/.test(error.code)?error.code:'none';
    const line=String(error?.stack??'').match(/\/opt\/approval\/(?:approval|admin_access|admin_decision|pending|permit_pair|permit_withdrawal|review_check|second_ad|distinct_ad|shared_url|private_log)\.mjs:(\d{1,5}):\d+/)?.[1]??'0';
    process.stderr.write('AUTH_STOP stage='+stage+' sqlstate='+sqlstate+' line='+line+'\n',
      ()=>process.exit(61));
  } else process.exit(61);
}"""),
    ]
    for before, after in edits:
        if text.count(before) != 1:
            raise SystemExit('ambiguous database owner anchor')
        text = text.replace(before, after)
    owner.write_text(text, encoding='utf-8')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('expected one temporary build directory')
    build = Path(sys.argv[1]).resolve(strict=True)
    if build.name != 'build' or build.is_relative_to(Path.cwd().resolve()):
        raise SystemExit('expected a separate temporary build tree')
    dependencies(build / 'approval')
    stage_review.assemble(build / 'approval')
    instrument(build / 'gateway-startup/owner.mjs')
