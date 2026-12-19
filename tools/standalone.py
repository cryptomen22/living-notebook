"""Run from the repository root to create a self-contained file for review."""
from base64 import b64encode
from pathlib import Path
from sys import argv

html = Path('index.html').read_text()
css = Path('cover.css').read_text() + '\n' + Path('book.css').read_text() + '\n' + Path('cube.css').read_text()
html = html.replace('  <link rel="stylesheet" href="book.css">\n','')
html = html.replace('  <link rel="stylesheet" href="cube.css">\n','')
for name, mime in [('grain.webp','image/webp'), ('fold.svg','image/svg+xml'), ('ink.ttf','font/ttf')]:
    path = Path('assets') / name
    data = b64encode(path.read_bytes()).decode()
    css = css.replace(str(path), f'data:{mime};base64,{data}')
html = html.replace('<link rel="stylesheet" href="cover.css">',f'<style>{css}</style>')
for name in ['en.js','cover.js','folios.js','cube.js','book.js']:
    html = html.replace(f'  <script defer src="{name}"></script>\n','')
    html = html.replace('</body>',f'<script>{Path(name).read_text()}</script>\n</body>')
Path(argv[1]).write_text(html)
