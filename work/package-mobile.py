import base64, concurrent.futures, json, re, sys
from pathlib import Path
from io import BytesIO
sys.path.insert(0,'work/photo-libs')
from PIL import Image

out=Path('outputs')
s=(out/'index.html').read_text(encoding='utf-8-sig')
catalog=(out/'catalogo.js').read_text(encoding='utf-8-sig')
rows=json.loads(catalog.strip().removeprefix('const items = ').removesuffix(';'))
paths=set()
for row in rows:
    paths.update(path for path in [row.get('photo'),*row.get('photos',[]),*(v.get('photo') for v in row.get('variants',[]))] if path and not path.startswith('https://'))
static=set(re.findall(r'\bsrc="([\w.-]+\.(?:webp|png))"',s))

def image_data(path):
    file=out/path
    raw=file.read_bytes()
    if file.suffix=='.png':
        media='png'
    else:
        media='webp'
        with Image.open(file) as image:
            if max(image.size)>400 or len(raw)>25000:
                image.thumbnail((440,440),Image.Resampling.LANCZOS)
                buffer=BytesIO()
                image.save(buffer,'WEBP',quality=80,method=2,exact=True)
                if buffer.tell()<len(raw): raw=buffer.getvalue()
    return path,'data:image/'+media+';base64,'+base64.b64encode(raw).decode('ascii')

with concurrent.futures.ThreadPoolExecutor(8) as pool:
    payload=dict(pool.map(image_data,sorted(paths|static)))
for name in static:
    s=s.replace('src="'+name+'"','src="'+payload.pop(name)+'"')
s=s.replace('<link rel="stylesheet" href="loja.css">','<style>\n'+(out/'loja.css').read_text(encoding='utf-8-sig')+'\n</style>')
s=s.replace('<script src="catalogo.js"></script>','<script>\n'+catalog+'\nconst mobileImages = '+json.dumps(payload,separators=(',',':'))+';\nconst mobileAsset = path => mobileImages[path] || path;\n</script>')
s=s.replace('<script src="gestao.js"></script>','<script>\n'+(out/'gestao.js').read_text(encoding='utf-8-sig')+'\n</script>')
for original,embedded in [('safe(photos[0])','safe(mobileAsset(photos[0]))'),('thumbnail.src=thumbnail.dataset.photoSrc','thumbnail.src=mobileAsset(thumbnail.dataset.photoSrc)'),(".src = photos[index]",".src = mobileAsset(photos[index])")]:
    assert original in s,original
    s=s.replace(original,embedded)
assert '<script src=' not in s and 'rel="stylesheet"' not in s
assert set(payload)==paths
file=out/'BUBASSAUROVAPES-celular.html'
file.write_text(s,encoding='utf-8')
print(f'{len(paths)} fotos locais de produto + {len(static)} imagens do site; {file.stat().st_size/1_000_000:.1f} MB')
