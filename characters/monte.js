/* ══ UN NIVEAU DE PLUS ══════════════════════════════════════════════════════════
   Eric, 27/12 : « Manage permet de level up un perso. » Ici, le calcul seul : ce qu'un niveau demande de choisir
   (`etapes`), et la fiche qui en sort (`monte`). Aucun écran, aucun réseau : manage.js s'en charge.
   Les règles viennent du SRD et du site (niveaux.js, sorts-srd.js), les options d'un livre viennent de la campagne.

   choix : { classe, pris: { étape: [noms] }, points: { compétence: rangs montés }, pv: null | le dé lancé }
   livres : { dons, sorts, sous } par nom, remplis par manage.js à mesure qu'on choisit */
import { N, abDOutil, jourDe, offert } from "./regles-jeu.js";
import SRD from "./listes.js"; // le SRD, et les sorts que Fate's Hand ajoute
import SORTS from "./sorts.js";
import TRAITS from "./traits.js";
import { AB, GROUPS, groupesDe, NOMS, RANGS, acSansArmure, evolue, incante, mod, tourDe, INCANTE } from "./calcul.js";
import { avecSesClasses } from "./classe-livre.js";
import { FATE, citeFate, deLOrigine } from "./sources.js";
import { A_CINQ, CHOIX, COPISTES, ECOLES, EFFETS, INVOCATIONS, LIES, LIGNEES, META_DES_DONS, POINTS, SAIT, SORTS_DES_DONS, entraine, optionsDe, saitDuLivre } from "./capacites.js";

