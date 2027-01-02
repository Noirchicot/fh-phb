/* ══ LES NOMBRES QUI BOUGENT ════════════════════════════════════════════════════
   Le document porte les nombres du personnage, équipé comme le jour où il a été écrit. Ici on en DÉDUIT les autres :
   ce que change un objet qu'on met ou qu'on retire, une caractéristique qui monte, un bonus de maîtrise qui grandit.
   Toujours par différence avec le document : ce que la fiche ne sait pas expliquer (un don maison, un objet bricolé)
   reste dans le nombre au lieu de disparaître. */
import A from "./arsenal.js";
import TRAITS from "./traits.js";

/* Les 26 compétences FH, rangées comme dans ses règles. Sans mention dans le personnage, le modificateur seul. */
export const NOMS = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"], AB = NOMS.map((n) => n.slice(0, 3).toUpperCase());
export const GROUPS = [
  ["Knowledge", [["Academics", "INT"], ["Appraise", "INT"], ["Arcana", "INT"], ["History", "INT"], ["Medicine", "WIS"], ["Nature", "INT"], ["Religion", "INT"], ["Tactics", "INT"]]],
  ["Social", [["Deception", "CHA"], ["Insight", "WIS"], ["Intimidation", "CHA"], ["Leadership", "CHA"], ["Performance", "CHA"], ["Persuasion", "CHA"], ["Streetwise", "CHA"]]],
  ["Exploration", [["Animal Handling", "WIS"], ["Delve", "WIS"], ["Hunting", "WIS"], ["Investigation", "INT"], ["Survival", "WIS"], ["Vigilance", "WIS"]]],
  ["Physical", [["Acrobatics", "DEX"], ["Athletics", "STR"], ["Might", "STR"], ["Sleight of Hand", "DEX"], ["Stealth", "DEX"]]],
  ["Tools & Trainings", null]];
/* Les 18 du SRD, sous les mêmes titres. */
const GROUPES_SRD = [
  ["Knowledge", [["Arcana", "INT"], ["History", "INT"], ["Investigation", "INT"], ["Medicine", "WIS"], ["Nature", "INT"], ["Religion", "INT"]]],
  ["Social", [["Deception", "CHA"], ["Insight", "WIS"], ["Intimidation", "CHA"], ["Performance", "CHA"], ["Persuasion", "CHA"]]],
  ["Exploration", [["Animal Handling", "WIS"], ["Perception", "WIS"], ["Survival", "WIS"]]],
  ["Physical", [["Acrobatics", "DEX"], ["Athletics", "STR"], ["Sleight of Hand", "DEX"], ["Stealth", "DEX"]]],
  ["Tools", null]];
/** Les compétences que ce personnage peut avoir, rangées. `rules` : "srd", ou rien pour Fate's Hand. */
export const groupesDe = (rules) => (rules === "srd" ? GROUPES_SRD : GROUPS);
const CARAC = Object.fromEntries([...GROUPS, ...GROUPES_SRD].flatMap(([, l]) => l || []));

export const mod = (s) => Math.floor((s - 10) / 2);
export const RANGS = { "½": (pb) => Math.floor(pb / 2), "1": (pb) => pb, "2": (pb) => pb * 2 };
const rang = (r, pb) => RANGS[r]?.(pb) || 0;
const force = (lvl) => (lvl >= 17 ? 4 : lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1);
const trait = (f, n) => f.traits.flatMap(([, l]) => l).find(([x]) => x === n);
/** La caractéristique d'incantation : celle que le document nomme, sinon celle de la première classe qui lance des sorts. */
export const INCANTE = { Bard: 5, Cleric: 4, Druid: 4, Paladin: 5, Ranger: 4, Sorcerer: 5, Warlock: 5, Wizard: 3 };
export const incante = (f) => f.mag?.ab ?? INCANTE[f.cls.split(", ").map((c) => c.replace(/ \d+$/, "")).find((c) => c in INCANTE)] ?? 3;
/* ce qui se compte en bonus de maîtrise */
const PAR_MAITRISE = /^(Stone’s Endurance|Hidden Step|Blessing of the Raven Queen|Luck Points|Breath Weapon|Adrenaline Rush|Stonecunning)$/;
/* le builder nomme ces compteurs d’après la lignée (« Cloud Giant ») : leur clef, elle, ne change pas */
const CLEF_PAR_MAITRISE = /^(giant-ancestry$|gnomish-lineage:)|(^|:)lucky-points$/; // « Lucky » du builder : ses Luck Points valent le bonus de maîtrise
/** Ce compteur ({ k, n }) grandit-il avec le bonus de maîtrise ? */
export const suitLaMaitrise = (r) => PAR_MAITRISE.test(r.n) || CLEF_PAR_MAITRISE.test(r.k);
/** Un tour de magie qui se lance comme une attaque, tel que la page Actions le montre. `e` : sa ligne dans sorts.js.
    @param {{hit:number, mod?:number}} m son bonus d'attaque, et ce que sa caractéristique ajoute aux dégâts quand une capacité le veut */
