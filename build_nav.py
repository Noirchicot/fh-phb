#!/usr/bin/env python3
"""L'arbre du menu de marge, DÉRIVÉ — il ne se tient plus à la main.

🔴 CE QUE ÇA REMPLACE, ET POURQUOI. `docs/javascripts/fh-home.js` portait une
   table `GROUPS` écrite à la main qui doublait l'arborescence du site : un
   titre, ses pages, et pour chaque page une liste de titres avec leurs ancres.
   Audit du 2026-09-04 contre les ancres réelles du site construit : **12 ancres
   mortes sur 26 entrées**, dont les CINQ du groupe Destiny, plus un libellé
   périmé (« Class Modifications » pour un chapitre renommé). Rien ne rougissait :
   une ancre morte ne casse pas une page, elle mène ailleurs.

⭐ LA RÈGLE QUI EN SORT. Une arborescence ne se recopie pas, elle se dérive.
   Ce script lit les DEUX sources qui font autorité — le `nav:` de `mkdocs.yml`
   pour l'ordre et les noms, les fichiers de `docs/` pour les titres — et écrit
   `docs/javascripts/fh-nav.js`. Il n'invente aucun nom et ne recopie aucune ancre.

⛔ LES ANCRES NE SONT PAS DEVINÉES. Un titre en Markdown passe par le `slugify`
   de Python-Markdown, celui-là même que MkDocs emploie pour poser l'`id` ; un
   titre en HTML brut porte déjà son `id`, on le lit. Réimplémenter la
   slugification produirait des ancres crédibles et fausses — la variété la plus
   coûteuse (j'en ai fabriqué une ce matin, en ratant `index.md` avec un motif
   trop serré).

📐 LES RANGS SONT CEUX D'ERIC : `R` la racine (les quatre menus), `B` la page,
   `SB` une page-fille (le dossier frère d'une page-menu), `SSB` un titre dedans.
   `SB2` une sous-classe, rangée SOUS sa classe (Eric, 2026-12-09 : « range
   chaque subclass sous la classe, un lvl d'arborescence en dessous »).
   ⛔ Un rang n'est pas un nom de page : il dit la profondeur, rien d'autre.
"""
import json, pathlib, re, sys
import yaml
from markdown.extensions.toc import slugify

ROOT = pathlib.Path(__file__).parent
DOCS = ROOT / "docs"
SORTIE = DOCS / "javascripts" / "fh-nav.js"

# mkdocs.yml porte des tags `!!python/name:` que SafeLoader refuse. On ne veut
# que le `nav:` — on neutralise ces tags plutôt que d'autoriser le loader plein.
class _Loader(yaml.SafeLoader): pass
_Loader.add_multi_constructor("tag:yaml.org,2002:python/name:", lambda l, s, n: None)
_Loader.add_multi_constructor("tag:yaml.org,2002:python/object", lambda l, s, n: None)

_H_MD = re.compile(r"^(#{2,3})\s+(.+?)\s*(?:\{\s*#([\w-]+)[^}]*\})?\s*$", re.M)
_H_HTML = re.compile(r"<h([2-4])\b[^>]*\bid=\"([^\"]+)\"[^>]*>(.*?)</h\1>", re.S | re.I)
_BALISE = re.compile(r"<[^>]+>")


def _texte_rendu(titre):
    """Le titre tel que le LECTEUR le lit — c'est lui que MkDocs slugifie.

    🔴 CORRIGÉ AVANT LA PREMIÈRE LIVRAISON, et c'est l'épreuve qui l'a trouvé :
       slugifier le markdown BRUT produisait 7 ancres fausses sur 586, du genre
       `#dragonbornhttpswwwdndbeyondcomspecies1751435-dragonborn` — un lien
       entier avalé dans l'ancre. Elles étaient crédibles : la bonne longueur, le
       bon début, et un site qui se construit sans broncher. Seule la
       confrontation aux `id` du site CONSTRUIT les a montrées."""
    t = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", titre)   # [texte](url) -> texte
    t = _BALISE.sub("", t)                                # <span …>FH</span> -> FH
    t = t.replace("**", "").replace("`", "")
    t = re.sub(r"(?<!\*)\*(?!\*)", "", t)
    return " ".join(t.split())


def _titres(md_path):
    """Les titres d'une page, avec l'ancre que le site leur donnera vraiment."""
    if not md_path.exists():
        return []
    txt = md_path.read_text(encoding="utf-8")
    trouves = []
    for m in _H_MD.finditer(txt):
        niveau, titre, ancre = len(m.group(1)), m.group(2).strip(), m.group(3)
        titre = _texte_rendu(re.sub(r"\{[^}]*\}$", "", titre).strip())
        trouves.append((m.start(), niveau, titre, ancre or slugify(titre, "-")))
    for m in _H_HTML.finditer(txt):
        titre = _texte_rendu(m.group(3))
        if titre:
            trouves.append((m.start(), int(m.group(1)), titre, m.group(2)))
    trouves.sort()
    return [{"n": n, "titre": t, "ancre": a} for _, n, t, a in trouves]


