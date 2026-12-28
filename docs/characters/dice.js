/* Le lanceur, d'après la Roll Console de la V1 : le d20 du menu ouvre un parchemin, on compose sa main, on lance.
   Tant qu'il est ouvert, toucher un bonus de la fiche (compétence, sauvegarde, attaque, dégâts) le met dans la main.
   Eric, 27/12 : « Clic droit sur un item, avantage edge Destiny ou autre en popup » : `prepare` l'ouvre avec ce jet et ses options.
   L'échelle des Edges est celle du livre (Skills & Synergies) : +2, puis Avantage, puis Avantage + 2, et rien au-dessus. */
import { F, malus } from "./etat.js";
import { $, el, sg, rnd, show, range, dehors, close } from "./ui.js";
import { pickerImage } from "./dice3d.js";
import { habilleEnParchemin } from "./parchemin.js";
import { enMain, ajouteDestin } from "./destiny.js";
import { jet } from "./inspiration.js";
import { expression, genreMele, genreTest } from "./jet-lie.js";
import { poser, attendus, oublie, initVtt } from "./vtt.js";
import { table } from "./transport.js";

const FACES = [4, 6, 8, 10, 12, 20, 100], PLEIN = 12; // douze dés posés au plus ; un d20 en compte deux (l'Avantage), un d100 aussi
/* extras : ce que le personnage peut ajouter à ce jet ; on : ceux qu'on a pris ; destin : le dé de Destinée qui suivra ; bas : plancher de chaque dé ;
   attente : le sort qui attend ce jet (inspiration.js) */
const neuve = () => ({ des: [{ f: 20, n: 1, m: false }], pente: 0, edges: 0, plus: 0, jet: null, extras: [], on: new Set(), destin: null, bas: 0, crit: false, attente: null });
let c = null, boite = null, main = neuve(), derniere = null;

export const ouvert = () => !!boite;
const a20 = () => main.des.some((d) => d.f === 20);
const a20Dans = (m) => m.des.some((d) => d.f === 20);
const poids = () => main.des.reduce((t, d) => t + d.n * (d.f >= 20 ? 2 : 1), 0);

/** Ce que l'échelle rend : la façon de lire le d20, le bonus plat, et le mot pour le dire. */
export function echelle(pente, edges) {
  const haut = edges + (pente > 0 ? 2 : 0);
  if (pente < 0) return haut ? { mode: 0, plus: 0, mot: "The edge cancels it: normal roll" } : { mode: -1, plus: 0, mot: "Two d20, keep the lower" };
  return [{ mode: 0, plus: 0, mot: "" }, { mode: 0, plus: 2, mot: "One edge: +2" }, { mode: 1, plus: 0, mot: pente > 0 ? "Two d20, keep the higher" : "Two edges: Advantage" }][haut] || { mode: 1, plus: 2, mot: "Advantage + 2, the ceiling" };
}

/* ── la main ── */
function ajoute(f, n = 1) {
  for (; n > 0 && poids() + (f >= 20 ? 2 : 1) <= PLEIN; n--) { const e = main.des.find((x) => x.f === f && !x.m); if (e) e.n++; else main.des.push({ f, n: 1, m: false }); }
}
function reprend(f) { const i = main.des.findIndex((x) => x.f === f); if (i >= 0 && !--main.des[i].n) main.des.splice(i, 1); }
/** Un jet de la fiche entre dans la main : un test garde le d20 et ce qu'on a déjà préparé, des dégâts prennent leurs propres dés. */
export function charge(nom, mod, des = null, bas = 0, en = []) {
  if (des) { main = { ...neuve(), des: [], bas }; ajoute(des[1], des[0]); for (const e of en) ajoute(e.f, e.n); } else if (!a20()) main.des.unshift({ f: 20, n: 1, m: false });
  main.extras = []; main.on = new Set(); main.attente = null; main.jet = { nom, mod, genre: des ? "roll" : genreTest(nom) }; lire();
}
/** Ouvre le lanceur sur un jet, avec ses options. des : [nombre, faces, bonus] pour des dégâts ; sinon un test au d20. */
export function prepare({ nom, mod = 0, des = null, bas = 0, extras = [], attente = null, genre = genreTest(nom) }) {
  main = { ...neuve(), bas, extras, attente }; if (des) { main.des = []; ajoute(des[1], des[0]); mod = des[2]; }
  for (const x of extras) if (x.actif) { main.on.add(x); if (x.des) ajoute(x.des[1], x.des[0]); if (x.pente) main.pente = x.pente; if (x.plus) main.plus += x.plus; } // déjà comptés : on peut les ôter
  main.jet = { nom, mod, genre }; close(); if (boite) lire(); else ouvrir();
}
function prend(x) {
  const on = !main.on.has(x); on ? main.on.add(x) : main.on.delete(x);
  if (x.pente) main.pente = on ? x.pente : 0;
  if (x.plus) main.plus += on ? x.plus : -x.plus;
  if (x.crit) main.crit = on;
  if (x.des) { if (on) ajoute(x.des[1], x.des[0]); else for (let i = 0; i < x.des[0]; i++) reprend(x.des[1]); }
  lire();
}
/* la rangée des options : celles du personnage, puis les dés de Destinée encore en main */
function options() {
  const b = (mot, on, f, cls = "") => el("button", { cls: "lc-o " + cls, "aria-pressed": String(on), on: f }, mot);
  return [...main.extras.map((x) => b(x.mot, main.on.has(x), () => prend(x))),
    ...(a20() ? enMain().map(({ i, s }) => b(`Destiny d${s}`, main.destin === i, () => { main.destin = main.destin === i ? null : i; lire(); }, "or")) : [])];
}