export function tourDe(nom, e, lvl, { hit, mod: plus = 0, ab }) {
  const [k, f, type, , fixe = 0] = e.dm[0], n = force(lvl);
  return { ico: "spell", ink: "ico-spell-t", name: nom, spell: 1, sub: "Cantrip", rg: e.r, rs: e.c || "Spell", hit, dmg: [[e.rays ? k : k * n, f, fixe + plus]], type, notes: e.rays && n > 1 ? `Cantrip, ${n} beams, one roll each` : "Cantrip", ...(ab === undefined ? {} : { ab }) };
}

/** Le même personnage, avec d'autres caractéristiques, un autre bonus de maîtrise ou un autre niveau.
    Les points de vie suivent la Constitution ; ceux du niveau gagné s'ajoutent ailleurs (manage.js).
    @returns {object} un bloc `fiche` neuf ; celui qu'on donne n'est pas touché */
export function evolue(f, { abil = f.abil, pb = f.pb, lvl = f.lvl } = {}) {
  const d = abil.map((s, i) => mod(s) - mod(f.abil[i])), dpb = pb - f.pb;
  if (!dpb && lvl === f.lvl && !d.some(Boolean)) return { ...f, abil };
  /* « The bonus equals your Wisdom modifier (minimum of +1) » : Magician (Arcana, Nature) et Thaumaturge (Arcana, Religion) suivent la
     Sagesse. Le builder nomme le trait « Primal Order: Magician », la montée et une fiche recopiée « Primal Order », avec l'option en dessous. */
  const i = (a) => AB.indexOf(a), ordre = (nom, option) => trait(f, `${nom}: ${option}`) || new RegExp(option).test(trait(f, nom)?.[1] || ""), dsag = Math.max(1, mod(abil[4])) - Math.max(1, mod(f.abil[4]));
  const savant = dsag && [ordre("Primal Order", "Magician") && /^(Arcana|Nature)$/, ordre("Divine Order", "Thaumaturge") && /^(Arcana|Religion)$/].filter(Boolean), sage = (k) => (savant ? savant.filter((r) => r.test(k)).length * dsag : 0);
  const m = f.mag && incante(f), dm = f.mag ? d[m] + dpb : 0, n = force(lvl) / force(f.lvl), aura = trait(f, "Aura of Protection") ? Math.max(1, mod(abil[5])) - Math.max(1, mod(f.abil[5])) : 0;
  const arme = (a) => {
    if (a.spell) { const m = a.ab ?? incante(f), dm = d[m] + dpb; return { ...a, hit: a.hit + dm, dmg: a.dmg.map(([k, v, plus]) => (a.name === "Shillelagh" ? [...[[1, 8], [1, 10], [1, 12], [2, 6]][force(lvl) - 1], plus + d[m]] : [a.name === "Eldritch Blast" ? k : k * n, v, plus ? plus + d[m] : 0])), ...(a.name === "Eldritch Blast" && force(lvl) > 1 ? { notes: `${["Two", "Three", "Four"][force(lvl) - 2]} beams, one roll each` } : {}) }; }
    const c = caracArme(abil, a) , dc = mod(abil[c]) - mod(f.abil[caracArme(f.abil, a)]);
    return { ...a, hit: a.hit + dc + dpb, ...(a.dmg ? { dmg: a.dmg.map(([k, v, plus]) => [k, v, plus + dc]) } : { flat: a.flat + dc }), ...(a.heavy ? { heavy: pb } : {}) };
  };
  const corps = f.gear?.boites || {}, dac = armure({ ...f, abil }, corps, null).ac - armure(f, corps, null).ac;
  return { ...f, abil, pb, lvl, ac: f.ac + dac, init: f.init + d[1] + (trait(f, "Alert") ? dpb : 0), max: f.max + d[2] * f.lvl, save: f.save.map((s, k) => s + d[k] + (f.prof.includes(k) ? dpb : 0) + aura),
    sk: Object.fromEntries(Object.entries(f.sk).map(([k, [b, r, a]]) => [k, [b + d[i(a || CARAC[k])] + rang(r, pb) - rang(r, f.pb) + sage(k), r, ...(a ? [a] : [])]])),
    tools: f.tools.map((t) => (t.length < 3 ? t : [t[0], t[1], t[2] + d[i(t[1])] + rang(t[3], pb) - rang(t[3], f.pb), t[3]])),
    mag: f.mag && { ...f.mag, dc: f.mag.dc + dm, hit: f.mag.hit + dm, mod: f.mag.mod + d[m] }, att: f.att.map(arme),
    res: f.res.map((r) => (suitLaMaitrise(r) ? { ...r, max: r.max + dpb } : r)),
    traits: f.traits.map(([t, l]) => [t, l.map((x) => (x[0] === "Stone’s Endurance" && x[2]?.roll ? [x[0], x[1], { ...x[2], roll: [1, 12, mod(abil[2]), x[2].roll[3]] }] : x))]) };
}
/** Force, ou Dextérité : à distance, la meilleure des deux pour une arme de Finesse, ou celle d'un moine (l'attaque ne porte pas `str`). */
function caracArme(abil, a) { return a.ico === "ranged" ? 1 : /Finesse/.test(a.notes) ? (abil[1] > abil[0] ? 1 : 0) : a.str ? 0 : 1; }

