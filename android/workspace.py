"""Build the authenticated panel response and pin it in the Android launcher."""
from pathlib import Path
import hashlib, json, sys
src = Path(__file__).resolve().parent
ui = src.parent / 'desktop'
js = (ui / 'dock.js').read_text().replace('export function docks','function docks') + '\n' + (src / 'panels.js').read_text()
css = (src / 'panels.css').read_text()
bundle = json.dumps({'js':js,'css':css}, ensure_ascii=True).encode()
if len(sys.argv) == 1:
    sys.stdout.buffer.write(bundle)
else:
    path = Path(sys.argv[1])
    text = path.read_text()
    assert 'PANEL_HASH' in text
    path.write_text(text.replace('PANEL_HASH',hashlib.sha256(bundle).hexdigest()))
