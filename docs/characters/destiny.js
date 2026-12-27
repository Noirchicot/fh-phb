/* La barre et le volet du Destiny Tracker (fh-phb/docs/destiny) : mêmes règles, même matière. */
import { pickerImage } from "./dice3d.js";
import { $, el, rnd, sg, show, card, close, btn, prose } from "./ui.js";
import ARCANES from "./arcanes.js";
import { F } from "./etat.js";
import { DES as SIDES, potency, slots } from "./destinee.js";
import { ecranCorrige } from "./corrige.js";

const OPEN_AT = [1, 5, 8, 10, 12];
const TRACKER = "https://noirchicot.github.io/fh-phb/destiny/", CHAOS = "https://noirchicot.github.io/fh-phb/chapters/chaos-tables/";
export const D = { score: 1, pts: 1, dice: [], vibs: [], power: true, born: false, open: false, tab: 0, log: [], groupe: 4,
  arc: null, rangees: {}, avant: [] }; // l'Arcane dont `vibs` parle ; les Vibrations d'un Arcane qu'on a quitté ; de quoi défaire les derniers gestes
/* sans Arcane encore : le dos de la carte, ni pouvoir ni Vibration */
/* un personnage peut n'avoir aucun Arcane : il garde ses Points et ses dés, sans pouvoir ni Vibrations */
const SANS = { name: "Destiny", ability: "", power: null, theme: "", vib: [] };
let A = SANS;
let ctx = null; // { saves(), exhaust, onToggle }

const say = (t) => { D.log.unshift(t); D.log.length = Math.min(D.log.length, 30); };
const used = () => D.vibs.reduce((a, i) => a + A.vib[i].vp, 0);
const pool = () => D.score; // « Vibration pool = Destiny Score » (Eric, 11/12)
const tenues = (i) => D.vibs.filter((x) => x === i).length, sansUne = (i) => D.vibs.filter((_, k) => k !== D.vibs.indexOf(i));
const openSlots = () => slots(Math.max(D.score, D.pts));

/* ── défaire ── Avant chaque geste, l'état d'où il part ; ce qu'il entraîne (un dé qui revient, une Vibration, l'Overreach) se
   défait avec lui. Des Points mis un par un à la main ne font qu'un geste. */
const etat = () => ({ pts: D.pts, dice: [...D.dice], vibs: [...D.vibs], power: D.power, born: D.born });
function retiens(quoi, suite = "") {
  if (suite && D.avant[0]?.suite === suite) return;
  D.avant.unshift({ quoi, suite, arc: D.arc, exh: 0, etat: etat() }); D.avant.length = Math.min(D.avant.length, 12);
}
function annule() {
  const e = D.avant.shift(); if (!e) return;
  Object.assign(D, e.etat, e.arc === D.arc ? {} : { vibs: D.vibs }); if (e.exh) ctx.exhaust(-e.exh);
  say(`Undone: ${e.quoi}`); paintDestiny(); close();
}
/** Points, dés, Vibrations et pouvoir, à la main (corrige.js). */
function corrige() {
  const der = D.avant[0], image = (i) => { const n = die(i, 34); n.classList.add("cz-de"); return n; };
  ecranCorrige({ etat: etat(), score: D.score, humain: F.esp === "Human", arcane: A === SANS ? null : { name: A.name, auto: A.power.mode === "auto", vib: A.vib },
    des: SIDES.map((s, i) => ({ nom: "d" + s, ouvre: i < openSlots() ? null : OPEN_AT[i], image: image(i) })), annule: der ? { quoi: der.quoi, faire: annule } : null,
    garder: (n, e, dit) => { // seulement ce qui a été touché : un dé encore en l'air garde son prix
      retiens("Correction by hand"); for (const k of ["pts", "vibs", "power", "born"]) if (String(n[k]) !== String(e[k])) D[k] = n[k];
      n.dice.forEach((x, i) => { if (x !== Boolean(e.dice[i])) D.dice[i] = x; }); say(`By hand: ${dit}`); paintDestiny();
    } });
}

