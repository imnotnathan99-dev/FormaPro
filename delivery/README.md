# Android download service

The live forma-download Worker serves the public installer and update feed. The repository stores the signed APK once in android/release. The deployment uses seven module parts.

| Module | Repository path | Content type |
| --- | --- | --- |
| worker.js | delivery/worker.js | application/javascript+module |
| forma.bin | android/release/Forma-144.apk | application/octet-stream |
| icon.bin | delivery/icon.webp | application/octet-stream |
| panel142.bin | android/release/workspace-142.json | application/octet-stream |
| panel143.bin | android/release/workspace-143.json | application/octet-stream |
| panel.bin | Output of python3 android/workspace.py | application/octet-stream |
| page.txt | delivery/index.html | text/plain |

The Worker returns the update manifest from its release object. Keep delivery/update.json and android/release/update.json in sync with that object. The update feed must match the signed APK served by the versioned URL. Never serve a runtime ZIP from this Worker.

For a release, change the filename, version number and SHA-256 in the Worker and landing page together. Check the versioned download and latest.apk against the local signed build. Keep the Android package name and signing certificate unchanged.

Bind GATE to the existing forma-private service. Only serve panel.bin through the session-checked POST path /workspace-144, panel143.bin through /workspace-143 and panel142.bin through /workspace-142. Preserve that exact response for installed 142 and 143 clients when adding future builds.
