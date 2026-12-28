/* La page Spells : ce que le personnage a de prêt, rang par rang, et la carte d'un sort avec ses façons de le lancer. */
import { el, open, close, card, btn, prose, sg, encre, avis } from "./ui.js";
import { F, S, mods, uses, left, spent, spend, malus } from "./etat.js";
import { d20, damage, fmt, token, optTest, optAttaque, optDegats, dit } from "./jets.js";
import { jet } from "./inspiration.js";
import { avec } from "./menu.js";
import { envoyer } from "./gamelog.js";
import { cielDe, ecoleDe, veilleur, ECOLES } from "./ciel.js";
import SORTS from "./sorts.js";

const LIVRE = { "PHB-2024": "Player’s Handbook 2024", PHB: "Player’s Handbook 2014", EE: "Elemental Evil", XGtE: "Xanathar’s Guide", TCoE: "Tasha’s Cauldron", HGtMH1: "Humblewood", TCSR: "Tal’Dorei", FRHoF: "Heroes of Faerûn" };
const page = (e) => { const [l, n] = (e.p || "").split(" "); return n ? `${LIVRE[l] || l}, page ${n}` : ""; };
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

const faits = (n, niv, metas = []) => { const e = SORTS[n], h = soin(n, niv), mg = magie(n); return [["Casting Time", metas.includes("Quickened") ? "Bonus Action" : e.t + (e.rit ? " or Ritual" : "")], ["Range", e.r], ["Components", metas.includes("Subtle") ? "None" : e.c], ["Duration", e.d],
  (e.s || e.atk) && ["Attack/Save", [e.atk && sg(mg.hit), e.s && `${e.s} DC ${mg.dc}`].filter(Boolean).join(", ")], (des(n, niv).length || h || e.de || e.tp) && ["Damage/Effect", [...des(n, niv).map(([d, t]) => `${fmt(d)} ${t}`), h && `${fmt(h)} healing`, e.de && `${fmt(de(e, niv))} ${e.de[2]}`, e.tp && `${dtemp(temp(e, niv))} temporary Hit Points`].filter(Boolean).join(", ")]].filter(Boolean); };
