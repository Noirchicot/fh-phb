"""Spell-card data for Vibrations and Arcana powers (Destiny tracker + AboveVTT log).

Writes tools/destiny/vibration-cards.json. Vibrations built on an SRD spell take the
spell's school, casting time, range, duration and text from docs/chapters/spells.md
(SRD 5.2, CC-BY-4.0), adjusted to the Vibration rules (no components, one-shot, the
Vibration save DC, no higher-level slots). Invented Vibrations get hand-written fields;
every field inferred from the one-line effect is listed in "guess" so Eric can review it.

Text markup: [[2d10]] = a real roll (stays rollable in AboveVTT); everything else is
plain text and is shielded from AboveVTT's dice scanner.
"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SPELLS = (ROOT / "docs/chapters/spells.md").read_text()
DATA = (ROOT / "docs/destiny/destiny-data.js").read_text()
CARDS = {c["slug"]: c for c in json.loads(DATA[DATA.index("=") + 1:].rstrip().rstrip(";"))["cards"]}

ROLLS = {"moonbeam": ["2d10"], "contact-other-plane": ["6d6"], "conjure-minor-elementals": ["2d8"]}


def srd(slug):
    m = re.search(r'<dt id="spell-%s">(.*?)</dt>\s*<dd><span class="fh-spell-meta">(.*?)</span>'
                  r'<span class="fh-spell-classes">.*?</span>(.*?)</dd>' % slug, SPELLS, re.S)
    name, meta, text = m.group(1), m.group(2), m.group(3)
    school, time, rng, _components, duration = [p.strip() for p in meta.split(" · ")]
    school = school.split(",")[0].strip().capitalize()
    time = re.sub(r"\s+or Ritual$", "", time).replace("Reaction, which you take when", "Reaction, when")
    paras = [p.strip() for p in text.split("\n\n") if p.strip()]
    paras = [p for p in paras if not p.startswith("Using a Higher-Level Spell Slot")]
    if slug == "teleportation-circle":  # one-shot: learning sigils over 365 days does not apply
        paras = [p for p in paras if not p.startswith("You can create a permanent")]
    body = "\n\n".join(paras).replace("your spell save DC", "your Vibration save DC")
    body = body.replace("When you first gain the ability to cast this spell", "When you first store this Vibration")
    body = re.sub(r"\b([Tt]h(?:e|is)) spell\b", r"\1 Vibration", body)
    for r in ROLLS.get(slug, []):
        body = body.replace(r, "[[%s]]" % r, 1)
    return {"school": school, "time": time, "range": rng, "duration": duration,
            "text": body, "basedOn": name + " (SRD 5.2)"}


# Invented Vibrations and the save/effect tags of every Vibration.
# guess = fields I inferred from the one-line effect (to review with Eric).
VIBS = {
    "the-moon": [
        dict(school="Transmutation", time="Action", range="Self", duration="1 hour", save=None, tag="Senses",
             text="For the duration, you have Darkvision with a range of 60 feet.", guess=["school", "time"]),
        dict(school="Illusion", time="Action", range="Self", duration="1 hour", save=None, tag="Invisible",
             text="For the duration, while you are in Dim Light or Darkness, you have the Invisible condition "
                  "against any creature more than 30 feet away from you.", guess=["school", "time"]),
        dict(spell="moonbeam", save="CON Save", tag="Radiant"),
        dict(spell="hypnotic-pattern", save="WIS Save", tag="Charmed"),
        dict(school="Divination", time="Action", range="Self (30-foot blindsight)", duration="10 minutes",
             save=None, tag="Detection",
             text="For the duration, you have Blindsight with a range of 30 feet, and you see illusions for what "
                  "they are: any illusion you can see is plainly an illusion to you and cannot deceive you.",
             guess=["school", "time"]),
        dict(spell="seeming", save="CHA Save", tag="Deception"),
    ],
    "the-hanged-man": [
        dict(school="Divination", time="Action", range="30 feet", duration="Until the encounter ends", save=None,
             tag="Initiative",
             text="Choose a willing creature you can see within range. You and that creature swap initiative "
                  "counts until the encounter ends.", guess=["school", "time", "range"]),
        dict(spell="feather-fall", save=None, tag="Movement"),
        dict(school="Abjuration", time="Action", range="Self (30 feet)", duration="1 minute", save=None,
             tag="Protection",
             text="For the duration, when an ally you can see within 30 feet of you takes damage, you can take a "
                  "Reaction to take that damage instead. The damage you take is reduced by [[1d6]].",
             guess=["school", "time"]),
        dict(school="Enchantment", time="Action", range="60 feet", duration="1 minute", save="WIS Save",
             tag="Restrained",
             text="An unseen rope seizes a creature you can see within range. It must succeed on a Wisdom saving "
                  "throw against your Vibration save DC or have the Restrained condition and hang 5 feet above the "
                  "ground for the duration. It takes no damage. At the end of each of its turns, it repeats the "
                  "save, ending the effect on itself on a success.", guess=["school", "time", "range"]),
        dict(spell="arcane-eye", save=None, tag="Scouting"),
        dict(spell="contact-other-plane", save="INT Save (DC 15)", tag="Psychic"),
    ],
    "the-world": [
        dict(school="Divination", time="Action", range="Self", duration="1 hour", save=None, tag="Advantage",
             text="The next ability check you make before the Vibration ends, using a skill you lack proficiency "
                  "in, has Advantage.", guess=["school", "time", "duration"]),
        dict(spell="comprehend-languages", save=None, tag="Language"),
        dict(school="Transmutation", time="Action", range="Self", duration="1 hour", save=None, tag="Movement",
             text="For the duration, you have a Swim Speed and a Climb Speed equal to your Speed, and you can "
                  "breathe water.", guess=["school", "time"]),
        dict(school="Transmutation", time="Action", range="Self", duration="1 hour", save=None, tag="Flight",
             text="For the duration, you have a Fly Speed of 30 feet.", guess=["school", "time"]),
        dict(spell="conjure-minor-elementals", save=None, tag="Acid, Cold, Fire or Lightning"),
        dict(spell="teleportation-circle", save=None, tag="Teleportation"),
    ],
}

# Arcana powers, written out card by card (rules text: the Major Arcana entries).
POWERS = {
    "the-moon": dict(
        kind="Passive", trigger="Every time you spend a Destiny Die", frequency="Always", cost="None",
        text="Except on an Arcane Critical Success or an Arcane Critical Failure (a max face or a 1), every "
             "Destiny Die you spend costs 1 Point less.",
        example="Yedrivel adds the d6 to a save and rolls a 4: the die costs 3 Points instead of 4.",
        use="Automatic in the tracker: the discount is applied when you spend a die."),
    "the-hanged-man": dict(
        kind="Triggered", trigger="When you invoke Chaos on a Natural 1", frequency="Every time", cost="None",
        text="When you refuse a Natural 1 and invoke Chaos, your Points do not drop to 0. Instead you immediately "
             "regain 2 Destiny Points, and you roll only [[1d6]] on the Chaos table of the ability you were using.",
        example="Bruggar refuses a Natural 1 on a Dexterity save: the save succeeds, Bruggar gains 2 Points and "
                "rolls 1d6 on the Dexterity Chaos table.",
        use="Use: +2 Points, then roll 1d6 on the Chaos table."),
    "the-world": dict(
        kind="Once per long rest", trigger="After a long rest", frequency="Once per long rest", cost="The die you roll",
        text="After a long rest, you restore 1 Destiny Point to every member of your group except yourself. "
             "Roll one die for the size of the group, then lose as many Points as it shows:",
        table=[["1–4 people", "1d4"], ["5–6 people", "1d6"], ["7–8 people", "1d8"],
               ["9–10 people", "1d10"], ["11–12 people", "1d12"]],
        example="Awki's group has 4 members: each of the other 3 gains 1 Point, Awki rolls 1d4 and loses that many.",
        use="Use: choose the group size, roll the die, lose the Points; the log tells the others to add 1 Point."),
}

out = {"note": "Spell text from SRD 5.2 (CC-BY-4.0) where a Vibration is based on a spell.", "cards": {}}
for slug, vibs in VIBS.items():
    c = CARDS[slug]
    rows = []
    for v, base in zip(vibs, c["vib"]):
        row = {"vp": base["vp"], "name": base["name"], "effect": base["effect"]}
        if "spell" in v:
            row.update(srd(v["spell"]))
            row["guess"] = []
        else:
            row.update({k: v[k] for k in ("school", "time", "range", "duration", "text", "guess")})
        row["save"] = v["save"]
        row["tag"] = v["tag"]
        row["components"] = "None"
        rows.append(row)
    out["cards"][slug] = {"n": c["n"], "name": c["name"], "ability": c["ability"], "impact": c["impact"],
                          "powerRaw": c["power"], "power": POWERS[slug], "vib": rows}

dst = ROOT / "tools/destiny/vibration-cards.json"
dst.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print(dst, sum(len(c["vib"]) for c in out["cards"].values()), "vibrations")
