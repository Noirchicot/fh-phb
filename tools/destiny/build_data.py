"""Builds docs/destiny/destiny-data.js for the Destiny tracker.
Reads the 22 arcana pages (vibrations), arcana.js (card facts), minors.json, themes.json, chaos-tables.js,
docs/chapters/spells.md (SRD 5.2 spell text) and tools/destiny/card_overrides.py.

Every Vibration and every Arcana power gets a spell-card model ("c"):
- a Vibration whose effect is an SRD spell quotes the spell AS PRINTED (Eric 2026-12-12,
  "colle au spell"): school, level, casting time, range, components, duration, text;
- the hand-written Vibrations of card_overrides.VIBS are used as written;
- every other Vibration gets fields read off its one-line effect, flagged in "guess".
In "text", [[2d10]] marks a real roll: it stays a roll button in the tracker and in AboveVTT,
every other number is plain text.
"""
import json, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / "docs"
sys.path.insert(0, str(ROOT / "tools/destiny"))
import card_overrides as O  # noqa: E402


def js_value(path, name):
    t = (D/path).read_text()
    start = t.index("window."+name+" =") if ("window."+name+" =") in t else t.index("window."+name+"=")
    return json.JSONDecoder().raw_decode(t[t.index("=", start)+1:].lstrip())[0]


arc = js_value("javascripts/arcana.js", "FH_ARCANA")
chaos = js_value("javascripts/chaos-tables.js", "FH_CHAOS")
minors = json.loads((ROOT/"tools/tarot/minors.json").read_text())
themes = json.loads((ROOT/"tools/tarot/themes.json").read_text())
SPELLS = (D/"chapters/spells.md").read_text()
SPELL_IDS = set(re.findall(r'<dt id="spell-([a-z0-9-]+)">', SPELLS))


def clean(s):
    s = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", s)
    return re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("’", "").replace("'", "")).strip("-")


ROLL = re.compile(r"(?<![\w\[])(\d+d\d+(?:\s*\+\s*\d+)?)(?![\w\]])")


def mark_rolls(text, skip_scaling=True):
    out = []
    for p in text.split("\n\n"):
        if skip_scaling and re.match(r"(Using a Higher-Level Spell Slot|Cantrip Upgrade)\.", p):
            out.append(p)
        else:
            out.append(ROLL.sub(r"[[\1]]", p))
    return "\n\n".join(out)


def srd(slug):
    """The SRD spell as printed. Only [[rolls]] are marked."""
    i = SPELLS.index('<dt id="spell-%s">' % slug)
    level = re.findall(r'<p class="fh-srd-cite__group">(.*?)</p>', SPELLS[:i])[-1]
    m = re.match(r'<dt id="spell-%s">(.*?)</dt>\s*<dd><span class="fh-spell-meta">(.*?)</span>'
                 r'<span class="fh-spell-classes">.*?</span>(.*?)</dd>' % slug, SPELLS[i:], re.S)
    name, meta, text = m.group(1), m.group(2), m.group(3).strip()
    school, time, rng, components, duration = [p.strip() for p in meta.split(" · ")]
    school = school.split(",")[0].strip().capitalize()
    sv = re.search(r"(?:makes?|succeed on|make) an? (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw", text)
    dmg = re.search(r"\d+d\d+ (Acid|Bludgeoning|Cold|Fire|Force|Lightning|Necrotic|Piercing|Poison|Psychic|Radiant|Slashing|Thunder) damage", text)
    cond = re.search(r"the (Blinded|Charmed|Deafened|Frightened|Grappled|Incapacitated|Invisible|Paralyzed|Petrified|Poisoned|Prone|Restrained|Stunned|Unconscious) condition", text)
    tag = dmg.group(1) if dmg else cond.group(1) if cond else ("Healing" if re.search(r"regains? (a number of )?Hit Points", text) else school)
    return {"spell": name, "level": "Cantrip" if level == "Cantrips" else level, "school": school, "time": time, "range": rng, "components": components,
            "duration": duration, "save": (sv.group(1)[:3].upper() + " Save") if sv else None, "tag": tag,
            "text": mark_rolls(text), "guess": []}


DUR = {"1 min": "1 minute", "1 h": "1 hour", "10 min": "10 minutes"}
TYPES = "acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder"
CONDS = "blinded|charmed|deafened|frightened|grappled|incapacitated|invisible|paralyzed|petrified|poisoned|prone|restrained|stunned"


def cap(s):
    s = s.strip()
    return (s[0].upper() + s[1:]) if s else s


