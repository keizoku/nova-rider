# index.html と js/ を1つの HTML にまとめる。 使い方: python3 build.py
# あわせて index.html の js に番号を付け、更新後にブラウザが古いファイルを使い回さないようにする。
import base64, hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent
page = root / 'index.html'
TAG = r'<script src="(js/[^"?]+)(?:\?v=\w+)?"></script>'

def stamp(m):
    v = hashlib.sha256((root / m.group(1)).read_bytes()).hexdigest()[:8]
    return f'<script src="{m.group(1)}?v={v}"></script>'

def inline(m):
    code = (root / m.group(1)).read_text(encoding='utf-8')
    assert '</script' not in code.lower(), m.group(1)
    return '<script>\n' + code + '</script>'

songs = sorted((root / 'music').glob('*.m4a'))
ver = ', '.join(f'{p.stem}: "{hashlib.sha256(p.read_bytes()).hexdigest()[:8]}"' for p in songs)
html = page.read_text(encoding='utf-8')
html, k = re.subn(r'<script>window\.MUSIC_V = .*?</script>', lambda m: f'<script>window.MUSIC_V = {{ {ver} }};</script>', html)
assert k == 1
# 街の壁と道の写真（photo/）
pics = sorted((root / 'photo').glob('*.jpg'))
pver = ', '.join(f'{p.stem}: "{hashlib.sha256(p.read_bytes()).hexdigest()[:8]}"' for p in pics)
html, k = re.subn(r'<script>window\.PHOTO_V = .*?</script>', lambda m: f'<script>window.PHOTO_V = {{ {pver} }};</script>', html)
assert k == 1
html = re.sub(TAG, stamp, html)
page.write_text(html, encoding='utf-8')
html, n = re.subn(TAG, inline, html)
assert n and 'src="js/' not in html
# 1つにまとめた版には、曲と写真も入れる
data = ', '.join(f'{p.stem}: "{base64.b64encode(p.read_bytes()).decode()}"' for p in songs)
html = html.replace('<script>window.MUSIC_V = ', f'<script>window.MUSIC_DATA = {{ {data} }};</script>\n<script>window.MUSIC_V = ', 1)
pdata = ', '.join(f'{p.stem}: "{base64.b64encode(p.read_bytes()).decode()}"' for p in pics)
html = html.replace('<script>window.PHOTO_V = ', f'<script>window.PHOTO_DATA = {{ {pdata} }};</script>\n<script>window.PHOTO_V = ', 1)
out = root / '共有用' / 'nova-rider.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print(out, n, 'scripts', out.stat().st_size, 'bytes')
