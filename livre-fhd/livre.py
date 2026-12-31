"""FHD, le livre de Fate's Hand : ses lignes, une par une, dans la forme d'un livre de l'étagère (fh-layer/1).

    python3 livre-fhd/livre.py verifie  FHPC     le livre et ce qui s'en sert disent-ils la même chose ? (sort en erreur sinon)
    python3 livre-fhd/livre.py verse    FHPC     écrit les lignes du livre dans les couches du builder
    python3 livre-fhd/livre.py recueille FHPC    refait lignes/ depuis les couches et les chapitres (premier relevé, ou après une
                                                 retouche faite là-bas) : regarder le diff avant de le garder

La source est lignes/<genre>.json. Les règles (Destiny, compétences, outils, arcanes) n'y sont pas : elles restent dans le moteur.
Une ligne du builder y est mot pour mot, sous `data` ou `op`/`changes` (Hoddon retouche le Gnome du SRD) ; `avec` garde ce que
d'autres couches disent de la même ligne. ⛔ PUBLIC : aucun monstre, aucun personnage de campagne, rien d'un livre acheté.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ICI = Path(__file__).parent
LIGNES, CHAP, PAGE = ICI / "lignes", ICI.parent / "docs/chapters", ICI.parent / "docs/characters"
VERSION = "0.1.0"
fhpc = Path(sys.argv[2]) if len(sys.argv) > 2 else None

# d'où vient chaque genre du builder : couche, genre là-bas, et le choix des identifiants
SPECIES = ["fh:species:en:araag", "fh:species:en:elestu", "srd:species:en:gnome", "fh:species:en:loroka"]
BUILDER = {
    "species": [("fh-species-en", "species", lambda i, r: i in SPECIES)],
    "language": [("fh-trainings-en", "training", lambda i, r: r["data"]["category"] == "language")],
    "training": [("fh-trainings-en", "training", lambda i, r: r["data"]["category"] != "language")],
    "spell": [("fh-spells-en", "spell", lambda i, r: i.startswith("fh:")), ("fh-soulforging-en", "spell", lambda i, r: i.startswith("fh:"))],
    "gem": [("fh-gems-en", "gem", lambda i, r: True)],
    "ammunition": [("fh-munitions-en", "gear", lambda i, r: i.startswith("fh:"))],
    "catalyst": [("fh-soulforging-en", "catalyst", lambda i, r: True)],
}
REFAITES, GENERATEURS = ("fh-species-en", "fh-trainings-en", "fh-gems-en"), "src/tools/livre-fhd.json"
FEAT = ("fh-feats-en", "feat", "fh:feat:en:auspicious")
SOUS = {"Moonkeeper": ("Sorcerer", "moonkeeper.md"), "College of Banners": ("Bard", "college-of-banners.md"), "Silent Blade": ("Rogue", "silent-blade.md"), "Spell Rigger": ("Rogue", "spell-rigger.md")}
# ce que la fiche compte d'un don et que son chapitre ne dit qu'en mots : les caractéristiques qu'il monte
DONS = {"Auspicious": ("origin", None, 2, None), "Battlefield Tactician": ("general", "Level 4+, Charisma 13+", 3, ["int", "wis", "cha"]),
        "Battlefield Master": ("general", "Level 4+, Charisma 13+, Battlefield Tactician", 3, None), "Body Forge Adept": ("general", "Level 4+", 3, ["con", "wis"])}
ORDRE = ["species", "subclass", "feat", "spell", "item", "language", "training", "ritual", "gem", "catalyst", "ammunition"]

slug = lambda n: re.sub(r"[^a-z0-9]+", "-", n.lower().replace("’", "")).strip("-")
lit = lambda p: json.loads(p.read_text())


def couche(nom, _su={}):
    if nom not in _su: _su[nom] = lit(fhpc / f"layers/{nom}.layer.json")
    return _su[nom]


def sans_exemple(r):
    """⛔ PUBLIC : l'exemple d'un sort nomme des personnages de la table. Il reste où il est, le livre ne le prend pas."""
    d = r.get("data", {}).get("description")
    return {**r, "data": {**r["data"], "description": re.sub(r"\n\nExample\.[^\n]*", "", d)}} if d else r


def clair(x):
    """Un morceau de chapitre, en texte simple. La même lecture que celle de la fiche (outils/regles.py)."""
    x = re.sub(r"<[^>]+>|^-{3,}$", "", x, flags=re.M); x = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", x)
    rangs = lambda m: "\n\n".join(f"{c[0]}. " + ". ".join(y for y in c[1:] if y) for c in ([y.strip() for y in l.strip("| ").split("|")] for l in m[0].strip().split("\n")[2:]))
    x = re.sub(r"(?:^\|.*\n?)+", lambda m: rangs(m) + "\n\n", x, flags=re.M)
    x = re.sub(r"\*+|^> ?|^- ", "", x, flags=re.M)
    return re.sub(r"\n{3,}", "\n\n", "\n\n".join(" ".join(p.split()) for p in x.split("\n\n"))).strip()


def sous_classe(nom):
    classe, fichier = SOUS[nom]; t = (CHAP / fichier).read_text(); l = []
    for niveau, corps in re.findall(r"^## Level (\d+)[^\n]*\n(.*?)(?=^## |\Z)", t.split("<nav")[0], re.S | re.M):
        titre = re.search(rf"^## Level {niveau} — (.+)$", t, re.M); morceaux = re.split(r"^### (.+)$", corps, flags=re.M)
        if titre: morceaux = [morceaux[0], titre[1], morceaux[0], *morceaux[1:]]
        l += [{"level": int(niveau), "name": n.strip(), "text": clair(x)} for n, x in zip(morceaux[1::2], morceaux[2::2])]
    lunes = {}
    for m in re.finditer(r"^\| \*\*([\w-]+)\*\* \| \w+ \|((?: [^|]+\|){5})$", t, re.M) if nom == "Moonkeeper" else ():
        for n, s in enumerate(m[2].strip("| ").split("|")): lunes.setdefault(m[1], {}).setdefault(str(3 if n < 2 else 2 * n + 1), []).append(s.strip().replace("Rary's ", ""))
    return {"name": nom, "slug": slug(nom), "data": {"name": nom, "level": 3, "class_id": f"srd:class:en:{classe.lower()}", "class_keys": [classe], "features": l, **({"spells_always_prepared": lunes} if lunes else {})}}


def don(nom):
    cat, pre, n, abil = DONS[nom]; chap = (CHAP / "feats.md").read_text()
    texte = clair(re.search(rf"^{'#' * n} {nom}[^\n]*\n(?:<span[^\n]*\n)?(.*?)(?=^##)", chap, re.S | re.M)[1])
    return {"name": nom, "slug": slug(nom), "data": {"name": nom, "category": cat, **({"prerequisite": pre} if pre else {}), **({"ability_increase": {"from": abil, "amount": 1, "max": 20}} if abil else {}), "description": texte}}


def tables(x):
    """Les tables d'un morceau, à part : [{ head, rows }], et le morceau sans elles."""
    cases = lambda l: [clair(c) for c in l.strip().strip("|").split("|")]
    lues = [[l for l in t.strip().split("\n")] for t in re.findall(r"(?:^\|.*(?:\n|\Z))+", x, re.M)]
    return [{"head": cases(t[0]), "rows": [cases(l) for l in t[2:]]} for t in lues], re.sub(r"(?:^\|.*(?:\n|\Z))+", "", x, flags=re.M)


