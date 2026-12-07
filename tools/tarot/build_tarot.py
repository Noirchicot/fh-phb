"""Build the standalone tarot page: site version (relative asset URLs) or inline version (single file)."""
import sys, json, base64
from pathlib import Path
tpl, minors_json, docs, mode, out = sys.argv[1:6]
docs = Path(docs)
html = Path(tpl).read_text()
minors = Path(minors_json).read_text()
def b64(p, mime): return f"data:{mime};base64," + base64.b64encode(Path(p).read_bytes()).decode()
if mode == "site":
    images = ('{major:function(n){return "assets/img/tarot/major/"+n+".jpg";},'
              'minor:function(s){return "assets/img/tarot/minor/"+s+".jpg";},'
              'back:"assets/img/tarot/back.jpg"}')
    font = "fonts/Cinzel%20Decorative%20Bold.woff2"
    arcana = '<script src="javascripts/arcana.js"></script>'
else:
    maj = {p.stem: b64(p, "image/jpeg") for p in (docs / "assets/img/tarot/major").glob("*.jpg")}
    mino = {p.stem: b64(p, "image/jpeg") for p in (docs / "assets/img/tarot/minor").glob("*.jpg")}
    images = ("(function(){var M=" + json.dumps(maj) + ",m=" + json.dumps(mino) + ";return {major:function(n){return M[n];},minor:function(s){return m[s];},back:"
              + json.dumps(b64(docs / "assets/img/tarot/back.jpg", "image/jpeg")) + "};})()")
    font = b64(docs / "fonts/Cinzel Decorative Bold.woff2", "font/woff2")
    arcana = "<script>" + (docs / "javascripts/arcana.js").read_text() + "</script>"
html = html.replace("{{FONT_URL}}", font).replace("{{ARCANA_SCRIPT}}", arcana).replace("{{IMAGES}}", images).replace("{{MINORS}}", minors.strip())
Path(out).write_text(html)
print(out, len(html))