const texte = (n) => { const e = SORTS[n]; return e.x || (page(e) ? `Not in the SRD, and no line of ours yet: read it in the ${page(e)}.` : "Homebrew spell from D&D Beyond: no text here yet."); };
/** Ce que la table reçoit : la carte entière, avec le rang et la métamagie choisis. */
function pli(n, voie, metas, preuve) {
  const e = SORTS[n], niv = voie?.niv ?? e.l;
  return { title: n, sub: [rang(e) + ecole(n), voie && (voie.niv > e.l || /slot/i.test(voie.dit) ? `cast with a ${voie.dit}` : voie.dit), ...metas.map((m) => m + " Spell"), preuve].filter(Boolean).join(", "), facts: faits(n, niv, metas), text: texte(n),
    foot: !e.x ? page(e) : e.own ? `In our own words. ${page(e)}` : "Spell text from the SRD 5.2 (CC-BY-4.0)." };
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
  if (conc(e)) S.conc = n;
  close(); redessine(); if (S.auto) envoyer(pli(n, voie, metas, preuve));
  const acts = [e.atk && [`Attack ${sg(attaque(n).hit)}`, () => { d20(n, attaque(n).hit); }], ...des(n, niv).slice(0, 2).map(([d, t]) => [fmt(d), () => { damage(n, d, t); }]), h && [`Heal ${fmt(h)}`, () => { damage(n, h, "healing"); }], e.de && [fmt(de(e, niv)), () => { damage(n, de(e, niv), e.de[2]); }], e.tp && [`Take ${dtemp(temp(e, niv))} temp`, () => prendTemp(n, temp(e, niv))]].filter(Boolean);
  avis({ ico: "ico-spell", titre: n, sous: [preuve, voie && voie.dit[0].toUpperCase() + voie.dit.slice(1), e.s && `${e.s} save DC ${magie(n).dc}${metas.includes("Heightened") ? ", one at Disadvantage" : ""}`, conc(e) && "Concentration", fin && `${fin} ends`].filter(Boolean).join(", ") || "Cast", acts });
}
/* les sorts hors du SRD ne disent pas toujours leur école : on la choisit une fois, elle reste avec le personnage */
function choixEcole(n, fait) {
  const s = el("select", {}, ["", ...ECOLES].map((k) => el("option", { value: k, selected: k === (S.ecoles?.[n] || "") }, k || "Not set")));
  s.addEventListener("change", () => { S.ecoles = { ...S.ecoles, [n]: s.value }; redessine(); fait(); }); return s;
}
/** La carte d'un sort. Toucher, clic droit ou appui long : la même, avec le rang et la métamagie à choisir. */
export function carteSort(n, choisi, prises = []) {
  const e = SORTS[n], v = voies(n), i = choisi ?? Math.max(0, v.findIndex((x) => x.reste > 0)), voie = v[i], niv = voie?.niv ?? e.l, a = attaque(n), h = soin(n, niv);
  const c = cielDe(n), clos = c?.etat === "absent", cout = coutDe(n, prises), meta = uses("sp") && !F.spells.only?.includes(n) ? metas().filter(([, , si]) => si(e)) : [];
  const jet = (mot, cls, f, opt) => avec(btn(mot, cls, () => { close(); f(); }), opt);
  card({ ink: "ico-spell-t", title: n, sub: `${rang(e)}${ecole(n)}${e.own ? ", in our own words" : ""}`, facts: faits(n, niv, prises), log: pli(n, voie, prises),
    body: [clos && el("p", { cls: "veto" }, el("b", {}, `${c.lune} is absent today.`), ` ${ecoleDe(n)} is closed: roll Arcana, DC ${c.dc}, before you cast. A failure keeps the slot.`), c?.rabais ? el("p", { cls: "veto bon" }, el("b", {}, `${c.lune} is dominant today.`), " Sorcery Point costs on this spell are reduced by 1.") : null, ...prose(texte(n)),
      veilleur() && !e.k && el("label", { cls: "ecole" }, "School, to know its moon", choixEcole(n, () => carteSort(n, i, prises))), v.length ? el("div", { cls: "voies", role: "group", "aria-label": "How to cast it" }, v.map((x, k) => el("button", { cls: "lc-o", "aria-pressed": String(k === i), disabled: x.reste < 1, on: () => carteSort(n, k, prises) }, x.mot, x.mot !== "Ritual" && x.reste !== Infinity && el("small", {}, `${x.reste} left`)))) : null,
      meta.length ? el("div", { cls: "voies", role: "group", "aria-label": `Metamagic, ${points()} Sorcery Points left` }, meta.map(([m, plein, , d]) => { const on = prises.includes(m), c = coutDe(n, [m]); return el("button", { cls: "lc-o", "aria-pressed": String(on), title: d, disabled: !on && cout + c > points(), on: () => carteSort(n, i, on ? prises.filter((x) => x !== m) : [...prises, m]) }, m, el("small", {}, `${c} SP`)); })) : null].filter(Boolean),
    acts: [clos ? avec(btn(`Arcana ${sg(arcana())}, then cast`, "ok", () => tente(n, voie, prises, c.dc), !!voie && voie.reste < 1), () => optTest(`Arcana, DC ${c.dc}`, arcana(), [], attend(n, voie, prises, c.dc))) : null, btn(clos ? "Cast, no check" : voie ? "Cast" : "Cast it", clos ? "" : "ok", () => lancer(n, voie, prises), !!voie && voie.reste < 1), e.atk && jet(`Attack ${sg(a.hit)}`, "info", () => d20(n, a.hit), () => optAttaque(a)), ...des(n, niv).slice(0, 2).map(([d, t]) => jet(fmt(d), "ko", () => damage(n, d, t), () => optDegats(n, d, { type: t }))), h && jet(fmt(h), "ok", () => damage(n, h, "healing"), () => optDegats(n, h, { type: "heal" })), e.de && jet(fmt(de(e, niv)), "ko", () => damage(n, de(e, niv), e.de[2]), () => optDegats(n, de(e, niv))), btn("Close", "", close)].filter(Boolean) });
}