const terme = (d) => (d.n > 1 || d.f === 100 ? d.n : "") + "d" + d.f;
/* un terme se touche : il passe en négatif, puis il sort. Le d20 et le d100 sortent tout de suite. */
function termes() {
  const r = echelle(main.pente, main.edges), t = [], pen = a20() ? malus() : 0;
  const jeton = (texte, dit, on, cls = "") => t.push(el(on ? "button" : "span", { cls: "jt " + cls, "aria-label": dit, on: on && (() => { on(); lire(); }) }, texte));
  main.des.forEach((d, i) => jeton([(d.m ? "− " : i ? "+ " : "") + terme(d), d.f === 20 && r.mode ? el("small", {}, r.mode > 0 ? "Advantage" : "Disadvantage") : ""], `${terme(d)}, tap to ${d.m || d.f >= 20 ? "drop" : "subtract"} it`, () => { if (d.m || d.f >= 20) main.des.splice(main.des.indexOf(d), 1); else d.m = true; }, d.m ? "ko" : ""));
  if (main.jet) jeton([sg(main.jet.mod).replace(/(.)/, "$1 "), el("small", {}, main.jet.nom)], `${main.jet.nom}, tap to drop it`, () => { main.jet = null; });
  if (a20() && r.plus) jeton(["+ 2", el("small", {}, "Edge")], "Edge, tap to drop it", () => { main.edges = 0; });
  if (main.plus) jeton(sg(main.plus).replace(/(.)/, "$1 "), `${sg(main.plus)}, tap to ${main.plus > 0 ? "turn it into a malus" : "drop it"}`, () => { main.plus = main.plus > 0 ? -main.plus : 0; }, main.plus < 0 ? "ko" : "ok");
  if (pen) jeton([`− ${pen}`, el("small", {}, "Exhaustion")], `Exhaustion, minus ${pen}`, null, "ko");
  return t;
}
function lire() {
  if (!boite) return;
  const q = (s) => boite.querySelector(s), r = echelle(main.pente, main.edges), d20 = a20(), plein = poids();
  const t = termes(); q(".lc-main").replaceChildren(...(t.length ? t : [el("span", { cls: "lc-vide" }, "Tap a die to start")]));
  for (const b of boite.querySelectorAll("[data-f]")) { const f = +b.dataset.f, n = main.des.reduce((t, d) => t + (d.f === f ? d.n : 0), 0); b.querySelector("em").textContent = n > 1 ? "×" + n : ""; b.classList.toggle("on", !!n); b.classList.toggle("plein", plein + (f >= 20 ? 2 : 1) > PLEIN); }
  for (const b of boite.querySelectorAll("[data-pente]")) { b.setAttribute("aria-pressed", String(+b.dataset.pente === main.pente)); b.disabled = !d20; }
  boite.querySelectorAll(".lc-e").forEach((b, i) => { b.setAttribute("aria-pressed", String(i < main.edges)); b.disabled = !d20; });
  q(".lc-mot").textContent = d20 ? r.mot || "Tap a skill, a save or an attack on the sheet to add it" : "Advantage and edges need a d20";
  q(".lc-plus").textContent = main.plus ? sg(main.plus) : "0"; q(".lc-plus").className = "lc-plus " + (main.plus > 0 ? "ok" : main.plus < 0 ? "ko" : "");
  for (const b of boite.querySelectorAll(".lc-go,.lc-vtt")) b.disabled = !main.des.length;
  const o = options(); q(".lc-x").replaceChildren(...o); q(".lc-x").hidden = !o.length; q(".lc-l").hidden = !d20 && !!main.jet;
  enAttente();
  if (main.destin != null) q(".lc-mot").textContent = "The Destiny die rolls right after the d20, at its usual price";
}