def objet(nom, corps):
    m = re.match(r"\*\(([^)]*)\)\* — ([^·\n]+) · ([^\n]+)\n", corps); rarete = m[3].split(" · ")[-1]
    la, reste = tables(corps[m.end():]); att = bool(re.search("requires attunement", rarete)); rarete = re.sub(r"\s*\(requires attunement\)|^rarity ", "", rarete)
    return {"name": nom, "slug": slug(nom), "data": {"name": nom, "category": "wondrous", "rarity": rarete[0].upper() + rarete[1:], "attunement": att, "description": clair(reste), **({"tables": la} if la else {})}}


def rituel(nom, corps):
    dit = re.match(r"\s*\*([^\n]+)\*\n", corps); points = dict(re.findall(r"^- \*\*([^*]+):\*\* ([^\n]+(?:\n  +[^\n]+)*)", corps, re.M))
    la, reste = tables(corps[dit.end():] if dit else corps)
    return {"name": nom, "slug": slug(nom), "data": {"name": nom, **({"blurb": clair(dit[1])} if dit else {}), "facts": {k: clair(v) for k, v in points.items()}, "description": clair(re.sub(r"^- \*\*[^*]+:\*\* [^\n]+(?:\n  +[^\n]+)*\n", "", reste, flags=re.M)), **({"tables": la} if la else {})}}


