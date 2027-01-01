/* La page Spells : ce que le personnage a de prêt, rang par rang, et la carte d'un sort avec ses façons de le lancer. */
import { el, open, close, card, btn, sg, encre, avis } from "./ui.js";
import { modeleSort } from "./cartes-fiche.js";
import { F, S, mods, surLui, tient, uses, left, spent, spend, malus } from "./etat.js";
import { d20, damage, fmt, token, optTest, optAttaque, optDegats, dit } from "./jets.js";
import { jet } from "./inspiration.js";
import { avec } from "./menu.js";
import { jourDe, offert } from "./regles-jeu.js";
import { envoyer } from "./gamelog.js";
import { cielDe, ecoleDe, ecoleSure, veilleur, ECOLES } from "./ciel.js";
import { sourceDe, mot as motDeSource, phrase as phraseDeSource, legende, parOrdre } from "./sources.js";
import SORTS from "./sorts.js";

/* D'où vient un sort : sources.js le dit, avec les mêmes mots pour la carte, pour la table et pour le filtre de la page
   (un sort du livre de la campagne porte `src`, une fiche recopiée sa page `p`, le reste est le SRD). */
/** Dans la liste à préparer : la page du Player's Handbook comme avant, sinon le code de la source et sa page. */
/* Eric, 28/12, 22:16 : « Quand tu cites les livres toujours 3 lettres : PHB, XGE, DMG, etc. » Un livre se cite par son code, son
   étoile s'il est adapté, et la page (« XGE*, page 158 » : `phrase` de sources.js). Le nom entier ne se lit qu'à la légende, sous le
   menu des sources. */
const repere = (n) => (source(n).code === "?" ? "" : phraseDeSource(source(n)));
const source = (n) => sourceDe(n, SORTS[n]), dOu = (n) => phraseDeSource(source(n)), sansOrigine = (n) => ["?", "HBW"].includes(source(n).code);
const conc = (e) => e.d.startsWith("Concentration");
const rang = (e) => (e.l ? `Level ${e.l}` : "Cantrip");
const force = () => (F.lvl >= 17 ? 4 : F.lvl >= 11 ? 3 : F.lvl >= 5 ? 2 : 1);
/* deux classes, deux caractéristiques : ce sort-là se lance peut-être avec l'autre (spells.par) */
const magie = (n) => { const i = F.spells?.par?.[n], d = i === undefined ? 0 : mods()[i] - F.mag.mod; return d ? { dc: F.mag.dc + d, hit: F.mag.hit + d, mod: F.mag.mod + d } : F.mag; };
const ecole = (n) => (ecoleDe(n) ? ` ${ecoleDe(n).toLowerCase()}` : "");

/** Les dés d'un sort lancé avec un emplacement de rang `niv` : [[n, faces, bonus], type]. */
function des(n, niv) {
  const e = SORTS[n], arme = F.att.find((a) => a.name === n); if (arme) return arme.dmg.map((d) => [d, arme.type]);
  const plus = (e.up || 0) * Math.max(0, niv - e.l), l = (e.dm || []).map(([k, f, type, mod, plus = 0]) => [[e.l || e.rays ? k : k * force(), f, mod || F.spells.puissant?.l.includes(n) || F.spells.agoni?.includes(n) ? magie(n).mod : plus], type]);
  if (l.length && plus) l.at(-1)[0][0] += plus;
  return l;
}
/* un dé qui s'ajoute ou se retire (Guidance, Bane), et des PV temporaires qu'on prend soi-même */
const de = (e, niv) => e.de && [e.de[0] + (e.up || 0) * Math.max(0, niv - e.l), e.de[1], 0];
const temp = (e, niv) => e.tp && [e.tp[0], e.tp[1], e.tp[2] + e.tp[3] * Math.max(0, niv - e.l)], dtemp = (t) => (t[0] ? fmt(t) : t[2]);
const prendTemp = (n, t) => { S.temp = Math.max(S.temp, t[0] ? damage(n, t, "temporary Hit Points") : t[2]); redessine(); };
const soin = (n, niv) => { const e = SORTS[n]; return e.h && [e.h[0] + (e.up || 0) * Math.max(0, niv - e.l), e.h[1], magie(n).mod]; };
const attaque = (n) => F.att.find((a) => a.name === n) || { name: n, hit: magie(n).hit, spell: 1 };