/* les jets publiés qui attendent dans AboveVTT ; en toucher un cesse de l'attendre */
function enAttente() {
  const z = boite?.querySelector(".lc-la"); if (!z) return; const l = attendus(); z.hidden = !l.length;
  z.replaceChildren(el("span", { cls: "lc-t" }, "In AboveVTT"), ...l.map((x) => el("button", { cls: "lc-o", "aria-label": `${x.nom} ${x.tag} waits in AboveVTT, tap to stop waiting`, on: () => oublie(x.id) }, `${x.nom} #${x.tag}`, el("small", {}, "×"))));
}

/* ── le jet ── */
const nomDe = (m) => (m.jet ? m.jet.nom : m.des.length === 1 ? terme(m.des[0]) : "Dice");
const surTable = (m) => (a20Dans(m) ? { r: echelle(m.pente, m.edges), pen: malus() } : { r: { mode: 0, plus: 0 }, pen: 0 });
const formule = (m, r, pen) => m.des.map((d, i) => (d.m ? " − " : i ? " + " : "") + terme(d) + (d.f === 20 && r.mode ? (r.mode > 0 ? " with Advantage" : " with Disadvantage") : "")).join("")
  + (m.jet && m.jet.mod ? ` ${sg(m.jet.mod).replace(/(.)/, "$1 ")}` : "") + (r.plus ? " + 2 edge" : "") + (m.plus ? ` ${sg(m.plus).replace(/(.)/, "$1 ")}` : "") + (pen ? ` − ${pen} exhaustion` : "") + (m.crit ? ", dice doubled" : "");
/* la main part : ce qu'on a choisi se paie, le parchemin se range */
function pose(m) { for (const x of m.on) x.use?.(); derniere = { ...m, extras: [], on: new Set(), destin: null, attente: null }; main = neuve(); fermer(); c.paint(); }
/** Roll in VTT (vtt.js) : la même main, écrite pour AboveVTT. Table fermée : rien ne part, rien ne se paie, la main reste. */
async function auVtt(b) {
  const m = main, { r, pen } = surTable(m), expr = expression({ des: m.des, mode: r.mode, fixe: m.plus + (m.jet ? m.jet.mod : 0) + r.plus - pen, bas: m.bas, crit: m.crit }), dire = (t) => { if (boite) boite.querySelector(".lc-loin").textContent = t; };
  if (!expr) return dire("AboveVTT needs a die to add first");
  b.disabled = true; dire("Sending…");
  const parti = await poser({ nom: nomDe(m), expr, genre: genreMele(m.jet?.genre || "roll", [...m.on].map((x) => x.type)), dit: formule(m, r, pen), destin: a20Dans(m) ? m.destin : null, attente: m.attente });
  if (parti) { if (main === m) pose(m); } else { b.disabled = false; dire("The table is closed. Roll here instead"); }
}
function lancer() {
  if (!main.des.length) return;
  const m = main, { r, pen } = surTable(m), a20ici = a20Dans(m);
  const lances = m.des.flatMap((d) => Array(d.n * (m.crit && d.f < 20 ? 2 : 1)).fill(d)), double = (d) => d.f === 20 && r.mode;
  const nom = nomDe(m);
  /* la lecture d'une main, dés en ordre : l'Avantage en prend deux ; Heroic Inspiration la refait avec un dé changé */
  const lire = (tires) => {
  const file = [...tires], vus = []; let t = m.plus + (m.jet ? m.jet.mod : 0) + r.plus - pen, nat = 0;
  for (const d of lances) {
    const de = file.shift(), a = d.f < 20 ? Math.max(m.bas, de) : de, b = double(d) ? file.shift() : null, v = b == null ? a : r.mode > 0 ? Math.max(a, b) : Math.min(a, b);
    const mat = (x) => (d.f === 20 && x === v && (x === 20 || x === 1) ? (x === 20 ? "crit" : "fumble") : d.m ? "slate" : "ivory");
    vus.push({ sides: d.f, result: a, material: mat(a), perdu: b != null && a !== v });
    if (b != null) vus.push({ sides: 20, result: b, material: mat(b), perdu: b !== v || a === b });
    if (d.f === 20 && d.n === 1) nat = v;
    t += d.m ? -v : v;
  }
  const dit = formule(m, r, pen) + (nat === 20 ? ", natural 20" : nat === 1 ? ", natural 1" : "");
  return [dit, Math.max(0, t), vus, nat === 20 ? "crit" : nat === 1 ? "fumble" : "", m.destin == null || !a20ici || nat === 20 || nat === 1 ? null : () => setTimeout(() => ajouteDestin(m.destin, nom, t, m.attente?.rendre), 1200), m.destin != null && a20ici];
  };
  pose(m);
  jet(nom, lances.flatMap((d) => (double(d) ? [20, 20] : [d.f])), lire, m.attente);
}

