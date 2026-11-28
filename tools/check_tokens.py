"""Verify every var(--token) reference resolves to a definition."""
from pathlib import Path
import re

files = list(Path('assets/css').glob('*.css')) + list(Path('assets/js').glob('*.js')) + list(Path('.').glob('*.html'))
defined = set()
used = {}

for path in files:
    text = path.read_text(encoding='utf-8')
    for name in re.findall(r'(--[a-zA-Z0-9-]+)\s*:', text):
        defined.add(name)
    for name in re.findall(r'var\(\s*(--[a-zA-Z0-9-]+)', text):
        used.setdefault(name, set()).add(path.name)

# Inline JS/HTML may set custom properties on the fly.
inline_ok = set()
for path in list(Path('assets/js').glob('*.js')) + list(Path('.').glob('*.html')):
    text = path.read_text(encoding='utf-8')
    for name in re.findall(r"setProperty\(\s*['\"](--[a-zA-Z0-9-]+)", text):
        inline_ok.add(name)
    for name in re.findall(r'(--[a-zA-Z0-9-]+)\s*:', text):
        inline_ok.add(name)

missing = {name: sorted(src) for name, src in used.items() if name not in defined and name not in inline_ok}
print('tokens defined:', len(defined))
print('tokens referenced:', len(used))
if missing:
    print('\nMISSING DEFINITIONS:')
    for name, src in sorted(missing.items()):
        print(f'  {name:28s} <- {", ".join(src)}')
else:
    print('\nall references resolve')

unused = sorted(n for n in defined if n not in used and n not in inline_ok)
print(f'\ndefined but unused ({len(unused)}):')
for name in unused:
    print('  ', name)
