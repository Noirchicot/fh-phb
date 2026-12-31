/* Le détail d'un score (Eric, 31/12) : « Dans les caracs je veux voir : les rolls = base, les inheritance bonus (+1/+2 ou +1 x3), les +
   associés aux feats, les + associés aux évènements exceptionnels ou objets magiques, et bien sûr le total final, cela doit être
   consultable dans la fiche, mais aussi visible dans l'expert. » Une seule façon de compter, pour Manage et pour la fiche. */
import { AB, NOMS, mod, caracsPortees } from "./calcul.js";
import { lisJournal } from "./journal.js";

const somme = (l) => l.reduce((t, x) => t + x.n, 0);
const METHODES = { fh3d6: "FH 3D6", "4d6": "4D6", standard: "Standard array", free: "Free" };
/** @param {{doc:object, depart:object, fiche:object, hausses?:{n:number, i:number, plus:number, don?:string}[], boites?:object|null}} p
    doc : le document (ses choix de création, son journal) ; depart : la fiche de sa création ; fiche : la fiche après ses niveaux et
    ses événements, sans ce qu'il porte ; hausses : ce que chaque niveau ou don ajouté a monté (rejoue) ; boites : ce qu'il porte.
    @returns {{nom:string, clef:string, base:{n:number, mot:string, sous:string}, heritage:number, dons:{mot:string, sous:string, n:number}[],
      autres:{mot:string, sous:string, n:number, dm?:string, objet?:boolean}[], total:number, mod:number}[]} la somme de chaque ligne est le total */
export function detailDesCaracs({ doc, depart, fiche, hausses = [], boites = null }) {
  const ch = doc?.build?.choices || [], val = (p) => ch.find((c) => c.path === p)?.value, j = doc?.build ? lisJournal(doc) : { niveaux: {}, evenements: [] };
  const portes = boites ? caracsPortees(fiche, boites) : [], methode = METHODES[val("abilities.mode")] || "";
  return NOMS.map((nom, i) => {
    const k = AB[i].toLowerCase(), jet = val(`abilities.${k}`), ne = jet != null && Number.isFinite(Number(jet)), heritage = ne ? Number(val(`background.boost.${k}`)) || 0 : 0;
    const base = ne ? { n: Number(jet), mot: "Rolls", sous: methode } : { n: depart.abil[i], mot: "At the start", sous: "As the sheet was copied" }, dons = [], autres = [];
    /* ce que la création a donné d'autre : un don d'origine, un trait de l'espèce */
    if (ne && depart.abil[i] !== base.n + heritage) dons.push({ mot: "Other creation choices", sous: "Species, origin feat", n: depart.abil[i] - base.n - heritage });
    for (const h of hausses.filter((h) => h.i === i)) dons.push(h.don ? { mot: h.don, sous: "Feat added outside the levels", n: h.plus } : { mot: j.niveaux[h.n]?.pris?.hausse?.[0] || "Level gained", sous: `Level ${h.n}`, n: h.plus });
    for (const e of j.evenements.filter((e) => e.ab === AB[i])) autres.push({ mot: e.note || "Changed here", sous: e.dm ? "Validated by the DM" : "Noted under Tweaks & Cheats", n: Number(e.by) || 0, ...(e.dm ? { dm: e.dm } : {}) });
    /* un score ne passe ni ses bornes ni ce que le rejeu a retenu : l'écart se dit, pour que la somme soit le total */
    const ecart = fiche.abil[i] - (base.n + heritage + somme(dons) + somme(autres)); if (ecart) autres.push({ mot: "Other changes", sous: "Limits of the score, or a choice no longer held", n: ecart });
    for (const o of portes.filter((o) => o.i === i)) autres.push({ mot: o.nom, sous: o.fixe ? `Worn: sets the score to ${o.fixe}` : "Worn", n: o.plus, objet: true });
    const total = base.n + heritage + somme(dons) + somme(autres);
    return { nom, clef: AB[i], base, heritage, dons, autres, total, mod: mod(total) };
  });
}
