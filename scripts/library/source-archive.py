#!/usr/bin/env python3
"""Internal helper; never invoke directly. The Node CLI validates private paths and hashes."""
import os
import re
import shutil
import stat
import sys
import zipfile
from pathlib import Path

NAME = re.compile(r'(?:source\.pdf|meta\.json|page-[0-9]{4}\.(?:png|txt))', re.ASCII)
MAX_MEMBERS = 2002
MAX_MEMBER_BYTES = 128 * 1024**2
MAX_TOTAL_BYTES = 512 * 1024**2


def check_size(count, total, name, size):
    if (count > MAX_MEMBERS or total > MAX_TOTAL_BYTES or size > MAX_MEMBER_BYTES
            or not NAME.fullmatch(name)):
        raise ValueError('unexpected ZIP member name or size')


def pack(source, archive):
    files = sorted(source.iterdir())
    total = 0
    with zipfile.ZipFile(archive, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as out:
        for file in files:
            size = file.lstat().st_size
            total += size
            check_size(len(files), total, file.name, size)
            if file.is_symlink() or not file.is_file():
                raise ValueError('archive members must be regular files')
            info = zipfile.ZipInfo(file.name)
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o600) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            with file.open('rb') as src, out.open(info, 'w') as dst:
                shutil.copyfileobj(src, dst, 1024 * 1024)


def unpack(archive, destination):
    if archive.stat().st_size > MAX_TOTAL_BYTES:
        raise ValueError('ZIP exceeds the private transport size limit')
    with zipfile.ZipFile(archive) as src:
        entries = src.infolist()
        names = set()
        total = 0
        # Validate the complete table before opening any member. Never extract paths from ZIP metadata.
        for entry in entries:
            name, size = entry.orig_filename, entry.file_size
            total += size
            check_size(len(entries), total, name, size)
            mode = (entry.external_attr >> 16) & 0xFFFF
            if (name in names or entry.is_dir() or stat.S_IFMT(mode) not in (0, stat.S_IFREG)
                    or (entry.flag_bits & 1) or entry.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)):
                raise ValueError('duplicate, nonregular or unsupported ZIP member')
            names.add(name)
        if not {'source.pdf', 'meta.json'}.issubset(names):
            raise ValueError('ZIP is missing source metadata or the original')
        for entry in entries:
            with src.open(entry) as member, (destination / entry.orig_filename).open('xb') as file:
                shutil.copyfileobj(member, file, 1024 * 1024)


if __name__ == '__main__':
    os.umask(0o077)
    try:
        action, a, b = sys.argv[1:]
        {'pack': pack, 'unpack': unpack}[action](Path(a), Path(b))
    except (KeyError, OSError, ValueError, RuntimeError, zipfile.BadZipFile) as exc:
        print(f'Invalid source archive: {exc}', file=sys.stderr)
        sys.exit(1)