/* les emplacements du Pacte ont tous le même rang ; ceux du Spell Rigger (pactLong) valent le rang du sort */
const rangPacte = () => F.mag.pactNiv || 1, motPacte = () => (F.mag.pactLong ? "Rigged slot" : "Pact slot");
/* ── les façons de le lancer : sans emplacement d'abord, puis les emplacements, puis le rituel ── */
export function voies(n) {
  const e = SORTS[n], v = [], libre = F.spells.free?.[n]; if (!e.l) return v;
  if (libre === "atwill") v.push({ mot: "At will", niv: e.l, reste: Infinity, dit: "At will, no slot", use() {} });
  else if (libre) v.push({ mot: libre === "staff" ? "1 charge" : "No slot", niv: e.l, reste: left(libre), dit: uses(libre).n, use: () => spend(libre) });
  if (!F.spells.only?.includes(n)) {
    F.mag.slots.forEach((max, i) => { if (i + 1 >= e.l) v.push({ mot: `Level ${i + 1}`, niv: i + 1, reste: max - S.slots[i], dit: `level ${i + 1} slot`, use: () => S.slots[i]++ }); });
    if (F.mag.pact && e.l <= rangPacte()) v.push({ mot: motPacte(), niv: F.mag.pactLong ? e.l : rangPacte(), reste: F.mag.pact - S.pact, dit: motPacte(), use: () => S.pact++ });
    if (e.rit) v.push({ mot: "Ritual", niv: e.l, reste: 1, dit: "Ritual, 10 more minutes", use() {} });
  }
  return v;
}
/* la métamagie : ce que chaque option coûte, et quand elle a un sens */
const META = [["Heightened", 2, (e) => e.s, "one target has Disadvantage on the save"], ["Quickened", 2, (e) => e.t === "Action", "cast as a Bonus Action"], ["Extended", 1, (e) => /minute|hour/.test(e.d), "lasts twice as long"], ["Subtle", 1, () => true, "no words, no gestures"],
  ["Careful", 1, (e) => e.s, "the allies you choose succeed on the save"], ["Distant", 1, (e) => !/^Self/.test(e.r), "twice the range, or 30 feet instead of touch"], ["Empowered", 1, (e) => e.dm, "reroll some of the damage dice"], ["Seeking", 1, (e) => e.atk, "reroll a missed attack"], ["Transmuted", 1, (e) => e.dm, "another damage type"], ["Twinned", 1, (e) => e.l, "one more target, for a spell that can take one from a higher slot"]];
/* seulement celles que le personnage a apprises */
const metas = () => { const l = F.traits.flatMap(([, l]) => l).map(([n, d]) => `${n}, ${d || ""}`); return META.filter(([m]) => l.some((t) => new RegExp(`\\b${m}\\b`).test(t))); };
const points = () => ["sp", "ma"].reduce((t, k) => t + (uses(k) ? left(k) : 0), 0);
const payer = (n) => { for (const k of ["ma", "sp"].filter(uses)) { const p = Math.min(n, left(k)); spend(k, p); n -= p; } };

/* Eric, 28/12, 21:45 : « Bien d'intégrer v, s, m* etc en court pour chaque sort, si spécial astérisque ». Le matériel est spécial
   quand il a un prix ou que le sort le consomme : `m` le dit avec ses mots (le SRD, sorts-srd.js ; un livre qui les porte), `mx`
   le dit sans mots. La ligne écrit « V, S, M* », la carte dit le matériel en entier. */
/* Les composantes d'un sort : les lettres (`c` : « V, S, M ») et le matériel en mots (`m`, sans parenthèses). Une ligne qui écrit
   tout dans `c` (« V, S, M (a pearl worth 100+ GP) », comme peut le faire le livre de la campagne) se lit de même. `mx: 1` force
   l'astérisque d'un matériel dont les mots ne disent ni prix ni consommation. */
