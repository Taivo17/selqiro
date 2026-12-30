"""Private, local residue tests. Never use the Docker service here."""
from contextlib import redirect_stdout
from io import StringIO
import os
from pathlib import Path
import subprocess as sp
import sys
import tempfile
import unittest
from unittest.mock import patch, call

sys.path.append(str(Path(__file__).resolve().parent))
import cleanup_checks as checks
import cleanup_run as scope

IMAGE = 'sha256:' + 'b'*64
LABEL = 'selqiro.offline=' + 'c'*32
CONTROL = 'a'*64


class Cleanup(unittest.TestCase):
    def test_trace_directory_verified_even_on_early_return(self):
        def stop():
            with checks.trace_directory() as folder:
                (folder/'12001').write_bytes(b'data')
                return folder
        with tempfile.TemporaryDirectory(dir='/dev/shm') as root, \
             patch.dict(os.environ,TMPDIR=root), redirect_stdout(StringIO()) as out:
            folder = stop()
            checks.require_absent(folder)
            self.assertEqual(out.getvalue(),checks.CLEAN+'\n')
            with self.assertRaises(RuntimeError), checks.trace_directory() as bad:
                (bad/'12001').touch()
                raise RuntimeError('interrupted')
            checks.require_absent(bad)
            self.assertEqual(out.getvalue(),checks.CLEAN+'\n')

    def test_refuse_link_hidden_file_and_missing_trace(self):
        with tempfile.TemporaryDirectory() as root:
            directory = Path(root)
            trace = directory/'12001'
            for fault in ('missing','extra','link','mode','symlink'):
                if fault not in ('missing','symlink'):
                    trace.touch(mode=0o600)
                    checks.check_trace_files(directory,{12001})
                extra = directory/'.hidden'
                if fault=='extra':
                    extra.touch()
                if fault=='link':
                    with tempfile.TemporaryDirectory() as other:
                        os.link(trace,Path(other)/'copy')
                        with self.assertRaises(RuntimeError):
                            checks.check_trace_files(directory,{12001})
                    trace.unlink()
                    continue
                if fault=='mode':
                    trace.chmod(0o644)
                if fault=='symlink':
                    trace.symlink_to(directory/'missing')
                    with self.assertRaises(RuntimeError):
                        checks.require_absent(trace)
                with self.assertRaises(RuntimeError):
                    checks.check_trace_files(directory,{12001})
                trace.unlink(missing_ok=True)
                extra.unlink(missing_ok=True)

    def test_real_empty_directory_predicate(self):
        # Exercise the actual shell checks against private tmpfs directories.
        with tempfile.TemporaryDirectory(dir='/dev/shm') as root:
            def command(*args):
                script = args[-1].replace('in /tmp /dev/shm','in '+root)
                proc = sp.run(['/bin/sh','-eu','-c',script],capture_output=True)
                return proc.stdout.decode() if not proc.returncode else ''
            with patch.object(checks,'docker',command):
                checks.verify_empty('id')
                for name in ('db-owner','key-owner','server.log','.hidden','\n'):
                    f = Path(root)/name
                    f.touch()
                    with self.assertRaises(RuntimeError):
                        checks.verify_empty('id')
                    f.unlink()

    def test_report_requires_empty_runner_and_all_checks(self):
        for fault in ('none','residue','exception','restart','final'):
            seen = []
            def run(image,env):
                root = Path(env['TMPDIR'])
                seen.append(root)
                if fault=='residue':
                    (root/'.leftover').touch()
                if fault=='exception':
                    raise RuntimeError('fault')
                return b'tested'
            with patch.object(scope,'volume_control'), patch.object(scope,'volumes',return_value=set()), \
                 patch.object(scope,'verify_final',side_effect=[None,None,RuntimeError() if fault=='final' else None]), \
                 patch.object(scope,'discard_owned') as discard, \
                 patch.object(scope,'verify_restart',return_value=fault!='restart'):
                if fault=='none':
                    self.assertEqual(scope.supervised(IMAGE,run),scope.SUMMARY+b'tested')
                    discard.assert_not_called()
                else:
                    with self.assertRaises(RuntimeError):
                        scope.supervised(IMAGE,run)
                    discard.assert_called_once()
                for path in seen:
                    checks.require_absent(path)

    def test_detect_residual_volume_or_container(self):
        for ids,volumes in [([{CONTROL}],set()),([set(),{CONTROL}],set()),
                            ([set(),set()],{CONTROL}),([set(),set()],set())]:
            with patch.object(scope,'tagged',side_effect=ids), patch.object(scope,'volumes',return_value=volumes):
                with self.assertRaises(RuntimeError):
                    scope.verify_final(LABEL,{'old'})

    def test_volume_seen_before_removal_and_no_pruning(self):
        with patch.object(scope,'docker',side_effect=[CONTROL,CONTROL]) as d, \
             patch.object(scope,'tagged',side_effect=[{CONTROL},set()]), \
             patch.object(scope,'volumes',side_effect=[{'old',CONTROL},{'old'}]):
            scope.volume_control(LABEL,{'old'})
            self.assertEqual(d.call_args_list,[call('volume','create','--driver','local','--label',LABEL),
                                              call('volume','rm',CONTROL)])
        with patch.object(scope,'docker',return_value=CONTROL) as d, self.assertRaises(RuntimeError):
            scope.volume_control(LABEL,{CONTROL})
        d.assert_called_once()

    def test_failure_cleanup_never_removes_prior_volume(self):
        with patch.object(scope,'docker') as d, patch.object(scope,'tagged',side_effect=[set(),{CONTROL}]):
            with self.assertRaises(RuntimeError):
                scope.discard_owned(LABEL,{CONTROL})
            d.assert_not_called()
        for bad in ('',LABEL+'x','arbitrary'):
            with self.assertRaises(RuntimeError):
                scope.tagged(bad)


if __name__=='__main__':
    unittest.main()
