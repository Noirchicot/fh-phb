/* Les jets de la fiche. Toucher lance ; clic droit ou appui long ouvre les options (dice.js) avec le jet déjà en main. */
import { el, sg, rnd, show } from "./ui.js";
import { jet } from "./inspiration.js";
import { ouvert, charge, prepare } from "./dice.js";
import { avec } from "./menu.js";
import { S, F, malus, uses, left, spend } from "./etat.js";
import { genreDegats } from "./jet-lie.js";

export const fmt = ([n, f, m]) => `${n}d${f}${m ? sg(m) : ""}`;
/* L'épuisement s'ôte de chaque d20 (malus, etat.js). */
export function d20(label, mod, note = "") {
  if (ouvert()) return charge(label, mod);
  const pen = malus();
  jet(label, [20], ([d]) => { const state = d === 20 ? "crit" : d === 1 ? "fumble" : ""; return [`d20 ${mod ? sg(mod).replace(/(.)/, "$1 ") : ""}${pen ? ` − ${pen} exhaustion` : ""}${d === 20 ? ", natural 20" : (d === 1 ? ", natural 1" : "") + note}`, d + mod - pen, [{ sides: 20, result: d, material: state || "ivory" }], state]; });
}
/* bas : Great Weapon Fighting, un 1 ou un 2 compte 3. Un dé de vie se dépense tout de suite : lui ne se relance pas. */
export function damage(label, [n, f, m], what = "damage", bas = 0, en = []) {
  if (ouvert()) return charge(label, m, [n, f], bas, en);
  const faces = [...Array(n).fill(f), ...en.flatMap((e) => Array(e.n).fill(e.f))], arme = (r) => r.slice(0, n);
  const lire = (r) => [`${fmt([n, f, m])} ${what}${en.map((e) => ` + ${e.n}d${e.f} ${e.t}`).join("")}${bas && arme(r).some((x) => x < bas) ? `, 1 and 2 count as ${bas}` : ""}`, Math.max(0, r.reduce((a, b, i) => a + (i < n ? Math.max(b, bas) : b), 0) + m), r.map((x, i) => ({ sides: faces[i], result: x }))];
  if (what !== "healing") return jet(label, faces, lire).total;
  const [dit, t, des] = lire(faces.map(rnd)); show(label, dit, t, des); return t;
}

/* ── ce qu'on peut ajouter à un jet, selon le personnage ── */
const chance = () => (uses("luck") && left("luck") ? [{ mot: "Luck Point", pente: 1, use: () => spend("luck") }] : []);
export const optTest = (nom, mod, plus = [], attente = null, genre) => prepare({ nom, mod, extras: [...plus, ...chance()], attente, genre });
export const optAttaque = (a) => optTest(a.name, a.hit, [...(a.str && F.traits.some(([, l]) => l.some(([n]) => n === "Reckless Attack")) ? [{ mot: "Reckless", pente: 1 }] : []), ...(a.spell && uses("innate") ? [{ mot: "Innate Sorcery", pente: 1 }] : [])], null, "to hit");
/** Les dés qu'une arme magique ajoute d'office (Flame Tongue, Frost Brand), et ce qu'ils disent. */
export const office = (a) => (a.en || []).filter((e) => e.office), enMots = (e) => `+${e.n}d${e.f} ${e.t}`;
export const optDegats = (nom, des, a = {}) => prepare({ nom, des, genre: genreDegats(a.type), bas: a.gwf ? 3 : 0, extras: [{ mot: "Critical, dice doubled", crit: true }, ...(a.en || []).map((e) => ({ mot: `${e.de} ${enMots(e)}`, des: [e.n, e.f], type: e.t, actif: Boolean(e.office) })), ...(a.heavy ? [{ mot: `Great Weapon Master +${a.heavy}`, plus: a.heavy }] : []), ...(a.str && S.rage && F.traits.some(([, l]) => l.some(([n]) => n === "Frenzy")) ? [{ mot: `Frenzy +${F.rage || 2}d6`, des: [F.rage || 2, 6] }] : [])] });

/* ── les organes qui se lancent ── */
export const num = (n) => el("span", {}, el("i", {}, n < 0 ? "−" : "+"), String(Math.abs(n)));
export const dit = (n) => `${n < 0 ? "minus" : "plus"} ${Math.abs(n)}`;
export const token = (label, mod, { note, options } = {}) => avec(el("button", { cls: "r", "aria-label": `Roll ${label}, ${dit(mod)}`, on: () => d20(label, mod, note?.()) }, num(mod)), options || (() => optTest(label, mod)));
