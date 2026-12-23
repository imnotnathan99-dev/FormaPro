#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tools=${TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
jar=${JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
key=${SIGNING:-../signing}
mkdir -p out
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
mkdir "$d/ui"
cp -R launcher/fonts launcher/*.css launcher/*.html launcher/*.js launcher/earth.webp "$d/ui/"
python3 workspace.py "$d/ui/index.html"
"$tools/aapt2" compile --dir res -o "$d/res.zip"
"$tools/aapt2" link --java "$d" -I "$jar" --manifest AndroidManifest.xml -A "$d/ui" -o "$d/base.apk" "$d/res.zip"
javac --release 8 -cp "$jar" -d "$d" src/*.java "$d/studio/imo/forma/R.java"
"$tools/d8" --min-api 28 --lib "$jar" --output "$d" "$d"/studio/imo/forma/*.class
(cd "$d"; zip -q base.apk classes.dex)
"$tools/zipalign" -f 4 "$d/base.apk" "$d/aligned.apk"
"$tools/apksigner" sign --ks "$key/forma.p12" --ks-pass "file:$key/password" --out out/Forma.apk "$d/aligned.apk"
"$tools/apksigner" verify --verbose out/Forma.apk
"$tools/aapt" dump badging out/Forma.apk | head -n 6 || true
sha256sum out/Forma.apk
