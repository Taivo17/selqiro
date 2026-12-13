"""Real filesystem regression checks for Turbopack package-link output proof."""
import ast
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]


def load(name, path):
    module = types.ModuleType(name)
    module.__file__ = str(path)
    sys.modules[name] = module
    exec(compile(path.read_bytes(), str(path), 'exec'), module.__dict__)
    return module


S = load('selqiro_announcement_presentation_support',
         ROOT / 'scripts/releases/announcement_presentation/support.py')
B = load('selqiro_announcement_presentation_continue_build_outputs',
         ROOT / 'scripts/releases/announcement_presentation_continue/build_outputs.py')


class BuildOutputFixture(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix='selqiro-build-links-')
        self.directory = Path(self.temporary.name).resolve()
        self.root = self.directory / 'project'
        self.root.mkdir()
        self.dependencies = self.root / 'node_modules'
        self.dependencies.mkdir()
        self.sharp = self.dependencies / 'sharp'
        self.sharp.mkdir()
        (self.sharp / 'index.js').write_text('module.exports = "sharp fixture";\n')
        self.aws = self.dependencies / '@aws-sdk/client-s3'
        self.aws.mkdir(parents=True)
        (self.aws / 'index.js').write_text('module.exports = "s3 fixture";\n')
        self.build = self.root / '.next'
        (self.build / 'server/app').mkdir(parents=True)
        (self.build / 'BUILD_ID').write_text('build-fixture-123\n')
        routes = {route: 'app/route-%s.js' % i for i, route in enumerate(S.ROUTES)}
        (self.build / 'server/app-paths-manifest.json').write_text(json.dumps(routes))
        for path in routes.values():
            (self.build / 'server' / path).write_text('compiled route fixture\n')
        self.links = self.build / 'node_modules'
        self.links.mkdir()
        (self.links / '@aws-sdk').mkdir()
        self.expected = S.folder_fingerprint(self.dependencies)

    def tearDown(self):
        self.temporary.cleanup()

    def fingerprint(self):
        return B.build_outputs(self.root, self.expected)

    def normal_links(self):
        (self.links / 'sharp-20c6a5da84e2135f').symlink_to('../../node_modules/sharp')
        (self.links / '@aws-sdk/client-s3-ecbef8e33fd0b8f0').symlink_to(
            '../../../node_modules/@aws-sdk/client-s3')

    def test_scoped_and_unscoped_package_links_are_bound_without_traversal(self):
        self.normal_links()
        seen = []
        original = B.read_file
        def capture(path, maximum=32 * 1024 * 1024):
            seen.append(Path(path))
            return original(path, maximum)
        with patch.object(B, 'read_file', capture):
            proof = self.fingerprint()
        self.assertEqual(len(proof['allowed_links']), 2)
        self.assertEqual(proof['dependencies'], self.expected)
        self.assertEqual(proof['allowed_links'][0]['resolved_dependency'], '@aws-sdk/client-s3')
        self.assertEqual(proof['allowed_links'][1]['resolved_dependency'], 'sharp')
        self.assertFalse(any(self.links in path.parents for path in seen))
        self.assertEqual(proof, self.fingerprint())

    def test_plain_build_without_package_links_is_supported(self):
        self.assertEqual(self.fingerprint()['allowed_links'], [])

    def test_dependency_content_drift_is_rejected(self):
        self.normal_links()
        (self.sharp / 'index.js').write_text('changed dependency\n')
        with self.assertRaisesRegex(S.Stop, 'BUILD_DEPENDENCIES_CHANGED'):
            self.fingerprint()

    def test_dependency_drift_during_output_scan_is_rejected(self):
        self.normal_links()
        original = B._scan
        def mutate(*args):
            result = original(*args)
            (self.sharp / 'index.js').write_text('changed while scanning\n')
            return result
        with patch.object(B, '_scan', mutate):
            with self.assertRaisesRegex(S.Stop, 'BUILD_DEPENDENCIES_CHANGED'):
                self.fingerprint()

    def test_changed_regular_artifact_changes_fingerprint(self):
        self.normal_links()
        before = self.fingerprint()
        (self.build / 'server/app/route-0.js').write_text('different artifact\n')
        self.assertNotEqual(before['sha256'], self.fingerprint()['sha256'])

    def test_changed_link_target_changes_fingerprint(self):
        self.normal_links()
        before = self.fingerprint()
        link = self.links / 'sharp-20c6a5da84e2135f'
        link.unlink()
        link.symlink_to('../../node_modules/@aws-sdk/client-s3')
        self.assertNotEqual(before['sha256'], self.fingerprint()['sha256'])

    def test_absolute_link_even_to_verified_dependency_is_rejected(self):
        (self.links / 'absolute').symlink_to(self.sharp)
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_ABSOLUTE_REFUSED'):
            self.fingerprint()

    def test_relative_external_file_is_rejected_without_reading_it(self):
        outside = self.root / '.env.local'
        outside.write_text('fixture secret that must not be read')
        (self.links / 'outside').symlink_to('../../.env.local')
        original = B.read_file
        def guarded(path, maximum=32 * 1024 * 1024):
            self.assertNotEqual(Path(path).resolve(), outside)
            return original(path, maximum)
        with patch.object(B, 'read_file', guarded):
            with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_TARGET_REFUSED'):
                self.fingerprint()

    def test_dependency_root_itself_is_not_an_allowed_target(self):
        (self.links / 'all-packages').symlink_to('../../node_modules')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_TARGET_REFUSED'):
            self.fingerprint()

    def test_dangling_link_is_rejected(self):
        (self.links / 'missing').symlink_to('../../node_modules/missing')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_TARGET_REFUSED'):
            self.fingerprint()

    def test_cyclic_build_links_are_rejected(self):
        (self.links / 'first').symlink_to('second')
        (self.links / 'second').symlink_to('first')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_TARGET_REFUSED'):
            self.fingerprint()

    def test_link_outside_next_node_modules_is_rejected(self):
        (self.build / 'server/sharp').symlink_to('../../node_modules/sharp')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_LOCATION_REFUSED'):
            self.fingerprint()

    def test_next_node_modules_parent_link_is_rejected(self):
        shutil.rmtree(self.links)
        self.links.symlink_to('../node_modules')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_LOCATION_REFUSED'):
            self.fingerprint()

    def test_scope_parent_link_to_an_external_directory_is_rejected(self):
        scope = self.links / '@aws-sdk'
        scope.rmdir()
        outside = self.root / 'outside'
        outside.mkdir()
        (outside / 'innocent').symlink_to(self.aws)
        scope.symlink_to('../../outside')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_TARGET_REFUSED'):
            self.fingerprint()

    def test_symlinked_build_root_is_rejected(self):
        real = self.root / 'build-target'
        self.build.rename(real)
        self.build.symlink_to(real.name)
        with self.assertRaisesRegex(S.Stop, 'REAL_BUILD_DIRECTORY_REQUIRED'):
            self.fingerprint()

    def test_symlinked_dependency_root_is_rejected(self):
        real = self.root / 'dependency-target'
        self.dependencies.rename(real)
        self.dependencies.symlink_to(real.name)
        with self.assertRaisesRegex(S.Stop, 'REAL_DEPENDENCY_DIRECTORY_REQUIRED'):
            self.fingerprint()

    def test_symlinked_project_root_is_rejected(self):
        alias = self.directory / 'alias'
        alias.symlink_to(self.root.name)
        with self.assertRaisesRegex(S.Stop, 'CANONICAL_PROJECT_DIRECTORY_REQUIRED'):
            B.build_outputs(alias, self.expected)

    def test_dependency_tree_external_link_policy_stays_strict(self):
        (self.dependencies / 'outside').symlink_to('../.next/BUILD_ID')
        with self.assertRaisesRegex(S.Stop, 'EXTERNAL_INPUT_SYMLINK_REFUSED'):
            self.fingerprint()

    def test_nested_internal_dependency_link_is_pinned_and_resolved(self):
        (self.sharp / 'alias.js').symlink_to('index.js')
        self.expected = S.folder_fingerprint(self.dependencies)
        (self.links / 'sharp-file').symlink_to('../../node_modules/sharp/alias.js')
        proof = self.fingerprint()
        self.assertEqual(proof['allowed_links'][0]['resolved_dependency'], 'sharp/index.js')
        self.assertEqual(proof['allowed_links'][0]['target'], '../../node_modules/sharp/alias.js')

    def test_real_cache_changes_do_not_change_deployable_output_proof(self):
        cache = self.build / 'cache'
        cache.mkdir()
        (cache / 'volatile').write_text('cache one')
        before = self.fingerprint()
        (cache / 'volatile').write_text('cache two')
        self.assertEqual(before, self.fingerprint())

    def test_cache_root_must_not_be_an_external_link(self):
        (self.build / 'cache').symlink_to('../node_modules')
        with self.assertRaisesRegex(S.Stop, 'BUILD_LINK_LOCATION_REFUSED'):
            self.fingerprint()

    def test_required_route_path_traversal_is_rejected(self):
        manifest = self.build / 'server/app-paths-manifest.json'
        paths = json.loads(manifest.read_text())
        paths[S.ROUTES[0]] = '../BUILD_ID'
        manifest.write_text(json.dumps(paths))
        with self.assertRaisesRegex(S.Stop, 'BUILD_ROUTE_PATH_INVALID'):
            self.fingerprint()

    def test_missing_required_route_is_rejected(self):
        (self.build / 'server/app/route-0.js').unlink()
        with self.assertRaisesRegex(S.Stop, 'BUILD_REQUIRED_FILE_NOT_REGULAR'):
            self.fingerprint()

    def test_parent_replaced_after_scan_is_rejected_before_required_file_read(self):
        original = B._scan
        def replace_parent(*args):
            result = original(*args)
            server = self.build / 'server'
            target = self.root / 'server-target'
            server.rename(target)
            server.symlink_to('../server-target')
            return result
        with patch.object(B, '_scan', replace_parent):
            with self.assertRaisesRegex(S.Stop, 'BUILD_DIRECTORY_LINK_REFUSED'):
                self.fingerprint()

    def test_helper_has_python_39_syntax(self):
        ast.parse(Path(B.__file__).read_text(), feature_version=(3, 9))


if __name__ == '__main__':
    unittest.main(verbosity=2)
