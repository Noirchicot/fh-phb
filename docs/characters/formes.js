/* ══ LES FORMES ANIMALES ════════════════════════════════════════════════════════
   Eric, 02/01 : « Les formes animales doivent pouvoir se retrouver dans traits […] statblock, send to gamelog même cliquable […] Ces formes
   prennent en compte les objets mag ». Ici le calcul seul, sans page : le statblock d'une bête (statblock.js) et le personnage tel qu'il
   est équipé donnent le statblock de la forme.

   Les règles (SRD 5.2, Wild Shape) : le statblock de la bête remplace les chiffres, sauf les points de vie, INT, WIS, CHA, les
   compétences et sauvegardes maîtrisées (avec SON bonus de maîtrise), les capacités de classe, les langues et les dons ; il gagne
   aussi les maîtrises de la bête, et garde le plus haut des deux bonus. Un objet porté agit comme d'habitude. L'armure, le bouclier
   et les armes ne se portent pas dans la forme : ils ne comptent pas. Les attaques gardent les nombres du statblock. */
import { NOMS, AB, groupesDe, mod, portes, fait, agit, ailleurs } from "./calcul.js";
import { caDe, competences, initDe, sain, sauvegardes, signe } from "./statblock.js";

const CARAC = (rules) => Object.fromEntries(groupesDe(rules).flatMap(([, l]) => l || []));
const a = (f, n) => f.traits.some(([, l]) => l.some(([x]) => x === n));
/* ce qui n’est pas au SRD ne se nomme pas dans une page publique : le nom se reconnaît à son empreinte */
const empreinte = (t) => [...t].reduce((x, c) => (Math.imul(x, 31) + c.charCodeAt(0)) | 0, 7), aE = (f, n) => f.traits.some(([, l]) => l.some(([x]) => empreinte(x) === n));
/* la compétence que le SRD nomme Perception s'appelle Vigilance dans Fate's Hand */
const masque = (n, rules) => (rules !== "srd" && n === "Perception" ? "Vigilance" : n);

/** Ce que son niveau de druide permet ; null s'il n'a pas Wild Shape.
    @returns {{niveau:number, lune:boolean, max:number, combien:number, vol:boolean, temp:number}|null} */
export function droits(f) {
  if (!a(f, "Wild Shape")) return null;
  const niveau = Number(/\bDruid (\d+)/.exec(f.cls)?.[1] || 2), lune = aE(f, -1500900762) || /Circle of the Moon\b/.test(f.sub || "") && niveau >= 3;
  return { niveau, lune, max: lune ? Math.max(1, Math.floor(niveau / 3)) : niveau >= 8 ? 1 : niveau >= 4 ? 0.5 : 0.25, combien: niveau >= 8 ? 8 : niveau >= 4 ? 6 : 4, vol: niveau >= 8, temp: lune ? niveau * 3 : niveau };
}
/** Le niveau de puissance d'une bête, en nombre : « 1/4 (XP 50; PB +2) » vaut 0,25. */
export const crDe = (b) => { const m = /^\s*(\d+)(?:\/(\d+))?/.exec(b.cr || ""); return m ? Number(m[1]) / Number(m[2] || 1) : 0; };
export const permise = (b, d) => crDe(b) <= d.max && (d.vol || !/\bfly\b/i.test(b.speed || ""));

/* ── ses objets ── */
/* un bonus aux armes naturelles : ceux dont le nom suffit, et tout objet dont le texte le dit */
const GRIFFES = { "381344106": 1 };
const nu = (nom) => nom.replace(/, second$/, "");
const griffesDe = (nom, texte) => { if (GRIFFES[empreinte(nom)]) return GRIFFES[empreinte(nom)]; if (!/natural (?:weapon|attack)/i.test(texte || "")) return 0; return Number(/\+([123]) bonus to (?:the )?attack/i.exec(texte)?.[1] || 0); };
/** Les objets magiques qui changent la forme, chacun une fois : { nom, dit, compte, ... }. Un objet porté compte d'office ; un objet qui
    renforce les armes naturelles compte aussi quand il est seulement sur lui (un insigne n'a pas d'emplacement). `choix` : { nom: oui ou non },
    ce que le joueur a décidé. @param {object[]} surLui le sac @param {(nom:string)=>string|null} texteDe le texte d'un objet */