def _page(chemin_md, nom):
    """Une page du nav : son url, ses titres, et ses pages-filles s'il y en a.

    ⭐ LA RÈGLE DES FILLES, dérivée et non déclarée : une page `X.md` qui a un
       dossier frère `X/` possède les pages de ce dossier. C'est ce que la passe
       produit déjà pour `classes`, `species` et `arcana` — le menu le lit au
       lieu qu'on le redise."""
    md = DOCS / chemin_md
    slug = chemin_md[:-3]
    url = ("" if slug == "index" else slug.replace("/index", "") + "/")
    noeud = {"rang": "B", "titre": nom, "url": url, "titres": _titres(md)}
    dossier = DOCS / slug
    if dossier.is_dir():
        filles = []
        for f in sorted(dossier.glob("*.md")):
            if f.name == "index.md":
                continue
            t = _titres(f)
            h1 = re.search(r"^#\s+(.+)$", f.read_text(encoding="utf-8"), re.M)
            # ⛔ Le H1 passe par le MÊME rendu que les titres. Sans lui, une page
            #    dont le titre est un lien — `# [Dragonborn](https://…)`, ce que
            #    le manuscrit écrit pour six espèces — entrerait au menu avec sa
            #    syntaxe crue. Et son nom ne correspondrait plus à celui du
            #    sommaire de la page-menu, donc le dédoublonnage le raterait :
            #    une seule omission produisait DEUX défauts à deux endroits.
            filles.append({"rang": "SB",
                           "titre": (_texte_rendu(h1.group(1)) if h1 else f.stem.title()),
                           "url": f"{slug}/{f.stem}/",
                           "titres": t})
        if filles:
            noeud["filles"] = filles
            # 🔴 UNE PAGE-MENU NOMME SES FILLES DEUX FOIS. `classes.md` porte un
            #    `## Barbarian` par classe — l'entrée de son sommaire — ET un
            #    dossier `classes/barbarian.md`. Rendus tels quels, les douze
            #    classes paraissent deux fois dans le menu : une fois en ancre,
            #    une fois en page. Mesuré à la première livraison.
            # ⭐ La PAGE l'emporte sur l'ancre : elle mène plus loin. On retire
            #    donc les titres qui ne font que redire un nom de fille — par
            #    comparaison des noms, pas par position ni par un compte.
            noms = {f["titre"].strip().lower() for f in filles}
            noeud["titres"] = [t for t in noeud["titres"]
                               if t["titre"].strip().lower() not in noms]
    return noeud


# ⭐ LA SOUS-CLASSE DIT ELLE-MÊME SA CLASSE. Chaque page de sous-classe FH ouvre
#    sur `*A Fate's Hand Sorcerer subclass — …*` : c'est cette ligne, lue par le
#    joueur, qui range la page. Rien n'est recopié dans un tableau à part.
_SOUS_CLASSE = re.compile(r"^\*A Fate's Hand (\w+) subclass\b", re.M)


def _ranger_sous_classes(pages):
    """Retire du rang B les pages de sous-classe et les accroche sous leur classe.

    ⛔ Une sous-classe dont la classe est introuvable ARRÊTE la passe : la laisser
       au rang B en silence referait exactement le défaut qu'on corrige ici."""
    classes = {}
    for p in pages:
        for f in p.get("filles", []):
            classes[f["titre"].strip().lower()] = (p, f)
    gardees = []
    for p in pages:
        md = DOCS / (p["url"].rstrip("/") + ".md") if p["url"] else None
        m = _SOUS_CLASSE.search(md.read_text(encoding="utf-8")) if md and md.exists() else None
        if not m:
            gardees.append(p)
            continue
        cle = m.group(1).lower()
        if cle not in classes:
            sys.exit(f"  !!  {p['url']} se dit sous-classe de « {m.group(1)} », "
                     f"classe absente du menu")
        menu, classe = classes[cle]
        classe.setdefault("filles", []).append(
            {"rang": "SB2", "titre": p["titre"], "url": p["url"], "titres": p["titres"]})
        # Le sommaire de la page-menu nomme aussi la sous-classe (un `###` sous
        # sa classe) : même règle que pour les classes, la page l'emporte.
        menu["titres"] = [t for t in menu["titres"]
                          if t["titre"].strip().lower() != p["titre"].strip().lower()]
    return gardees


def main():
    conf = yaml.load((ROOT / "mkdocs.yml").read_text(encoding="utf-8"), Loader=_Loader)
    arbre = []
    for entree in conf["nav"]:
        (nom, valeur), = entree.items()
        if isinstance(valeur, str):                      # une page seule à la racine
            arbre.append({"rang": "R", "titre": nom, "url": valeur[:-3].replace("index", "") ,
                          "pages": [_page(valeur, nom)]})
            continue
        pages = []
        for sous in valeur:                              # un menu racine
            (n2, v2), = sous.items()
            if isinstance(v2, str):
                pages.append(_page(v2, n2))
        pages = _ranger_sous_classes(pages)
        arbre.append({"rang": "R", "titre": nom, "url": pages[0]["url"] if pages else "",
                      "pages": pages})

    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    SORTIE.write_text(
        "/* ⛔ FICHIER GÉNÉRÉ par build_nav.py — ne pas éditer à la main.\n"
        "   Il dérive du `nav:` de mkdocs.yml et des titres de docs/.\n"
        "   Une correction se fait à la SOURCE, jamais ici : ce fichier est\n"
        "   réécrit à chaque passe et toute retouche serait perdue en silence. */\n"
        "window.FH_NAV = " + json.dumps(arbre, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")

    r = sum(1 for _ in arbre)
    b = sum(len(x["pages"]) for x in arbre)
    sb = sum(len(p.get("filles", [])) for x in arbre for p in x["pages"])
    sb2 = sum(len(f.get("filles", [])) for x in arbre for p in x["pages"] for f in p.get("filles", []))
    t = sum(len(p["titres"]) for x in arbre for p in x["pages"]) \
      + sum(len(f["titres"]) for x in arbre for p in x["pages"] for f in p.get("filles", []))
    print(f"  ok  fh-nav.js              <- mkdocs.yml + docs/  "
          f"({r} R · {b} B · {sb} SB · {sb2} SB2 · {t} titres)")


if __name__ == "__main__":
    main()