/* ── ce que vaut un objet ── */
/** Le nom dit tout : « Longsword +1 », « Flame Tongue, Longsword », « Shield, second ».
    @returns {{base:string, arme?:object, armure?:object, bouclier:boolean, plus:number, magie?:object, at?:number, rare:boolean}} */
/** Le builder écrit « Belt of Giant Strength (Hill) », le SRD « Belt of Hill Giant Strength » : le même objet. */
export const autreNom = (nom) => { const m = /^(\w+) of (.+) \((\w+)[^()]*\)$/.exec(nom); return m ? `${m[1]} of ${m[3]} ${m[2]}` : nom; };
/** Un objet crafté dans le builder ou dans Wares : « Longsword +1 (Flame Tongue) », la base, son bonus, puis ses pouvoirs. */
const CRAFTE = /^(.+?)(?: \+(\d))? \(([^()]+)\)$/;
/* Les dés qu'une arme magique ajoute quand elle touche (SRD) : [nombre, faces, type ou celui de l'arme, quand, comptés d'office].
   Ceux qui ne valent que contre une cible donnée ne sont pas comptés d'office : ils s'ajoutent au lanceur. */
const EN_PLUS = { "Flame Tongue": [2, 6, "fire", "while ablaze", 1], "Frost Brand": [1, 6, "cold", "", 1], "Vicious Weapon": [2, 6, "", "", 1], "Thunderous Greatclub": [1, 8, "thunder", "", 1],
  "Sword of Wounding": [2, 6, "necrotic", "once per turn", 0], "Holy Avenger": [2, 10, "radiant", "against a Fiend or an Undead", 0], "Mace of Disruption": [2, 6, "radiant", "against a Fiend or an Undead", 0],
  "Oathbow": [3, 6, "piercing", "against your sworn enemy", 0], "Sun Blade": [1, 8, "radiant", "against an Undead", 0], "Dragon Slayer": [3, 6, "", "against a Dragon", 0], "Giant Slayer": [2, 6, "", "against a Giant", 0], "Dwarven Thrower": [1, 8, "force", "when thrown", 0] };
const enPlus = (noms, type) => noms.filter((n) => EN_PLUS[n]).map((n) => { const [k, f, t, quand, office] = EN_PLUS[n]; return { de: n, n: k, f, t: t || type, ...(quand ? { quand } : {}), ...(office ? { office: 1 } : {}) }; });
/* Ce que le catalogue dit en toutes lettres et que arsenal.js ne porte pas (SRD) : un bâton ou un sceptre qui se manie comme une arme,
   `sort` et `dd` ce qu'un objet ajoute aux attaques de sort et au DD des sorts (`sort: 0` avec un « +N » dans le nom : la baguette), `sv` aux sauvegardes. */
