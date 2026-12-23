#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p out
rm -f out/runtime.zip
(cd runtime && find . -type f | LC_ALL=C sort | zip -X -q -9 ../out/runtime.zip -@)
sha256sum out/runtime.zip