def morceaux(fichier, niveau, de, a):
    """Les entrées d'un chapitre entre deux titres : [(nom, corps)]."""
    t = (CHAP / fichier).read_text(); t = t[t.index(de):t.index(a)]
    l = re.split(rf"^{'#' * niveau} (.+)$", t, flags=re.M)
    return list(zip(l[1::2], l[2::2]))


def reserve_aux(nom, classes):
    """« Cleric (Life Domain), Paladin », au chapitre des sorts : la sous-classe qu'une classe demande."""
    dites = re.search(rf"^## {nom}\n(?:\*[^\n]*\*\n)?\n\*[^\n]*?\* · \*([^\n]*)\*$", (CHAP / "spells.md").read_text(), re.M)[1].split(", ")
    if sorted(re.sub(r" \(.*", "", c) for c in dites) != sorted(classes): sys.exit(f"{nom} : le chapitre et la couche ne disent pas les mêmes classes")
    return dict(re.fullmatch(r"(\w+) \((.*)\)", c).groups() for c in dites if "(" in c)


def recueille():
    livre = {g: {} for g in ORDRE}
    for genre, sources in BUILDER.items():
        for nom, la, garde in sources:
            for i, r in couche(nom)["records"][la].items():
                if garde(i, r): livre[genre][i] = {**sans_exemple(r), "de": [nom, la]}
    for i, r in livre["species"].items():
        r.setdefault("name", "Hoddon")
        r["avec"] = {"fh-fiche-en/species": couche("fh-fiche-en")["records"]["species"][i]}
    for genre, nom in (("gem", "fh-gems-en"), ("ammunition", "fh-munitions-en")):  # leur place au catalogue de Wares
        for k, r in couche(nom)["records"]["shelving"].items():
            if r.get("op") != "patch": livre[genre][r["data"]["extends"]]["avec"] = {f"{nom}/shelving": {k: r}}
    for i, r in livre["spell"].items():
        if seules := reserve_aux(r["name"], r["data"]["classes"]): r["subclass_only"] = seules
    for nom in SOUS: livre["subclass"][f"fh:subclass:en:{slug(nom)}"] = sous_classe(nom)
    for nom in DONS: livre["feat"][f"fh:feat:en:{slug(nom)}"] = don(nom)
    livre["feat"][FEAT[2]]["avec"] = {f"{FEAT[0]}/{FEAT[1]}": couche(FEAT[0])["records"][FEAT[1]][FEAT[2]]}
    for nom, corps in morceaux("magic-items.md", 2, "## Harvest Chalice", "## Every magic item"): livre["item"][f"fh:item:en:{slug(nom)}"] = objet(nom, corps.lstrip("\n"))
    for nom, corps in morceaux("dark-rituals.md", 3, "## 5. The Rituals", "## 6. The odds"): livre["ritual"][f"fh:ritual:en:{slug(nom)}"] = rituel(nom, corps)
    return livre


