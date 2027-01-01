/* Les jets de la fiche. Toucher lance ; clic droit ou appui long ouvre les options (dice.js) avec le jet déjà en main. */
import { el, sg, rnd, show } from "./ui.js";
import { jet } from "./inspiration.js";
import { ouvert, charge, prepare } from "./dice.js";
import { avec } from "./menu.js";
import { S, F, malus, uses, left, spend } from "./etat.js";
import { genreDegats } from "./jet-lie.js";
import { munitionDe } from "./calcul.js";
import { munitionsMagiques, tirer } from "./coffre.js";

export const fmt = ([n, f, m]) => `${n}d${f}${m ? sg(m) : ""}`;
/* L'épuisement s'ôte de chaque d20 (malus, etat.js). */
export function d20(label, mod, note = "") {
  tirees.delete(label); // une nouvelle attaque de cette arme : la munition d'avant n'y est plus
  if (ouvert()) return charge(label, mod);
  const pen = malus();
  jet(label, [20], ([d]) => { const state = d === 20 ? "crit" : d === 1 ? "fumble" : ""; return [`d20 ${mod ? sg(mod).replace(/(.)/, "$1 ") : ""}${pen ? ` − ${pen} exhaustion` : ""}${d === 20 ? ", natural 20" : (d === 1 ? ", natural 1" : "") + note}`, d + mod - pen, [{ sides: 20, result: d, material: state || "ivory" }], state]; });
}
/* bas : Great Weapon Fighting, un 1 ou un 2 compte 3. Un dé de vie se dépense tout de suite : lui ne se relance pas. */
export function damage(label, [n, f, m0], what = "damage", bas = 0, en = []) {
  const tiree = what === "damage" && tirees.get(label), m = m0 + (tiree ? tiree.plus : 0); if (tiree) what = `damage, with ${tiree.nom}`; // la munition qui vient de partir
  if (ouvert()) return charge(label, m, [n, f], bas, en);
  const faces = [...Array(n).fill(f), ...en.flatMap((e) => Array(e.n).fill(e.f))], arme = (r) => r.slice(0, n);
  const lire = (r) => [`${fmt([n, f, m])} ${what}${en.map((e) => ` + ${e.n}d${e.f} ${e.t}`).join("")}${bas && arme(r).some((x) => x < bas) ? `, 1 and 2 count as ${bas}` : ""}`, Math.max(0, r.reduce((a, b, i) => a + (i < n ? Math.max(b, bas) : b), 0) + m), r.map((x, i) => ({ sides: faces[i], result: x }))];
  if (what !== "healing") return jet(label, faces, lire).total;
  const [dit, t, des] = lire(faces.map(rnd)); show(label, dit, t, des); return t;
}

/* ── ce qu'on peut ajouter à un jet, selon le personnage ── */
const chance = () => (uses("luck") && left("luck") ? [{ mot: "Luck Point", pente: 1, use: () => spend("luck") }] : []);
export const optTest = (nom, mod, plus = [], attente = null, genre) => prepare({ nom, mod, extras: [...plus, ...chance()], attente, genre });
export const optAttaque = (a) => (tirees.delete(a.name), optTest(a.name, a.hit, [...(a.str && F.traits.some(([, l]) => l.some(([n]) => n === "Reckless Attack")) ? [{ mot: "Reckless", pente: 1 }] : []), ...(a.spell && uses("innate") ? [{ mot: "Innate Sorcery", pente: 1, actif: S.etats.includes("Innate Sorcery") }] : []), ...munitions(a, true)], null, "to hit"));
/* Une munition +1, +2 ou +3 qu'il a sur lui : à prendre au lanceur, pour l'attaque (elle part) puis pour les dégâts. Eric, 28/12 : « Oui on compte les charges ». */
/* La munition qui vient de partir vaut encore pour les dégâts de CE tir, même si c'était la dernière de sa pile : on la retient par arme,
   en mémoire seulement, jusqu'à la prochaine attaque de cette arme. Elle est alors comptée d'office aux dégâts, et on peut l'ôter. */
const tirees = new Map();
const munitions = (a, part) => { if (a.spell) return []; const l = munitionsMagiques(munitionDe(a.name)), t = !part && tirees.get(a.name);
  if (t) return [{ mot: `${t.nom}, just fired`, plus: t.plus, actif: true }]; // les dégâts de ce tir : celle-là, et pas une autre de la pile
  return [...l.map(({ o, plus }) => ({ mot: `${o.nom}, ${o.qte} left`, plus, ...(part ? { use: () => { tirees.set(a.name, { nom: o.nom, plus }); tirer(o); } } : {}) }))]; };
/** Les dés qu'une arme magique ajoute d'office (Flame Tongue, Frost Brand), et ce qu'ils disent. */
export const office = (a) => (a.en || []).filter((e) => e.office), enMots = (e) => `+${e.n}d${e.f} ${e.t}`;
export const optDegats = (nom, des, a = {}) => prepare({ nom, des, genre: genreDegats(a.type), bas: a.gwf ? 3 : 0, extras: [{ mot: "Critical, dice doubled", crit: true }, ...(a.en || []).map((e) => ({ mot: `${e.de} ${enMots(e)}`, des: [e.n, e.f], type: e.t, actif: Boolean(e.office) })), ...(a.heavy ? [{ mot: `Great Weapon Master +${a.heavy}`, plus: a.heavy }] : []), ...munitions({ name: nom, spell: a.spell }, false), ...(a.str && S.rage && F.traits.some(([, l]) => l.some(([n]) => n === "Frenzy")) ? [{ mot: `Frenzy +${F.rage || 2}d6`, des: [F.rage || 2, 6] }] : [])] });

/* ── les organes qui se lancent ── */
export const num = (n) => el("span", {}, el("i", {}, n < 0 ? "−" : "+"), String(Math.abs(n)));
export const dit = (n) => `${n < 0 ? "minus" : "plus"} ${Math.abs(n)}`;
export const token = (label, mod, { note, options } = {}) => avec(el("button", { cls: "r", "aria-label": `Roll ${label}, ${dit(mod)}`, on: () => d20(label, mod, note?.()) }, num(mod)), options || (() => optTest(label, mod)));
