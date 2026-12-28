import json,sys,zipfile,base64,hashlib
from pathlib import Path
paths=json.loads(Path('fixture/names.json').read_text())
manifest=json.loads(Path('fixture/pack.js').read_text().split('const manifest=')[1].strip().rstrip(';'))
with zipfile.ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    files=z.namelist()
    expected={p[1] for p in paths}|{'js/surfaces.js','阅读说明.txt'}
    for src,target,sha,private in manifest:
        data=z.read(target)
        if src not in ['index.html','js/app.js','js/assets.js']:
            assert hashlib.sha256(data).hexdigest()==sha,target
        if target.startswith('03 全景/'):
            js='js/'+target.split('/')[1][:3]+'.js'
            expected.add(js)
            assert z.read(js)==b'document.currentScript.dataset.pano="data:image/webp;base64,'+base64.b64encode(data)+b'"'
    assert len(files)==len(expected)==312 and set(files)==expected
    page=z.read('index.html').decode()
    assert 'member.js' not in page and 'mjExport' in page and 'js/surfaces.js' in page
    assert 'img/A00-night.webp' not in page and 'data-mj-pack' not in z.read('js/app.js').decode()
    surfaces=json.loads(z.read('js/surfaces.js').decode().split('=',1)[1])
    for name in ['oak','garden']:
        assert surfaces[name]=='data:image/jpeg;base64,'+base64.b64encode(z.read('09 材质/'+name+'.jpg')).decode()
    assert b'9'*64 not in Path(sys.argv[1]).read_bytes()
    print(sys.argv[1],len(files),'entries',Path(sys.argv[1]).stat().st_size,'bytes, CRC + content OK')
