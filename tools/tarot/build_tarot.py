"""Build the standalone tarot page: site version (relative asset URLs) or inline version (single file)."""
import sys, json, base64, re, html as H
from pathlib import Path
tpl, minors_json, docs, mode, out = sys.argv[1:6]
docs = Path(docs)
html = Path(tpl).read_text()
minors = Path(minors_json).read_text()
# Five-sentence theme of each of the 78 cards, shared with the Destiny tracker.
themes = Path(minors_json).with_name("themes.json").read_text()
def md_inline(t):
    t = H.escape(t.strip(), quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    return re.sub(r"\*(.+?)\*", r"<i>\1</i>", t)

def vibrations(arcana_dir):
    """Vibrations of the 22 Major Arcana, read from the book's own card pages."""
    out = {}
    for f in sorted(Path(arcana_dir).glob("*.md")):
        text = f.read_text()
        m = re.match(r"#\s+([0IVXL]+)\.\s", text)
        if not m:
            continue
        rows = re.findall(r"^\|\s*([1-6])\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$", text, re.M)
        out[m.group(1)] = {"slug": f.stem, "rows": [[int(r), md_inline(n), md_inline(e)] for r, n, e in rows]}
    if len(out) != 22 or any(len(v["rows"]) != 6 for v in out.values()):
        sys.exit(f"!! expected 22 arcana x 6 vibrations, got {len(out)}: {[k for k, v in out.items() if len(v['rows']) != 6]}")
    return out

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
html = html.replace("{{FONT_URL}}", font).replace("{{ARCANA_SCRIPT}}", arcana).replace("{{IMAGES}}", images).replace("{{MINORS}}", minors.strip()).replace("{{THEMES}}", themes.strip()).replace("{{VIBRATIONS}}", json.dumps(vibrations(docs / "chapters/arcana"), ensure_ascii=False).replace("</", "<\\/"))
Path(out).write_text(html)
print(out, len(html))
