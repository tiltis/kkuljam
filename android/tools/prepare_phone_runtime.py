"""Prepare the pinned MIT-licensed llama.cpp Android CPU runtime for Gradle."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import tarfile
import tempfile
import urllib.request

TAG = 'b12676'
ARCHIVE = f'llama-{TAG}-bin-android-arm64.tar.gz'
URL = f'https://github.com/ggml-org/llama.cpp/releases/download/{TAG}/{ARCHIVE}'
SHA256 = 'b357eab59d818f4f25f6908d4ea1d3142710c5a2c9fd5755d1e66f297a140dcc'
LIBRARIES = ['llama-completion', 'libllama-completion-impl.so', 'libllama-common.so',
             'libllama.so', 'libggml.so', 'libggml-base.so',
             'libggml-cpu-android_armv8.0_1.so', 'libggml-cpu-android_armv8.2_1.so',
             'libggml-cpu-android_armv9.2_1.so']


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def prepare(output, cache):
    cache.mkdir(parents=True, exist_ok=True)
    archive = cache / ARCHIVE
    if not archive.exists() or digest(archive) != SHA256:
        with tempfile.NamedTemporaryFile(dir=cache, delete=False) as partial:
            name = Path(partial.name)
        try:
            with urllib.request.urlopen(URL, timeout=90) as res, name.open('wb') as dest:
                shutil.copyfileobj(res, dest)
            if digest(name) != SHA256:
                raise RuntimeError('Android runtime checksum mismatch')
            os.replace(name, archive)
        finally:
            name.unlink(missing_ok=True)
    libs = output / 'jni' / 'arm64-v8a'
    assets = output / 'assets' / 'licenses'
    libs.mkdir(parents=True, exist_ok=True)
    assets.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive, 'r:gz') as bundle:
        for name in [*LIBRARIES, 'LICENSE']:
            entry = bundle.getmember(f'llama-{TAG}/{name}')
            if not entry.isfile():
                raise ValueError(name)
            dest = (assets / 'llama-MIT.txt' if name == 'LICENSE' else
                    libs / ('libkkul-inference.so' if name == 'llama-completion' else name))
            with bundle.extractfile(entry) as src, dest.open('wb') as file:
                shutil.copyfileobj(src, file)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('cache', type=Path)
    args = parser.parse_args()
    prepare(args.output, args.cache)
