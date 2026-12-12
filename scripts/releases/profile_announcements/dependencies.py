"""Read-only installed-package evidence from the accepted security release."""
import json
import os
from pathlib import Path
import shutil
import stat
from selqiro_profile_announcements_support import require, read_regular, sha, no_symlinks

EXPECTED_VERSIONS = {'next': '16.4.6', 'eslint-config-next': '16.4.6', 'sharp': '0.35.5'}
MAX_NATIVE_BYTES = 1024 * 1024 * 1024
NPM_CONFIG_NAMES = ('npm-user-empty.npmrc', 'npm-global-empty.npmrc')
NPM_FIXED_OPTIONS = ('--node-options=', '--script-shell=/bin/sh',
    '--ignore-scripts', '--replace-registry-host=never')


def npm_config_arguments(directory):
    no_symlinks(directory)
    return ('--userconfig=' + str(directory / NPM_CONFIG_NAMES[0]),
        '--globalconfig=' + str(directory / NPM_CONFIG_NAMES[1]), *NPM_FIXED_OPTIONS)


def npm_config_contract():
    return {'format': 'selqiro-empty-npm-config-v1', 'files': {
        name: {'sha256': sha(b''), 'bytes': 0, 'mode': 0o600} for name in NPM_CONFIG_NAMES}}


def check_npm_config_files(directory):
    for name in NPM_CONFIG_NAMES:
        path = directory / name
        no_symlinks(path)
        require(path.exists(), 'NPM_CONFIG_MISSING')
        info = path.lstat()
        require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
            and stat.S_IMODE(info.st_mode) == 0o600, 'PRIVATE_EMPTY_NPM_CONFIG_REQUIRED')
        require(info.st_size == 0, 'NPM_CONFIG_CHANGED')
        require(read_regular(path, 0) == b'', 'NPM_CONFIG_CHANGED')


def require_npm_configs(journal):
    require(journal.data.get('npm_config_files') == npm_config_contract(), 'NPM_CONFIG_CONTRACT_MISMATCH')
    check_npm_config_files(journal.directory)


def prepare_npm_configs(journal):
    if 'npm_config_files' in journal.data:
        require_npm_configs(journal)
        return
    require(not any(row.get('stage') in ('profile_announcements', 'handoff', 'build') for row in journal.data.get('commands', [])),
            'NPM_CONFIG_CONTRACT_MISSING')
    # A pre-spawn interruption may leave either empty file in place. Only
    # unchanged private empty files can be adopted; existing content is refused.
    for name in NPM_CONFIG_NAMES:
        path = journal.directory / name
        no_symlinks(path)
        if not path.exists():
            descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
            try:
                os.fsync(descriptor)
            finally:
                os.close(descriptor)
    check_npm_config_files(journal.directory)
    journal.data['npm_config_files'] = npm_config_contract()
    journal.save()


def local_environment(env, *, production=False, test=False):
    # Keep application settings for the existing build, but never inherit npm
    # command/config overrides or Node preload hooks into this fixed command.
    value = {key: item for key, item in env.items()
        if not key.lower().startswith(('npm_config_', 'sharp_'))
        and key not in ('NODE_OPTIONS', 'NODE_PATH', 'NODE_ENV')}
    value.update(NODE_ENV='test' if test else 'production' if production else 'development',
        NEXT_TELEMETRY_DISABLED='1', SHARP_IGNORE_GLOBAL_LIBVIPS='1')
    return value


def executables(env):
    node = shutil.which('node', path=env.get('PATH'))
    npm = shutil.which('npm', path=env.get('PATH'))
    require(node and npm, 'NODE_AND_NPM_REQUIRED')
    return node, npm


def check_local_output_roots(target):
    # The accepted dependencies are read and Next writes .next. Neither root may
    # redirect a fixed command into another directory through a symlink.
    for name in ('node_modules', '.next'):
        path = target / name
        no_symlinks(path)
        require(not path.exists() or path.is_dir(), 'LOCAL_OUTPUT_DIRECTORY_REQUIRED')
    config = target / '.npmrc'
    require(not config.exists() and not config.is_symlink(), 'PROJECT_NPM_CONFIG_REFUSED')


def locked_inputs(target):
    package_bytes = read_regular(target / 'package.json')
    lock_bytes = read_regular(target / 'package-lock.json')
    package, lock = json.loads(package_bytes), json.loads(lock_bytes)
    require(type(package) is dict and type(lock) is dict
        and lock.get('lockfileVersion') == 3 and type(lock.get('packages')) is dict,
        'PINNED_LOCK_REQUIRED')
    declared = {**package.get('dependencies', {}), **package.get('devDependencies', {})}
    require(all(declared.get(name) == version
        and lock['packages'].get('node_modules/' + name, {}).get('version') == version
        for name, version in EXPECTED_VERSIONS.items()), 'SECURITY_DEPENDENCY_PIN_MISMATCH')
    require(package.get('scripts', {}).get('build') == 'next build', 'BUILD_SCRIPT_MISMATCH')
    return package, lock, sha(package_bytes), sha(lock_bytes)


