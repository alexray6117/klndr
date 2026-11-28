"""Lightweight CSS sanity check: balanced braces and no unresolved placeholders."""
from pathlib import Path
import re

css = Path('assets/css/styles.css').read_text(encoding='utf-8')
# Strip comments before counting braces.
stripped = re.sub(r'/\*.*?\*/', '', css, flags=re.S)

opens = stripped.count('{')
closes = stripped.count('}')
print(f'braces: {{ = {opens}, }} = {closes}', 'OK' if opens == closes else 'MISMATCH')

# Unbalanced parentheses per declaration line.
bad_parens = []
for i, line in enumerate(stripped.splitlines(), 1):
    if line.count('(') != line.count(')'):
        bad_parens.append((i, line.strip()))
print(f'unbalanced paren lines: {len(bad_parens)}')
for i, line in bad_parens[:15]:
    print(f'  {i}: {line[:110]}')

# Theme blocks present.
for selector in [':root {', ':root[data-theme="light"] {']:
    print(f'{selector:34s} {"present" if selector in css else "MISSING"}')

# Leftover hard-coded white tints outside the token block.
body = css[css.index(':root[data-theme="light"] {'):]
body = body[body.index('\n}\n') + 3:]
leftovers = re.findall(r'rgba\(\s*255,\s*255,\s*255[^)]*\)', body)
print(f'\nhard-coded white rgba after tokens: {len(leftovers)}')
for value in sorted(set(leftovers)):
    print('  ', value)
