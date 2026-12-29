// Disposable PG17 cluster only. The postmaster restarts inside the same
// networkless container. Neither a database connection nor a fresh initdb
// is allowed here. The next owner's SQL check verifies the recovered rows.
import assert from 'node:assert/strict';
import {pgPrivacy} from './private_log.mjs';
import {existsSync, readFileSync} from 'node:fs';

export async function restartFixture({ctl, data, db, socket, arrivals, file}) {
  assert.equal(process.getuid(), 1000);
  assert.equal(process.getgid(), 1000);
  assert.equal(db, '/tmp/db-owner');
  assert.equal(data, db+'/data');
  assert.equal(socket, db+'/.s.PGSQL.5432');
  const pidfile = data+'/postmaster.pid';
  const log = db+'/server.log';

  function instance() {
    file(db, 0o700, 'isDirectory');
    const dir = file(data, 0o700, 'isDirectory');
    file(socket, 0o700, 'isSocket');
    file(pidfile, 0o600);
    const [pid, path, , port, sockets] = readFileSync(pidfile, 'utf8').split('\n');
    assert.match(pid, /^[1-9][0-9]*$/);
    assert.deepEqual([path, port, sockets], [data, '5432', db]);
    assert.equal(arrivals(), 6);
    return {pid, dev:dir.dev, ino:dir.ino};
  }

  const before = instance();
  const beforeLog = file(log, 0o600);
  const offset = beforeLog.size;
  assert.ok(offset > 0 && offset <= 1024*1024);
  const prefix = readFileSync(log).subarray(0,offset);
  assert.equal(prefix.length,offset);
  ctl('pg_ctl', '-D', data, '-m', 'immediate', '-w', 'stop');
  assert.ok(!existsSync(pidfile));
  ctl('pg_ctl', '-D', data, '-l', log, '-o',
      "-h '' -p 5432 -k "+db+" -c unix_socket_permissions=0700 -c log_connections=on -c log_line_prefix=fixture-"+pgPrivacy,
      '-w', 'start');
  const after = instance();
  assert.notEqual(after.pid, before.pid);
  assert.equal(after.dev, before.dev);
  assert.equal(after.ino, before.ino);

  // Only inspect new server messages, never print the log or its contents.
  const afterLog = file(log, 0o600);
  assert.ok(beforeLog.dev===afterLog.dev && beforeLog.ino===afterLog.ino && afterLog.size<=1024*1024);
  const full = readFileSync(log);
  assert.ok(full.subarray(0,offset).equals(prefix));
  const messages = full.subarray(offset).toString('utf8').split('\n');
  const expected = [
    /^fixture-LOG:\s+received immediate shutdown request$/,
    /^fixture-LOG:\s+database system was not properly shut down; automatic recovery in progress$/,
    /^fixture-LOG:\s+redo starts at /,
    /^fixture-LOG:\s+redo done at /,
    /^fixture-LOG:\s+database system is ready to accept connections$/,
  ];
  let step = 0;
  for (const message of messages) {
    const index = expected.findIndex(pattern => pattern.test(message));
    if (index >= 0) assert.equal(index, step++);
    assert.ok(!/^fixture-LOG:\s+listening on IPv[46] /.test(message));
  }
  assert.equal(step, expected.length);
}