export const cle = (t) => t.replace(/['’]/g, "’").toLowerCase();
/** Un nom de sort, comparable. Le SRD tait le nom du mage devant certains sorts, le livre le dit : c'est le même sort. */
const DU_SRD = new Set(Object.keys(SRD).map(cle));
const cleSort = (t) => { const p = cle(t), court = /^\p{L}+’s (.+)$/u.exec(p)?.[1]; return court && !DU_SRD.has(p) && DU_SRD.has(court) ? court : p; };
const pareil = (l, n) => l.some((x) => cleSort(x) === cleSort(n)), sans = (l, m) => l.filter((x) => !pareil(m, x));
const PLEIN = ["Bard", "Cleric", "Druid", "Sorcerer", "Wizard"], DEMI = ["Paladin", "Ranger"], JOUR = ["Cleric", "Druid"]; // JOUR : la liste entière, choisie chaque jour
/* une classe du livre de la campagne dit son rythme elle-même (classe-livre.js), et choisit ses sorts chaque jour */
const rythme = (nom) => N.classes[nom]?.rythme, plein = (nom) => PLEIN.includes(nom) || rythme(nom) === "plein", demi = (nom) => DEMI.includes(nom) || rythme(nom) === "demi", chaqueJour = (nom) => JOUR.includes(nom) || Boolean(rythme(nom));
const DEGATS = ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"], DES_DONS = /^feats?$/i;
export const APPRENTIS = /^(Araag|Elestu)/; // Fast Learner : +2 aux niveaux 3 et 6
/** Eric, 28/12 : le Rogue pris en seconde classe reçoit les 4 points libres de son Expertise de niveau 1. Le premier Rogue les a
    déjà : ils sont payés dans ses 6 points liés, qu'une seconde classe ne reçoit jamais. */
export const EXPERTISE_SECONDE = { Rogue: 4 };
const traits = (f) => f.traits.flatMap(([, l]) => l), trait = (f, n) => traits(f).find(([x]) => cle(x) === cle(n));
const ligneDe = (c) => ({ res: {}, dit: {}, ...N.classes[c.nom].niv[c.n - 1] });
export const maitrise = (n) => 2 + Math.floor((n - 1) / 4);

/* ── qui il est ── */
/** @returns {{nom:string, n:number, sous?:string, groupe?:string}[]} ses classes ; le groupe : la lune, la terre de sa sous-classe */
export function classes(f) {
  if (f.prog) return structuredClone(f.prog.classes);
  const l = f.cls.split(", ").map((c) => { const [, nom, n] = /^(.*) (\d+)$/.exec(c); return { nom, n: Number(n) }; }).filter((c) => N.classes[c.nom]), dits = traits(f).map(([, d]) => cle(d || ""));
  for (const s of (f.sub || "").split(", ").filter(Boolean)) { const c = l.find((c) => !c.sous && N.classes[c.nom].sous.some(([x]) => cle(x) === cle(s))) || l.find((c) => !c.sous && c.n >= 3); if (c) c.sous = s; }
  for (const c of l) { const g = Object.keys(N.classes[c.nom].sous.find(([x]) => c.sous && cle(x) === cle(c.sous))?.[3] || {}).find((g) => g && dits.some((d) => d.startsWith(cle(g)))); if (g) c.groupe = g; }
  return l;
}
/** Une sous-classe, d'où qu'elle vienne : { nom, de, caps: [[niveau, nom, texte, ligne du livre?]], sorts: {groupe: {niveau: [noms]}}, page? } */
function sousDe(c, livres) {
  if (!c.sous) return null;
  const s = N.classes[c.nom].sous.find(([x]) => cle(x) === cle(c.sous)); if (s) return { nom: s[0], de: s[1], caps: s[2], sorts: s[3] };
  const b = Object.entries(livres.sous).find(([n]) => cle(n) === cle(c.sous))?.[1]; if (!b) return { nom: c.sous, de: "", caps: [], sorts: {}, vide: 1 };
  const sorts = {}; for (const x of b.features || []) for (const [n, l] of Object.entries(x.spells || {})) sorts[n] = [...(sorts[n] || []), ...l];
  return { nom: c.sous, de: b.livre, page: b.page, caps: (b.features || []).map((x) => [x.level, x.name, x.text, x]), sorts: Object.keys(sorts).length ? { "": sorts } : {}, vide: !b.features?.length };
}
const SANS_TEXTE = /^(Ability Score Improvement|Epic Boon|Spellcasting|Weapon Mastery|Metamagic|Eldritch Invocations|Expertise|Fighting Style|Additional Fighting Style|Languages)$|Subclass$/;
/** Les capacités gagnées exactement à ce niveau de la classe : [nom, texte, de la sous-classe ?, ligne du livre] */
const gagne = (c, livres) => [...N.classes[c.nom].cap.filter(([n]) => n === c.n).map(([, nom, x]) => [nom, x, false]), ...(sousDe(c, livres)?.caps || []).filter(([n]) => n === c.n).map(([, nom, x, b]) => [nom, x, true, b])];
const a = (c, mot) => ligneDe(c).f.some((x) => x.startsWith(mot)) || N.classes[c.nom].cap.some(([n, nom]) => n === c.n && nom === mot);

/* ── les emplacements ── */
const copiste = (c) => COPISTES[c.sous];
const lance = (c) => plein(c.nom) || demi(c.nom) || c.nom === "Warlock" || (copiste(c) && c.n >= 3);
export function emplacements(cl) {
  const l = cl.filter((c) => lance(c) && c.nom !== "Warlock" && !copiste(c)?.rang), seul = l.length === 1;
  const rang = l.reduce((t, c) => t + (plein(c.nom) ? c.n : demi(c.nom) ? Math.ceil(c.n / 2) : seul ? Math.ceil(c.n / 3) : Math.floor(c.n / 3)), 0);
  return rang ? N.classes.Bard.niv[Math.min(20, rang) - 1].slots.slice() : [];
}
/** Le plus haut rang de sort que cette classe, seule, sait préparer. */
export const rangMax = (c) => (!lance(c) ? 0 : c.nom === "Warlock" ? ligneDe(c).pacte[1] : copiste(c)?.rang ? copiste(c).rang(c.n) : emplacements([c]).length);
const caracDe = (c) => (copiste(c) ? 3 : INCANTE[c.nom]);
/** Eric, 29/12 : « Process différent pour le mago, le clerc ou le sorcier. Certains doivent constituer un spellbook, d'autres doivent
    choisir leur pool de sorts. » Ce que tient chaque classe qui lance, et comment : `genre` "connus" (elle sait ses sorts), "jour"
    (elle prépare chaque jour dans toute sa liste), "livre" (un grimoire, où elle prépare) ; `rang` : le plus haut rang qu'elle prépare ;
    `liste` : celle de ses tours ; `listes` : celles de ses sorts ; `toujours` : ceux que sa sous-classe ou une capacité de la classe tient toujours prêts. */
export const magieDe = (f, livres) => classes(f).filter(lance).map((c) => { const cl = copiste(c) ? ["Wizard"] : [c.nom];
  return { classe: c.nom, n: c.n, sous: c.sous || "", genre: c.nom === "Wizard" ? "livre" : chaqueJour(c.nom) ? "jour" : "connus", rang: rangMax(c), liste: cl[0], listes: c.nom === "Bard" && c.n >= 10 ? ["Bard", "Cleric", "Druid", "Wizard"] : cl, toujours: [...sortsPrets(c, livres).flatMap(([, m]) => m), ...[...compteurs([c], f, livres).values()].flatMap((d) => (d.s || []).filter(([, r]) => !r).map(([n]) => n))] }; }); // et ceux d'une capacité, sans compteur (Druidic : Speak with Animals)
const compte = (c, quoi) => (c.n < 1 ? 0 : copiste(c) ? copiste(c)[quoi](c.n) : lance(c) ? ligneDe(c)[quoi] || 0 : 0);

/* ── les sorts ── */
const enDes = (dice) => (/^\d+d\d+$/.test(dice || "") ? dice.split("d").map(Number) : null);
/* L'origine d'une ligne du livre de la campagne se lit à sa place (sources.js), pas une deuxième fois au bout du texte. */
const sansOrigine = (d) => (d.origin ? d.description.replace(/\n\nOrigin[^\n]*$/, "") : d.description);
const duLivre = (d) => ({ l: d.level, t: d.casting_time, r: d.range.replace(/ feet\b| foot\b/, " ft."), c: d.components, d: d.duration, ...(d.save_ability ? { s: d.save_ability.toUpperCase() } : {}), ...(d.cast_type === "attack" ? { atk: 1 } : {}), ...(d.ritual ? { rit: 1 } : {}),
  ...(enDes(d.damage?.[0]?.dice) ? { dm: d.damage.slice(0, 2).filter((x) => enDes(x.dice)).map((x) => [...enDes(x.dice), x.types[0], 0]) } : {}), ...(enDes(d.healing?.dice) ? (d.healing.modifier ? { h: enDes(d.healing.dice) } : { de: [...enDes(d.healing.dice), "healing"] }) : {}), ...(enDes(d.extra?.dice) ? { de: [...enDes(d.extra.dice), d.extra.what] } : {}), ...(d.higher ? { up: d.higher } : {}),
  k: d.school_key[0].toUpperCase() + d.school_key.slice(1), own: 1, ...(d.src || d.origin ? { src: d.src || deLOrigine(d.origin) } : {}), x: sansOrigine(d) });
/** Les lignes que le livre de la campagne donne à cette fiche, à la place de ce qu'elle disait d'elles : le document gardé au serveur ne
    bouge pas, c'est ce qu'on en montre qui suit le livre. Un druide et un clerc y trouvent aussi ce qu'ils peuvent préparer. */
export function avecLeLivre(f, lignes) {
  const sp = f.spells, siens = sp ? [...sp.cantrips, ...sp.known, ...(sp.only || []), ...(sp.livre || []), ...Object.keys(f.textes?.sorts || {})] : [], dons = f.traits.flatMap(([, l]) => l), t = { ...f.textes, sorts: { ...f.textes?.sorts }, traits: { ...f.textes?.traits } };
  for (const { kind, name, line, data: d } of lignes) {
    /* une ligne encore à écrire n'efface pas le texte qu'il avait */
    if (kind === "spell") { const k = siens.find((n) => cle(n) === cle(name)) || name, su = line === "to write" && (t.sorts[k] || SORTS[k])?.x; t.sorts[k] = { ...duLivre(d), de_: avecSesClasses(name, d.class_keys), ...(su ? { x: su } : {}) }; }
    else { const don = dons.find(([n]) => cle(n) === cle(name)); if (don) { const k = don[2]?.x || don[0]; t.traits[k] = { ...(t.traits[k] || TRAITS[k]), x: d.description, own: 1 }; } }
  }
  return { ...f, textes: t };
}
/** La ligne d'un sort telle que la fiche l'écrit ; sans texte quand ni le SRD ni un livre ouvert ne l'a. */
export function sortDe(nom, livres, rang = 1) {
  const de = (o) => o[nom] || Object.entries(o).find(([n]) => cleSort(n) === cleSort(nom))?.[1], s = de(SRD); if (s) { const { de_, sous_, ...e } = s; return e; }
  const b = de(livres.sorts); if (b?.description) return duLivre(b); const d = de(SORTS); if (d?.x) return d;
  return { l: b?.level ?? rang, t: "Action", r: "See the book", c: "", d: "See the book", x: `Neither the SRD nor a book shared in this campaign has its text. Your DM can say where ${nom} is printed.` };
}
/** Ce qu'une classe peut apprendre : [nom, rang, école, rituel, action, livre?] */
export function lesSorts(listes, livres, { min = 1, max, ecoles, rituel, action } = {}) {
  const ok = (l, k, r, t) => l >= min && l <= max && (!ecoles || ecoles.includes(k)) && (!rituel || r) && (!action || /^Action/.test(t)), l = [];
  for (const [n, s] of Object.entries(SRD)) if (listes.some((c) => offert(s, c)) && ok(s.l, s.k, s.rit, s.t)) l.push({ nom: n, rang: s.l, sous: [s.fh && FATE[0], s.k, s.t, s.d.startsWith("Conc") && "Concentration", s.rit && "Ritual"].filter(Boolean).join(", "), x: s.x });
  for (const [n, s] of Object.entries(livres.sorts)) if ((s.class_keys || []).some((c) => listes.includes(c)) && s.level >= min && s.level <= max && !l.some((x) => cleSort(x.nom) === cleSort(n)) && (s.school_key ? ok(s.level, s.school_key[0].toUpperCase() + s.school_key.slice(1), s.ritual, s.casting_time) : !(ecoles || rituel || action))) l.push({ nom: n, rang: s.level, sous: s.livre, livre: s.livre, x: s.description });
  return l.sort((x, y) => x.rang - y.rang || x.nom.localeCompare(y.nom));
}

/* ── les conditions d'un don, d'une invocation ── */
/** @returns {string} ce qui manque ; vide quand tout y est. Ce qu'on ne sait pas lire est laissé au DM. */
export function manque(pre, f, { lvl = f.lvl, sorcier = 0 } = {}) {
  if (!pre) return "";
  /* un don qui en suit un autre, et les marques d'Eberron : une seule, et leurs suites */
  const marque = traits(f).some(([n]) => /^(Mark of |Aberrant Dragonmark$)/.test(n));
  for (const p of pre.split(/[,;] /)) {
    if (/^Can['’]t Have Another Dragonmark/.test(p) ? marque : p === "Any Dragonmark Feat" && !marque) return p;
    const suit = /^(?!Any |Can['’]t )(.+) Feat$/.exec(p)?.[1]; if (suit && !/ or /.test(suit) && !trait(f, suit)) return p;
  }
  for (const p of pre.split(/[,;] (?=Level|a |[A-Z][\w ’]+(?:Feature|Training|Invocation|Tactician)|(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\b)/)) {
    let m; const c = NOMS.map((n, i) => (p.includes(n) ? i : -1)).filter((i) => i >= 0);
    if ((m = /Level (\d+)\+ Warlock/.exec(p)) && sorcier < Number(m[1])) return p;
    if ((m = /Level (\d+)\+$/.exec(p)) && lvl < Number(m[1])) return p;
    if (/13\+/.test(p) && c.length && !c.some((i) => f.abil[i] >= 13)) return p;
    if (/Spellcasting/.test(p) && !f.mag) return p;
    if ((m = /(Light|Medium|Heavy|Shield)( Armor)? Training/.exec(p)) && !f.train[0].includes(m[1])) return p;
    if ((m = /^(.*) Invocation$/.exec(p)) && !trait(f, m[1])) return p;
    if (/Battlefield Tactician/.test(p) && !trait(f, p)) return p;
    if (/Cantrip That Deals Damage/.test(p) && !toursADegats(f, /Attack Roll/.test(p)).length) return p;
  }
  return "";
}
const toursADegats = (f, jet) => (f.spells?.cantrips || []).filter((n) => { const e = SORTS[n] || SRD[n]; return e?.dm && (!jet || e.atk); });

/* ── ce que chaque don sait donner ── */
const donDe = (nom, livres) => { const d = N.dons[nom]; if (d) return { ...d, de: d.de || (/one ability score of your choice by 1/.test(d.x) ? [0, 1, 2, 3, 4, 5] : /Increase your ([\w, ]+?) score by 1/.test(d.x) ? NOMS.map((n, i) => (/Increase your ([\w, ]+?) score by 1/.exec(d.x)[1].includes(n) ? i : -1)).filter((i) => i >= 0) : null) };
  const b = livres.dons[nom]; return b && { cat: b.category, pre: b.prerequisite, x: b.description, own: 1, livre: b.origin ? "" : b.livre, uses: b.sheet_uses, de: b.ability_increase ? b.ability_increase.from.map((k) => AB.indexOf(k.toUpperCase())) : null }; };
const ASI = "Ability Score Improvement";
/** Les dons d'une catégorie : ceux du SRD, de Fate's Hand et des livres ouverts, avec ce qui manque pour les prendre. */
function lesDons(cats, f, livres, lvl) {
  const eu = (n) => trait(f, n) && !/^(Skilled|Magic Initiate|Elemental Adept)$/.test(n), l = [];
  for (const [n, d] of Object.entries(N.dons)) if (cats.includes(d.cat) && n !== ASI) l.push({ nom: n, sous: [d.fh && FATE[0], d.pre?.replace(/^Fighting Style Feature$/, "")].filter(Boolean).join(", "), cat: d.cat, x: d.x, non: eu(n) ? "Already taken" : manque(d.pre, f, { lvl }) });
  for (const [n, d] of Object.entries(livres.dons)) if (cats.includes(d.category) && !N.dons[n]) l.push({ nom: n, sous: [d.livre, d.prerequisite?.replace(/^Fighting Style Feature$/, "")].filter(Boolean).join(", "), livre: d.livre, cat: d.category, x: d.description, non: eu(n) ? "Already taken" : manque(d.prerequisite, f, { lvl }) });
  return l.sort((x, y) => Boolean(x.non) - Boolean(y.non) || x.nom.localeCompare(y.nom));
}

/* ══ CE QU'IL FAUT CHOISIR ══════════════════════════════════════════════════════ */
/** Le personnage au niveau d'après, dans la classe choisie : { avant, apres: les classes, c: celle qui monte, n: son niveau } */
export function cible(f, choix) {
  /* Eric, 28/12, Modify my character : « Ajouter enlever des feats ». Un don pris HORS des niveaux (choix.hors) : personne ne monte,
     la classe n'est là que pour ce qu'un don lui demande ; le niveau, la maîtrise et les capacités restent ce qu'ils sont. */
  if (choix.hors) { const l = classes(f); return { avant: l, apres: l, c: l.find((x) => x.nom === choix.classe) || l[0], neuve: false, n: f.lvl, hors: true }; }
  const avant = classes(f), apres = structuredClone(avant); let c = apres.find((x) => x.nom === choix.classe); const neuve = !c;
  if (neuve) apres.push(c = { nom: choix.classe, n: 0 }); c.n++;
  const p = choix.pris; if (p.sous?.[0]) c.sous = p.sous[0]; if (p.groupe?.[0]) c.groupe = p.groupe[0];
  return { avant, apres, c, neuve, n: f.lvl + 1 };
}
/** Les classes qu'il peut monter ou ajouter : [{ nom, n, non }] ; non : le 13 qui manque. */
export function classesOuvertes(f) {
  const l = classes(f), treize = (nom) => { const k = N.classes[nom], i = k.prim.map((x) => AB.indexOf(x.toUpperCase())), bon = k.mode === "any" ? i.some((j) => f.abil[j] >= 13) : i.every((j) => f.abil[j] >= 13); return bon ? "" : `${k.prim.map((x) => NOMS[AB.indexOf(x.toUpperCase())]).join(k.mode === "any" ? " or " : " and ")} 13`; };
  const siens = l.map((c) => treize(c.nom)).find(Boolean);
  return { siennes: l, autres: Object.keys(N.classes).filter((n) => !N.classes[n].ferme && !l.some((c) => c.nom === n)).map((nom) => ({ nom, non: siens ? `Your ${l.find((c) => treize(c.nom)).nom} levels ask for ${siens} first` : treize(nom) && `Asks for ${treize(nom)}` })) };
}
/** Le rang Expert s'achète au niveau 4 ; plus tôt avec Bard 2, Ranger 2 ou Rogue 1, et avec le Scholar du Wizard 2 sur ses six compétences seulement. */
const EXPERTS = (cl, lvl) => { const partout = lvl >= 4 || cl.some((c) => (c.nom === "Bard" && c.n >= 2) || (c.nom === "Ranger" && c.n >= 2) || c.nom === "Rogue"), savant = cl.some((c) => c.nom === "Wizard" && c.n >= 2); return (n) => partout || (savant && LIES.Wizard.includes(n)); };
/** Le prochain niveau de cette classe qui donne des caractéristiques ou un don, au-delà de celui qu'il a. */
export const prochainDon = (c) => { for (let n = c.n + 1; n <= 20; n++) if (a({ ...c, n }, ASI) || a({ ...c, n }, "Epic Boon")) return n; return null; };
export const COUT = { "": 0, "½": 1, "1": 2, "2": 4 }, RANG = ["", "½", "1", "2"], MOTS = { "": "Untrained", "½": "Novice", "1": "Adept", "2": "Expert" };

/** Les étapes, dans l'ordre ; elles changent avec les choix déjà faits. Une étape :
    { id, titre, mot, genre: "liste" | "scores" | "points" | "pv", n: combien, liste: [{nom, sous, x, non}], oubli?: étape facultative, bon: est-elle finie,
      facultatif?: ce niveau n'y donne rien à prendre, mais on peut y changer quelque chose (un sort, un tour, des points) }
    Eric, 28/12 : « Il y a des étapes optionnelles comme déplacer des free points dans skills. […] Changer un sort, ça varie d'une
    classe à l'autre. Mais il faut qu'on comprenne que c'est optionnel. » */
export function etapes(f, choix, livres) {
  const { avant, apres, c, neuve, n: lvl, hors } = cible(f, choix), k = N.classes[c.nom], l = [], pris = choix.pris;
  /* ce qui a été pris dans un livre refermé depuis (rejoue.js, comble) garde sa place parmi les options */
  const liste = (id, titre, mot, combien, options, plus = {}) => { const fermes = (pris[id] || []).filter((n) => livres.fermes?.has(cle(n)) && !options.some((o) => o.nom === n)); if (fermes.length) options = [...options, ...fermes.map((nom) => ({ nom, sous: "In a book that is closed for now" }))]; if ((combien < 1 && !plus.facultatif) || !options.length) return null; const p = (pris[id] || []).filter((n) => options.some((o) => o.nom === n)).slice(0, combien), e = { id, titre, mot, genre: "liste", n: combien, liste: options, pris: p, bon: p.length === Math.min(combien, options.filter((o) => !o.non).length), ...plus }; l.push(e); return e; };
  const s = sousDe(c, livres), caps = hors ? [] : gagne(c, livres);
  /* Eric, 28/12 : « je ne vois pas de "manage spells" ». Un tour ou un sort changé HORS des niveaux (choix.quoi === "sorts") : un de
     ceux qu'il sait pour un autre de la même liste, comme un niveau le permet ; le compte ne bouge pas, rien d'autre non plus. Le
     magicien copie dans son grimoire, le clerc et le druide choisissent chaque jour : eux n'échangent que leurs tours. */
  if (hors && choix.quoi === "espece") return l; // l'espèce d'un personnage recopié (plus bas, `changeDEspece`) : tout est déjà choisi
  if (hors && choix.quoi === "sorts") {
    if (!lance(c)) return l;
    const deja = [...(f.spells?.cantrips || []), ...(f.spells?.known || []), ...(f.spells?.livre || []), ...(f.spells?.only || [])], prets = sortsPrets(c, livres).flatMap(([, m]) => m), cl = copiste(c) ? ["Wizard"] : [c.nom], max = rangMax(c);
    const secrets = c.nom === "Bard" && c.n >= 10 ? ["Bard", "Cleric", "Druid", "Wizard"] : cl, de = (n) => SRD[n]?.de_ || livres.sorts[n]?.class_keys || [];
    const oubliT = (f.spells?.cantrips || []).filter((n) => de(n).some((x) => cl.includes(x))), oubliS = c.nom === "Wizard" || chaqueJour(c.nom) ? [] : (f.spells?.known || []).filter((n) => !pareil(prets, n) && !/^(lune|nr|smite|fe|steed)$/.test(f.spells.free?.[n] || "") && de(n).some((x) => secrets.includes(x)));
    if (oubliT.length) liste("tours", "Cantrips", `From the ${cl[0]} list. They cost no slot.`, pris["oubli:tours"]?.length || 0, sans2(lesSorts(cl, livres, { min: 0, max: 0 }), [...deja, ...prets, ...(copiste(c)?.fixes || [])]), { oubli: { id: "oubli:tours", titre: "Swap a cantrip", liste: oubliT.map((nom) => ({ nom })), pris: pris["oubli:tours"] || [] }, facultatif: true });
    if (oubliS.length) liste("sorts", "Spells", `Up to level ${max}, from the ${secrets.length > 1 ? "Bard, Cleric, Druid and Wizard lists" : `${secrets[0]} list`}.`, pris["oubli:sorts"]?.length || 0, sans2(lesSorts(secrets, livres, { max }), [...deja, ...prets]), { oubli: { id: "oubli:sorts", titre: "Swap a spell", liste: oubliS.map((nom) => ({ nom, sous: `Level ${sortDe(nom, livres).l}` })), pris: pris["oubli:sorts"] || [] }, facultatif: true });
    return l;
  }
  /* un don hors des niveaux : lui, la caractéristique qu'il monte, ses sorts, ses points ; rien de ce qu'un niveau fait choisir */
  if (hors) {
    liste("hausse", "A feat", "Outside of your levels: a gift, a boon, a reward.", 1, lesDons(["origin", "general", "dragonmark", "fighting-style", "epic-boon"], f, livres, lvl));
    const d = pris.hausse?.[0]; if (d) { scoreDuDon(d); sortsDuDon(d); if (typeof POINTS[d] === "number" && f.rules !== "srd") points(); }
    return l;
  }

  /* `choix.dessous` (rejoue.js, Manage) : un niveau plus bas attend encore ce choix, il ne se redemande pas ici */
  const plusBas = (id) => Boolean(choix.dessous?.includes(`${id}:${c.nom}`));
  if (c.n === 3 || (c.n > 3 && !avant.find((x) => x.nom === c.nom)?.sous && !plusBas("sous"))) liste("sous", `${c.nom} subclass`, "It shapes every level to come.", 1, [...k.sous.map(([nom, de, sc]) => ({ nom, sous: citeFate(de), x: sc.filter(([n]) => n === 3).map(([, n, x]) => `${n}. ${x}`).join("\n\n") })), ...Object.entries(livres.sous).filter(([, b]) => b.class_keys?.includes(c.nom)).map(([nom, b]) => ({ nom, sous: b.livre, livre: b.livre, x: b.features?.length ? b.features.filter((x) => x.level === 3).map((x) => `${x.name}. ${x.text}`).join("\n\n") : null }))]);
  const groupes = Object.keys(s?.sorts || {}).filter(Boolean);
  if (groupes.length && !avant.find((x) => x.nom === c.nom)?.groupe && !plusBas("groupe")) liste("groupe", s.nom === "Moonkeeper" ? "Your moon" : "Your land", s.nom === "Moonkeeper" ? "Its spells are always ready." : "Its spells are always ready. The rules let you change land after a Long Rest; the sheet keeps this one.", 1, groupes.map((nom) => ({ nom, sous: Object.values(s.sorts[nom])[0].join(", "), x: Object.entries(s.sorts[nom]).map(([n, m]) => `Level ${n}. ${m.join(", ")}`).join("\n\n") })));

  /* caractéristiques ou don */
  const boon = a(c, "Epic Boon"), hausse = boon || a(c, ASI);
  if (hausse) {
    liste("hausse", boon ? "Epic boon" : "Ability scores or a feat", boon ? "Or any other feat you qualify for." : "Two points in your scores, or a feat.", 1, [...(boon ? lesDons(["epic-boon"], f, livres, lvl) : []), { nom: ASI, sous: "One score by 2, or two scores by 1", x: N.dons[ASI].x }, ...lesDons(["general", "origin", "dragonmark"], f, livres, lvl)]);
    const d = pris.hausse?.[0], don = d && d !== ASI && donDe(d, livres), plafond = don?.cat === "epic-boon" ? 30 : 20;
    if (d === ASI) l.push({ id: "scores", titre: "Your scores", mot: "Two points: both in one score, or one in two.", genre: "scores", n: 2, max: 20, abil: f.abil, pris: pris.scores || [], bon: (pris.scores || []).length === 2 });
    else scoreDuDon(d);
    if (d) sortsDuDon(d);
  }
  /* style de combat, options d'une capacité */
  if (caps.some(([n]) => /Fighting Style$/.test(n))) {
    const extra = { Ranger: "Druidic Warrior", Paladin: "Blessed Warrior" }[c.nom], txt = k.cap.find(([, n]) => n === "Fighting Style")?.[2] || "";
    liste("style", "Fighting style", "A feat for the way you fight.", 1, [...lesDons(["fighting-style"], f, livres, lvl), ...(extra ? [{ nom: extra, sous: c.nom, x: optionsDe(txt).find(([n]) => n === extra)?.[1] || "" }] : [])]);
    if (SORTS_DES_DONS[pris.style?.[0]]) sortsDuDon(pris.style[0]);
  }
  for (const [nom, x] of caps) if (CHOIX.test(x)) liste(`option:${nom}`, nom, /Rest/.test(x.split(/\n/)[0]) ? "You can change it after a rest." : "One of these, for good.", 1, optionsDe(x).map(([nom, x]) => ({ nom, sous: "", x })));
    else if (nom === "Elemental Affinity") liste(`option:${nom}`, nom, "The damage type of your dragon.", 1, ["Acid", "Cold", "Fire", "Lightning", "Poison"].map((nom) => ({ nom, sous: "Resistance to it, and more damage with it" })));
  /* métamagie, invocations */
  const metas = c.nom === "Sorcerer" && a(c, "Metamagic") ? 2 : 0, invoc = c.nom === "Warlock" ? ligneDe(c).invocations - (c.n > 1 ? k.niv[c.n - 2].invocations : 0) : 0;
  liste("meta", "Metamagic", "Two ways to bend your spells.", metas, lesMetas(f, []));
  const futur = { ...f, traits: [...f.traits, ["", (pris.invoc || []).map((n) => [n, ""])]] };
  liste("invoc", "Eldritch invocations", invoc > 1 ? `${invoc} more secrets of your patron.` : "One more secret of your patron.", invoc, Object.entries(N.invocations).filter(([n]) => !trait(f, n)).map(([nom, i]) => ({ nom, sous: i.pre || "", x: i.x, non: manque(i.pre, futur, { sorcier: c.n }) })).sort((x, y) => Boolean(x.non) - Boolean(y.non)));
  for (const n of pris.invoc || []) if (SORTS_DES_DONS[n]) sortsDuDon(n);
  if ((pris.invoc || []).includes("Lessons of the First Ones")) { liste("lecon", "Lessons of the First Ones", "An origin feat.", 1, lesDons(["origin"], f, livres, lvl)); if (SORTS_DES_DONS[pris.lecon?.[0]]) sortsDuDon(pris.lecon[0]); }

  /* tours et sorts */
  if (lance(c)) {
    const deja = [...(f.spells?.cantrips || []), ...(f.spells?.known || []), ...(f.spells?.livre || []), ...(f.spells?.only || [])], prets = sortsPrets(c, livres).flatMap(([, m]) => m), av = { ...c, n: neuve ? 0 : c.n - 1 }, cl = copiste(c) ? ["Wizard"] : [c.nom], max = rangMax(c);
    const secrets = c.nom === "Bard" && c.n >= 10 ? ["Bard", "Cleric", "Druid", "Wizard"] : cl, sorts = compte(c, "sorts") - (copiste(c) && c.n === 3 ? 0 : compte(av, "sorts")), option = [pris["option:Primal Order"]?.[0], pris["option:Divine Order"]?.[0]].some((o) => /^(Magician|Thaumaturge)$/.test(o)) ? 1 : 0;
    const tours = compte(c, "cantrips") - (copiste(c) && c.n === 3 ? 0 : compte(av, "cantrips")) + option, oubliT = !neuve && c.n > 1 && (f.spells?.cantrips || []).filter((n) => (SRD[n]?.de_ || []).some((x) => cl.includes(x))), rend = pris["oubli:tours"]?.length || 0;
    liste("tours", "Cantrips", `From the ${cl[0]} list. They cost no slot.`, tours + rend, sans2(lesSorts(cl, livres, { min: 0, max: 0 }), [...sans(deja, pris["oubli:tours"] || []), ...prets, ...(copiste(c)?.fixes || [])]), oubliT?.length ? { oubli: { id: "oubli:tours", titre: "Swap a cantrip", liste: oubliT.map((nom) => ({ nom })), pris: pris["oubli:tours"] || [] }, facultatif: !tours } : {});
    if (c.nom === "Wizard") {
      liste("sorts", "Your spellbook", "Two spells join the book. You prepare from it every day.", neuve ? 6 : 2, sans2(lesSorts(["Wizard"], livres, { max }), deja));
      const ecole = ECOLES[c.sous], neuf = max > (c.n > 1 ? rangMax({ ...c, n: c.n - 1 }) : 0); if (ecole && (c.n === 3 || (c.n > 3 && neuf))) liste("ecole", `${ecole} spells`, "Free, for your spellbook.", c.n === 3 ? 2 : 1, sans2(lesSorts(["Wizard"], livres, { max: c.n === 3 ? 2 : max, ecoles: [ecole] }), [...deja, ...(pris.sorts || [])]));
      const livre = [...(f.spells?.livre || f.spells?.known || []), ...(pris.sorts || [])], duRang = (r, act) => livre.filter((n) => { const e = sortDe(n, livres); return e.l === r && (!act || e.t === "Action"); }).map((nom) => ({ nom, sous: "In your spellbook" }));
      if (c.n === 18) { liste("maitre1", "Spell Mastery, level 1", "Cast at will, at its lowest level.", 1, duRang(1, 1)); liste("maitre2", "Spell Mastery, level 2", "Cast at will, at its lowest level.", 1, duRang(2, 1)); }
      if (c.n === 20) liste("signature", "Signature spells", "Two level 3 spells, each cast once per rest without a slot.", 2, duRang(3));
    } else if (!chaqueJour(c.nom)) {
      const rendS = pris["oubli:sorts"]?.length || 0, oubliS = !neuve && (f.spells?.known || []).filter((n) => !pareil(prets, n) && !/^(lune|nr|smite|fe|steed)$/.test(f.spells.free?.[n] || "") && (SRD[n]?.de_ || livres.sorts[n]?.class_keys || []).some((x) => secrets.includes(x)));
      const doubles = neufsPrets(c, livres).filter((n) => pareil(f.spells?.known || [], n) && SRD[n]?.de_.includes(c.nom)).length; // un sort appris qui devient toujours prêt laisse sa place
      liste("sorts", "Spells", `Up to level ${max}, from the ${secrets.length > 1 ? "Bard, Cleric, Druid and Wizard lists" : `${secrets[0]} list`}.`, sorts + doubles + rendS, sans2(lesSorts(secrets, livres, { max }), [...sans(deja, pris["oubli:sorts"] || []), ...prets]), oubliS?.length ? { oubli: { id: "oubli:sorts", titre: "Swap a spell", liste: oubliS.map((nom) => ({ nom, sous: `Level ${sortDe(nom, livres).l}` })), pris: pris["oubli:sorts"] || [] }, facultatif: !(sorts + doubles) } : {});
      if (caps.some(([n]) => n === "Magical Discoveries")) liste("trouvailles", "Magical Discoveries", "From the Cleric, Druid or Wizard list, always ready.", 2, sans2(lesSorts(["Cleric", "Druid", "Wizard"], livres, { min: 0, max }), [...deja, ...(pris.sorts || [])]));
      const arcane = c.nom === "Warlock" && { 11: 6, 13: 7, 15: 8, 17: 9 }[c.n]; if (arcane) liste("arcane", "Mystic Arcanum", `One level ${arcane} spell, cast once per Long Rest without a slot.`, 1, lesSorts(["Warlock"], livres, { min: arcane, max: arcane }));
    }
  }
  /* compétences : le SRD donne des maîtrises et des expertises, Fate's Hand des points */
  if (f.rules === "srd") maitrises(); else points();
  /* le SRD : une compétence de plus, puis l'Expertise dans ce qu'on maîtrise déjà ou qu'on vient de prendre */
  function maitrises() {
    const toutes = groupesDe("srd").flatMap(([, x]) => x || []), rangs = (n) => rangDe(f, n), skilled = [pris.hausse?.[0], pris.lecon?.[0]].filter((d) => d === "Skilled").length;
    const mot = (n) => ({ nom: n, sous: NOMS[AB.indexOf(toutes.find(([x]) => x === n)?.[1] || N.outils[n])] }), classe = c.nom === "Barbarian" && c.n === 3 || neuve && ["Artificer", "Bard", "Ranger", "Rogue"].includes(c.nom);
    if (classe) liste("apprend", "One more skill", `From the ${c.nom} list. You add your Proficiency Bonus to it.`, 1, k.comp.filter((n) => !rangs(n)).map(mot));
    if (skilled) liste("skilled", "Skilled", "Three skills or tools, in any combination.", 3 * skilled, [...toutes.map(([n]) => n), ...Object.keys(N.outils)].filter((n) => !rangs(n) && !pris.apprend?.includes(n)).map(mot));
    const combien = { Bard: { 2: 2, 9: 2 }, Rogue: { 1: 2, 6: 2 }, Ranger: { 2: 1, 9: 2 }, Wizard: { 2: 1 } }[c.nom]?.[c.n] || 0, neufs = [...(pris.apprend || []), ...(pris.skilled || [])];
    liste("expert", "Expertise", c.nom === "Wizard" ? "Scholar: twice your Proficiency Bonus in one of these." : "Twice your Proficiency Bonus in a skill you already have.", combien, toutes.map(([n]) => n).filter((n) => (rangs(n) === 2 || neufs.includes(n)) && (c.nom !== "Wizard" || LIES.Wizard.includes(n))).map(mot));
  }
  function points() {
  const dons = [pris.hausse?.[0], pris.lecon?.[0]].filter(Boolean), [libres, lies] = hors ? [0, 0] : k.pts[c.n - 1], multi = neuve && { Artificer: 1, Bard: 1, Ranger: 1, Rogue: 1 }[c.nom], expert = EXPERTS(apres, lvl), outil = neuve && outilLie(f, c.nom, expert, pris.instrument?.[0]);
  /* Eric, 27/12 : « Skills, on gagne des free points en montant de level ; certaines races, certaines classes : renvoyer le choix dans skills » */
  const venus = [["kept from before", f.prog?.points], [`${c.nom} ${c.n}`, multi ? EXPERTISE_SECONDE[c.nom] || 0 : libres], [`level ${lvl}`, !hors && lvl % 4 === 0 ? 2 : 0], ["Fast Learner", !hors && APPRENTIS.test(f.esp) && (lvl === 3 || lvl === 6) ? 2 : 0], [c.sous, !hors && POINTS[c.sous]?.[c.n]],
    ...dons.map((d) => [d, typeof POINTS[d] === "number" ? POINTS[d] : 0]), ["a tool already known", outil?.rendu]].filter(([, n]) => n), libre = venus.reduce((t, [, n]) => t + n, 0);
  const lie = multi ? 2 : lies;
  /* Fate's Hand éclate « Musical Instrument » en trois outils : le barde pris en seconde classe dit lequel, ou garde le mot du SRD */
  if (neuve && c.nom === "Bard" && N.anciens["Musical Instrument"]) liste("instrument", "Musical Instrument", "The two bound tool points of a new Bard go to this one. Until you pick, the sheet says Musical Instrument.", 1, Object.keys(N.outils).filter((n) => /^Instrument/.test(n)).map((nom) => ({ nom, sous: NOMS[AB.indexOf(N.outils[nom])] })), { facultatif: true, bon: true });
  const e = pointsDe(f, choix, { libre, lie, parmi: multi ? k.comp : LIES[c.nom] || [], mot: multi ? `${c.nom} list` : { Barbarian: "Primal Knowledge", Wizard: "Scholar" }[c.nom] || c.nom, expert, outil });
  if (libre + lie) l.push({ ...e, venus }); else if (e.retrait || e.pris.length) l.push({ ...e, venus, facultatif: true });
  }
  if (c.nom === "Ranger" && c.n === 2) liste("langues", "Languages", "Deft Explorer gives you two.", 2, langues(f));
  l.push({ id: "pv", titre: "Hit Points", mot: "", genre: "pv", de: k.de, con: null, bon: choix.pv !== undefined });
  return l;

  /** La caractéristique qu'un don monte d'un point, quand il laisse le choix. */
  function scoreDuDon(d) { const don = d && d !== ASI && donDe(d, livres), plafond = don?.cat === "epic-boon" ? 30 : 20; if (don?.de?.length) liste("scores", `${d}: one score`, `Up by 1, to a maximum of ${plafond}.`, 1, don.de.map((i) => ({ nom: AB[i], sous: `${NOMS[i]}, ${f.abil[i]} to ${Math.min(plafond, f.abil[i] + 1)}`, non: f.abil[i] >= plafond ? "Already at its maximum" : d === "Resilient" && f.prof.includes(i) ? "You are proficient in this save already" : "" }))); }
  function sortsDuDon(d) {
    const me = META_DES_DONS[d]; if (me) liste(`meta:${d}`, `${d}: Metamagic`, `Two ways to bend your spells, paid first with the ${me.res[2]} points of this feat.`, me.n, lesMetas(f, pris.meta || []));
    const x = SORTS_DES_DONS[d]; if (!x) return; const deja = [...(f.spells?.cantrips || []), ...(f.spells?.known || []), ...(pris.tours || []), ...(pris.sorts || [])], toutes = ["Bard", "Cleric", "Druid", "Sorcerer", "Warlock", "Wizard"];
    if (x.listes?.length > 1) liste(`liste:${d}`, `${d}: the list`, "Your two cantrips and your spell come from it.", 1, x.listes.map((nom) => ({ nom })));
    const de = x.listes?.length > 1 ? pris[`liste:${d}`] : x.listes || toutes; if (!de?.length) return;
    if (x.tours) liste(`tours:${d}`, `${d}: cantrips`, "", x.tours, sans2(lesSorts(de, livres, { min: 0, max: 0 }), deja));
    if (x.un) liste(`un:${d}`, `${d}: ${x.un.n > 1 ? "spells" : "one spell"}`, x.un.rituel ? "Level 1, with the Ritual tag." : "Level 1. Once per Long Rest without a slot.", x.un.n, sans2(lesSorts(de, livres, { max: 1, ecoles: x.un.ecoles, rituel: x.un.rituel }), [...deja, ...(x.fixes || [])]));
  }
}
const sans2 = (l, m) => l.filter((o) => !pareil(m, o.nom));
const lesMetas = (f, prises) => Object.entries(N.metamagies).filter(([n]) => !connaitMeta(f, n) && !prises.includes(n)).map(([nom, m]) => ({ nom, sous: `${m.cout} Sorcery Point${m.cout > 1 ? "s" : ""}`, x: m.x }));
const connaitMeta = (f, n) => trait(f, n) || new RegExp(n.replace(/ Spell$/, "")).test(trait(f, "Metamagic Adept")?.[1] || "");
const langues = (f) => N.langues.filter((n) => !f.train[3].split(", ").includes(n)).map((nom) => ({ nom, sous: "Language" }));
/** Les sorts toujours prêts de la sous-classe, jusqu'à ce niveau : [[niveau, [noms]]] */
const sortsPrets = (c, livres) => { const s = sousDe(c, livres), g = s && (s.sorts[c.groupe] || s.sorts[""]); return g ? Object.entries(g).map(([n, m]) => [Number(n), m]).filter(([n]) => n <= c.n) : []; };
const neufsPrets = (c, livres) => sortsPrets(c, livres).filter(([n]) => n === c.n || (c.n === 3 && n < 3)).flatMap(([, m]) => m);

/* ── les points ── une ligne par compétence ou outil : son rang, et ce qu'on y ajoute.
   Points liés gagnés après la création (règle d'Eric, 2026-12-27) : ils montent leur liste jusqu'au plus haut rang permis,
   et ceux qui ne peuvent plus y finir un rang deviennent libres. */
const rangDe = (f, n) => RANG.indexOf((f.sk[n]?.[1] ?? f.tools.find((t) => t[0] === n)?.[3]) || "");
/** Le prix du rang suivant, 0 s'il n'y en a pas ou s'il n'est pas encore permis. */
const suivant = (n, r, expert) => (r < 2 || (r === 2 && expert(n)) ? COUT[RANG[r + 1]] - COUT[RANG[r]] : 0);
/** L'outil que donne une seconde classe : deux points liés, posés d'office. Rend les rangs gagnés et les points devenus libres. */
function outilLie(f, classe, expert, instrument) {
  const n = { Artificer: "Tinker’s Tools", Rogue: "Thieves’ Tools", Bard: instrument || "Musical Instrument" }[classe]; if (!n) return { rendu: 0 };
  const r = rangDe(f, n); let plus = 0, reste = 2; for (let p; (p = suivant(n, r + plus, expert)) && p <= reste; plus++) reste -= p;
  return { n, plus, rendu: reste };
}
function pointsDe(f, choix, { libre, lie, parmi, mot, expert, outil }) {
  const p = choix.points || {}, rang = (n) => rangDe(f, n) + (outil?.n === n ? outil.plus : 0), prix = (n, plus) => COUT[RANG[rang(n) + plus]] - COUT[RANG[rang(n)]];
  /* « A swap moves one free point: take it out of one skill or tool, put it in another. A skill you have trained never falls below
     Novice. » Un rang rendu (un nombre négatif) rend ses points au lot libre. */
  let dans = 0, hors = 0, repris = 0; for (const [n, plus] of Object.entries(p)) { if (plus < 0) repris -= prix(n, plus); else if (N.langues.includes(n)) hors += plus; else if (parmi.includes(n)) dans += prix(n, plus); else hors += prix(n, plus); }
  const garde = Math.max(0, lie - dans), peut = parmi.map((n) => suivant(n, rang(n) + (p[n] || 0), expert)).some((x) => x && x <= garde);
  const rendu = peut ? 0 : garde, resteLie = garde - rendu, reste = libre + rendu + repris - hors - Math.max(0, dans - lie);
  const une = (n, genre, ab) => { const r = rang(n), plus = p[n] || 0, cout = suivant(n, r + plus, expert); return { nom: n, ab, genre, r, plus, cout, monte: cout > 0 && cout <= reste + (parmi.includes(n) ? resteLie : 0), rend: plus > 0 || r + plus > 1, haut: expert(n) ? 3 : 2, non: r + plus === 2 && !expert(n) ? "Expert from level 4" : "" }; };
  const outils = [...new Set([...f.tools.filter((t) => t.length > 2).map((t) => t[0]), ...Object.keys(N.outils), ...Object.keys(p).filter((n) => N.anciens[n])])], abDe = (n) => f.sk[n]?.[2] || GROUPS.flatMap(([, l]) => l || []).find(([x]) => x === n)[1];
  const retrait = [...Object.keys(f.sk), ...f.tools.filter((t) => t.length > 2).map((t) => t[0])].some((n) => rang(n) + Math.min(0, p[n] || 0) > 1);
  return { id: "points", titre: "Skill points", genre: "points", libre, lie, rendu, repris, retrait, parmi, mot, reste, resteLie, bon: reste >= 0 && !resteLie, pris: Object.keys(p).filter((n) => p[n]),
    groupes: [...(lie ? [[mot, parmi.map((n) => une(n, "skill", abDe(n)))]] : []), ...(!libre && !rendu && !hors && !repris && !retrait ? [] : [...GROUPS.filter(([, l]) => l).map(([t, l]) => [t, l.map(([n, ab]) => une(n, "skill", f.sk[n]?.[2] || ab))]), ["Tools", outils.map((n) => une(n, "tool", f.tools.find((t) => t[0] === n)?.[1] || abDOutil(n)))],
      ["Languages", langues(f).map(({ nom }) => ({ nom, genre: "language", r: 0, plus: p[nom] || 0, cout: 1, monte: !p[nom] && reste >= 1 }))]])] };
}

/* ══ LA FICHE QUI EN SORT ═══════════════════════════════════════════════════════ */
/** Tout ce que ses classes comptent : clé de capacité → { o, r, s, plus }, pour une fiche donnée. */
function compteurs(cl, f, livres) {
  const m = f.abil.map(mod), tout = new Map();
  for (const c of cl) { const s = sousDe(c, livres), x = { n: c.n, m, t: ligneDe(c), pb: f.pb, sous: c.sous };
    for (const [n, nom, , b] of [...N.classes[c.nom].cap, ...(s?.caps || [])]) if (n <= c.n) { const d = SAIT[c.nom]?.[nom]?.(x) || (b && saitDuLivre(b, "l-" + cle(nom).replace(/\W+/g, "-"), x)); if (d) tout.set(`${c.nom}:${nom}`, d); } }
  return tout;
}
/** Le builder calcule ce que sa classe change, mais ne liste pas ses capacités : on les pose, avec leur texte, leurs boutons et
    leurs compteurs. Un choix déjà posé (« Divine Order: Protector ») n'est pas redit, un compteur du builder garde son nom. */
export function acquis(f) {
  const cl = classes(f), vide = { dons: {}, sorts: {}, sous: {} }, tous = compteurs(cl, f, vide), devant = [];
  for (const c of cl) {
    const s = sousDe(c, vide), poser = (titre, caps) => {
      const g = f.traits.find(([t]) => cle(t) === cle(titre)) || [titre, []], neufs = [];
      for (const [n, nom, texte] of caps) {
        if (n > c.n || SANS_TEXTE.test(nom) || traits(f).some(([x]) => cle(x) === cle(nom) || cle(x).startsWith(cle(nom) + ":")) || neufs.some(([x]) => x === nom)) continue;
        const d = tous.get(`${c.nom}:${nom}`), o = { ...d?.o }; TRAITS[nom] ||= { x: texte };
        for (const [i, r] of [d?.r, ...(d?.plus || [])].entries()) if (r) { const la = f.res.find((x) => x.k === r[0] || cle(x.n) === cle(r[1])); if (!la) f.res.push({ k: r[0], n: r[1], max: r[2], ...(r[3] ? { sr: r[3] } : {}), ...(r[4] ? { strip: r[4] } : {}) }); if (!i) o.res = la ? la.k : r[0]; }
        neufs.push([nom, `${c.nom} ${n}${o.a ? `, ${o.a}` : ""}`, o]);
      }
      g[1].unshift(...neufs); if (g[1].length) devant.push(g);
    };
    poser(c.nom, N.classes[c.nom].cap); if (s?.caps.length) poser(s.de === "Fate’s Hand" ? `${s.nom}, Fate’s Hand` : s.nom, s.caps);
    if (c.nom === "Barbarian") f.rage ||= Number(/\d+/.exec(ligneDe(c).dit["Rage damage"])[0]);
  }
  f.traits = [...devant, ...f.traits.filter((g) => !devant.includes(g))];
  /* ce qu'une capacité du niveau 1 donne d'autre, et que le builder ne compte pas encore : le sort toujours prêt (Druidic : « you always
     have the Speak with Animals spell prepared »), la langue (« You know Druidic »), la classe d'armure sans armure (Unarmored Defense) */
  for (const [nom, d] of tous) for (const [n, r] of d.s || []) {
    const sp = f.spells, e = SORTS[n]; if (!sp || !e || [...sp.cantrips, ...sp.known, ...(sp.only || [])].some((x) => cle(x) === cle(n))) continue;
    const k = r === "atwill" ? r : r && (f.res.find((x) => x.k === r) || f.res.find((x) => cle(x.n) === cle(d.r?.[1] || "")))?.k; // le compteur du builder garde sa clef
    (e.l ? sp.known : sp.cantrips).push(n); if (k && e.l) (sp.free ||= {})[n] ||= k;
  }
  if (cl.some((c) => c.nom === "Druid") && !f.train[3].split(", ").includes("Druidic")) f.train = f.train.map((t, i) => (i === 3 ? (t === "None" ? "Druidic" : `${t}, Druidic`) : t));
  if (!f.acFixe) f.ac = acSansArmure(f); // une classe d'armure fixée à la main par le MJ dans le builder reste la sienne
  return f;
}
/** Les rangs que ce niveau ajoute, par compétence : les points de Fate's Hand, ou les maîtrises et expertises du SRD. */
export function rangsPris({ points = {}, pris }) {
  const r = { ...points }; for (const n of [...(pris.apprend || []), ...(pris.skilled || [])]) r[n] = 2; for (const n of pris.expert || []) r[n] = (r[n] || 0) + 1; return r;
}
/** @returns {{fiche: object, prets: string[]}} un bloc `fiche` neuf, et les sorts d'hier qu'il faut remettre dans la préparation du jour */
export function monte(f0, choix, livres) {
  const { avant, apres, c, neuve, n: lvl, hors } = cible(f0, choix), k = N.classes[c.nom], pris = choix.pris, caps = hors ? [] : gagne(c, livres), pb = maitrise(lvl), s = sousDe(c, livres), prets = [];
  const abil = f0.abil.slice(), don = pris.hausse?.[0] && pris.hausse[0] !== ASI ? pris.hausse[0] : null, plafond = don && donDe(don, livres)?.cat === "epic-boon" ? 30 : 20;
  for (const x of pris.scores || []) { const i = AB.indexOf(x); abil[i] = Math.max(abil[i], Math.min(plafond, abil[i] + 1)); }
  for (const [n, l] of [["Primal Champion", [0, 2]], ["Body and Mind", [1, 4]]]) if (caps.some(([x]) => x === n)) for (const i of l) abil[i] = Math.max(abil[i], Math.min(25, abil[i] + 4));

  const f = structuredClone(evolue(f0, { abil, pb, lvl })), m = abil.map(mod), x = { n: c.n, m, t: ligneDe(c), pb, sous: c.sous }, textes = f.textes ||= {}; textes.sorts ||= {}; textes.traits ||= {};
  /* points de vie et dés de vie : le niveau gagné, avec ce que chaque niveau ajoute d'autre */
  const parNiveau = (trait(f0, "Tough") ? 2 : 0) + (trait(f0, "Dwarven Toughness") ? 1 : 0) + (trait(f0, "Draconic Resilience") && c.nom === "Sorcerer" ? 1 : 0);
  if (!hors) { f.max += Math.max(1, (choix.pv || k.de / 2 + 1) + m[2]) + parNiveau; const de = f.hd.find(([d]) => d === k.de); if (de) de[1]++; else f.hd.push([k.de, 1]); }
  f.score = f0.score && f0.score + pb - f0.pb; // zéro : un personnage SRD, qui n'a pas de Destin

  /* les capacités : leur texte, leurs boutons, leurs compteurs */
  const groupe = (titre) => { let g = f.traits.find(([t]) => cle(t) === cle(titre)); if (!g) { const i = f.traits.findIndex(([t]) => !avant.some((c) => t === c.nom || t.startsWith(c.sous || "?"))); f.traits.splice(i < 0 ? f.traits.length : i, 0, g = [titre, []]); } return g[1]; };
  const connu = (n) => TRAITS[n]?.x ?? textes.traits[n]?.x;
  const pose = (titre, nom, sous, texte, o = {}, own) => { const d = trait(f, nom); let cleT = nom; if (texte && connu(nom) !== texte) { if (connu(nom) !== undefined || d) cleT = `${nom}, ${c.nom}`; textes.traits[cleT] = { x: texte, ...(own ? { own: 1 } : {}) }; } groupe(titre).push([nom, sous, { ...o, ...(cleT === nom ? {} : { x: cleT }) }]); };
  const titreSous = s && (s.de === "Fate’s Hand" ? `${s.nom}, Fate’s Hand` : s.nom), dejaSous = s && f.traits.find(([t]) => t.startsWith(s.nom))?.[0], act = (o) => (o?.a ? `, ${o.a}` : "");
  const vieux = compteurs(avant, f0, livres), neufs = compteurs(apres, f, livres);
  for (const [nom, texte, sous, b] of caps) {
    if (SANS_TEXTE.test(nom)) continue;
    const opt = pris[`option:${nom}`]?.[0], choisi = opt && (optionsDe(texte).find(([n]) => n === opt)?.[1]), base = /^Improved (.*)$/.exec(nom)?.[1], suite = base && optionsDe(texte).find(([n]) => trait(f, base)?.[1].includes(n));
    const o = neufs.get(`${c.nom}:${nom}`)?.o || {}, t = choisi ? `${opt}. ${choisi}` : suite ? suite.join(". ") : texte;
    const lunaire = nom === "Lunar Embodiment" || /^Circle of the Land/.test(nom) ? c.groupe : "";
    pose(sous ? dejaSous || titreSous : c.nom, nom, [`${c.nom} ${c.n}${act(o)}`, opt || suite?.[0] || lunaire].filter(Boolean).join(", "), t, o, b && 1);
    EFFETS[nom]?.(f, x, opt); if (opt) EFFETS[opt]?.(f, x);
  }
  if (c.n === 3 && s?.vide) pose(titreSous, `${s.nom}, level 3`, `${c.nom} 3`, `Its features are not on the shelf yet: read them in ${s.de || "its book"}${s.page ? `, page ${s.page}` : ""}.`, {}, 1);
  else if (s?.vide && ligneDe(c).f.some((x) => /Subclass feature/i.test(x))) pose(dejaSous || titreSous, `${s.nom}, level ${c.n}`, `${c.nom} ${c.n}`, `Its features are not on the shelf yet: read them in ${s.de || "its book"}${s.page ? `, page ${s.page}` : ""}.`, {}, 1);
  /* ce qu'il avait déjà grandit : par différence, pour garder ce que la fiche avait en propre */
  const ressource = ([cleR, nom, max, sr = 0, strip], v) => {
    const r = f.res.find((r) => r.k === cleR) || f.res.find((r) => cle(r.n) === cle(nom));
    if (!r) return f.res.push({ k: cleR, n: nom, max, ...(sr ? { sr } : {}), ...(strip ? { strip } : {}) });
    if (r.k !== cleR) { for (const t of traits(f)) if (t[2]?.res === r.k) t[2].res = cleR; r.k = cleR; }
    r.max = v ? r.max + max - v[2] : max; if (sr) r.sr = sr === max ? r.max : sr;
  };
  for (const [nom, d] of neufs) {
    const v = vieux.get(nom), t = trait(f, nom.split(":")[1]);
    if (d.r) { ressource(d.r, v?.r); if (t) t[2] = { ...t[2], res: d.r[0] }; } for (const r of d.plus || []) if (!v) ressource(r);
    if (t && d.o) { const o = t[2] ||= {}; for (const q of ["temp", "roll", "heal", "rend"]) if (d.o[q] && (!v || JSON.stringify(v.o?.[q]) !== JSON.stringify(d.o[q]))) o[q] = d.o[q]; }
  }
  const furie = apres.find((c) => c.nom === "Barbarian"); if (furie) f.rage = Number(/\d+/.exec(ligneDe(furie).dit["Rage damage"])[0]);
  const pas = (c) => Number(/\d+/.exec(c.n ? ligneDe(c).dit["Unarmored movement"] || "0" : "0")[0]), poing = c.nom === "Monk" && ligneDe(c).dit["Martial arts"].split("d").map(Number);
  if (poing && !hors) { f.speed += pas(c) - (neuve ? 0 : pas({ ...c, n: c.n - 1 })); const i = m[1] >= m[0] ? 1 : 0; f.att = f.att.map((a) => { if (a.ico !== "unarmed") return a; const { flat, str, ...r } = a; return { ...r, hit: Math.max(a.hit, m[i] + pb), dmg: [[poing[0], poing[1], m[i]]], ...(i ? {} : { str: 1 }) }; }); }

  /* une seconde classe : ce que « As a Multiclass Character » donne, rien de plus */
  if (neuve && k.multi) { const la = /training with (.*)$/.exec(k.multi)?.[1] || ""; entraine(f, 0, ["Light", "Medium", "Heavy"].filter((a) => la.includes(a)).map((a) => a + " Armor").concat(/Shields/.test(la) ? ["Shields"] : [])); if (/Martial weapons/.test(k.multi)) entraine(f, 1, ["Martial Weapons"]); const o = outilLie(f0, c.nom, f0.rules === "srd" ? () => false : EXPERTS(apres, f0.lvl + 1), pris.instrument?.[0]); if (o.plus) outil(o.n, o.plus); }

  /* dons, style, métamagie, invocations */
  const poseMeta = (groupe, n, dit, res) => { const { cout, x } = N.metamagies[n]; pose(groupe, n, `${dit}, ${cout} point${cout > 1 ? "s" : ""}`, x, { res, ...(cout > 1 ? { cout } : {}) }); };
  const pourDon = (nom, origine) => { const d = donDe(nom, livres); if (!d) return; const cleD = "d-" + cle(nom).replace(/\W+/g, "-"), u = d.uses?.map((u) => saitDuLivre({ uses: u, name: nom }, cleD, x).r)[0] || META_DES_DONS[nom]?.res; pose("Feats", nom, origine, d.x + (d.livre ? `\n\n${d.livre}` : ""), u ? { res: u[0] } : {}, d.own); if (u) ressource(u); EFFETS[nom]?.(f, x); if (nom === "Resilient" && pris.scores?.[0]) { const i = AB.indexOf(pris.scores[0]); f.prof.push(i); f.save[i] += pb; } sortsDon(nom); for (const n of pris[`meta:${nom}`] || []) poseMeta("Feats", n, nom, META_DES_DONS[nom].res[0]); };
  if (don) pourDon(don, hors ? choix.note || "Outside of levels" : `${c.nom} ${c.n}`); if (pris.lecon?.[0]) pourDon(pris.lecon[0], "Lessons of the First Ones");
  if (pris.style?.[0]) { const st = pris.style[0]; if (N.dons[st] || livres.dons[st]) pourDon(st, "Fighting Style"); else { pose(c.nom, st, `${c.nom} ${c.n}`, optionsDe(k.cap.find(([, n]) => n === "Fighting Style")[2]).find(([n]) => n === st)[1]); sortsDon(st); } }
  for (const n of pris.meta || []) poseMeta("Sorcerer", n, "Metamagic", "sp");

  /* la magie */
  const lanceurs = apres.filter(lance);
  if (lanceurs.length) {
    const p = apres.find((c) => c.nom === "Warlock"), v = apres.find((c) => copiste(c)?.rang && c.n >= 3), i = f.mag ? incante(f0) : caracDe(lanceurs[0]);
    f.mag ||= { dc: 8 + pb + m[i], hit: pb + m[i], mod: m[i], ab: i }; f.mag.slots = emplacements(apres);
    if (p) [f.mag.pact, f.mag.pactNiv] = ligneDe(p).pacte; else if (v) Object.assign(f.mag, { pact: pb, pactNiv: rangMax(v), pactLong: 1 });
    f.spells ||= { cantrips: [], known: [], only: [], free: {} }; for (const [q, v] of [["cantrips", []], ["known", []], ["only", []], ["free", {}]]) f.spells[q] ||= v;
  }
  /* un tour ou un sort changé hors des niveaux : celui qui part, celui qui vient */
  if (hors && choix.quoi === "sorts" && lance(c) && f.spells) {
    const sp = f.spells, ab = caracDe(c);
    for (const [o, q] of [["oubli:tours", "cantrips"], ["oubli:sorts", "known"]]) for (const n of pris[o] || []) { sp[q] = sp[q].filter((x) => x !== n); if (q === "cantrips") f.att = f.att.filter((a) => a.name !== n); }
    for (const n of [...(pris.tours || []), ...(pris.sorts || [])]) apprend(n, ab);
  }
  if (lance(c) && !hors) {
    const sp = f.spells, ab = caracDe(c);
    for (const [o, l] of [["oubli:tours", "cantrips"], ["oubli:sorts", "known"]]) for (const n of pris[o] || []) { sp[l] = sp[l].filter((x) => x !== n); if (l === "cantrips") f.att = f.att.filter((a) => a.name !== n); }
    for (const n of [...(pris.tours || []), ...(c.n === 3 && copiste(c)?.fixes || [])]) apprend(n, ab);
    if (chaqueJour(c.nom)) {
      const n = compte(c, "sorts"); if (jourDe(sp).includes(c.nom)) sp.day += n - compte({ ...c, n: c.n - 1 }, "sorts");
      else { sp.jour = [...jourDe(sp), c.nom]; sp.day = (sp.day || 0) + n; if (!neuve) { const siens = new Set(sortsPrets({ ...c, n: 20 }, livres).flatMap(([, m]) => m).map(cle)), donnes = new Set([...neufs.values()].flatMap((d) => (d.s || []).map(([n]) => cle(n)))), jour = sp.known.filter((n) => (SRD[n]?.de_?.includes(c.nom) || livres.sorts[n]?.class_keys?.includes(c.nom) || (avant[0]?.nom === c.nom && sp.classe?.includes(n))) && !siens.has(cle(n)) && !donnes.has(cle(n)) && !sp.free[n]); /* Druidic : Speak with Animals reste toujours prêt, hors du compte du jour */ sp.known = sp.known.filter((n) => !jour.includes(n)); prets.push(...jour); } }
      sp.jour ||= [c.nom];
    } else if (c.nom === "Wizard") {
      if (!sp.livre) { const siens = neuve ? [] : sp.known.filter((n) => (SRD[n]?.de_ || livres.sorts[n]?.class_keys || []).includes("Wizard") && !sp.free[n]); sp.livre = siens; sp.known = sans(sp.known, siens); prets.push(...siens); sp.day = (sp.day || 0) + compte(c, "sorts"); } else sp.day += compte(c, "sorts") - compte({ ...c, n: c.n - 1 }, "sorts");
      sp.livre = [...sp.livre, ...(pris.sorts || []), ...(pris.ecole || [])]; for (const n of [...(pris.sorts || []), ...(pris.ecole || [])]) ecrit(n, ab);
      for (const n of [...(pris.maitre1 || []), ...(pris.maitre2 || [])]) apprend(n, ab, "atwill"); for (const n of pris.signature || []) { const r = "sig-" + cle(n).replace(/\W+/g, "-"); ressource([r, `${n}, no slot`, 1, 1]); apprend(n, ab, r); }
    } else for (const n of [...(pris.sorts || []), ...(pris.trouvailles || [])]) apprend(n, ab);
    const libre = s?.nom === "Moonkeeper" ? "lune" : c.groupe && c.nom === "Druid" && c.n >= 6 ? "nr" : null;
    for (const n of neufsPrets(c, livres)) apprend(n, ab, libre);
    if (libre === "nr" && c.n === 6) for (const n of sortsPrets(c, livres).flatMap(([, m]) => m)) if (sortDe(n, livres).l && !sp.free[n]) sp.free[n] = "nr";
    for (const n of pris.arcane || []) { const l = sortDe(n, livres).l, r = `arcane${l}`; ressource([r, `Mystic Arcanum, level ${l}`, 1, 0]); sp.only.push(n); sp.free[n] = r; ecrit(n, ab); }
    if (caps.some(([n]) => n === "Blessed Strikes" || n === "Elemental Fury") && Object.values(pris).flat().includes("Potent Spellcasting")) puissant([c.nom], ab);
  }
  for (const n of pris.invoc || []) {
    const sort = INVOCATIONS[n]; pose("Warlock", n, "Invocation", N.invocations[n].x); EFFETS[n]?.(f, x); if (SORTS_DES_DONS[n]) sortsDon(n);
    if (sort) apprend(sort, 5, "atwill", true); if (n === "Gift of the Depths") { ressource(["profondeurs", "Water Breathing, no slot", 1, 0]); apprend("Water Breathing", 5, "profondeurs", true); }
    if (n === "Agonizing Blast") { const t = f.spells.cantrips.includes("Eldritch Blast") ? "Eldritch Blast" : toursADegats(f)[0]; f.spells.agoni = [...(f.spells.agoni || []), t]; f.att = f.att.map((a) => (a.name === t ? { ...a, dmg: a.dmg.map(([k, d, p]) => [k, d, p + m[5]]), plus: [...(a.plus || []), n] } : a)); trait(f, n)[1] = `Invocation, on ${t}`; }
    if (n === "Repelling Blast") f.att = f.att.map((a) => (a.name === "Eldritch Blast" ? { ...a, plus: [...(a.plus || []), n] } : a));
  }
  /* les sorts qu'une capacité donne d'office, ceux d'une lignée aux niveaux 3 et 5 du personnage */
  for (const [nom] of caps) for (const [n, r] of neufs.get(`${c.nom}:${nom}`)?.s || []) apprend(n, caracDe(c) ?? 4, r);
  const ligneeA = (a) => {
    const lignee = traits(f).map(([n, d]) => `${n}, ${d}`).join("|").match(/: (Drow|High Elf|Wood Elf|Abyssal|Chthonic|Infernal)\b/)?.[1];
    if (lignee) { const n = LIGNEES[lignee][a === 3 ? 0 : 1], r = "ligne" + a; ressource([r, `${n}, no slot`, 1, 0]); if (!f.mag) { const i = [3, 4, 5].reduce((a, b) => (m[b] > m[a] ? b : a)); f.mag = { dc: 8 + pb + m[i], hit: pb + m[i], mod: m[i], ab: i, slots: [] }; f.spells = { cantrips: [], known: [], only: [], free: {} }; } apprend(n, incante(f), r, !f.mag.slots.length); }
  };
  const aCinq = () => { for (const q of A_CINQ) {
    const du = f.traits.find(([, l]) => l.some((t) => q.du.test(t[2]?.res || ""))); if (!du && !q.espece.test(f.esp) && !trait(f, q.nom)) continue;
    if (!trait(f, q.nom)) pose(du?.[0] || f.esp, q.nom, "Bonus Action", q.x); const t = trait(f, q.nom);
    if (!t[2]?.res) { ressource([q.res, q.nom, 1, 0, q.nom]); t[2] = { ...t[2], a: "Bonus Action", res: q.res }; }
  } };
  const souffleA = (a) => { const souffle = trait(f, "Breath Weapon") || traits(f).find(([n]) => /^Breath Weapon \(/.test(n)); if (souffle) souffle[2] = { ...souffle[2], roll: [{ 5: 2, 11: 3, 17: 4 }[a], 10, 0, "damage"] }; };
  if (hors && choix.quoi === "espece") {
    /* posée au niveau où la fiche en est : ce que ses niveaux 3, 5, 11 et 17 lui auraient apporté vient avec elle */
    changeDEspece(choix.espece); for (const a of [3, 5]) if (lvl >= a) ligneeA(a); if (lvl >= 5) aCinq(); const a = [17, 11, 5].find((x) => lvl >= x); if (a) souffleA(a);
  } else {
    if (!hors && (lvl === 3 || lvl === 5)) ligneeA(lvl);
    if (lvl === 5 && !hors) aCinq();
    if (!hors && f.tard?.nom === f.esp) traitsDEspece(f.tard, f.traits.find(([t]) => t === f.esp)?.[1] || [], (a) => a === lvl);
    if ([5, 11, 17].includes(lvl)) souffleA(lvl);
  }
  if (f.spells?.puissant) puissant(f.spells.puissant.de, f.spells.puissant.ab);

  /* compétences, langues */
  const langue = (n) => { f.train = f.train.map((t, i) => (i === 3 ? (t === "None" ? n : `${t}, ${n}`) : t)); };
  for (const [n, plus] of Object.entries(rangsPris(choix))) if (plus) { if (N.langues.includes(n)) langue(n); else if (f.tools.some((t) => t[0] === n) || abDOutil(n)) outil(n, plus); else { const ab = f.sk[n]?.[2] || [...GROUPS, ...groupesDe("srd")].flatMap(([, l]) => l || []).find(([x]) => x === n)[1], [b = m[AB.indexOf(ab)], r] = f.sk[n] || [], neuf = RANG[RANG.indexOf(r || "") + plus]; f.sk[n] = [b + RANGS[neuf](pb) - (RANGS[r]?.(pb) || 0), neuf, ...(f.sk[n]?.[2] ? [f.sk[n][2]] : [])]; } }
  for (const n of pris.langues || []) langue(n);
  if (Object.values(pris).flat().includes("Thaumaturge")) for (const n of ["Arcana", "Religion"]) f.sk[n] = [(f.sk[n]?.[0] ?? m[3]) + Math.max(1, m[4]), f.sk[n]?.[1], ...(f.sk[n]?.[2] ? [f.sk[n][2]] : [])];
  if (pris["option:Primal Order"]?.[0] === "Magician") for (const n of ["Arcana", "Nature"]) f.sk[n] = [(f.sk[n]?.[0] ?? m[3]) + Math.max(1, m[4]), f.sk[n]?.[1], ...(f.sk[n]?.[2] ? [f.sk[n][2]] : [])];

  f.cls = apres.map((c) => `${c.nom} ${c.n}`).join(", "); f.sub = apres.map((c) => c.sous).filter(Boolean).join(", ");
  const e = etapes(f0, choix, livres).find((e) => e.id === "points"); f.prog = { classes: apres, points: e ? Math.max(0, e.reste) : f0.prog?.points || 0 };
  return { fiche: f, prets };

  function outil(n, plus) { const t = f.tools.find((t) => t[0] === n), ab = t?.[1] || abDOutil(n), r = t?.[3] || "", neuf = RANG[Math.min(3, RANG.indexOf(r) + plus)], b = t?.[2] ?? m[AB.indexOf(ab)], l = [n, ab, b + (RANGS[neuf]?.(pb) || 0) - (RANGS[r]?.(pb) || 0), neuf]; if (t) f.tools = f.tools.map((x) => (x === t ? l : x)); else { f.tools = [l, ...f.tools]; f.train = f.train.map((v, i) => (i === 2 ? (v === "None" ? n : `${v}, ${n}`) : v)); } }
  /* un sort de sous-classe que personne n'a sur son étagère garde au moins son rang : celui que la classe atteint ce niveau-là */
  function ecrit(n, ab) { const du = apres.flatMap((k) => sortsPrets(k, livres).filter(([, l]) => l.includes(n)).map(([q]) => rangMax({ ...k, n: q })))[0], e = sortDe(n, livres, du || 1); if (!SORTS[n]?.x || SORTS[n].x !== e.x) textes.sorts[n] = e; if (ab !== undefined && f.mag && ab !== incante(f)) f.spells.par = { ...f.spells.par, [n]: ab }; return e; }
  function apprend(n, ab, libre, seul) {
    const sp = f.spells; sp.only ||= []; sp.free ||= {}; const e = ecrit(n, ab), charge = !seul && sp.only.find((x) => cleSort(x) === cleSort(n)); // connu par un objet seulement : il devient un vrai sort
    if (charge) { sp.only = sp.only.filter((x) => x !== charge); sp.known.push(charge); }
    const mien = [...sp.cantrips, ...sp.known, ...sp.only].find((x) => cleSort(x) === cleSort(n)) || n;
    if (mien === n && ![...sp.cantrips, ...sp.known, ...sp.only].includes(n)) { (e.l ? (seul ? sp.only : sp.known) : sp.cantrips).push(n); if (!e.l && e.atk && e.dm && !f.att.some((a) => a.name === n)) { const i = f.att.findIndex((a) => a.ico === "unarmed"), t = tourDe(n, e, lvl, { hit: m[ab] + pb, ab }); f.att.splice(i < 0 ? f.att.length : i, 0, t); } }
    if (libre && e.l) sp.free[mien] ||= libre;
  }
  /* Eric, 29/12 au soir, devant l'espèce de son druide dans Manage : « POURQUOI TU DOIS ALLER FOUILLER DANS LE BUILDER ? », « les
     races accessibles ici ». Un personnage recopié n'a pas de création : son espèce se change donc sur la fiche. Celle qu'il portait
     s'en va avec ce qui était à elle (son groupe de traits, leurs compteurs, les sorts qu'ils donnaient sans emplacement, les
     résistances qu'ils disaient) ; la nouvelle se pose telle que le builder l'a dérivée (espece.js, `g`). Compétences, langues, dons
     et caractéristiques restent ceux de la copie : ils se changent dans leurs sections. */
  function changeDEspece(g) {
    const texteDe = (t) => { const k = t[2]?.x || t[0]; return textes.traits[k]?.x ?? TRAITS[k]?.x ?? ""; }, maj = (t) => t[0].toUpperCase() + t.slice(1).toLowerCase();
    const i = f.traits.findIndex(([t]) => cle(t) === cle(f.esp)), partis = i < 0 ? [] : f.traits[i][1], dits = partis.map((t) => `${t[0]}. ${texteDe(t)}`).join("\n"), sp = f.spells;
    const autres = f.traits.filter((_, k) => k !== i).flatMap(([, l]) => l), clefs = new Set(partis.map((t) => t[2]?.res).filter((k) => k && !autres.some((t) => t[2]?.res === k)));
    for (const [n, k] of Object.entries(sp?.free || {})) { const r = f.res.find((x) => x.k === k); if (!r || !cle(r.n).startsWith(cle(n)) || !cle(dits).includes(cle(n))) continue; clefs.add(k); delete sp.free[n]; for (const q of ["known", "only"]) if (sp[q]) sp[q] = sp[q].filter((x) => x !== n); if (sp.par) delete sp.par[n]; }
    f.res = f.res.filter((r) => !clefs.has(r.k));
    /* « You have Resistance to Poison damage. », « Resistance to Necrotic and Radiant damage. », ou le trait que sa lignée nomme : « Damage Resistance (Acid) » */
    const resiste = (t) => [...String(t).matchAll(/(?:^|[.\n])\s*(?:You have )?Resistance to ((?:\w+(?: damage)?(?:,? and |, ))*\w+) damage(?=\s*(?:[.\n]|$))|Damage Resistance \((\w+)\)/gi)].flatMap((x) => (x[1] || x[2]).split(/\W+/)).map(maj).filter((x) => DEGATS.includes(x)), dort = (t) => /magic can(?:not|[’']t) put you to sleep/i.test(t);
    const venu = (a) => a <= lvl, neufs = g.traits.filter((t) => venu(t[4] || 1)).map((t) => `${t[0]}. ${t[3] || ""}`).join("\n"), otes = resiste(dits), mises = [...new Set([...(g.def || []).map(maj).filter((x) => DEGATS.includes(x)), ...resiste(neufs)])];
    if (f.def) f.def = { ...f.def, r: (f.def.r || []).filter((x) => !otes.includes(x)), i: (f.def.i || []).filter((x) => !(dort(dits) && /^magic sleep$/i.test(x))) };
    if (mises.length || dort(neufs)) f.def = { ...f.def, r: [...new Set([...(f.def?.r || []), ...mises])], i: [...new Set([...(f.def?.i || []), ...(dort(neufs) ? ["Magic sleep"] : [])])] };
    if (g.ac) f.ac += g.ac; // le blindage du Warforged : il compte avec toute armure, et sans
    if (Number.isFinite(g.speed) && Number.isFinite(g.avant)) f.speed += g.speed - g.avant;
    if (f.score && f.rules !== "srd" && Number.isFinite(g.destin)) f.score = Math.max(1, f.score + g.destin);
    /* le nain a un point de vie de plus par niveau : ceux des niveaux déjà gagnés viennent, ou repartent, avec lui */
    const dur = (l) => (l.some((t) => cle(t[0]) === cle("Dwarven Toughness")) ? lvl : 0); f.max += dur(g.traits) - dur(partis);
    const ou = f.traits.findIndex(([t]) => DES_DONS.test(t)), liste = []; f.esp = g.nom; if (i < 0) f.traits.splice(ou < 0 ? f.traits.length : ou, 0, [g.nom, liste]); else f.traits[i] = [g.nom, liste];
    traitsDEspece(g, liste, venu); const tard = g.traits.filter((t) => !venu(t[4] || 1)); if (tard.length) f.tard = { nom: g.nom, own: g.own, traits: tard, res: (g.res || []).filter((r) => !venu(r[6] || 1)) }; else delete f.tard;
    for (const [n, ab, k] of g.sorts || []) {
      if (!f.mag) f.mag = { dc: 8 + pb + m[ab], hit: pb + m[ab], mod: m[ab], ab, slots: [] };
      f.spells ||= { cantrips: [], known: [], only: [], free: {} }; for (const [q, v] of [["cantrips", []], ["known", []], ["only", []], ["free", {}]]) f.spells[q] ||= v;
      apprend(n, ab, k && f.res.some((r) => r.k === k) ? k : null, !f.mag.slots.length && !f.mag.pact);
    }
  }
  /** Les traits d'une espèce prise dans Manage et leurs compteurs, dans son groupe `liste`. `du` : ce niveau-là est-il venu ? Un trait qui
      vient plus tard attend dans `f.tard` que la fiche y soit. */
  function traitsDEspece(g, liste, du) {
    for (const [n, sous, o, x, a = 1] of g.traits) { if (!du(a)) continue; let k = n; if (x && connu(n) !== x) { if (connu(n) !== undefined || trait(f, n)) k = `${n}, ${g.nom}`; textes.traits[k] = { x, ...(g.own ? { own: 1 } : {}) }; } liste.push([n, sous || "", { ...o, ...(k === n ? {} : { x: k }) }]); }
    /* un compteur qui suit le bonus de maîtrise est dit au niveau 1 : il vient à la mesure du niveau d'ici */
    for (const [k, n, max, sr, strip, suit, a = 1] of g.res || []) { if (!du(a)) continue; const v = max + (suit ? pb - 2 : 0); ressource([k, n, v, sr === max ? v : sr || 0, strip]); }
  }
  function puissant(de, ab) { const sp = f.spells, l = sp.cantrips.filter((n) => (SRD[n]?.de_ || livres.sorts[n]?.class_keys || SORTS[n]?.de_ || (SORTS[n]?.druid ? ["Druid"] : [])).some((c) => de.includes(c))), neufs = l.filter((n) => !sp.puissant?.l.includes(n)); f.att = f.att.map((a) => (neufs.includes(a.name) && a.name !== "Shillelagh" ? { ...a, dmg: a.dmg.map(([k, d, p]) => [k, d, p + m[ab]]) } : a)); sp.puissant = { de, ab, l }; }
  function sortsDon(d) {
    const x = SORTS_DES_DONS[d]; if (!x) return; const lu = pris[`liste:${d}`]?.[0] || x.listes?.[0], ab = { Cleric: 4, Druid: 4, Wizard: 3 }[lu] ?? (pris.scores?.[0] && /Touched|Tele|Ritual/.test(d) ? AB.indexOf(pris.scores[0]) : f.mag ? incante(f) : 5);
    if (!f.mag) f.mag = { dc: 8 + pb + m[ab], hit: pb + m[ab], mod: m[ab], ab, slots: [] }; f.spells ||= { cantrips: [], known: [], only: [], free: {} }; for (const q of ["only", "free"]) f.spells[q] ||= q === "free" ? {} : [];
    for (const n of pris[`tours:${d}`] || []) apprend(n, ab);
    for (const n of [...(x.fixes || []), ...(pris[`un:${d}`] || [])]) { const e = sortDe(n, livres); let r = null; if (x.libre && e.l) { r = "don-" + cle(n).replace(/\W+/g, "-"); ressource([r, `${n}, no slot`, 1, 0]); } apprend(n, ab, r, !f.mag.slots.length && !f.mag.pact); }
  }
}