export function objetsDe(boites, surLui = [], texteDe = () => null, choix = {}) {
  const l = [], vus = new Set();
  const pose = (o, porte) => {
    const nom = nu(o.nom); if (vus.has(nom)) return;
    const x = fait(o); if (x.arme || x.armure || x.bouclier) return;
    const griffes = griffesDe(nom, texteDe(nom)), m = porte && agit(o, x) ? x.magie || {} : {}, e = (porte && ailleurs(o)) || {};
    const d = { nom, griffes, ac: m.ac || 0, base: m.base ? 15 : 0, sv: m.sv || 0, fixe: m.abil || null, car: e.car || null, vit: e.vit || 0, init: Boolean(e.init), tests: e.tests ? 1 : 0, r: e.r || [], i: e.i || [], vue: e.vue || [], vol: e.vol, nage: e.nage, grimpe: e.grimpe, comp: e.comp || null, av: e.av || [], sort: m.sort || 0, dd: m.dd || 0 };
    const dit = direObjet(d); if (!dit) return; vus.add(nom); l.push({ ...d, dit, porte, compte: choix[nom] ?? true });
  };
  for (const o of portes(boites)) pose(o, true);
  for (const o of surLui) if (griffesDe(nu(o.nom), texteDe(nu(o.nom)))) pose(o, false);
  return l;
}
function direObjet(d) {
  const v = (k, mot) => (d[k] == null ? null : d[k] ? `${mot} ${d[k]} ft.` : `${mot} Speed`);
  return [d.griffes && `+${d.griffes} to hit and damage with natural weapons`, d.base && `AC ${d.base} + Dexterity without armor`, d.ac && `+${d.ac} AC`, d.sv && `+${d.sv} to saving throws`, d.fixe && `${NOMS[d.fixe[0]]} ${d.fixe[1]}`, d.car && `${NOMS[d.car[0]]} +${d.car[1]}`, d.vit && `Speed ${d.vit} ft. at least`, v("vol", "Fly"), v("nage", "Swim"), v("grimpe", "Climb"),
    d.init && "Advantage on Initiative", d.tests && "+1 to ability checks", d.comp && `${d.comp[0]} +${d.comp[1]}`, ...d.av.map(([n, quand]) => `Advantage on ${n}${quand ? " " + quand : ""}`), d.r.length && `Resistance to ${d.r.join(", ")}`, d.i.length && `Immunity to ${d.i.join(", ")}`, ...d.vue].filter(Boolean).join(", ");
}

/* ── une phrase d'attaque, avec ses bonus ── */
const PM = "[+\\-−–]";
/** « +5 … Hit: 7 (1d8 + 3) Slashing damage » avec `h` de plus pour toucher et `d` de plus aux dégâts ; `fixe` : ce qu'un dégât sans dé gagne. */
function attaque(t, h, d, fixe) {
  const [avant, apres] = t.split(/(?=\bHit:)/); if (!apres) return t;
  const touche = avant.replace(new RegExp(`(Attack(?: Roll)?:\\s*)(${PM})\\s*(\\d+)|(${PM})\\s*(\\d+)(?= to hit)`), (m, mot, s1, n1, s2, n2) => (mot || "") + signe((/\+/.test(s1 || s2) ? 1 : -1) * Number(n1 || n2) + h));
  /* le coup lui-même, et son « or … damage if » ; jamais ce qui s'y ajoute (« plus 7 (2d6) Poison », « an extra 3 (1d6) ») */
  const coup = new RegExp(`(Hit:\\s*|,? or )(\\d+)(?:\\s*\\((\\d+)d(\\d+)(?:\\s*(${PM})\\s*(\\d+))?\\))?(?=\\s+[A-Za-z]+ damage)`, "g");
  return touche + apres.replace(coup, (m, mot, n, k, f, s, b) => {
    if (!k) return `${mot}${Number(n) + fixe}`;
    const plus = (b ? (s === "+" ? 1 : -1) * Number(b) : 0) + d, moy = Math.max(0, Math.floor(k * (Number(f) + 1) / 2) + plus);
    return `${mot}${moy} (${k}d${f}${plus ? ` ${plus < 0 ? "−" : "+"} ${Math.abs(plus)}` : ""})`;
  });
}
const pbDe = (b) => Number(/PB \+(\d+)/.exec(b.cr || "")?.[1] || /\d+/.exec(b.pb || "")?.[0] || 2);

/** La forme : un statblock, et ce qui y a changé.
    @param {object} bete le statblock de la bête @param {object} f le personnage équipé (etat.js, F) @param {object[]} objets objetsDe()
    @returns {{sb:object, ca:number, temp:number, sk:[string,number][], sv:number[], init:number}} */