/* ── la page ── */
function ligne(n, glyph) {
  const e = SORTS[n], [r, r2] = e.r.split(" / "), a = e.atk && attaque(n), h = soin(n, e.l), d = des(n, e.l), libre = F.spells.free?.[n], ouvre = () => carteSort(n), c = cielDe(n), clos = c?.etat === "absent";
  return avec(el("div", { cls: "at so" + (S.conc === n ? " vit" : "") },
    el("button", { cls: "nm", "aria-label": `${n}, open the card`, on: ouvre }, n, el("small", {}, clos && el("span", { cls: "clos" }, `${c.lune} absent, Arcana DC ${c.dc}`), c?.rabais ? el("span", { cls: "fort" }, `${c.lune} dominant`) : null, c && c.etat !== "present" && ", ", [e.t.replace(" Action", ""), conc(e) && "Conc.", e.rit && "Ritual", libre === "atwill" ? "At will" : libre && left(libre) && uses(libre).max < 5 && "1 free"].filter(Boolean).join(", "))),
    el("div", { cls: "rg" }, r, r2 && el("small", {}, r2)),
    a ? token(n, a.hit, { options: () => optAttaque(a) }) : e.s ? el("div", { cls: "rg" }, e.s, el("small", {}, `DC ${magie(n).dc}`)) : el("span"),
    el("div", { cls: "dm" }, h ? avec(el("button", { cls: "r", "aria-label": `Roll ${fmt(h)} healing`, on: () => damage(n, h, "healing") }, el("span", {}, fmt(h)), encre("ico-heal")), () => optDegats(n, h, { type: "heal" }))
      : e.de ? avec(el("button", { cls: "r", "aria-label": `Roll ${fmt(de(e, e.l))}, ${e.de[2]}`, title: e.de[2], on: () => damage(n, de(e, e.l), e.de[2]) }, el("span", {}, fmt(de(e, e.l)))), () => optDegats(n, de(e, e.l)))
      : e.tp ? el("span", { cls: "rg" }, String(dtemp(temp(e, e.l))), el("small", {}, "Temp HP"))
      : d.length ? avec(el("button", { cls: "r", "aria-label": `Roll ${fmt(d[0][0])} ${d[0][1]} damage`, title: d[0][1], on: () => damage(n, d[0][0], d[0][1]) }, el("span", {}, fmt(d[0][0])), glyph(d[0][1])), () => optDegats(n, d[0][0], { type: d[0][1] })) : null)), ouvre);
}
const trie = (l) => [...l].sort((a, b) => a.localeCompare(b));
export function pageSorts({ glyph, pips, redessiner }) {
  redessine = redessiner;
  if (!F.spells) return [el("p", { cls: "note" }, `${F.nom.split(" ")[0]} casts no spells.`)];
  const m = F.mag, { cantrips, known, only = [], day, free = {} } = F.spells, tous = [...new Set([...known, ...S.prep])], rangs = Math.max(m.slots.length, m.pact ? rangPacte() : 0, ...tous.map((n) => SORTS[n].l)), seuls = [...new Set(only.map((n) => free[n]))].map((k) => [k, only.filter((n) => free[n] === k)]), titre = (...k) => el("div", { cls: "rang" }, k);
  const attaqueSort = { name: "Spell attack", hit: m.hit, spell: 1 };
  return [el("div", { cls: "tri" }, el("div", { cls: "stat" }, el("span", { cls: "lb" }, "Modifier"), el("b", { cls: "big" }, el("i", {}, "+"), String(m.mod))),
    avec(el("button", { cls: "r", "aria-label": `Roll a spell attack, ${dit(m.hit)}`, on: () => d20("Spell attack", m.hit) }, el("span", { cls: "lb" }, "Spell attack"), el("b", { cls: "big" }, el("i", {}, "+"), String(m.hit))), () => optAttaque(attaqueSort)),
    el("div", { cls: "stat" }, el("span", { cls: "lb" }, "Save DC"), el("b", { cls: "big" }, String(m.dc)))),
    day && el("div", { cls: "prep" }, el("span", {}, el("b", {}, `${S.prep.length} of ${day}`), " prepared for the day"), el("button", { cls: "btn", on: () => preparer(1) }, S.prep.length ? "Change" : "Choose")),
    titre(el("h2", {}, "Cantrips")), el("div", { cls: "ats" }, trie(cantrips).map((n) => ligne(n, glyph))),
    ...Array.from({ length: rangs }, (_, i) => { const max = m.slots[i] || 0, l = trie(tous.filter((n) => SORTS[n].l === i + 1)); return [titre(el("h2", {}, `Level ${i + 1}`), pips(max, S.slots[i], (v) => { S.slots[i] = v; }, `Level ${i + 1} slot`), m.pact && i === rangPacte() - 1 ? [el("span", { cls: "lb" }, motPacte().replace(" slot", "")), pips(m.pact, S.pact, (v) => { S.pact = v; }, motPacte())] : null),
      el("div", { cls: "ats" }, l.length ? l.map((n) => ligne(n, glyph)) : el("p", { cls: "note" }, "Nothing prepared at this level yet."))]; }).flat(),
    ...seuls.map(([k, l]) => [titre(el("h2", {}, uses(k)?.n.split(",")[0] || "At will"), uses(k) && el("span", { cls: "lb" }, `${left(k)} of ${uses(k).max}${/charges/.test(uses(k).n) ? " charges" : ""}`)), el("div", { cls: "ats" }, trie(l).map((n) => ligne(n, glyph)))])].flat().filter(Boolean);
}
/* Le druide et le clerc choisissent chaque jour dans toute leur liste, le magicien dans son grimoire : des noms et des faits,
   le texte s'ouvre une fois pris. */