const lettres = (e) => (e.c || "").replace(/\s*\(.*$/, ""), materiel = (e) => e.m || /\((.*)\)\s*$/.exec(e.c || "")?.[1] || "";
const special = (e) => Boolean(e.mx) || /\bworth\b|\bconsum/i.test(materiel(e)), court = (e) => (special(e) ? lettres(e).replace(/\bM\b/, "M*") : lettres(e));
const faits = (n, niv, metas = []) => { const e = SORTS[n], h = soin(n, niv), mg = magie(n); return [["Casting Time", metas.includes("Quickened") ? "Bonus Action" : e.t + (e.rit ? " or Ritual" : "")], ["Range", e.r], ["Components", metas.includes("Subtle") ? "None" : lettres(e) + (materiel(e) ? ` (${materiel(e)})` : special(e) ? "*" : "")], ["Duration", e.d],
  (e.s || e.atk) && ["Attack/Save", [e.atk && sg(mg.hit), e.s && `${e.s} DC ${mg.dc}`].filter(Boolean).join(", ")], (des(n, niv).length || h || e.de || e.tp) && ["Damage/Effect", [...des(n, niv).map(([d, t]) => `${fmt(d)} ${t}`), h && `${fmt(h)} healing`, e.de && `${fmt(de(e, niv))} ${e.de[2]}`, e.tp && `${dtemp(temp(e, niv))} temporary Hit Points`].filter(Boolean).join(", ")]].filter(Boolean); };
const texte = (n) => SORTS[n].x || (sansOrigine(n) ? "Homebrew spell from D&D Beyond: no text here yet." : `Not in the SRD, and no line of ours yet: read it in ${phraseDeSource({ ...source(n), adapte: false })}.`);
/** Ce que la table reçoit : la carte entière, avec le rang et la métamagie choisis. */
function pli(n, voie, metas, preuve) {
  const e = SORTS[n], niv = voie?.niv ?? e.l;
  return { title: n, sub: [rang(e) + ecole(n), voie && (voie.niv > e.l || /slot/i.test(voie.dit) ? `cast with a ${voie.dit}` : voie.dit), ...metas.map((m) => m + " Spell"), preuve].filter(Boolean).join(", "), facts: faits(n, niv, metas), text: texte(n),
    foot: source(n).code === "SRD" ? "Spell text from the SRD 5.2 (CC-BY-4.0)." : source(n).code === "?" ? "" : e.x && e.own ? `In our own words. ${dOu(n)}` : dOu(n) };
}

let redessine = () => {};
/* sous une lune dominante, chaque option de métamagie coûte un point de moins */
const coutDe = (n, metas) => { const r = cielDe(n)?.rabais || 0; return META.filter(([m]) => metas.includes(m)).reduce((t, [, c]) => t + Math.max(0, c - r), 0); };
/* ── sous une lune absente : le jet d'Arcana d'abord. Réussi, le sort part ; raté, rien n'est dépensé ── */
const arcana = () => F.sk.Arcana?.[0] ?? mods()[3];
const attend = (n, voie, metas, dc) => ({ dc, rendre(t, vite) {
  const suite = (preuve) => lancer(n, voie, metas, preuve), dit = `Arcana ${t} against DC ${dc}`;
  setTimeout(t >= dc ? () => suite(dit) : () => avis({ ico: "ico-spell", ton: "ko", titre: `${n} fades`, sous: `${dit}. ${voie && /slot/i.test(voie.dit) ? "The slot is kept." : "Nothing is spent."}`, acts: [["Cast it anyway", () => suite("")]] }), vite ? 0 : 1300);
} });
function tente(n, voie, metas, dc) {
  const mod = arcana(), pen = malus(); close();
  jet(`Arcana, DC ${dc}`, [20], ([r]) => { const t = r + mod - pen; return [`${n}: d20 ${sg(mod).replace(/(.)/, "$1 ")}${pen ? ` − ${pen} exhaustion` : ""}`, t, [{ sides: 20, result: r, material: r === 20 ? "crit" : r === 1 ? "fumble" : "ivory" }], t >= dc ? "crit" : "fumble"]; }, attend(n, voie, metas, dc));
}
function lancer(n, voie, metas, preuve = "") {
  const e = SORTS[n], niv = voie?.niv ?? e.l, fin = conc(e) && S.conc && S.conc !== n ? S.conc : null, h = soin(n, niv);
  voie?.use(); payer(coutDe(n, metas));
  if (conc(e)) S.conc = n; const la = conc(e) ? null : surLui(n); if (la === "self") tient(n);
  close(); redessine(); if (S.auto) envoyer(pli(n, voie, metas, preuve));
  const acts = [la === "touch" && ["On me", () => { tient(n); redessine(); }], e.atk && [`Attack ${sg(attaque(n).hit)}`, () => { d20(n, attaque(n).hit); }], ...des(n, niv).slice(0, 2).map(([d, t]) => [fmt(d), () => { damage(n, d, t); }]), h && [`Heal ${fmt(h)}`, () => { damage(n, h, "healing"); }], e.de && [fmt(de(e, niv)), () => { damage(n, de(e, niv), e.de[2]); }], e.tp && [`Take ${dtemp(temp(e, niv))} temp`, () => prendTemp(n, temp(e, niv))]].filter(Boolean);
  avis({ ico: "ico-spell", titre: n, sous: [preuve, voie && voie.dit[0].toUpperCase() + voie.dit.slice(1), e.s && `${e.s} save DC ${magie(n).dc}${metas.includes("Heightened") ? ", one at Disadvantage" : ""}`, conc(e) && "Concentration", fin && `${fin} ends`].filter(Boolean).join(", ") || "Cast", acts });
}
/* un sort maison ne dit pas son école : on la choisit une fois, elle reste avec le personnage */
function choixEcole(n, fait) {
  const s = el("select", {}, ["", ...ECOLES].map((k) => el("option", { value: k, selected: k === (ecoleDe(n) || "") }, k || "Not set")));
  s.addEventListener("change", () => { S.ecoles = { ...S.ecoles, [n]: s.value }; redessine(); fait(); }); return s;
}
/** La carte d'un sort. Toucher, clic droit ou appui long : la même, avec le rang et la métamagie à choisir. */
export function carteSort(n, choisi, prises = []) {
  const e = SORTS[n], v = voies(n), i = choisi ?? Math.max(0, v.findIndex((x) => x.reste > 0)), voie = v[i], niv = voie?.niv ?? e.l, a = attaque(n), h = soin(n, niv);
  const c = cielDe(n), clos = c?.etat === "absent", cout = coutDe(n, prises), meta = (uses("sp") || uses("ma")) && !F.spells.only?.includes(n) ? metas().filter(([, , si]) => si(e)) : [];
  const jet = (mot, cls, f, opt) => avec(btn(mot, cls, () => { close(); f(); }), opt);
  const mg = magie(n), d1 = des(n, niv), ton = d1.map(([d]) => fmt(d)).join(" + "), effet = h ? `${fmt(h)} healing` : e.de ? fmt(de(e, niv)) : e.tp ? `${dtemp(temp(e, niv))} temp. HP` : d1.length ? (d1.length > 1 ? ton : `${ton} ${d1[0][1][0].toUpperCase()}${d1[0][1].slice(1)}`) : "";
  const m = modeleSort(n, { e, x: texte(n), ecole: ecoleDe(n), temps: prises.includes("Quickened") ? "Bonus Action" : "", comp: prises.includes("Subtle") ? "None" : court(e), jet: [e.atk && `${sg(a.hit)} to hit`, e.s && `${e.s} DC ${mg.dc}`].filter(Boolean).join(", "), effet });
  card({ m, log: pli(n, voie, prises),
    avant: [clos && el("p", { cls: "veto" }, el("b", {}, `${c.lune} is absent today.`), ` ${ecoleDe(n)} is closed: roll Arcana, DC ${c.dc}, before you cast. A failure keeps the slot.`), c?.rabais ? el("p", { cls: "veto bon" }, el("b", {}, `${c.lune} is dominant today.`), " Sorcery Point costs on this spell are reduced by 1.") : null].filter(Boolean),
    apres: [veilleur() && !ecoleSure(n) && el("label", { cls: "ecole" }, "School, to know its moon", choixEcole(n, () => carteSort(n, i, prises)))].filter(Boolean),
    /* ce qui se choisit avant de lancer reste en vue : le rang, puis la métamagie */
    pied: [v.length ? el("div", { cls: "voies", role: "group", "aria-label": "How to cast it" }, v.map((x, k) => el("button", { cls: "lc-o", "aria-pressed": String(k === i), disabled: x.reste < 1, on: () => carteSort(n, k, prises) }, x.mot, x.mot !== "Ritual" && x.reste !== Infinity && el("small", {}, `${x.reste} left`)))) : null,
      meta.length ? el("div", { cls: "voies", role: "group", "aria-label": `Metamagic, ${points()} Sorcery Points left` }, meta.map(([m, plein, , d]) => { const on = prises.includes(m), c = coutDe(n, [m]); return el("button", { cls: "lc-o", "aria-pressed": String(on), title: d, disabled: !on && cout + c > points(), on: () => carteSort(n, i, on ? prises.filter((x) => x !== m) : [...prises, m]) }, m, el("small", {}, `${c} SP`)); })) : null].filter(Boolean),
    acts: [clos ? avec(btn(`Arcana ${sg(arcana())}, then cast`, "ok", () => tente(n, voie, prises, c.dc), !!voie && voie.reste < 1), () => optTest(`Arcana, DC ${c.dc}`, arcana(), [], attend(n, voie, prises, c.dc))) : null, btn(clos ? "Cast, no check" : voie ? "Cast" : "Cast it", clos ? "" : "ok", () => lancer(n, voie, prises), !!voie && voie.reste < 1), e.atk && jet(`Attack ${sg(a.hit)}`, "info", () => d20(n, a.hit), () => optAttaque(a)), ...des(n, niv).slice(0, 2).map(([d, t]) => jet(fmt(d), "ko", () => damage(n, d, t), () => optDegats(n, d, { type: t }))), h && jet(fmt(h), "ok", () => damage(n, h, "healing"), () => optDegats(n, h, { type: "heal" })), e.de && jet(fmt(de(e, niv)), "ko", () => damage(n, de(e, niv), e.de[2]), () => optDegats(n, de(e, niv)))].filter(Boolean) });
}

/* ── la page ── */
function ligne(n, glyph) {
  const e = SORTS[n], [r, r2] = e.r.split(" / "), a = e.atk && attaque(n), h = soin(n, e.l), d = des(n, e.l), libre = F.spells.free?.[n], ouvre = () => carteSort(n), c = cielDe(n), clos = c?.etat === "absent";
  return avec(el("div", { cls: "at so" + (S.conc === n ? " vit" : "") },
    el("button", { cls: "nm", "aria-label": `${n}, open the card`, on: ouvre }, n, el("small", {}, [e.t.replace(" Action", ""), conc(e) && "Con", e.rit && "Ritual", libre === "atwill" ? "At will" : libre && left(libre) && uses(libre).max < 5 && "1 free"].filter(Boolean).join(", "), court(e) && el("span", { cls: "comp", title: special(e) ? "M*: a material with a price, or one the spell consumes" : null }, " · ", court(e))),
      /* Eric, 28/12, 21:51 : l'avis de la lune a sa ligne, la troisième, « pas dans la deuxième » ; 21:53 : « juste du texte ».
         21:55 : « Concentration tu mets : con ». */
      clos ? el("small", { cls: "sous-le-ciel clos" }, `${c.lune} absent, Arcana DC ${c.dc}`) : c?.rabais ? el("small", { cls: "sous-le-ciel fort" }, `${c.lune} dominant`) : null),
    el("div", { cls: "rg" }, r, r2 && el("small", {}, r2)),
    a ? token(n, a.hit, { options: () => optAttaque(a) }) : e.s ? el("div", { cls: "rg" }, e.s, el("small", {}, `DC ${magie(n).dc}`)) : el("span"),
    el("div", { cls: "dm" }, h ? avec(el("button", { cls: "r", "aria-label": `Roll ${fmt(h)} healing`, on: () => damage(n, h, "healing") }, el("span", {}, fmt(h)), encre("ico-heal")), () => optDegats(n, h, { type: "heal" }))
      : e.de ? avec(el("button", { cls: "r", "aria-label": `Roll ${fmt(de(e, e.l))}, ${e.de[2]}`, title: e.de[2], on: () => damage(n, de(e, e.l), e.de[2]) }, el("span", {}, fmt(de(e, e.l)))), () => optDegats(n, de(e, e.l)))
      : e.tp ? el("span", { cls: "rg" }, String(dtemp(temp(e, e.l))), el("small", {}, "Temp HP"))
      : d.length ? avec(el("button", { cls: "r", "aria-label": `Roll ${fmt(d[0][0])} ${d[0][1]} damage`, title: d[0][1], on: () => damage(n, d[0][0], d[0][1]) }, el("span", {}, fmt(d[0][0])), glyph(d[0][1])), () => optDegats(n, d[0][0], { type: d[0][1] })) : null)), ouvre);
}
const trie = (l) => [...l].sort((a, b) => a.localeCompare(b));
/* ── le tri de la page ──
   Eric, 28/12, 19:57 : « prévoir un raccourci pour naviguer dans les niveaux de sorts, sinon il faut beaucoup scroller », puis 20:29 :
   « Peut-être un outil plus élaboré, par école, par action, par lvl, search suggestion ? ». Au-dessus de la liste, et sans défiler
   avec elle : une rangée de niveaux comme celle d'Actions (All, 0 pour les tours, un bouton par niveau, More pour ce qu'un objet ou
   un don fait lancer), puis une recherche qui filtre pendant qu'on tape, et trois choix : par action, par école, par source
   (20:34 : « Filtre aussi par source (PHB, SRD, XGE*, HOF) *=adaptation en 5.5 » ; sources.js dit d'où vient un sort). Tout se
   combine. La page a toujours la même largeur (560 px, mise à l'échelle de l'écran) : la recherche et les trois choix tiennent sur une ligne.
   Rien n'est redessiné quand on filtre : les lignes se cachent sur place, le champ garde le curseur et le clavier.
   tri.rang : null, tout ; 0, les tours ; 1 à 9, un niveau ; "x", le reste. Le tri ne suit pas le personnage d'après. */
const TOUT = () => ({ rang: null, action: "", ecole: "", source: "", texte: "", conc: false, rit: false, aire: false, touche: false, loin: false }), SANS_ECOLE = "No school yet";
let tri = TOUT(), triDe = null, vueTri = null;
/* Eric, 28/12, 22:04 : « Une ligne level. Tous les éléments de recherche tiennent en 2 lignes. Réductible avec un bouton. »
   Le pli se garde sur l'appareil ; sans mémoire (la démo dans un cadre), il tient le temps de la page. */
const PLI = "fh-sorts-pli";
let plie = (() => { try { return localStorage.getItem(PLI) === "1"; } catch { return false; } })();
const ACTIONS = [["Action", (e) => /^Action/.test(e.t)], ["Bonus Action", (e) => /^Bonus/.test(e.t)], ["Reaction", (e) => /^Reaction/.test(e.t)], ["Longer", (e) => !/^(Action|Bonus|Reaction)/.test(e.t)]];
/* Eric, 28/12, 21:56 : « Rajouter concentration dans les recherches » ; 21:59 : « Taper con ou détaper con, juste un bouton ».
   Ce qui se dit par oui ou par non est un bouton à bascule, pas une ligne de menu : la concentration, le rituel ; puis, 22:01,
   « Area, touch, range » : le sort a une zone, il se lance au toucher, il se lance à distance. Le cinquième mot d'une bascule
   dit sa famille : deux bascules pressées de la même famille s'ajoutent (Touch et Range : l'un ou l'autre), les autres se croisent. */
const zone = (e) => e.r.includes(" / "), toucher = (e) => /^Touch/.test(e.r), distance = (e) => !/^(Self|Touch)/.test(e.r);
const BASCULES = [["conc", "Con", "Concentration spells only", (e) => Boolean(conc(e))], ["rit", "Ritual", "Ritual spells only", (e) => Boolean(e.rit)], ["aire", "Area", "Spells with an area only", zone],
  ["touche", "Touch", "Touch spells", toucher, "portee"], ["loin", "Range", "Spells cast at a distance", distance, "portee"]];
const bascule_ = (e, t) => { const ou = BASCULES.filter(([k, , , , fam]) => fam && t[k]); return BASCULES.every(([k, , , f, fam]) => fam || !t[k] || f(e)) && (!ou.length || ou.some(([, , , f]) => f(e))); };
const actionsDe = (n) => ACTIONS.filter(([, f]) => f(SORTS[n])).map(([k]) => k), ecoleOu = (n) => ecoleDe(n) || SANS_ECOLE;
/* ce que la recherche lit d'un sort : son nom, où que soit le mot ; puis son école, son temps, sa portée, son jet, ses dégâts et ce
   qu'il a de particulier, sa source, par le début d'un mot (« fire », « nec », « rit », « wis », « xge », « xan ») */
const autour = (n) => { const e = SORTS[n]; return [ecoleDe(n), e.t, e.r, e.s && `${e.s} save`, e.atk && "attack", ...(e.dm || []).map((d) => d[2]), e.de?.[2], soin(n, e.l) && "healing", e.tp && "temporary", conc(e) && "concentration", e.rit && "ritual", zone(e) && "area", distance(e) && "range ranged"].filter(Boolean).join(" ").toLowerCase().split(/[^a-z0-9]+/).concat(`${motDeSource(source(n))} ${source(n).nom}`.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 2)); };
const repond = (n, m) => n.toLowerCase().includes(m) || autour(n).some((x) => x.startsWith(m));
const convient = (n, t = tri) => (!t.action || actionsDe(n).includes(t.action)) && (!t.ecole || ecoleOu(n) === t.ecole) && (!t.source || motDeSource(source(n)) === t.source) && bascule_(SORTS[n], t) && t.texte.toLowerCase().split(/\s+/).filter(Boolean).every((m) => repond(n, m));
const trie_ = () => Boolean(tri.action || tri.ecole || tri.source || BASCULES.some(([k]) => tri[k]) || tri.texte.trim());
function filtre() {
  const v = vueTri; if (!v) return; const actif = trie_(); let total = 0;
  for (const [k, b] of v.niveaux) b.setAttribute("aria-pressed", String(k === tri.rang));
  for (const g of v.groupes) {
    const duRang = tri.rang === null || tri.rang === g.k; let n = 0;
    for (const [nom, ligne] of g.lignes) { const ok = duRang && convient(nom); ligne.hidden = !ok; if (ok) n++; }
    g.titre.hidden = g.liste.hidden = !(duRang && (n > 0 || !actif)); if (g.note) g.note.hidden = actif; total += n;
  }
  v.vide.hidden = !(actif && !total); v.loupe.toggleAttribute("data-actif", actif);
  /* Eric, 28/12, 22:05, devant un menu du Soulforge Workshop (« All power types (562) ») : « Ce dropdown est très utile ».
     Chaque choix d'un menu dit combien de sorts il garderait, le niveau et les autres filtres restant ce qu'ils sont. */
  for (const [quoi, menu] of v.menus) for (const o of menu.options) { const t = { ...tri, [quoi]: o.value }; o.textContent = `${o.dataset.mot} (${v.groupes.reduce((s, g) => s + (tri.rang === null || tri.rang === g.k ? g.lignes.filter(([nom]) => convient(nom, t)).length : 0), 0)})`; }
  /* une source choisie se dit en entier au-dessus de la liste : « Xanathar’s Guide to Everything, adapted to 5.5 » */
  const s = tri.source && v.sources.find((x) => motDeSource(x) === tri.source); v.origine.hidden = !s; v.origine.textContent = !s ? "" : s.code === "?" ? "Origin unknown: the campaign book will say where these come from." : `${motDeSource(s)}: ${legende(s)}`;
}
/* Eric, 28/12, 21:45 : « Molette bien en tactile moins avec la souris. Un bouton glissant comme les hp, je sais pas. Si tu as une
   autre idée je prends. » La rangée des niveaux est aussi une glissière : un toucher choisit un niveau ; le doigt (ou la souris)
   qui glisse le long de la rangée fait passer les niveaux sous lui, la liste suit et une bulle dit où l'on est, comme celle des
   points de vie. Les flèches du clavier passent d'un niveau au voisin. */