export function forme(bete, f, objets = []) {
  const b = sain(bete), d = droits(f) || { niveau: 1, lune: false, temp: 0 }, l = objets.filter((o) => o.compte), tot = (k) => l.reduce((t, o) => t + (o[k] || 0), 0), srd = f.rules === "srd";
  /* les caractéristiques : le corps de la bête, son esprit à lui, puis les objets */
  const abil = [...b.abil.slice(0, 3), ...f.abil.slice(3)];
  for (const o of l) if (o.fixe && o.fixe[0] < 3) abil[o.fixe[0]] = Math.max(abil[o.fixe[0]], o.fixe[1]);
  for (const o of l) if (o.car && o.car[0] < 3 && abil[o.car[0]] < o.car[2]) abil[o.car[0]] = Math.min(o.car[2], abil[o.car[0]] + o.car[1]);
  const m = abil.map(mod), ecart = m.map((x, i) => x - mod(f.abil[i])), gain = m.map((x, i) => x - mod(b.abil[i])), pbBete = pbDe(b);
  /* la classe d'armure : la meilleure base, et ce que les objets y ajoutent */
  const nue = a(f, "Unarmored Defense") ? 10 + m[1] + Math.max(/Monk/.test(f.cls) ? m[4] : 0, /Barbarian/.test(f.cls) ? m[2] : 0) : 0;
  const ca = Math.max((caDe(b) ?? 10) + gain[1], d.lune ? 13 + m[4] : 0, nue, ...l.map((o) => (o.base ? o.base + m[1] : 0))) + tot("ac");
  /* les sauvegardes : les siennes, suivies du corps de la bête ; celle de la bête si elle est plus haute */
  const svBete = sauvegardes(b), ameliore = aE(f, -82001204), eteints = objets.filter((o) => !o.compte), otes = (k) => eteints.reduce((t, o) => t + (o[k] || 0), 0);
  const sv = AB.map((_, i) => Math.max(f.save[i] + ecart[i] - otes("sv"), i < 3 ? svBete[i] + gain[i] + tot("sv") : -99, svBete[i] > mod(b.abil[i]) ? m[i] + f.pb + tot("sv") : -99) + (ameliore && i === 2 ? Math.max(0, m[4]) : 0));
  /* les compétences : les siennes et celles de la bête */
  const C = CARAC(f.rules), sk = new Map(), dela = new Map(competences(b).map(([n, v]) => [masque(n, f.rules), v]));
  for (const n of new Set([...Object.keys(f.sk), ...dela.keys()])) {
    const [bonus, , ab] = f.sk[n] || [], i = AB.indexOf(ab || C[n]), siens = i < 0 ? bonus : bonus == null ? m[i] + tot("tests") : bonus + ecart[i] - otes("tests");
    sk.set(n, dela.has(n) && i >= 0 ? Math.max(siens, m[i] + f.pb + tot("tests"), dela.get(n) + (i < 3 ? gain[i] : 0)) : siens);
  }
  const ordre = [...dela.keys(), ...[...sk.keys()].filter((n) => !dela.has(n)).sort()], skl = ordre.map((n) => [n, sk.get(n)]);
  const init = Math.max(f.init + ecart[1] - otes("tests"), initDe(b) + gain[1] + tot("tests"));
  const garde = srd ? "Perception" : "Vigilance", avGarde = l.some((o) => o.av.some(([n, quand]) => n === "Perception" && !quand)), passive = 10 + (sk.get(garde) ?? m[4] + tot("tests")) + (avGarde ? 5 : 0);
  const sens = [...String(b.senses).split(/\s*[;,]\s*/).filter((x) => x && !/passive/i.test(x)), ...new Set(l.flatMap((o) => o.vue))], vit = Math.max(0, ...l.map((o) => o.vit));
  /* la vitesse : celle de la bête, le plancher d'un objet, une allure de plus */
  const marche = Number(/^\s*(\d+)/.exec(b.speed)?.[1] || 30), pas = Math.max(marche, vit), allures = b.speed.replace(/^\s*\d+/, String(pas)).split(/\s*,\s*/);
  for (const o of l) for (const [k, mot] of [["vol", "Fly"], ["nage", "Swim"], ["grimpe", "Climb"]]) if (o[k] != null) { const n = o[k] || pas, i = allures.findIndex((x) => new RegExp(`^${mot}\\b`, "i").test(x)); if (i < 0) allures.push(`${mot} ${n} ft.`); else if (Number(/\d+/.exec(allures[i])?.[0] || 0) < n) allures[i] = `${mot} ${n} ft.`; }
  /* les attaques : la caractéristique qui les porte se lit dans le bonus de la bête */
  const griffes = Math.max(0, ...l.map((o) => o.griffes));
  const corps = b.corps.split("\n").map((t) => { const h = /Attack(?: Roll)?:\s*([+\-−–])\s*(\d+)/.exec(t) || /([+\-−–])\s*(\d+) to hit/.exec(t); if (!h) return t; const n = (h[1] === "+" ? 1 : -1) * Number(h[2]) - pbBete, i = [0, 1].find((k) => mod(b.abil[k]) === n), g = i == null ? 0 : gain[i]; return attaque(t, g + griffes, g + griffes, griffes); }).join("\n");
  /* ce que le druide y apporte, dit en traits */
  const dits = [`Temporary Hit Points. Taking this form gives ${d.temp} Temporary Hit Points.`];
  if (ameliore) dits.push("Circle Features. What the Circle adds to these attacks is written in Traits.");
  if (d.lune && f.mag) dits.push(`Circle Spells. The Circle of the Moon spells can be cast in this form. Spell Attack Roll: ${signe(f.mag.hit)}, spell save DC ${f.mag.dc}.`);
  const surSoi = l.filter((o) => o.dit); if (surSoi.length) dits.push(`Magic Items. Already counted here: ${surSoi.map((o) => `${o.nom} (${o.dit})`).join("; ")}.`);
  const res = [...new Set([...String(b.res).split(/\s*,\s*/), ...l.flatMap((o) => o.r)].filter(Boolean))].join(", "), imm = [...new Set([...String(b.imm).split(/\s*,\s*/), ...l.flatMap((o) => o.i)].filter(Boolean))].join(", ");
  /* ses attaques d'abord : c'est ce qu'on cherche en combat */
  const parts = corps.split(/\n(?=(?:Actions|Bonus Actions|Reactions|Legendary Actions)(?:\n|$))/), tete = /^(?:Actions|Bonus Actions|Reactions)\b/.test(parts[0]) ? "" : parts.shift(), siens = (tete || "").replace(/^Traits\n?/, ""), gestes = parts.join("\n");
  const sb = sain({ ...b, mep: "2024", meta: `${b.meta.replace(/,.*$/, "")}, Wild Shape`, ac: String(ca), init: `${signe(init)} (${10 + init + (l.some((o) => o.init) ? 5 : 0)})`, hp: `${f.max} (and ${d.temp} temporary)`, speed: allures.join(", "), abil, saves: AB.map((n, i) => (sv[i] !== m[i] ? `${n[0]}${n.slice(1).toLowerCase()} ${signe(sv[i])}` : "")).filter(Boolean).join(", "),
    skills: skl.map(([n, v]) => `${n} ${signe(v)}`).join(", "), res, imm, senses: [...sens, `Passive ${garde} ${passive}`].join(", "), langs: f.train?.[3] && f.train[3] !== "None" ? f.train[3] : b.langs, cr: b.cr.replace(/;?\s*PB \+\d+/, ""), pb: `+${f.pb}`, corps: [gestes, "Traits", ...dits, siens].filter(Boolean).join("\n") });
  return { sb, ca, temp: d.temp, sk: skl, sv, init };
}
/** La forme pour le journal de la table. Chaque jet y est écrit avec ses dés (« 1d20+6 ») : la table en fait un bouton d'AboveVTT. */
export function pliDeLaForme({ sb, sk, sv, init }, qui, sections) {
  const d20 = (n) => `1d20${n ? (n < 0 ? "-" : "+") + Math.abs(n) : ""}`, net = (t) => t.replace(/[−–]/g, "-");
  const jets = (t) => net(t).replace(/(Attack(?: Roll)?:\s*)([+-]\d+)/g, (_, mot, n) => `${mot}${d20(Number(n))}`);
  const dit = ([titre, paras]) => [titre.toUpperCase(), ...paras.map((p) => `${p.nom ? `${p.nom}. ` : ""}${jets(p.t)}`)], traits = sections.filter(([s]) => s === "Traits"), gestes = sections.filter(([s]) => s !== "Traits");
  const texte = [...gestes.flatMap(dit), "ROLLS", `Initiative: ${d20(init)}`, `Checks: ${AB.map((n, i) => `${n} ${d20(mod(sb.abil[i]))}`).join(", ")}`, `Saves: ${AB.map((n, i) => `${n} ${d20(sv[i])}`).join(", ")}`, `Skills: ${sk.map(([n, v]) => `${n} ${d20(v)}`).join(", ")}`,
    ...[["Resistances", sb.res], ["Immunities", [sb.imm, sb.cimm].filter(Boolean).join("; ")]].filter(([, v]) => v).map(([n, v]) => `${n}: ${v}`), ...traits.flatMap(dit)].join("\n\n");
  return { title: `${sb.nom}, Wild Shape`, sub: `${qui} · ${sb.meta.replace(/, Wild Shape$/, "")}`, facts: [["AC", sb.ac], ["HP", sb.hp], ["Speed", sb.speed], ["Abilities", AB.map((n, i) => `${n} ${sb.abil[i]}`).join(", ")], ["Senses", sb.senses], ["CR", sb.cr.replace(/\s*\(.*/, "")]].filter(([, v]) => v), text: texte };
}