const BATONS = { "Staff of the Magi": ["Quarterstaff", 2], "Staff of Power": ["Quarterstaff", 2], "Staff of the Woodlands": ["Quarterstaff", 2], "Staff of Striking": ["Quarterstaff", 3], "Staff of Thunder and Lightning": ["Quarterstaff", 2], "Rod of Lordly Might": ["Mace", 3] };
const AUSSI = { "Wand of the War Mage": { sort: 0, at: 1 }, "Staff of the Magi": { sort: 2, at: 1 }, "Staff of Power": { sort: 2 }, "Staff of the Woodlands": { sort: 2, at: 1 }, "Robe of the Archmagi": { sort: 2, dd: 2 }, "Luck Blade": { sv: 1, at: 1 }, "Ioun Stone (Protection)": { ac: 1, at: 1 },
  "Staff of Striking": { at: 1 }, "Staff of Thunder and Lightning": { at: 1 }, "Rod of Lordly Might": { at: 1 } };
/* Ce qu'un objet porté change ailleurs que dans la CA et les jets d'attaque (SRD) : `r` résistances, `i` immunités, `vit` une vitesse
   plancher, `init` l'Avantage à l'initiative, `tests` un bonus aux tests de caractéristique, `car` [caractéristique, +n, plafond], `pb`,
   `vol` `nage` `grimpe` une autre vitesse (un nombre, ou 0 : la sienne), `vue` ce qu'il fait voir, `comp` [compétence, +n] (une compétence du même nom dans les deux jeux de règles),
   `av` [compétence du SRD, quand] l'Avantage sur une compétence. Perception est le nom du SRD : Fate's Hand la masque en Vigilance (Eric, 28/12). */
const MASQUE = { Perception: "Vigilance" };
const IOUN = { Agility: 1, Fortitude: 2, Insight: 4, Intellect: 3, Leadership: 5, Strength: 0 };
const AILLEURS = { "Boots of the Winterlands": { r: ["Cold"], at: 1 }, "Belt of Dwarvenkind": { r: ["Poison"], car: [2, 2, 20], vue: ["Darkvision 60 ft."], at: 1 }, "Brooch of Shielding": { r: ["Force"], at: 1 }, "Armor of Invulnerability": { r: ["Bludgeoning", "Piercing", "Slashing"], at: 1 },
  "Staff of Fire": { r: ["Fire"], at: 1 }, "Staff of Frost": { r: ["Cold"], at: 1 }, "Cloak of Arachnida": { r: ["Poison"], grimpe: 0, at: 1 }, "Frost Brand": { r: ["Fire"], at: 1 }, "Helm of Brilliance": { r: ["Fire"], at: 1 },
  "Boots of Striding and Springing": { vit: 30, at: 1 }, "Weapon of Warning": { init: 1, at: 1 }, "Sentinel Shield": { init: 1, av: [["Perception"]] }, "Rod of Alertness": { init: 1, av: [["Perception"]], at: 1 },
  "Eyes of the Eagle": { av: [["Perception", "on checks that rely on sight"]] }, "Cloak of Elvenkind": { av: [["Stealth"]], at: 1 }, "Boots of Elvenkind": { av: [["Stealth"]] }, "Quarterstaff of the Acrobat": { av: [["Acrobatics"]], at: 1 }, "Stone of Good Luck (Luckstone)": { tests: 1, at: 1 },
  "Gloves of Thievery": { comp: ["Sleight of Hand", 5] }, "Cloak of the Manta Ray": { nage: 60, at: 1 }, "Ring of Swimming": { nage: 40 }, "Slippers of Spider Climbing": { grimpe: 0, at: 1 }, "Gloves of Swimming and Climbing": { nage: 0, grimpe: 0, at: 1 },
  "Goggles of Night": { vue: ["Darkvision 60 ft., or 60 ft. farther if you already have it"] }, "Robe of Eyes": { vue: ["Darkvision 120 ft.", "Truesight 120 ft."], av: [["Perception", "on checks that rely on sight"]], at: 1 } };