def ecrit(livre):
    LIGNES.mkdir(exist_ok=True)
    for g, l in livre.items(): (LIGNES / f"{g}.json").write_text(json.dumps(l, ensure_ascii=False, indent=1) + "\n")


def lu():
    return {g: lit(LIGNES / f"{g}.json") for g in ORDRE}


def places(livre):
    """Où va chaque ligne dans le builder : (couche, genre, identifiant, enregistrement)."""
    for g, l in livre.items():
        for i, r in l.items():
            if "de" in r: yield (*r["de"], i, {k: v for k, v in r.items() if k not in ("de", "avec", "subclass_only") and not (k == "name" and r.get("op") == "patch")})
            for ou, x in r.get("avec", {}).items():
                nom, la = ou.split("/")
                if la == "shelving": yield from ((nom, la, k, v) for k, v in x.items())
                else: yield nom, la, i, x


def pour_les_generateurs(livre):
    """Ce que le livre dit des couches que fhpc sait refaire : ses générateurs le lisent, pour ne jamais effacer le livre."""
    dit = {}
    for nom, la, i, r in places(livre):
        if nom in REFAITES: dit.setdefault(nom, {}).setdefault(la, {})[i] = r
    return json.dumps(dit, ensure_ascii=False, indent=1) + "\n"


def verse(livre):
    touchees = set(); (fhpc / GENERATEURS).write_text(pour_les_generateurs(livre))
    for nom, la, i, r in places(livre):
        la_bas = couche(nom)["records"][la]
        if i not in la_bas or sans_exemple(la_bas[i]) != r: la_bas[i] = r; touchees.add(nom)
    for nom in touchees: (fhpc / f"layers/{nom}.layer.json").write_text(json.dumps(couche(nom), ensure_ascii=False, indent=2) + "\n")
    print("couches changées :", ", ".join(sorted(touchees)) or "aucune")


def verifie(livre):
    fautes = [f"builder, {nom} : {i} ne dit pas ce que dit le livre" for nom, la, i, r in places(livre) if sans_exemple(couche(nom)["records"][la].get(i, {})) != r]
    if (fhpc / GENERATEURS).read_text() != pour_les_generateurs(livre): fautes.append(f"builder, {GENERATEURS} : pas à jour, relancer verse")
    la_bas = recueille()
    for g in ORDRE:
        for i in {**livre[g], **la_bas[g]}:
            if i not in livre[g]: fautes.append(f"{g} : {i} manque au livre")
            elif i not in la_bas[g]: fautes.append(f"{g} : {i} n'est qu'au livre")
            elif livre[g][i] != la_bas[g][i]: fautes.append(f"{g} : {i} diffère de son chapitre ou de sa couche")
    comptes = {g: len(l) for g, l in livre.items()}
    dit = re.search(r"CONTENU_FATE = \{(.*?)\}", (PAGE / "livres.js").read_text())[1]
    if {k.strip(): int(v) for k, v in (x.split(":") for x in dit.split(","))} != comptes: fautes.append(f"livres.js : CONTENU_FATE ne compte pas comme le livre {comptes}")
    for g, l in livre.items():
        for i, r in l.items():
            d = r.get("data", {})
            if g in ("feat", "item", "spell", "ritual") and not d.get("description"): fautes.append(f"{i} : pas de texte")
            if g == "subclass" and not all(f["text"] for f in d["features"]): fautes.append(f"{i} : une capacité sans texte")
        for n, c in Counter(r["name"] for r in l.values()).items():
            if c > 1 and g != "catalyst": fautes.append(f"{g} : deux fois {n}")
    print("\n".join(fautes) if fautes else f"FHD {VERSION} : {sum(comptes.values())} lignes, d'accord avec le builder, les chapitres et la page des livres. {comptes}")
    sys.exit(bool(fautes))


if __name__ == "__main__":
    geste = sys.argv[1] if fhpc else sys.exit(__doc__)
    if geste == "recueille": ecrit(recueille())
    elif geste in ("verse", "verifie"): globals()[geste](lu())
    else: sys.exit(__doc__)