function glissiere(fil, boutons, choisir) {
  let muet = false;
  fil.addEventListener("click", (e) => { if (muet) { e.stopPropagation(); e.preventDefault(); } }, true);
  fil.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const x0 = e.clientX, y0 = e.clientY; let bulle = null;
    const bouge = (p) => {
      if (!bulle) {
        if (Math.abs(p.clientX - x0) < 7 || Math.abs(p.clientX - x0) < Math.abs(p.clientY - y0)) return;
        fil.setPointerCapture(p.pointerId); bulle = el("div", { cls: "bulle-rang", "aria-hidden": "true" }); document.body.append(bulle); fil.dataset.glisse = "";
      }
      const cadres = boutons.map(([, b]) => b.getBoundingClientRect()), i = Math.max(0, cadres.findIndex((q, j) => p.clientX < q.right || j === cadres.length - 1)), [k, b] = boutons[i], q = cadres[i];
      choisir(k); bulle.textContent = b.getAttribute("aria-label"); bulle.style.left = `${q.left + q.width / 2}px`; bulle.style.top = `${q.top}px`;
    };
    const fin = () => {
      for (const [n, f] of [["pointermove", bouge], ["pointerup", fin], ["pointercancel", fin]]) fil.removeEventListener(n, f);
      if (!bulle) return;
      bulle.remove(); delete fil.dataset.glisse; muet = true; setTimeout(() => { muet = false; });
    };
    for (const [n, f] of [["pointermove", bouge], ["pointerup", fin], ["pointercancel", fin]]) fil.addEventListener(n, f);
  });
  fil.addEventListener("keydown", (e) => {
    const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!pas) return;
    const i = boutons.findIndex(([k]) => k === tri.rang), j = Math.max(0, Math.min(boutons.length - 1, i + pas)); e.preventDefault();
    if (j !== i) { choisir(boutons[j][0]); boutons[j][1].focus(); }
  });
}
/** La tête de la page : les niveaux, la recherche, l'action, l'école. noms : tous les sorts de la page. */
function outilDeTri(rangs, reste, noms) {
  const niveaux = [["All", null, "All spells"], ["0", 0, "Cantrips"], ...Array.from({ length: rangs }, (_, i) => [String(i + 1), i + 1, `Level ${i + 1} spells`]), ...(reste ? [["More", "x", "Spells from items and feats"]] : [])];
  const actions = ACTIONS.map(([k]) => k).filter((k) => noms.some((n) => actionsDe(n).includes(k))), ecoles = [...new Set(noms.map(ecoleOu))].sort((a, b) => (a === SANS_ECOLE) - (b === SANS_ECOLE) || a.localeCompare(b));
  if (triDe !== F.nom) tri = TOUT(); triDe = F.nom;
  /* une source par livre : la page d'un sort ne dit rien du livre entier */
  const sources = [...new Map(noms.map((n) => [motDeSource(source(n)), source(n)])).values()].map(({ page, ...x }) => x).sort(parOrdre);
  if (!niveaux.some(([, k]) => k === tri.rang)) tri.rang = null; if (!actions.includes(tri.action)) tri.action = ""; if (!ecoles.includes(tri.ecole)) tri.ecole = ""; if (!sources.some((x) => motDeSource(x) === tri.source)) tri.source = "";
  const haut = () => document.querySelector("#page .rouleau")?.scrollTo(0, 0);
  const boutons = niveaux.map(([mot, k, dit]) => [k, el("button", { "aria-pressed": String(k === tri.rang), "aria-label": dit, on: () => { tri.rang = k; filtre(); haut(); } }, mot)]);
  const choix = (quoi, tous, l) => { const c = el("select", { "aria-label": tous, "data-actif": tri[quoi] ? "" : null }, [["", tous], ...l.map((k) => (Array.isArray(k) ? k : [k, k]))].map(([v, t, dit]) => el("option", { value: v, selected: v === tri[quoi], title: dit, "data-mot": t }, t))); c.addEventListener("change", () => { tri[quoi] = c.value; c.toggleAttribute("data-actif", Boolean(c.value)); filtre(); haut(); }); return c; };
  const champ = el("input", { type: "search", placeholder: "Search", "aria-label": "Search your spells", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "search" }); champ.value = tri.texte;
  champ.addEventListener("input", () => { tri.texte = champ.value; filtre(); haut(); });
  /* Entrée ouvre la carte du premier sort qui reste : la liste sous le champ est la suggestion */
  champ.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; const n = vueTri?.groupes.flatMap((g) => g.lignes).find(([, l]) => !l.hidden && !l.parentElement.hidden)?.[0]; if (n) { champ.blur(); carteSort(n); } });
  /* une bascule n'est là que si un sort de la page y répond */
  const bascules = BASCULES.filter(([, , , f]) => noms.some((n) => f(SORTS[n]))).map(([k, mot, dit]) => { const b = el("button", { cls: "bascule", "aria-pressed": String(tri[k]), "aria-label": dit, on: () => { tri[k] = !tri[k]; b.setAttribute("aria-pressed", String(tri[k])); filtre(); haut(); } }, mot); return b; });
  for (const [k, , , f] of BASCULES) if (!noms.some((n) => f(SORTS[n]))) tri[k] = false;
  const fil = el("div", { cls: "fil rgs", role: "group", "aria-label": "Spell levels" }, boutons.map(([, b]) => b)); glissiere(fil, boutons, (k) => { if (tri.rang !== k) { tri.rang = k; filtre(); haut(); } });
  const menus = [["action", choix("action", "Any action", actions)], ["ecole", choix("ecole", "Any school", ecoles)], ["source", choix("source", "Any source", sources.map((x) => [motDeSource(x), x.code === "?" ? "Unknown" : motDeSource(x), legende(x)]))]];
  /* deux lignes : ce qu'on tape et ce qu'on presse, puis les trois menus, qui ont la place d'écrire leur compte */
  const outils = el("div", { cls: "outils", id: "outils-sorts", role: "search" }, el("div", { cls: "cherche" }, champ, bascules), el("div", { cls: "cherche" }, menus.map(([, c]) => c))); outils.hidden = plie;
  const loupe = el("button", { cls: "loupe", "aria-expanded": String(!plie), "aria-controls": "outils-sorts", "aria-label": "Search and filters", on: () => { plie = !plie; try { localStorage.setItem(PLI, plie ? "1" : "0"); } catch { /* le pli tient le temps de la page */ } outils.hidden = plie; loupe.setAttribute("aria-expanded", String(!plie)); } });
  const tete = el("div", { cls: "tri-sorts" }, el("div", { cls: "rang-tete" }, fil, loupe), outils);
  tete.dataset.tete = "1"; return { tete, boutons, sources, menus, loupe };
}
export function pageSorts({ glyph, pips, redessiner, gerer }) {
  redessine = redessiner; vueTri = null;
  if (!F.spells) return [el("p", { cls: "note" }, `${F.nom.split(" ")[0]} casts no spells.`)];
  const m = F.mag, { cantrips, known, only = [], day, free = {} } = F.spells, tous = [...new Set([...known, ...S.prep])], rangs = Math.max(m.slots.length, m.pact ? rangPacte() : 0, ...tous.map((n) => SORTS[n].l)), seuls = [...new Set(only.map((n) => free[n]))].map((k) => [k, only.filter((n) => free[n] === k)]);
  const attaqueSort = { name: "Spell attack", hit: m.hit, spell: 1 }, { tete, boutons, sources, menus, loupe } = outilDeTri(rangs, seuls.length, [...new Set([...cantrips, ...tous, ...only])]), compte = (n, mot) => `${n} ${mot}${n === 1 ? "" : "s"}`, groupes = [];
  /* un groupe : son titre (et ses emplacements), ses lignes, et le mot qui dit qu'il est vide */
  const groupe = (k, tete, noms, vide) => { const lignes = trie(noms).map((n) => [n, ligne(n, glyph)]), note = lignes.length ? null : el("p", { cls: "note" }, vide), g = { k, titre: el("div", { cls: "rang" }, tete), liste: el("div", { cls: "ats" }, lignes.length ? lignes.map(([, l]) => l) : note), lignes, note }; groupes.push(g); return [g.titre, g.liste]; };
  const origine = el("p", { cls: "note source", role: "status" }), vide = el("p", { cls: "note" }, "No spell matches. ", el("button", { cls: "lien", on: () => { tri = { ...TOUT(), rang: tri.rang }; redessine(); } }, "Clear the search and filters"));
  /* Eric, 28/12 : « je ne vois pas de "manage spells" ». Le bouton est là pour tous ceux qui lancent des sorts : préparer pour le
     jour, apprendre à la montée de niveau, changer un sort (campagne.js, gererLesSorts). Qui prépare chaque jour garde son
     bouton d'avant à côté : Change ouvre la préparation d'un seul geste. */
  /* Eric, 28/12, 21:45 : « Les bonus dc attack du mago prennent trop de place ». Une seule ligne : les trois nombres, le compte,
     puis Change et Manage spells. */
  const nombre = (mot, v, plus) => [el("span", { cls: "lb" }, mot), el("b", {}, plus && el("i", {}, "+"), String(v))];
  const page = [tete, el("div", { cls: "prep" }, el("div", { cls: "stat" }, nombre("Modifier", m.mod, true)),
    avec(el("button", { cls: "r", "aria-label": `Roll a spell attack, ${dit(m.hit)}`, on: () => d20("Spell attack", m.hit) }, nombre("Spell attack", m.hit, true)), () => optAttaque(attaqueSort)),
    el("div", { cls: "stat" }, nombre("Save DC", m.dc)),
    day ? el("span", { cls: "combien" }, el("b", {}, `${S.prep.length} of ${day}`), " prepared") : el("span", { cls: "combien" }, [compte(cantrips.length, "cantrip"), compte(tous.length, "spell")].join(", ")),
    day && el("button", { cls: "btn", on: () => preparer(1) }, S.prep.length ? "Change" : "Choose"), el("button", { cls: "btn", on: () => gerer({ preparer: day ? () => preparer(1) : null }) }, "Manage spells")),
    origine, vide, groupe(0, el("h2", {}, "Cantrips"), cantrips, "No cantrip."),
    ...Array.from({ length: rangs }, (_, i) => { const max = m.slots[i] || 0; return groupe(i + 1, [el("h2", {}, `Level ${i + 1}`), pips(max, S.slots[i], (v) => { S.slots[i] = v; }, `Level ${i + 1} slot`), m.pact && i === rangPacte() - 1 ? [el("span", { cls: "lb" }, motPacte().replace(" slot", "")), pips(m.pact, S.pact, (v) => { S.pact = v; }, motPacte())] : null], tous.filter((n) => SORTS[n].l === i + 1), day ? "Nothing prepared at this level yet." : "No spell of this level yet."); }),
    ...seuls.map(([k, l]) => groupe("x", [el("h2", {}, uses(k)?.n.split(",")[0] || "At will"), uses(k) && el("span", { cls: "lb" }, `${left(k)} of ${uses(k).max}${/charges/.test(uses(k).n) ? " charges" : ""}`)], l, ""))].flat(9).filter(Boolean);
  vueTri = { niveaux: boutons, groupes, vide, sources, origine, menus, loupe }; filtre();
  return page;
}
/* Le druide et le clerc choisissent chaque jour dans toute leur liste, le magicien dans son grimoire : des noms et des faits,
   le texte s'ouvre une fois pris. */
