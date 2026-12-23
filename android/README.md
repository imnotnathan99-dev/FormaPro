# Unreal Models Android 1.49

Private project. Only distribute out/Forma.apk and update.json. Never distribute the signing backup, runtime, or private project. The encrypted editor is the supplied Forma 1.35 bundle. Its unencrypted source is not part of this project.

## Build

Install Python 3, JDK 17, Android SDK Platform 35, Android Build Tools 35.0.0, zip and Bash. Set ANDROID_HOME to the SDK. Extract the owner signing backup into a separate location. Point SIGNING at the directory containing forma.p12 and password.

    bash build.sh

The app ID is studio.imo.forma. Keep it and the original signing key for all in-place updates. Never commit a signing key or secrets. The APK contains the native app, launcher, artwork and fonts.

## Updating

For an APK-only update, increment versionCode and versionName in AndroidManifest.xml. Update the launcher version and build query in launcher/index.html and the build query in src/Assets.java. Keep files=140 for the unchanged runtime. Build and verify. Follow ../delivery/README.md to publish the APK and update manifest on Cloudflare. The Android installer requires user confirmation. Save before updating.

For new editor assets, use bash pack.sh. The exact deployed ZIP is in release/runtime-140.zip. Changing file timestamps can change the archive hash. Upload a new immutable binary to Cloudflare KV FORMA_ASSETS, give it a new versioned key and add a session-gated route in forma-private. Update Assets.java with the new runtime path, URL, byte count and hash. Keep older files available for supported builds. Test a real key on Android before raising the build minimum again.

## Access and data

The original private Worker authenticates keys, tracks activation and supplies sessions. The recovered gateway source is in ../gateway/worker.js. File delivery runs after session and expiry checks, before quota accounting. Unversioned and older sign-ins return HTTP 426. Version checks are for compatibility and do not attest the identity of a device or prevent modified clients. Already-open editors and local exports cannot be recalled. Users may need to export projects from an open browser tab before closing it. App storage is separate from browser data.

## Verification

Build 141 passed apksigner verification. The public APK and update manifest were retrieved and compared to the release. Synthetic tests covered successful and denied login flows, download authorization and archive integrity. The live endpoint was checked without credentials. No physical device, real-key login or newer release installation was tested.


## Studio 1.40

The launcher keeps the encrypted Forma editor in a session-gated package. Runtime 140 contains cloud-model.js and the new UI in imo-link.js. Runtime 137 is kept for older installs. The native strip is in Studio.java. Press Back to restore a hidden ribbon.

## Roblox configuration

Register a public OAuth client at https://create.roblox.com/dashboard/credentials with the redirect studio.imo.forma://oauth/callback and scopes openid, profile, asset:read and asset:write. Enter only the public numeric client ID in the in-app test dialog. To enable it by default, set the robloxClientId string in the public update.json. Never put a secret or session token in that file. Roblox limits private OAuth apps until review. Test on a device, keep test models small and confirm that the intended account owns the asset.

Roblox.java uses PKCE and a short-lived in-memory access token. If the Android process is closed while signing in, restart the flow. Reconnect after expiry. Upload is a new GLB model in the signed-in user's inventory. Sign-out clears local authorization. The app does not import Roblox cookies. No live Roblox account exchange or asset upload was performed.

GLB output was checked with the Khronos validator for the sample and its selection. The RBXM sample matched the previous export. The ribbon was exercised with an editor fixture. Live encrypted editor rendering and physical Android behavior still need testing.


## Studio 1.42

Build from the repository with the sibling desktop directory present. workspace.py produces the private, session-gated panel response. The APK verifies the SHA-256 of that exact response. If it cannot be loaded the app opens the original editor. Keep the original runtime 140 unchanged. Each later UI revision needs a separate versioned panel route.

To test the APK shell, build Android first, then run python3 test_android.py from desktop with the same dependencies as test_desktop.py. It uses a synthetic scene and simulated gateway responses.


## Studio 1.43

The launcher writes the editor once to the main WebView. The session-gated extension attaches a Shadow DOM layer for optional docks. Keep the original menus and renderer in place. The launcher no longer starts the desktop shell inside Android. The test scene includes its own toolbar and checks for duplicate controls and frames.

## Studio 1.44

The Android workspace opens with the desktop ribbon and docked panels. The original scene renderer stays in its own document with its event handlers. The desktop controls use a shadow root and position the renderer in the space between the panels. There is no Android iframe or alternate toolbar. The launcher requires the authenticated workspace and verifies it before opening. Run the Chromium fixture in desktop/test_android.py to test the interface with a synthetic scene and simulated commands.

## 1.45

The launcher now starts at the Unreal Models menu. Each opening of the protected workspace requires a key. Existing project storage and Android package identity are preserved. The touch navigation zone follows the renderer bounds. Use View for camera settings, and MCP for connector settings and tool discovery. Keep the connector URL private. Run node gateway/test-mcp.mjs from the repository root for an isolated protocol test.

## 1.46

The launcher bundles earth.webp and the supplied regular and bold Minecraft web fonts. Red accents are applied to launcher, workspace and loading controls. The model colors and launcher icon are unchanged.

## 1.47

The main menu uses Templates and omits the version, Help and MCP shortcuts. MCP stays in the editor. Versions 1.46 and 1.47 use identical workspace bytes.

## 1.48

The Files menu replaces templates with Recent projects, Starred and Browse device. Search and sorting work on saved project cards. Starred project names are local to the device and key slot.

## 1.49

Removed Viewport mode. The fixed joystick resets on release, cancellation, loss of focus or canvas resize.