/* chaque total pair atteint ramène un dé dans le plus petit emplacement vide, sinon une Vibration */
function gain(n, temporary) {
  const before = D.pts; D.pts = temporary ? before + n : Math.max(before, Math.min(D.score, before + n));
  const back = []; let vibs = 0;
  for (let e = before + 1; e <= D.pts; e++) if (e > 0 && e % 2 === 0) {
    let slot = -1; for (let q = 0; q < slots(Math.max(D.score, e)); q++) if (!D.dice[q]) { slot = q; break; }
    if (slot >= 0) { D.dice[slot] = true; back.push("d" + SIDES[slot]); } else if (A !== SANS) vibs++;
  }
  return { got: D.pts - before, back, vibs };
}
const gainText = (g) => [g.got ? `You have ${D.pts} Point${D.pts === 1 ? "" : "s"}.` : "", g.back.length ? `Back in hand: ${g.back.join(", ")}.` : "", g.vibs ? "Every die your Score allows is in hand: your Arcana vibrates." : ""].filter(Boolean).join(" ");
const image = () => (A === SANS ? "img/back.webp" : `../assets/img/tarot/major/${A.n}.jpg`), petit = () => (A === SANS ? "img/back.webp" : `img/arc-${A.n}-face.jpg`);

function info(title, sub, text, acts) { card({ img: image(), tall: true, title, sub, body: prose(text), acts: acts || [btn("OK", "ok", close)] }); }
function chooseVib(n = 1) {
  const free = pool() - used(), max = potency(D.score);
  card({ img: image(), tall: true, title: "Your Arcana vibrates", sub: "Choose the Vibration to store",
    body: A.vib.map((v, i) => el("button", { cls: "opt", disabled: v.vp > max || v.vp > free, on: () => { D.vibs.push(i); say(`Stored ${v.name}`); paintDestiny(); n > 1 ? chooseVib(n - 1) : close(); } }, el("b", {}, v.name), el("span", {}, v.effect), el("i", {}, "VP " + v.vp))),
    acts: [btn("Not now", "", close)] });
}
const settle = (g, title) => (g.vibs ? chooseVib(g.vibs) : g.got || g.back.length ? info(title, "Destiny", gainText(g)) : close());

function awaken(why) { say("Arcane Awakening"); info("Arcane Awakening", why, "Fate breaks open: draw a card from the full tarot. The draw and its ceremony live in the tracker.", [el("a", { cls: "btn info", href: TRACKER, target: "_blank", rel: "noopener" }, "Open the Destiny Tracker"), btn("OK", "ok", close)]); }
function chaos(formula, total, text) {
  say(`Chaos roll ${total}`);
  info(`Chaos roll: ${total}`, formula, text, [el("a", { cls: "btn info", href: CHAOS, target: "_blank", rel: "noopener" }, "Open the Chaos tables"), btn("OK", "ok", close)]);
}
/* natural : le 1 vient du d20. The Hanged Man n'y perd rien : +2 Points, et 1d6 au lieu de 2d6. */
const pendu = (natural) => natural && A.n === "XII";
function invoke(natural) {
  if (pendu(natural)) {
    const g = gain(2), r = rnd(6); say("Chaos invoked, The Hanged Man: +2 Points"); paintDestiny(); close();
    return show("Chaos roll", "1d6, The Hanged Man", r, [{ sides: 6, result: r }], "fumble", () => chaos("1d6, The Hanged Man", r, `The test succeeds, as a Natural 20. You keep your Points and regain 2: ${D.pts}. ${g.back.length ? `Back in hand: ${g.back.join(", ")}. ` : ""}Read the result on the table of the ability you were using.`));
  }
  D.pts = 0; paintDestiny(); close();
  const a = rnd(6), b = rnd(6);
  show("Chaos roll", "2d6", a + b, [a, b].map((r) => ({ sides: 6, result: r })), "fumble", () => chaos("2d6, Chaos invoked", a + b, "The test succeeds, as a Natural 20. Your Points drop to 0. Read the result on the table of the ability you were using."));
}
function overreach(over) {
  const dc = 10 + over; say(`Overreach ${over}, DC ${dc}`);
  card({ img: image(), tall: true, title: "Overreach roll", sub: `Overreach ${over}, saving throw DC ${dc}`,
    body: [el("p", {}, "Your Points drop to 0. Make a saving throw with the ability you were using."), el("div", { cls: "toks three" }, ctx.saves().map(([ab, mod]) => el("button", { on: () => {
      close(); const d = rnd(20), t = d + mod;
      show(ab + " Overreach", `d20 ${sg(mod)} vs DC ${dc}`, t, [{ sides: 20, result: d }], d === 20 ? "crit" : t < dc ? "fumble" : "", () => {
        if (d === 20) return awaken("Natural 20 on your Overreach roll");
        if (t >= dc) { ctx.exhaust(1); if (D.avant[0]) D.avant[0].exh++; say("Overreach held, 1 Exhaustion"); return info("You hold on", `${t} against DC ${dc}`, "You escape Chaos with 1 level of Exhaustion."); }
        const r = rnd(6); show("Chaos roll", `1d6 + ${over}`, r + over, [{ sides: 6, result: r }], "fumble", () => chaos(`1d6 + ${over} Overreach`, r + over, "The save failed. Read the result on the table of the ability you were using."));
      });
    } }, `${ab} ${sg(mod)}`)))] });
}