/** @returns {object|null} ce que cet objet change ailleurs, s'il agit (porté, harmonisé quand il le demande) */
export function ailleurs(o) {
  const x = fait(o), nom = o.nom.replace(/, second$/, ""), [, tete, sorte] = /^(.+?) \(([^()]+)\)$/.exec(nom) || [], noms = [nom, ...x.pouvoirs, ...(sorte ? sorte.split(", ") : [])];
  const e = tete === "Ring of Resistance" ? { r: [sorte] } : tete === "Ring of Elemental Command" ? { ...({ Air: { r: ["Lightning"], vol: 0 }, Earth: { r: ["Acid"] }, Fire: { i: ["Fire"] }, Water: { nage: 60 } }[sorte] || {}), at: 1 }
    : tete === "Ioun Stone" ? { ...(sorte in IOUN ? { car: [IOUN[sorte], 2, 20] } : sorte === "Awareness" ? { init: 1, av: [["Perception"]] } : sorte === "Mastery" ? { pb: 1 } : {}), at: 1 } : AILLEURS[noms.find((n) => AILLEURS[n])];
  return e && (!e.at || o.attuned) ? e : null;
}
/* Ce que tire une arme à munitions (SRD). Une munition +1, +2 ou +3 s'appelle « Arrows +1 » : son bonus vaut pour l'attaque et les dégâts
   du tir, et elle n'est plus magique une fois qu'elle a touché. */
const TIRE = { Longbow: "Arrows", Shortbow: "Arrows", "Hand Crossbow": "Crossbow Bolts", "Heavy Crossbow": "Crossbow Bolts", "Light Crossbow": "Crossbow Bolts", Blowgun: "Blowgun Needles", Musket: "Firearm Bullets", Pistol: "Firearm Bullets", Sling: "Sling Bullets" };
/** @returns {string|null} la munition que tire l'arme de ce nom, magique ou non (« Longbow +1 » tire des Arrows) */
export const munitionDe = (nom) => { const x = fait({ nom }); return x.arme?.p.includes("Ammunition") ? TIRE[x.base] || null : null; };
/** Ce qu'un objet porté ajoute aux dégâts de son attaque ; rien sans l'harmonisation qu'il demande. */
export const enPlusDe = (o, type) => { const x = fait(o); return agit(o, x) ? enPlus(x.pouvoirs, type || x.arme?.t) : []; };
export function fait(o) {
  const entier = o.nom.replace(/, second$/, ""), c = CRAFTE.exec(entier), pouvoirs = c && (A.armes[c[1]] || A.armures[c[1]] || c[1] === "Shield") ? c[3].split(", ").map((p) => A.baties[p]) : null;
  if (pouvoirs?.every(Boolean)) return { base: c[1], arme: A.armes[c[1]], armure: A.armures[c[1]], bouclier: c[1] === "Shield", plus: Math.max(Number(c[2] || 0), ...pouvoirs.map((p) => p.plus || 0)), magie: c[3].split(", ").some((p) => AUSSI[p]) ? Object.assign({}, ...c[3].split(", ").map((p) => AUSSI[p])) : undefined, at: pouvoirs.some((p) => p.at) ? 1 : undefined, rare: true, pouvoirs: c[3].split(", ") };
  const [, nom, n] = /^(.*?)(?:,? \+(\d))?$/.exec(entier), i = nom.lastIndexOf(", "), tete = i > 0 ? nom.slice(0, i) : nom, b = A.baties[nom] || A.baties[tete];
  const aussi = AUSSI[nom] || AUSSI[tete], connue = A.magie[nom] || A.magie[autreNom(nom)], magie = aussi || connue ? { ...connue, ...aussi, ...(aussi?.sort === 0 ? { sort: Number(n || 0) } : {}) } : undefined, baton = BATONS[nom];
  const base = baton?.[0] || b?.base || (i > 0 && A.baties[tete] ? nom.slice(i + 2) : nom);
  return { base, arme: A.armes[base], armure: A.armures[base] || A.armures[base + " Armor"], bouclier: base === "Shield", plus: aussi?.sort === 0 ? 0 : Number(n || 0) + (b?.plus || 0) + (baton?.[1] || 0), magie, at: b?.at || magie?.at, rare: Boolean(b || magie || n), pouvoirs: [nom, tete] };
}
export const agit = (o, x = fait(o)) => !x.at || o.attuned; // un objet qui demande l'harmonisation ne donne rien sans elle
export const portes = (boites) => Object.entries(boites).filter(([k, o]) => o && o.equipped !== false && !/^(forge|sol)/.test(k)).map(([, o]) => o);
const TORSE = /^torse/;