const bassin = () => { const jour = jourDe(F.spells), { livre = [] } = F.spells; return [...livre, ...Object.keys(SORTS).filter((n) => !livre.includes(n) && jour.some((c) => offert(SORTS[n], c, F.sub) || (c === "Druid" && SORTS[n].druid)))]; };
function preparer(niv) {
  const { day, known } = F.spells, l = trie(bassin().filter((n) => SORTS[n].l === niv && !known.includes(n))), plein = S.prep.length >= day, pose = document.querySelector("#pop .long")?.scrollTop;
  open(el("h3", {}, "Prepare spells"), el("div", { cls: "st" }, `${S.prep.length} of ${day} chosen. Always prepared spells are not counted.`), el("hr"),
    el("div", { cls: "voies" }, F.mag.slots.map((_, i) => el("button", { cls: "lc-o", "aria-pressed": String(i + 1 === niv), on: () => { document.querySelector("#pop .long").scrollTop = 0; preparer(i + 1); } }, `Level ${i + 1}`, el("small", {}, `${S.prep.filter((n) => SORTS[n].l === i + 1).length} chosen`)))),
    el("div", { cls: "long" }, l.map((n) => { const e = SORTS[n], on = S.prep.includes(n); return el("button", { cls: "opt" + (on ? " pris" : ""), "aria-pressed": String(on), disabled: plein && !on, on: () => { S.prep = on ? S.prep.filter((x) => x !== n) : [...S.prep, n]; redessine(); preparer(niv); } }, el("b", {}, n), el("span", {}, [e.t, e.r, conc(e) && "Concentration", e.rit && "Ritual", court(e)].filter(Boolean).join(", ")), el("i", {}, on ? "Prepared" : repere(n))); })),
    el("div", { cls: "row" }, btn("Done", "ok", close)));
  if (pose) document.querySelector("#pop .long").scrollTop = pose;
}