export function useDie(i) {
  const s = SIDES[i];
  if (!D.dice[i] && i >= openSlots()) return info(`d${s} is locked`, "Destiny Dice", `Your Destiny Score of ${D.score} opens dice up to the d${SIDES[slots(D.score) - 1]}. The d${s} opens at a Score of ${OPEN_AT[i]}.`);
  if (!D.dice[i]) return info(`d${s} is spent`, "Destiny Dice", "It comes back when your Points rise to or past an even number. Put it back by hand only to correct a mistake.", [btn("Put it back", "info", () => { retiens(`d${s} put back`); D.dice[i] = true; say(`d${s} put back by hand`); paintDestiny(); close(); }), btn("Cancel", "", close)]);
  info(`Destiny d${s}`, `You have ${D.pts} Point${D.pts === 1 ? "" : "s"}`, "Roll after seeing the d20, before the GM gives the verdict. The bonus you roll is the price you pay.\n1: you may accept the failure for 1 Point, or invoke Chaos. Highest face: the test counts as a Natural 20 for 1 Point.", [btn(`Roll the d${s}`, "ok", () => { close(); roll(i); }), btn("Cancel", "", close)]);
}
export const enMain = () => F.rules === "srd" ? [] : SIDES.map((s, i) => ({ i, s })).filter(({ i }) => D.dice[i]);
/** Le dé choisi dans les options d'un jet : il suit le d20 et s'ajoute à son total. */
export const ajouteDestin = (i, nom, total, suite) => D.dice[i] && roll(i, { nom, total, suite });
function roll(i, test) {
  const s = SIDES[i], r = rnd(s), before = D.pts, prix = A.n === "XVIII" ? r - 1 : r, cout = `−${prix} Point${prix > 1 ? "s" : ""}${prix < r ? ", The Moon" : ""}`; retiens(`Destiny d${s} rolled`); D.dice[i] = false; paintDestiny();
  show(test ? test.nom : "Destiny d" + s, r === s ? "Arcane Critical Success" : r === 1 ? "Arcane Critical Failure" : test ? `${test.total} + Destiny d${s}: ${r}, ${cout}` : `+${r} to your d20 test, ${cout}`, test && r > 1 && r < s ? test.total + r : r, [{ sides: s, result: r, material: "gold" }], r === s ? "crit" : r === 1 ? "fumble" : "", () => {
    if (r === s) {
      D.pts = Math.max(0, before - 1); say(`d${s}: ${r}, Arcane Critical Success, −1 Point`); paintDestiny();
      if (before === 0) return overreach(1);
      if (before === 1) return awaken("Highest face on your last Point");
    } else if (r === 1) {
      info("Arcane Critical Failure", `Your d${s} shows a 1`, "Accept. The test fails and you gain 1 Destiny Point.\nInvoke Chaos. The test succeeds, as a Natural 20. Your Points drop to 0 and you make a Chaos roll with 2d6.",
        [btn("Accept", "ok", () => { const g = gain(1); say(`d${s}: 1 accepted`); paintDestiny(); settle(g, "You gain 1 Point"); }), btn("Invoke Chaos", "ko", () => invoke())]);
    } else {
      const left = before - prix; D.pts = Math.max(0, left); say(`d${s}: +${r}, ${cout}`); paintDestiny();
      if (left <= 0) overreach(-left); else test?.suite?.(test.total + r);
    }
  });
}
export function nat20() {
  retiens("Natural 20");
  if (D.pts >= 1) { const last = D.pts === 1; D.pts--; say("Natural 20, −1 Point"); paintDestiny(); if (last) return awaken("Natural 20 on your last Point"); show("Natural 20", "1 Destiny Point spent", D.pts, [], "crit"); }
  else { say("Natural 20 at 0 Points, free"); show("Natural 20", "Free at 0 Points", 0, [], "crit"); }
}
export function nat1() {
  info("Natural 1", "A 1 is an offer. Choose:", "Accept. The test fails. You gain 1 temporary Destiny Point, which can carry you above your Score.\n" + (pendu(true) ? "Invoke Chaos. The test succeeds, as a Natural 20. The Hanged Man: your Points do not drop, you regain 2, and you roll only 1d6 on the Chaos table." : "Invoke Chaos. The test succeeds, as a Natural 20. Your Points drop to 0 and you make a Chaos roll with 2d6."),
    [btn("Accept", "ok", () => { retiens("Natural 1 accepted"); const g = gain(1, true); say("Natural 1 accepted, +1 Point"); paintDestiny(); settle(g, "You gain 1 Point"); }), btn("Invoke Chaos", "ko", () => { retiens("Natural 1, Chaos invoked"); invoke(true); })]);
}
/** Le repos long du tracker : la Puissance arcanique en Points ; Destinée pleine, l'Arcane vibre. */
export function restDestiny() {
  retiens("Long Rest, its Destiny only");
  const full = D.pts >= D.score && D.dice.every((d, i) => d || i >= slots(D.score));
  const g = gain(potency(D.score)); if (full) g.vibs++;
  D.power = true; D.born = false; say("Long rest" + (g.got ? `, +${g.got} Points` : "")); paintDestiny();
  return g;
}
/** Twice-Born : un humain qui finit un repos court rallume 1 Point, une fois par repos long. Les autres peuples, rien. */
export const twiceBorn = (espece) => espece === "Human" && !D.born;
export function restCourt(espece) {
  if (!twiceBorn(espece)) return null;
  retiens("Twice-Born"); D.born = true; const g = gain(1); say("Twice-Born" + (g.got ? ", +1 Point" : "")); paintDestiny(); return g;
}
export const parRepos = () => potency(D.score);
export const vibrate = (g) => { if (g.vibs) chooseVib(g.vibs); };

