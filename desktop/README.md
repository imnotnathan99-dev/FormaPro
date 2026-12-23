# Forma Desktop

Extract the whole archive. Keep the assets and desktop folders together.

- Windows with Python 3 installed — double-click **Open Forma.cmd** inside desktop.
- macOS or Linux — run `python3 desktop/launch.py` from the extracted folder.
- Open the local address printed in the terminal in a current Chrome or Edge browser if it does not open automatically. Leave the terminal running.

Enter your existing Forma key. Opening the editor uses your normal online access and quota. The browser verifies and unpacks runtime 140 for build 141 in memory. The launcher serves only its own interface on localhost. Keep this source package private.

## Arrange the workspace

Drag a panel title into the center to float it or to a highlighted left, right or bottom edge to dock it. Drag between panels to resize them. Resize a floating panel from its red corner. Press Escape during a drag to cancel. Use **Window** to reopen panels or choose **Reset layout**. Layout preferences are stored in the browser.

The center contains the original Forma editor. Explorer inspects parts and Properties shows their values. Make changes in the center editor. Available commands depend on the editor's menus. RBXM downloads use the browser. Android-specific login and sharing features depend on native services and are not included. Save or export work before closing.

## Development

The optional test uses Playwright Chromium and cryptography with a synthetic scene and the existing runtime dependencies. From this directory in the source repository run `python test_desktop.py`. The test never uses an account key.