def semver_bin_link(path, modules, lock):
    """One npm-created file alias within Sharp's locked nested semver package."""
    relative = path.relative_to(modules).as_posix()
    require(relative == 'sharp/node_modules/.bin/semver'
        and os.readlink(path) == '../semver/bin/semver.js', 'NATIVE_DEPENDENCY_SYMLINK_REFUSED')
    package_name = 'node_modules/sharp/node_modules/semver'
    expected = lock['packages'].get(package_name)
    require(type(expected) is dict and expected.get('version') == '7.8.6'
        and expected.get('bin') == {'semver': 'bin/semver.js'}, 'NPM_BIN_PACKAGE_LOCK_MISMATCH')
    package_path = modules / 'sharp/node_modules/semver/package.json'
    package_raw = read_regular(package_path)
    package = json.loads(package_raw)
    require(package.get('name') == 'semver' and package.get('version') == expected['version']
        and package.get('bin') == expected['bin'], 'NPM_BIN_PACKAGE_MISMATCH')
    sharp = json.loads(read_regular(modules / 'sharp/package.json'))
    require(sharp.get('dependencies', {}).get('semver') == '^7.8.5'
        and lock['packages'].get('node_modules/sharp', {}).get('dependencies', {}).get('semver') == '^7.8.5',
        'NPM_BIN_DEPENDENCY_MISMATCH')
    destination = modules / 'sharp/node_modules/semver/bin/semver.js'
    data = read_regular(destination)
    require(path.resolve(strict=True) == destination, 'NPM_BIN_DESTINATION_MISMATCH')
    return {'target': '../semver/bin/semver.js', 'resolved': destination.relative_to(modules).as_posix(),
        'target_sha256': sha(data), 'package_sha256': sha(package_raw), 'locked_version': expected['version']}


def installed_snapshot(target, env):
    """Bind direct package manifests, npm's installed lock and native image assets.

    This is deliberately not a claim to hash every transitive JavaScript file.
    The exact source lock, completed npm ci and native/runtime tests belong to
    the accepted security receipt. This release compares that unchanged evidence
    and never reinstalls dependencies. Native binaries must stay unchanged.
    """
    package, lock, package_hash, lock_hash = locked_inputs(target)
    node, npm = executables(env)
    modules = target / 'node_modules'
    no_symlinks(modules)
    require(modules.is_dir(), 'LOCKED_DEPENDENCIES_REQUIRED')
    declarations = {**package.get('dependencies', {}), **package.get('devDependencies', {})}
    files, versions, bin_links = {}, {}, {}
    for name in sorted(declarations):
        require(type(name) is str and '..' not in name.split('/') and not name.startswith('/'),
            'DEPENDENCY_NAME_INVALID')
        path = modules / name / 'package.json'
        raw = read_regular(path)
        data = json.loads(raw)
        expected = lock['packages'].get('node_modules/' + name, {}).get('version')
        require(type(expected) is str and data.get('version') == expected,
            'LOCKED_DEPENDENCY_VERSION_MISMATCH')
        files[path.relative_to(modules).as_posix()] = sha(raw)
        versions[name] = expected
    hidden_lock = read_regular(modules / '.package-lock.json', 16 * 1024 * 1024)
    hidden = json.loads(hidden_lock)
    require(type(hidden) is dict and type(hidden.get('packages')) is dict,
        'INSTALLED_LOCK_REQUIRED')
    roots = [modules / 'sharp']
    for namespace, prefix in (('@img', 'sharp-'), ('@next', 'swc-')):
        namespace_root = modules / namespace
        if namespace_root.exists():
            no_symlinks(namespace_root)
            roots.extend(path for path in sorted(namespace_root.iterdir()) if path.name.startswith(prefix))
    total, count = 0, 0
    for root in roots:
        no_symlinks(root)
        require(root.is_dir(), 'NATIVE_DEPENDENCY_DIRECTORY_REQUIRED')
        for directory, directories, names in os.walk(root, followlinks=False):
            for name in directories:
                require(not (Path(directory) / name).is_symlink(), 'NATIVE_DEPENDENCY_SYMLINK_REFUSED')
            for name in sorted(names):
                path = Path(directory) / name
                if path.is_symlink():
                    bin_links[path.relative_to(modules).as_posix()] = semver_bin_link(path, modules, lock)
                    continue
                raw = read_regular(path, 256 * 1024 * 1024)
                total += len(raw); count += 1
                require(total <= MAX_NATIVE_BYTES and count <= 4096, 'NATIVE_DEPENDENCY_SIZE_LIMIT')
                files[path.relative_to(modules).as_posix()] = sha(raw)
    require(any(name.startswith('@img/sharp-') and name.endswith('.node') for name in files),
        'PREBUILT_SHARP_NATIVE_REQUIRED')
    require(any(name.startswith('@img/sharp-libvips-') for name in files), 'PREBUILT_LIBVIPS_REQUIRED')
    toolchain = {}
    for key, location in (('node', node), ('npm', npm)):
        resolved = Path(location).resolve(strict=True)
        raw = read_regular(resolved, 256 * 1024 * 1024)
        toolchain[key] = {'path': location, 'resolved': str(resolved), 'sha256': sha(raw)}
    return {'format': 'selqiro-installed-security-dependencies-v1',
        'package_sha256': package_hash, 'lock_sha256': lock_hash,
        'installed_lock_sha256': sha(hidden_lock), 'versions': versions,
        'critical_files': files, 'package_bin_links': bin_links, 'toolchain': toolchain}


def require_installed_unchanged(target, env, journal):
    expected = journal.data.get('installed_dependencies')
    require(type(expected) is dict and installed_snapshot(target, env) == expected,
        'INSTALLED_DEPENDENCIES_CHANGED')