function vib(i) {
  const v = A.vib[i], c = v.c, own = tenues(i) > 0;
  card({ img: image(), tall: true, title: v.name, sub: `Arcane Vibration, VP ${v.vp}${c.spell ? `, casts ${c.spell}` : ""}`, facts: [["Time", c.time], ["Range", c.range], ["Duration", c.duration]], body: prose(c.text),
    log: { kind: "vibration", title: v.name, sub: `VP ${v.vp} Vibration${c.spell ? `, ${c.spell}` : ""}, ${A.name}`, facts: [["Casting Time", c.time], ["Range/Area", c.range], ["Duration", c.duration]], text: c.text, foot: c.spell ? "Costs 1 Destiny Point. Spell text from the SRD 5.2 (CC-BY-4.0)." : "Costs 1 Destiny Point." },
    acts: own ? [btn("Cast (−1 Point)", "ok", () => { retiens("Cast " + v.name); D.vibs = sansUne(i); D.pts--; say("Cast " + v.name); paintDestiny(); close(); }, D.pts < 1), btn("Close", "", close)] : [btn("Close", "", close)] });
}
/* The World : le groupe regagne 1 Point chacun, un dé selon sa taille dit ce que ça coûte ; à 0 ou moins, Overreach */
function monde() {
  const de = (n) => [4, 6, 8, 10, 12].find((s) => n <= s);
  card({ img: image(), tall: true, title: "The World", sub: "How many people are in your group, you included?",
    body: [el("div", { cls: "toks" }, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => el("button", { "aria-pressed": String(n === D.groupe), on: () => {
      const s = de(n), r = rnd(s), reste = D.pts - r; retiens("The World"); D.groupe = n; D.power = false; D.pts = Math.max(0, reste); say(`The World, ${n} people: −${r} Points`); paintDestiny(); close();
      show("The World", `1d${s} for ${n} people, −${r} Point${r > 1 ? "s" : ""}. The other ${n - 1} gain 1 each`, r, [{ sides: s, result: r, material: "gold" }], "", () => { if (reste <= 0) overreach(-reste); });
    } }, String(n))))], acts: [btn("Cancel", "", close)] });
}
const pouvoir = () => {
  if (A.power.mode === "auto") return btn("Applied for you", "info", null, true);
  return btn(D.power ? "Use the power" : "Used until a Long Rest", "info", A.power.mode === "world" ? monde : () => { retiens(`Power of ${A.name}`); D.power = false; say(`Power of ${A.name} used`); paintDestiny(); close(); }, !D.power);
};
const arcane = () => A === SANS ? info("No Major Arcana", `${F.nom}, Destiny Score ${D.score}`, `${F.nom} has no Major Arcana, so no power and no Vibrations. Destiny Points and Destiny Dice work as usual.`, [btn("Close", "", close)])
  : card({ img: image(), tall: true, title: A.name, sub: `Major Arcana ${A.n}, ${A.ability}`, body: [el("p", {}, A.theme), el("p", {}, el("b", {}, A.power.kind + "."), " ", A.power.text), A.power.table && el("p", {}, A.power.table.map(([k, v]) => `${k}: ${v}`).join(", ") + ".")],
    log: { kind: "power", title: `Power of ${A.name}`, sub: `Arcana power, ${A.power.kind}`, facts: [["Signature Ability", A.ability], ["Destiny Impact", sg(A.impact)]], text: A.power.text, table: A.power.table || [] }, acts: [pouvoir(), el("a", { cls: "btn", href: TRACKER, target: "_blank", rel: "noopener" }, "Open the tracker"), btn("Close", "", close)] });

