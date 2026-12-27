"""Packt index.html und die drei Scripts in eine einzelne Datei Sonnensystem.html."""
from pathlib import Path
d = Path(__file__).parent
h = (d / 'index.html').read_text(encoding='utf-8')
for f in ('three.min.js', 'astronomy.js', 'textures.js'):
    tag = f'<script src="{f}"></script>'
    assert tag in h, f'{tag} fehlt in index.html'
    h = h.replace(tag, '<script>' + (d / f).read_text(encoding='utf-8').replace('</script', '<\\/script') + '</script>')
(d / 'Sonnensystem.html').write_text(h, encoding='utf-8')
print('Sonnensystem.html geschrieben')