const bassin = () => { const { jour = ["Druid"], livre = [] } = F.spells; return [...livre, ...Object.keys(SORTS).filter((n) => !livre.includes(n) && jour.some((c) => SORTS[n].de_?.includes(c) || (c === "Druid" && SORTS[n].druid)))]; };
function preparer(niv) {
  const { day, known } = F.spells, l = trie(bassin().filter((n) => SORTS[n].l === niv && !known.includes(n))), plein = S.prep.length >= day, pose = document.querySelector("#pop .long")?.scrollTop;
  open(el("h3", {}, "Prepare spells"), el("div", { cls: "st" }, `${S.prep.length} of ${day} chosen. Always prepared spells are not counted.`), el("hr"),
    el("div", { cls: "voies" }, F.mag.slots.map((_, i) => el("button", { cls: "lc-o", "aria-pressed": String(i + 1 === niv), on: () => { document.querySelector("#pop .long").scrollTop = 0; preparer(i + 1); } }, `Level ${i + 1}`, el("small", {}, `${S.prep.filter((n) => SORTS[n].l === i + 1).length} chosen`)))),
    el("div", { cls: "long" }, l.map((n) => { const e = SORTS[n], on = S.prep.includes(n); return el("button", { cls: "opt" + (on ? " pris" : ""), "aria-pressed": String(on), disabled: plein && !on, on: () => { S.prep = on ? S.prep.filter((x) => x !== n) : [...S.prep, n]; redessine(); preparer(niv); } }, el("b", {}, n), el("span", {}, [e.t, e.r, conc(e) && "Concentration", e.rit && "Ritual"].filter(Boolean).join(", ")), el("i", {}, on ? "Prepared" : page(e).replace(/^Player’s Handbook 2024, /, ""))); })),
    el("div", { cls: "row" }, btn("Done", "ok", close)));
  if (pose) document.querySelector("#pop .long").scrollTop = pose;
}
