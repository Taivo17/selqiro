"""A2 admission must precede both Docker startup and broker authorization."""
import contextlib
import copy
import io
import os
from pathlib import Path
import sys
import tarfile
import tempfile
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import image_gate as gate
import image_layers as layers
import log_guard
import launch_binding


IMAGE = 'sha256:'+'1'*64


def archive(rows):
    data = io.BytesIO()
    with tarfile.open(fileobj=data,mode='w') as stream:
        for name,value,mode in rows:
            info = tarfile.TarInfo(name)
            info.size,info.mode = len(value),mode
            stream.addfile(info,io.BytesIO(value))
    return data.getvalue()


def scan(blob, expected=None):
    capture = {'index':9,'findings':[]}
    return layers.read_layer(io.BytesIO(blob),expected or 'sha256:'+layers.digest(blob),capture)


class ImageChecks(unittest.TestCase):
    def test_pinned_inventory(self):
        actual = gate.policy()
        self.assertEqual(len(actual['layers']),20)
        self.assertEqual(len(actual['base']),8)
        self.assertEqual(len(actual['npm']),15)
        self.assertEqual(actual['deb_count'],466)
        self.assertEqual(sum(r['entries'] for r in actual['layers']),39086)
        gate.compare(actual,gate.policy())
        with patch.object(gate,'CATALOG') as file:
            file.read_bytes.return_value = b'{}'
            with self.assertRaises(gate.Stop):
                gate.policy()

    def test_bad_inventory_cannot_start_even_a_control(self):
        expected = gate.policy()
        fields = ['config','history','base','parent','layers','base_markers','base_rights',
                  'files_sha256','deb_sha256','npm','context','extra']
        for field in fields:
            bad = copy.deepcopy(expected)
            bad[field] = [] if field!='layers' else bad[field][::-1]
            with self.subTest(field=field), patch.object(gate,'inventory',return_value=(bad,[],[])), \
                    patch.object(log_guard,'supervised') as start, \
                    patch.object(sys,'argv',['log_guard','--measure']), \
                    patch.object(launch_binding,'fresh',return_value=(launch_binding.Proof( \
                        'sha256:'+'2'*64,IMAGE,'3'*64),IMAGE)), \
                    contextlib.redirect_stdout(io.StringIO()) as out, self.assertRaises(gate.Stop):
                log_guard.main()
            start.assert_not_called()
            self.assertIn('grants=0',out.getvalue())

    def test_each_layer_and_exact_base_findings(self):
        expected = gate.policy()
        for field in ('layers','base_markers'):
            for index in range(len(expected[field])):
                bad = copy.deepcopy(expected)
                bad[field][index] = None
                with self.subTest(field=field,i=index), self.assertRaises(gate.Stop):
                    gate.compare(bad,expected)

    def test_changed_files_even_if_a_later_layer_replaces_them(self):
        before = ('opt/meter',b'one',0o755)
        after = ('opt/meter',b'two',0o555)
        def report(first):
            return {'layers':[{'entries':len(items),'sha256':layers.fingerprint(items)}
                              for items in (scan(archive(first)),scan(archive([after])))]}
        for first in ([],[('opt/meter',b'bad',0o755)],[(*before[:2],0o555)],
                      [before,('opt/extra',b'',0o400)]):
            with self.assertRaisesRegex(gate.Stop,'layer_1'):
                gate.compare(report(first),report([before]))

    def test_layer_bytes_and_invalid_archive(self):
        row = ('opt/meter',b'ok',0o555)
        with self.assertRaisesRegex(gate.Stop,'diff_id'):
            scan(archive([row]),IMAGE)
        for items in ([row,row],[('../other',b'',0o400)],[('new',b'',0o4755)],[('bad',b'',0o666)]):
            with self.assertRaises(gate.Stop):
                scan(archive(items))

    def test_package_scratch_directory_must_not_enter_the_image(self):
        data = io.BytesIO()
        with tarfile.open(fileobj=data,mode='w') as stream:
            info = tarfile.TarInfo('tmp')
            info.type,info.mode = tarfile.DIRTYPE,0o1777
            stream.addfile(info)
        with self.assertRaisesRegex(gate.Stop,'writable_tmp_1777'):
            scan(data.getvalue())

    def test_context_is_required_before_inventory(self):
        with patch.object(gate,'inventory') as inspect:
            with self.assertRaises(gate.Stop):
                gate.verify(IMAGE,'')
            inspect.assert_not_called()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/'source').write_bytes(b'data')
            before = layers.context_digest(root)
            (root/'source').write_bytes(b'edit')
            self.assertNotEqual(before,layers.context_digest(root))
            (root/'link').symlink_to('source')
            with self.assertRaises(gate.Stop):
                layers.context_digest(root)

    def test_start_requires_the_same_image(self):
        trial = driver.Trial(Path('.'),'normal')
        with patch.dict(os.environ,{gate.TICKET:gate.ticket('sha256:'+'2'*64)}), \
             patch.object(driver,'docker') as docker, self.assertRaises(gate.Stop):
            trial.start(IMAGE)
        docker.assert_not_called()

    def test_cannot_send_grant_without_all_evidence(self):
        for fault in ('missing','wrong','roles','changed','stopped'):
            trial = driver.Trial(Path('.'),'normal')
            trial.ping,trial.broker = Mock(),Mock()
            trial.approval = Mock()
            trial.boundaries = ['pre']
            trial.watch.roots_verified = fault!='roles'
            trial.stopped = fault=='stopped'
            trial.verified_image = IMAGE
            trial.control_image = IMAGE if fault!='changed' else 'sha256:'+'2'*64
            receipt = {'missing':'','wrong':'0'*64}.get(fault,gate.ticket(IMAGE))
            with self.subTest(fault=fault), patch.dict(os.environ,{gate.TICKET:receipt}), \
                    patch.object(driver,'send') as send, self.assertRaises(gate.Stop):
                trial.advance(b'G')
            trial.approval.authorize.assert_not_called()
            send.assert_not_called()
            self.assertTrue(trial.stopped)
            self.assertEqual(trial.grants,0)


if __name__ == '__main__':
    unittest.main()