/* ── le parchemin, pendu sous le menu ── */
const pics = {};
const image = (f) => { try { pics[f] ||= pickerImage(f, "ivory", 88); } catch { pics[f] = null; } return pics[f] ? el("img", { src: pics[f], alt: "" }) : null; };
export function fermer() { if (!boite) return; boite.remove(); boite = null; $("d20").setAttribute("aria-expanded", "false"); }
function de(f) {
  let tenu = 0, pris = false;
  const b = el("button", { cls: "lc-d", "aria-label": `Add a d${f}; hold to take one back`, on: () => { if (pris) { pris = false; return; } ajoute(f); lire(); } }, image(f), el("b", {}, "d" + f), el("em"));
  const lache = () => clearTimeout(tenu);
  b.dataset.f = f;
  b.addEventListener("pointerdown", (e) => { pris = false; if (!e.button) tenu = setTimeout(() => { pris = true; reprend(f); lire(); }, 450); });
  for (const n of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(n, lache);
  b.addEventListener("contextmenu", (e) => { e.preventDefault(); lache(); if (!pris) { reprend(f); lire(); } pris = e.pointerType === "touch"; });
  return b;
}
function ouvrir() {
  const seg = (v, mot) => { const b = el("button", { on: () => { main.pente = v; lire(); } }, mot); b.dataset.pente = v; return b; };
  const pas = (n) => el("button", { cls: "tch", "aria-label": (n < 0 ? "Malus " : "Bonus ") + sg(n), on: () => { main.plus = Math.max(-99, Math.min(99, main.plus + n)); lire(); } }, sg(n));
  boite = el("div", { cls: "lance", role: "dialog", "aria-label": "Dice", tabindex: "-1" });
  boite.append(habilleEnParchemin(boite, () => 8),
    el("div", { cls: "lc-h" }, el("div", { cls: "lc-main", "aria-live": "polite" }), derniere && el("button", { cls: "tch mot", on: () => { main = { ...derniere, des: derniere.des.map((d) => ({ ...d })) }; lire(); } }, "Last roll"), el("button", { cls: "tch mot", on: () => { main = { ...neuve(), des: [] }; lire(); } }, "Clear")),
    el("div", { cls: "lc-ds" }, FACES.map(de)),
    el("div", { cls: "lc-l" }, el("div", { cls: "lc-seg", role: "group", "aria-label": "Advantage" }, seg(-1, "Disadvantage"), seg(0, "Normal"), seg(1, "Advantage")),
      F.rules !== "srd" && el("div", { cls: "lc-ed", role: "group", "aria-label": "Edges" }, el("span", { cls: "lc-t" }, "Edge"), [1, 2, 3].map((n) => el("button", { cls: "lc-e", "aria-label": `${n} edge${n > 1 ? "s" : ""}`, on: () => { main.edges = main.edges === n ? n - 1 : n; lire(); } }, el("i"))))),
    el("div", { cls: "lc-x", role: "group", "aria-label": "Options for this roll" }),
    el("p", { cls: "lc-mot", "aria-live": "polite" }),
    el("div", { cls: "lc-l bas" }, el("div", { cls: "lc-pm", role: "group", "aria-label": "Bonus or malus" }, el("span", { cls: "lc-t" }, "Malus"), pas(-5), pas(-1), el("output", { cls: "lc-plus" }), pas(1), pas(5), el("span", { cls: "lc-t" }, "Bonus")),
      el("button", { cls: "act lc-go", "aria-pressed": "true", on: lancer }, "Roll"),
      table.code && [el("p", { cls: "lc-loin", "aria-live": "polite" }, "Click it in AboveVTT, the result comes back here"), el("button", { cls: "act lc-vtt", on: (e) => auVtt(e.currentTarget) }, "Roll in VTT")]),
    ...(table.code ? [el("div", { cls: "lc-x lc-la", role: "group", "aria-label": "Rolls waiting in AboveVTT" })] : []),
    el("p", { cls: "pv-n" }, "Tap a term to subtract it, again to drop it. On the sheet, hold or right-click a roll to open it here."));
  range(); $("app").append(boite); $("d20").setAttribute("aria-expanded", "true"); lire(); boite.focus({ preventScroll: true });
}

export function initDice(o) {
  c = o; $("d20").setAttribute("aria-expanded", "false"); initVtt(enAttente);
  $("d20").onclick = () => (boite ? fermer() : ouvrir());
  dehors(ouvert, (n) => n.closest(".lance,#d20,.grp,[aria-label^='Roll ']"), fermer);
  addEventListener("keydown", (e) => { if (!boite || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === "Escape") { fermer(); $("d20").focus({ preventScroll: true }); } else if (e.key === "Enter" && !e.target.closest("button")) lancer(); else return; e.preventDefault(); });
}