def invented(effect):
    """Fields read off a one-line effect. All of time/range/duration are guesses."""
    body, dur, rng = effect, None, None
    m = re.match(r"^(1 min|1 h|10 min):\s*(.*)$", body)
    if m:
        dur, body = DUR[m.group(1)], m.group(2)
    m = re.match(r"^touch:\s*(.*)$", body)
    if m:
        rng, body = "Touch", m.group(1)
    low = body.lower()
    if not dur:
        m = re.search(r"for (1 minute|1 hour|10 minutes|1 round)\b", low)
        dur = m.group(1) if m else ("1 minute" if "within the next minute" in low else
              "Until the encounter ends" if "for the encounter" in low else
              "Until used" if re.search(r"\bnext\b|on one |one (failed )?(ability )?check|one saving throw|one d20|one use|to one ability check", low) else "Instantaneous")
    time = ("Bonus Action" if low.startswith("as a bonus action") else
            "Reaction" if re.match(r"(when |reroll )", low) else "Action")
    if not rng:
        m = re.search(r"within (\d+) ft", low)
        r = re.search(r"(\d+)-ft(?:-radius)?", low)
        rng = ("Touch" if "touch" in low else
               "%s feet" % m.group(1) if m else
               "Self (%s-foot radius)" % r.group(1) if r else
               "60 feet" if re.search(r"\b(one creature|one target|a creature)\b", low) else
               "30 feet" if "up to six creatures" in low or "two willing" in low else "Self")
    sv = re.search(r"\((STR|DEX|CON|INT|WIS|CHA) save", body)
    dmg = re.search(r"\d+d\d+(?:\s*\+\s*\d+)? (%s)" % TYPES, low)
    cond = re.search(r"\b(%s)\b" % CONDS, low)
    tag = (dmg.group(1).capitalize() if dmg else
           "Healing" if "regain" in low else
           "Protection" if re.search(r"resistance|immune|\+1 ac|reduce|saving throws against", low) else
           cond.group(1).capitalize() if cond else
           "Advantage" if "advantage" in low else
           "Teleportation" if "teleport" in low else
           "Movement" if re.search(r"speed|climb|swim|fly", low) else
           "Senses" if re.search(r"darkvision|blindsight|truesight|tremorsense|you see", low) else "Utility")
    text = cap(re.sub(r"\s*\(\d+ pp = [^)]*\)", "", body).rstrip("."))
    return {"time": time, "range": rng, "components": "None", "duration": cap(dur),
            "save": (sv.group(1) + " Save") if sv else None, "tag": tag,
            "text": mark_rolls(text + "."), "guess": ["time", "range", "duration"]}


def vib_card(slug, i, effect):
    ov = O.VIBS.get(slug)
    if ov:
        v = ov[i]
        if "spell" in v:
            c = srd(v["spell"])
            c["save"], c["tag"] = v["save"], v["tag"]
            return c
        c = {k: v[k] for k in ("school", "time", "range", "duration", "save", "tag", "guess")}
        c.update(components="None", text=v["text"])
        return c
    e = re.sub(r"\s*\(\d+ pp = [^)]*\)", "", effect).replace("*", "").strip()
    if slugify(e) in SPELL_IDS:
        return srd(slugify(e))
    m = re.match(r"^as ([A-Z][\w’' ]+?),\s*(.*)$", e)              # "as Guidance, one use"
    if m and slugify(m.group(1)) in SPELL_IDS:
        c = srd(slugify(m.group(1))); c["note"] = mark_rolls(cap(m.group(2)) + "."); return c
    m = re.match(r"^([A-Z][\w’' ]+?) \(([^)]*)\)$", e)              # "Enhance Ability (Strength)"
    if m and slugify(m.group(1)) in SPELL_IDS:
        c = srd(slugify(m.group(1))); c["note"] = cap(m.group(2)) + " only."; return c
    m = re.match(r"^([A-Z][\w’' ]+?) or ([A-Z][\w’' ]+?) — (.*)$", e)  # "Bless or Bane — choose when released"
    if m and slugify(m.group(1)) in SPELL_IDS and slugify(m.group(2)) in SPELL_IDS:
        a, b = srd(slugify(m.group(1))), srd(slugify(m.group(2)))
        a["note"] = "Or %s instead: %s." % (b["spell"], m.group(3))
        a["alt"] = b
        return a
    return invented(e)


def power_card(slug, raw):
    p = dict(O.POWERS[slug])
    if "text" not in p:
        p["text"] = mark_rolls(cap(raw).replace(" - ", "\n\n"))
    return p


pages = {}
for p in (D/"chapters/arcana").glob("*.md"):
    t = p.read_text()
    m = re.match(r"#\s+([^\s.]+)\.\s+(.+)", t)
    rows = re.findall(r"^\|\s*(\d)\s*\|\s*\*\*(.+?)\*\*\s*\|\s*(.+?)\s*\|\s*$", t, re.M)
    pages[m.group(1)] = {"slug": p.stem, "vib": [{"vp": int(a), "name": b, "effect": clean(re.sub(r"\*(.+?)\*", r"\1", c))} for a, b, c in rows]}
cards = []
for a in arc:
    pg = pages[a["numeral"]]
    assert len(pg["vib"]) == 6, (a["name"], len(pg["vib"]))
    for i, v in enumerate(pg["vib"]):
        v["c"] = vib_card(pg["slug"], i, v["effect"])
    cards.append({"n": a["numeral"], "name": a["name"], "ability": a["ability"], "impact": int(a["impact"]),
                  "power": clean(a["power"]), "pc": power_card(pg["slug"], clean(a["power"])),
                  "theme": themes["majors"][a["numeral"]], "slug": pg["slug"], "vib": pg["vib"]})
data = {"cards": cards, "minors": minors, "minorThemes": {s: themes[s] for s in minors}, "chaos": chaos,
        "srdNote": "Spell text from the SRD 5.2 (CC-BY-4.0) where a Vibration is built on a spell."}
out = D/"destiny/destiny-data.js"
out.parent.mkdir(exist_ok=True)
out.write_text("/* Generated by tools/destiny/build_data.py — do not edit by hand. */\nwindow.FH_DESTINY_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(out, out.stat().st_size, sum(1 for c in cards for v in c["vib"] if v["c"].get("spell")), "SRD Vibrations")
