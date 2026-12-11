"""Builds a single-file preview of docs/destiny/ (data, font and images inlined) for a claude.ai artifact.
Usage: python3 tools/destiny/build_preview.py OUT.html"""
import base64, io, json, pathlib, sys
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / "docs"
html = (D/"destiny/index.html").read_text()
data = (D/"destiny/destiny-data.js").read_text()
def jpg(path, w):
    im = Image.open(path).convert("RGB"); h = round(im.height * w / im.width)
    b = io.BytesIO(); im.resize((w, h), Image.LANCZOS).save(b, "JPEG", quality=78, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
imgs = {}
for p in sorted((D/"assets/img/tarot/major/thumbs").glob("*.jpg")):
    imgs["../assets/img/tarot/major/thumbs/" + p.name] = jpg(p, 96)
for p in sorted((D/"assets/img/tarot/major").glob("*.jpg")):
    imgs["../assets/img/tarot/major/" + p.name] = jpg(p, 224)
for p in sorted((D/"assets/img/tarot/minor").glob("*.jpg")):
    imgs["../assets/img/tarot/minor/" + p.name] = jpg(p, 224)
imgs["icon-192.png"] = "data:image/png;base64," + base64.b64encode((D/"destiny/icon-192.png").read_bytes()).decode()
font = "data:font/woff2;base64," + base64.b64encode((D/"fonts/Cinzel Decorative Bold.woff2").read_bytes()).decode()
imgs["../fonts/Cinzel%20Decorative%20Bold.woff2"] = font
site = "https://noirchicot.github.io/fh-phb/"
imgs["../chapters/fates-hand-mechanic/"] = site + "chapters/fates-hand-mechanic/"
imgs["../chapters/chaos-tables/"] = site + "chapters/chaos-tables/"
for tag in ['<link rel="manifest" href="manifest.webmanifest">\n', '<link rel="icon" href="icon-192.png">\n', '<link rel="apple-touch-icon" href="icon-192.png">\n']:
    html = html.replace(tag, "")
html = html.replace("<title>Fate's Hand — Destiny Tracker</title>", "<title>Destiny tracker preview</title>\n<meta name=\"claude:search\" content=\"Preview of the Fate's Hand Destiny tracker: a narrow night-blue tool that tracks Destiny Points, five Destiny Dice and Arcane Vibrations, rolls the dice, walks through Overreach, Chaos and Arcane Awakening, and copies a summary for a D&amp;D Beyond sheet.\">")
dice = (D/"javascripts/fh-static-dice.js").read_text()
html = html.replace('<script src="../javascripts/fh-static-dice.js"></script>', "<script>" + dice + "</script>")
html = html.replace('<script src="destiny-data.js"></script>', "<script>" + data + "</script>\n<script>window.FH_DESTINY_IMG=" + json.dumps(imgs) + ";</script>")
html = html.replace('<div id="app"></div>', '<p style="max-width:425px;margin:0 auto;padding:6px 12px;font-size:12px;color:#b9ae92;text-align:center;border-bottom:1px solid rgba(233,205,132,.22)">Preview. Install and the floating window work on the site version only.</p>\n<div id="app"></div>')
pathlib.Path(sys.argv[1]).write_text(html)
print(sys.argv[1], len(html)//1024, "KB", len(imgs), "assets")
