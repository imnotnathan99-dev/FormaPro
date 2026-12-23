<p align="center">
  <img src="assets/forma.webp" width="184" alt="Forma icon with a crowned character peeking over the Blender logo">
  <img src="assets/crown.webp" width="184" alt="Forma's red and black character wearing a gold crown">
</p>

<h1 align="center">Unreal Models</h1>

<p align="center">Build 3D models on Android and export them for Roblox Studio or IMO Studio.</p>

<p align="center">
  <a href="https://forma-download.forma-studio-68e629.workers.dev/latest.apk"><strong>Download Unreal Models for Android</strong></a>
  &nbsp; · &nbsp;
  <a href="https://forma-download.forma-studio-68e629.workers.dev/">Version and checksum</a>
</p>

## Android workspace

Version 1.47 opens a centered project menu. Choose New project, Open project, Import model, or a starter template and enter an F30 key. View contains camera controls. MCP → Connections shows the connector and MCP → Check MCP tools tests discovery, using one request. Use Viewport to expand the canvas and Studio to restore the panels. Drag titles to float or dock panels. Drag the gray handles to resize them. Use **Window → Reset layout** to start over. Portrait shows one side at a time. Explorer and Properties inspect scene data. Edit parts in the center.

## Desktop

[Open the desktop setup guide](desktop/README.md) for the local desktop editor with draggable panels. Keep this repository and the desktop package private.

## Get started

1. On Android 9 or newer, download and open the APK.
2. If Forma is already installed, save your work and choose **Update**. Keep your existing installation.
3. Enter your F30 access key in Forma. Stay online while the app verifies the key and installs the editor files.

Keep your key private. Never include it in screenshots or GitHub issues.

## Work with models

- **Model** opens the searchable Explorer. Select a part to inspect its properties.
- **Export → Local files** lets you convert Forma JSON or OBJ files, save RBXM or GLB, and share a model with IMO Studio.
- **View** lets you change the theme or hide the ribbon. Press Android Back to show it again.

Keep a copy of the original Forma project for rigs, animations and textures. Local exports work without Roblox sign-in.

## Private project files

| Path | Contents |
| --- | --- |
| [android/](android/) | Build scripts and setup for Android 1.47 |
| [android/src/](android/src/) | Native editor shell, browser authorization, installer and updater |
| [android/launcher/](android/launcher/) | Sign-in, download progress and loading screen |
| [android/runtime/](android/runtime/) | Editor package files, encrypted core, exporter and studio tools |
| [android/release/](android/release/) | Signed 1.41 through 1.47 APKs, update metadata and runtime archives 137 and 140 |
| [gateway/](gateway/) | Cloudflare authentication and relay source, database schema and setup |
| [delivery/](delivery/) | Public download page, update feed and download Worker |

Keep this repository private. Share the Cloudflare download link with users. Signing material, access keys and production data are stored separately.

## Recovery notes

This is a source snapshot. It preserves the signed 1.41 release and the previous runtime for compatible installs. The 1.41 Android project was reconstructed from the 1.40 source backup and release changes. Its compiled code and resources matched the signed APK. The original repository history was unavailable.

The editor core is the existing encrypted bundle. Its plaintext source was unavailable. Live Cloudflare bindings remain in place. Review the [gateway setup](gateway/README.md) before redeploying the gateway.