/* ── la classe d'armure ── */
/** @returns {{ac:number, detail:[string,number][], sv:number, alertes:string[]}} */
function armure(f, boites, ecart) {
  const l = portes(boites), dex = mod(f.abil[1]), faits = l.map((o) => [o, fait(o)]), bouclier = faits.find(([, x]) => x.bouclier), alertes = [];
  let detail = null;
  const vues = faits.filter(([, x]) => x.armure).map(([o, x]) => [o, x.armure, agit(o, x) ? x.plus : 0]);
  if (ecart?.nom && l.some((o) => o.nom === ecart.nom)) vues.push([{ nom: ecart.nom }, { ac: ecart.ac, cat: "Light" }, 0]);
  for (const [o, a, plus] of vues) {
    const d = [[o.nom, a.ac + plus], ...(Math.min(dex, a.dex ?? 9) ? [["Dexterity", Math.min(dex, a.dex ?? 9)]] : [])];
    if (!detail || somme(d) > somme(detail)) { detail = d; detail.arm = a; }
  }
  if (!detail) {
    const defense = trait(f, "Unarmored Defense"), moine = defense && /Monk/.test(f.cls) && !/Barbarian/.test(f.cls), robe = faits.find(([o, x]) => x.magie?.base && agit(o, x));
    const pistes = [[["No armor", 10], ["Dexterity", dex]], ...(defense && !(moine && bouclier) ? [[["No armor", 10], ["Dexterity", dex], [`${moine ? "Wisdom" : "Constitution"}, Unarmored Defense`, mod(f.abil[moine ? 4 : 2])]]] : []),
      ...(trait(f, "Draconic Resilience") ? [[["Draconic Resilience", 10], ["Dexterity", dex], ["Charisma", mod(f.abil[5])]]] : []), ...(robe ? [[[robe[0].nom, 15], ["Dexterity", dex]]] : [])];
    detail = pistes.reduce((a, b) => (somme(b) > somme(a) ? b : a)).filter(([, n], i) => !i || n);
  } else {
    const a = detail.arm; if (trait(f, "Defense")) detail.push(["Defense style", 1]);
    if (a.cat && !new RegExp(a.cat).test(f.train[0])) alertes.push(`No training with ${a.cat} armor: Disadvantage on every d20 with Strength or Dexterity, and no spells.`);
    if (a.str > f.abil[0]) alertes.push(`This armor asks for Strength ${a.str}: Speed is 10 feet lower.`);
    if (a.stealth) alertes.push("This armor gives Disadvantage on Stealth.");
  }
  if (bouclier) { detail.push([bouclier[0].nom, 2 + (agit(...bouclier) ? bouclier[1].plus : 0)]); if (!/Shield/.test(f.train[0])) alertes.push("No training with Shields: Disadvantage on every d20 with Strength or Dexterity, and no spells."); }
  let sv = 0; const vus = new Set();
  for (const [o, x] of faits) if (x.magie && agit(o, x) && !vus.has(x.base) && !(x.magie.nu && (vues.length || bouclier))) { vus.add(x.base); sv += x.magie.sv || 0; if (x.magie.ac) detail.push([o.nom, x.magie.ac]); }
  if (ecart?.plus) detail.push(["Other bonuses", ecart.plus]);
  return { ac: somme(detail), detail, sv, alertes };
}
const somme = (d) => d.reduce((t, [, n]) => t + n, 0);
/** Le builder ne compte pas encore Unarmored Defense : sans armure, il rend 10 + Dextérité. Quand la classe d'armure du document est
    celle des règles SANS ce trait, on rend celle des règles AVEC ; le jour où il la compte, les deux diffèrent et rien ne bouge. */
export function acSansArmure(f) {
  const t = trait(f, "Unarmored Defense"), corps = f.gear?.boites || {}; if (!t) return f.ac;
  const sans = armure({ ...f, traits: f.traits.map(([g, l]) => [g, l.filter((x) => x !== t)]) }, corps, null).ac;
  return f.ac === sans ? armure(f, corps, null).ac : f.ac;
}
/** Ce que le document compte et que ses objets n'expliquent pas : une armure inconnue sur le torse, ou un bonus d'ailleurs. */
function ecartDe(f, boites) {
  const d = f.ac - armure(f, boites, null).ac; if (!d) return null;
  const [, o] = Object.entries(boites).find(([k, o]) => TORSE.test(k) && o && o.equipped !== false && !fait(o).armure && !fait(o).magie) || [];
  return o && d > 0 && !portes(boites).some((x) => fait(x).armure) ? { nom: o.nom, ac: 10 + d } : { plus: d };
}