const pics = {};
const die = (i, size) => { const s = SIDES[i]; try { pics[s] ||= pickerImage(s, "gold", 64); } catch { pics[s] = null; } return pics[s] ? el("img", { src: pics[s], alt: "", width: size, height: size }) : el("em", {}, String(s)); };
const dieBtn = (i, size, label) => {
  const on = D.dice[i], open_ = i < openSlots();
  return el("button", { cls: "gd" + (on ? "" : open_ ? " off" : " lock"), "aria-label": on ? `Roll your Destiny d${SIDES[i]}` : open_ ? `d${SIDES[i]}, spent` : `d${SIDES[i]}, opens at a Score of ${OPEN_AT[i]}`, on: () => useDie(i) }, die(i, size), label && el("small", {}, "d" + SIDES[i]));
};
const step = (n) => { if (n < 0 ? D.pts > 0 : D.pts < D.score) retiens("Points by hand", "points"); if (n < 0) { if (D.pts > 0) { D.pts--; say("−1 Point by hand"); } paintDestiny(); } else { const g = gain(1); paintDestiny(); if (g.got) { say("+1 Point by hand"); paintDestiny(); } if (g.vibs) chooseVib(g.vibs); } };

export function toggleDestiny() { D.open = !D.open; paintDestiny(); ctx.onToggle(); }
export function paintDestiny() {
  $("dest").replaceChildren(
    el("button", { cls: "dn", "aria-expanded": String(D.open), "aria-label": `${A === SANS ? "Destiny" : `Destiny: ${A.name}`}. ${D.open ? "Fold" : "Unfold"}`, on: toggleDestiny },
      el("img", { src: petit(), alt: "" }), el("span", {}, el("b", {}, A.name), A === SANS ? el("span", {}, `Score ${D.score}`) : el("span", {}, `Score ${D.score}, `, el("i", {}, `Vib ${used()}/${pool()}`))),
      el("span", { cls: "pts" + (D.pts > D.score ? " temp" : D.pts <= 1 ? " low" : "") }, el("b", {}, String(D.pts)), el("small", {}, "PTS")), el("span", { cls: "chev", "aria-hidden": "true" })),
    el("div", { cls: "gds" }, SIDES.map((_, i) => dieBtn(i, 34))),
    el("button", { cls: "btn ok q", on: nat20 }, "Nat 20"), el("button", { cls: "btn ko q", on: nat1 }, "Nat 1"));
  const p = $("dpan"); p.hidden = !D.open;
  if (!D.open) return p.replaceChildren();
  p.replaceChildren(
    el("button", { cls: "cardb", "aria-label": A === SANS ? "No Major Arcana" : `${A.name}, card and power`, on: arcane }, el("img", { src: image(), alt: "" }), A !== SANS && el("span", { cls: D.power ? "" : "used" }, A.power.mode === "auto" ? "Power always on" : D.power ? "Power ready" : "Power used")),
    el("div", { cls: "dcol" },
      el("div", { cls: "bx" }, el("div", { cls: "cz-t" }, el("h2", {}, "Destiny Points"), el("button", { cls: "btn", "aria-label": "Correct Destiny by hand", on: corrige }, "Correct")), el("div", { cls: "pp" }, el("button", { cls: "r", "aria-label": "Spend 1 Point by hand", on: () => step(-1) }, "−"), el("b", {}, String(D.pts), el("small", {}, " / " + D.score)), el("button", { cls: "r", "aria-label": "Gain 1 Point by hand", on: () => step(1) }, "+")),
        el("dl", {}, el("div", {}, el("dd", {}, String(D.score)), el("dt", {}, "Score")), el("div", {}, el("dd", {}, String(potency(D.score))), el("dt", {}, "Potency")), A !== SANS && el("div", {}, el("dd", {}, `${used()}/${pool()}`), el("dt", {}, "Vibrations")))),
      el("div", { cls: "tapis" }, SIDES.map((_, i) => dieBtn(i, 36, true)))),
    el("div", { cls: "dcol bx" }, el("div", { cls: "sw", role: "tablist" }, ["Vibrations", "Journal"].map((t, i) => el("button", { role: "tab", "aria-selected": String(D.tab === i), on: () => { D.tab = i; paintDestiny(); } }, t))),
      D.tab ? el("ul", { cls: "jr" }, D.log.length ? D.log.map((t) => el("li", {}, t)) : el("li", { cls: "vide" }, "Nothing yet."))
        : A === SANS ? el("p", { cls: "note" }, "No Major Arcana, so no Vibrations.") : el("ul", { cls: "vb" }, A.vib.map((v, i) => el("li", {}, el("button", { cls: "ln-b " + (tenues(i) ? "own" : v.vp > potency(D.score) ? "far" : ""), on: () => vib(i) }, el("i", {}, "VP " + v.vp), el("b", {}, v.name), tenues(i) > 0 && el("small", {}, tenues(i) > 1 ? `stored ×${tenues(i)}` : "stored")))))));
}
/** o.garde : l'état du serveur ; sans lui, la Destinée part pleine. */
export function initDestiny(o) {
  ctx = o; A = ARCANES[F.arc] || SANS;
  Object.assign(D, { score: F.score, pts: F.score, dice: SIDES.map((_, i) => i < slots(F.score)) }, o.garde, { score: F.score });
  /* `vibs` compte dans la carte du personnage : quand elle change, les siennes se rangent, et reviennent si elle revient */
  const arc = A.n ?? null, avant = o.garde && "arc" in o.garde ? o.garde.arc : arc;
  if (avant !== arc) { const { [arc]: siennes = [], ...autres } = D.rangees; D.rangees = { ...autres, ...(D.vibs.length ? { [avant]: D.vibs } : {}) }; D.vibs = siennes; say(A === SANS ? "No Major Arcana any more" : `Major Arcana: ${A.name}`); }
  D.arc = arc; paintDestiny();
}
