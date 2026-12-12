"""Bind Next output links to the project's separately verified dependencies.

Turbopack emits relative package links below .next/node_modules. Those links
are references to existing build inputs, not permission to traverse arbitrary
external files. Dependency contents retain the original strict fingerprint.
"""
import json
import os
from pathlib import Path
import stat

from selqiro_announcement_presentation_support import (
    ROUTES, canonical, folder_fingerprint, read_file, require, sha,
)


def _identity(info):
    return (info.st_dev, info.st_ino, info.st_mode, info.st_mtime_ns,
            info.st_ctime_ns, info.st_size)


def _real_directory(path, code):
    info = path.lstat()
    require(stat.S_ISDIR(info.st_mode) and path.resolve(strict=True) == path, code)
    return info


def _dependency_link(path, relative, dependencies):
    require(len(relative.parts) > 1 and relative.parts[0] == 'node_modules',
            'BUILD_LINK_LOCATION_REFUSED')
    before = path.lstat()
    target = os.readlink(path)
    require(target and not Path(target).is_absolute(), 'BUILD_LINK_ABSOLUTE_REFUSED')
    try:
        resolved = path.resolve(strict=True)
        dependency = resolved.relative_to(dependencies)
    except (OSError, RuntimeError, ValueError):
        require(False, 'BUILD_LINK_TARGET_REFUSED')
    require(dependency.parts and (resolved.is_file() or resolved.is_dir()),
            'BUILD_LINK_TARGET_REFUSED')
    require(_identity(path.lstat()) == _identity(before) and os.readlink(path) == target
            and path.resolve(strict=True) == resolved, 'BUILD_LINK_CHANGED_DURING_READ')
    return {'path': relative.as_posix(), 'target': target,
            'resolved_dependency': dependency.as_posix()}


def _scan(build, dependencies):
    rows, files, links = [], {}, []

    def visit(directory):
        before = _real_directory(directory, 'BUILD_DIRECTORY_LINK_REFUSED')
        # Sorting stabilizes the digest. A directory race is rejected below;
        # files and links have their own independent identity checks.
        for path in sorted(directory.iterdir(), key=lambda item: item.name):
            _real_directory(directory, 'BUILD_DIRECTORY_LINK_REFUSED')
            relative = path.relative_to(build)
            info = path.lstat()
            if stat.S_ISLNK(info.st_mode):
                link = _dependency_link(path, relative, dependencies)
                links.append(link)
                rows.append([relative.as_posix(), 'dependency_link', link['target'],
                             link['resolved_dependency']])
            elif stat.S_ISDIR(info.st_mode):
                _real_directory(path, 'BUILD_DIRECTORY_LINK_REFUSED')
                if relative == Path('cache'):
                    # The cache is not a deployable artifact. Its root must
                    # still be a real directory rather than an external link.
                    continue
                rows.append([relative.as_posix(), 'directory'])
                visit(path)
            else:
                require(stat.S_ISREG(info.st_mode), 'UNSUPPORTED_BUILD_OUTPUT_FILE')
                digest = sha(read_file(path, 256 * 1024 * 1024))
                files[relative.as_posix()] = digest
                rows.append([relative.as_posix(), 'file', digest])
            require(len(rows) <= 200000, 'BUILD_OUTPUT_ENTRY_LIMIT')
        require(_identity(directory.lstat()) == _identity(before)
                and directory.resolve(strict=True) == directory,
                'BUILD_DIRECTORY_CHANGED_DURING_READ')

    visit(build)
    return rows, files, links


def build_outputs(root, expected_dependencies):
    """Return a stable output proof after rechecking the pinned dependency tree.

    ``expected_dependencies`` is the original input snapshot's ``dependencies``
    object. This helper never follows build symlinks or relaxes dependency-tree
    checks. Only relative Next package links into that same real node_modules
    directory are accepted, and the targets are explicitly included in proof.
    """
    root = Path(root)
    require(root.is_absolute(), 'CANONICAL_PROJECT_DIRECTORY_REQUIRED')
    _real_directory(root, 'CANONICAL_PROJECT_DIRECTORY_REQUIRED')
    dependencies, build = root / 'node_modules', root / '.next'
    _real_directory(dependencies, 'REAL_DEPENDENCY_DIRECTORY_REQUIRED')
    _real_directory(build, 'REAL_BUILD_DIRECTORY_REQUIRED')
    require(isinstance(expected_dependencies, dict)
            and expected_dependencies == folder_fingerprint(dependencies),
            'BUILD_DEPENDENCIES_CHANGED')
    rows, files, links = _scan(build, dependencies)

    def checked_file(relative, maximum=32 * 1024 * 1024):
        require(relative in files, 'BUILD_REQUIRED_FILE_NOT_REGULAR')
        path = build / relative
        for parent in path.parents:
            _real_directory(parent, 'BUILD_DIRECTORY_LINK_REFUSED')
            if parent == build:
                break
        raw = read_file(path, maximum)
        require(sha(raw) == files[relative], 'BUILD_OUTPUT_CHANGED_DURING_READ')
        return raw

    require(checked_file('BUILD_ID', 1024).strip(), 'BUILD_ID_MISSING')
    paths = json.loads(checked_file('server/app-paths-manifest.json'))
    require(isinstance(paths, dict) and set(ROUTES) <= set(paths),
            'REQUIRED_BUILD_ROUTES_MISSING')
    for route in ROUTES:
        name = paths[route]
        require(isinstance(name, str) and not name.startswith('/')
                and all(part not in ('', '.', '..') for part in name.split('/')),
                'BUILD_ROUTE_PATH_INVALID')
        checked_file('server/' + name)
    require(expected_dependencies == folder_fingerprint(dependencies),
            'BUILD_DEPENDENCIES_CHANGED')
    proof = {'format': 'selqiro-next-build-output-v2', 'files': len(files),
             'entries': len(rows), 'artifacts_sha256': sha(canonical(rows)),
             'dependencies': expected_dependencies, 'allowed_links': links}
    return dict(proof, sha256=sha(canonical(proof)))