/* ── les attaques ── */
const ENCRE = [[/bow/i, "bow"], [/staff|club|mace|maul|hammer|flail|morningstar/i, "quarterstaff"], [/axe|halberd/i, "axe"], [/greatsword/i, "greatsword"], [/spear|javelin|trident|pike|lance|glaive/i, "spear"]];
const encre = (n) => `ink-${(ENCRE.find(([r]) => r.test(n)) || [0, "longsword"])[1]}-l`;
/** L'attaque d'une arme portée que le document ne décrit pas : les règles du SRD, et les capacités du personnage qui la touchent. */
export function attaqueDe(f, o) {
  const x = fait(o), a = x.arme; if (!a) return null;
  const loin = a.loin === 1, notes = [a.cat, ...a.p.filter((p) => !/^(Ammunition|Range)/.test(p)), a.m].join(", "), ico = loin ? "ranged" : "melee", moine = trait(f, "Martial Arts") && !loin && (a.cat === "Simple" || a.p.includes("Light")) && f.abil[1] > f.abil[0], c = caracArme(f.abil, { ico, notes, str: moine ? 0 : 1 }), m = mod(f.abil[c]);
  const la = f.train[1], bornee = /Martial weapons (?:that have the |\()([\w ]+)/i.exec(la)?.[1]; // Monk, Rogue : les armes de guerre d'une propriété seulement
  const sait = (a.cat === "Martial" ? (bornee ? a.p.some((p) => bornee.includes(p)) : /Martial weapons/i.test(la)) : new RegExp(`${a.cat} (?:Weapons|and Martial weapons)`, "i").test(la)) || la.includes(x.base);
  const plus = agit(o, x) ? x.plus : 0, en = enPlusDe(o, a.t), des = (t) => (/d/.test(t) ? t.split("d").map(Number) : [1, Number(t)]), [court, long] = (a.rg || "").split("/");
  const lourde = a.p.includes("Heavy") && trait(f, "Great Weapon Master"), mains = !loin && (a.p.includes("Two-Handed") || a.v) && trait(f, "Great Weapon Fighting"), duel = !loin && !a.p.includes("Two-Handed") && trait(f, "Dueling") ? 2 : 0;
  return { ico, ink: encre(x.base), name: o.nom, ...(x.rare ? { magic: 1 } : {}), sub: loin ? "Ranged Weapon" : a.p.includes("Thrown") ? "Melee or thrown" : "Melee Weapon", rg: loin ? `${court} ft.` : a.p.includes("Reach") ? "10 ft." : "5 ft.", rs: loin ? `Long ${long}` : a.p.includes("Thrown") ? `Thrown ${a.rg}` : "Reach",
    hit: m + (sait ? f.pb : 0) + plus + (loin && trait(f, "Archery") ? 2 : 0), ...(/d/.test(a.d) ? { dmg: [a.d, ...(a.v ? [a.v] : [])].map((t, i) => [...des(t), m + plus + (i ? 0 : duel)]) } : { flat: 1 + m + plus }), type: a.t, ...(c ? {} : { str: 1 }), ...(lourde ? { heavy: f.pb } : {}), ...(mains ? { gwf: 1 } : {}), ...(en.length ? { en } : {}),
    notes, rules: [...a.p, ...(loin ? ["Range"] : []), a.m].filter((r, i, l) => TRAITS[r] && l.indexOf(r) === i), ...(sait ? {} : { sans: 1 }) };
}

/** Ce que les objets portés changent aux caractéristiques, objet par objet et dans l'ordre où `vivant` les compte (Eric, 31/12 : le
    détail d'un score). @returns {{i:number, nom:string, plus:number, fixe?:number}[]} */
export function caracsPortees(base, boites) {
  const abil = base.abil.slice(), l = [];
  for (const o of portes(boites)) { const x = fait(o), m = x.magie?.abil; if (m && agit(o, x) && abil[m[0]] < m[1]) { l.push({ i: m[0], nom: o.nom, plus: m[1] - abil[m[0]], fixe: m[1] }); abil[m[0]] = m[1]; } }
  for (const o of portes(boites)) { const e = ailleurs(o); if (e?.car && abil[e.car[0]] < e.car[2]) { const a = Math.min(e.car[2], abil[e.car[0]] + e.car[1]); l.push({ i: e.car[0], nom: o.nom, plus: a - abil[e.car[0]] }); abil[e.car[0]] = a; } }
  return l;
}
/** Le personnage tel qu'il est équipé maintenant.
    @param {object} base le bloc `fiche` du document @param {object} boites ce qu'il porte, emplacement par emplacement */
export function vivant(base, boites) {
  const depart = base.gear?.boites || {}, siens = new Set([...Object.values(depart), ...(base.gear?.pack || [])].map((o) => o.nom));
  const abil = base.abil.slice(); for (const o of portes(boites)) { const x = fait(o); if (x.magie?.abil && agit(o, x)) abil[x.magie.abil[0]] = Math.max(abil[x.magie.abil[0]], x.magie.abil[1]); }
  const autres = portes(boites).map(ailleurs).filter(Boolean), uns = (k) => [...new Set(autres.flatMap((e) => e[k] || []))];
  for (const e of autres) if (e.car && abil[e.car[0]] < e.car[2]) abil[e.car[0]] = Math.min(e.car[2], abil[e.car[0]] + e.car[1]);
  const f = evolue(base, { abil, pb: base.pb + (autres.some((e) => e.pb) ? 1 : 0) }), { ac, detail, sv, alertes } = armure(f, boites, ecartDe(base, depart)), sv0 = armure(base, depart, null).sv;
  const l = portes(boites), mains = new Set(l.map((o) => o.nom)), connues = new Set(f.att.map((a) => a.name));
  const att = f.att.filter((a) => a.spell || !siens.has(a.name) || mains.has(a.name)), neuves = l.filter((o, i) => !connues.has(o.nom) && l.findIndex((x) => x.nom === o.nom) === i).map((o) => attaqueDe(f, o)).filter(Boolean);
  const ou = att.findIndex((a) => a.ico === "unarmed"); att.splice(ou < 0 ? att.length : ou, 0, ...neuves);
  const sort = somme(l.map((o) => { const x = fait(o); return agit(o, x) ? [0, x.magie?.sort || 0] : [0, 0]; })), dd = somme(l.map((o) => { const x = fait(o); return agit(o, x) ? [0, x.magie?.dd || 0] : [0, 0]; }));
  if (sort) for (const [i, a] of att.entries()) if (a.spell && a.hit != null) att[i] = { ...a, hit: a.hit + sort };
  for (const [i, a] of att.entries()) { const o = !a.spell && !a.en && l.find((x) => x.nom === a.name), en = o ? enPlusDe(o, a.type) : []; if (en.length) att[i] = { ...a, en }; } // l'attaque que le document décrit déjà
  const skAv = {}; for (const o of l) for (const [k, quand = ""] of ailleurs(o)?.av || []) { const n = f.rules === "srd" ? k : MASQUE[k] || k; if (!skAv[n] || (skAv[n][1] && !quand)) skAv[n] = [o.nom, quand]; } // sans condition d'abord
  const tests = autres.some((e) => e.tests) ? 1 : 0, vit = Math.max(0, ...autres.map((e) => e.vit || 0)), r = uns("r"), im = uns("i"), initAv = l.find((o) => ailleurs(o)?.init)?.nom;
  const aussi = l.flatMap((o) => { const e = ailleurs(o) || {}; return [...[["vol", "Fly"], ["nage", "Swim"], ["grimpe", "Climb"]].filter(([k]) => e[k] != null).map(([k, mot]) => [mot, e[k] ? `${e[k]} ft.` : "equal to your Speed", o.nom]), ...(e.vue || []).map((v) => [v.split(" ")[0], v.slice(v.indexOf(" ") + 1), o.nom])]; });
  const sk = { ...f.sk }; for (const e of autres) if (e.comp) { const [k, n] = e.comp, [b = mod(f.abil[AB.indexOf(CARAC[k])]), ...z] = sk[k] || []; sk[k] = [b + n, ...z]; }
  f.sk = sk;
  return { ...f, ac, detail, alertes, att, save: f.save.map((s) => s + sv - sv0), ...(vit > f.speed ? { speed: vit } : {}), ...(initAv ? { initAv } : {}), ...(aussi.length ? { aussi } : {}), ...(Object.keys(skAv).length ? { skAv } : {}),
    ...(tests ? { init: f.init + tests, sk: Object.fromEntries(Object.entries(f.sk).map(([k, [b, ...z]]) => [k, [b + tests, ...z]])), tools: f.tools.map((t) => (t.length < 3 ? t : [t[0], t[1], t[2] + tests, t[3]])) } : {}),
    ...(r.length || im.length ? { def: { ...f.def, r: [...new Set([...(f.def?.r || []), ...r])], i: [...new Set([...(f.def?.i || []), ...im])] } } : {}), ...(f.mag && (sort || dd) ? { mag: { ...f.mag, hit: f.mag.hit + sort, dc: f.mag.dc + dd } } : {}) };
}
