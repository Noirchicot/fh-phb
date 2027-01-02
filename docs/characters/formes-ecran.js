/* Les formes animales à l'écran (Eric, 02/01) : « dans traits "animal forms" bouton -> popup choix, statblock, send to gamelog même cliquable,
   et dans une entrée animal forms dans notes ». Une seule liste et un seul statblock, montrés dans la fenêtre ou dans la page Notes.
   Le calcul est dans formes.js ; les bêtes viennent du SRD (betes-srd.js, chargé à la demande), un statblock d'un autre livre se colle :
   il reste dans les notes du personnage, jamais dans une page publique. */
import { el, sg, open, close, btn, journal } from "./ui.js";
import { F, S } from "./etat.js";
import { G, surLui, duPersonnage, texteDe, boutique } from "./coffre.js";
import { d20, damage, optTest, optDegats } from "./jets.js";
import { avec } from "./menu.js";
import { N, gardeLesFormes, dessin, coller, supprimer, exporter } from "./notes.js";
import { sectionsDe } from "./statblock.js";
import { crDe, droits, forme, objetsDe, permise, pliDeLaForme } from "./formes.js";

let BETES = null, demande = null;
const charge = () => (demande ||= Promise.all([import("./betes-srd.js"), boutique().catch(() => null)]).then(([m]) => { BETES = m.default; }, (e) => { demande = null; throw e; }));
const vue = { q: "", tout: null }; // la liste : ce qu'on cherche ; toutes les formes, ou celles qu'il connaît
let lue = null; // la forme ouverte dans la page Notes
export const fermeLaForme = () => { lue = null; vue.q = ""; vue.tout = null; };

/* ── ce qu'il a ── */
/* le Gear d'un sidekick peut être ouvert : les formes ne regardent que les objets du personnage */
const objets = () => { const moi = duPersonnage(); return objetsDe(moi.boites, moi === G ? surLui() : moi.sacs.backpack, (n) => { const t = texteDe(n); return typeof t === "string" ? t : t?.x || ""; }, N.formes.objets); };
const toutes = () => [...N.formes.perso.map((p) => ({ ...p.sb, id: p.id })), ...BETES];
const clef = (b) => b.id || b.nom, connue = (b) => N.formes.connues.includes(clef(b));
const offertes = (d) => toutes().filter((b) => b.id || permise(b, d)).sort((a, b) => a.nom.localeCompare(b.nom));
const cr = (b) => (b.cr || "0").replace(/\s*\(.*/, "");
const coups = (sb) => [...sb.corps.matchAll(/^([^.\n]{2,40})\. [^\n]*?Attack(?: Roll)?:\s*([+\-−–]\s*\d+)[^\n]*?Hit:\s*\d+(?:\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)\))?/gm)].map(([, n, h, d]) => `${n.replace(/\s*\(.*/, "")} ${h}${d ? `, ${d.replace(/\s+/g, "")}` : ""}`);
const resume = (b, obj) => { const { sb } = forme(b, F, obj); return [b.meta.split(/[ ,]/)[0], `CR ${cr(b)}`, `AC ${sb.ac}`, sb.speed, ...coups(sb).slice(0, 2)].join(" · "); };
const basculeConnue = (b) => gardeLesFormes((f) => { const k = clef(b); f.connues = f.connues.includes(k) ? f.connues.filter((x) => x !== k) : [...f.connues, k]; });

/* ── ses dés : ceux du personnage, avec son épuisement et ses options ── */
const J = {
  jeton: (qui, quoi, m, mot) => avec(el("button", { cls: "sb-r", "aria-label": `Roll ${quoi}, ${m < 0 ? "minus" : "plus"} ${Math.abs(m)}`, on: () => d20(`${qui}: ${quoi}`, m) }, mot ?? sg(m)), () => optTest(`${qui}: ${quoi}`, m)),
  des: (qui, quoi, d, sorte, mot) => avec(el("button", { cls: "sb-r", "aria-label": `Roll ${mot}${sorte ? " " + sorte : ""}`, on: () => damage(`${qui}: ${quoi}`, d, sorte || "roll") }, mot), () => optDegats(`${qui}: ${quoi}`, d, { type: sorte.replace(/ damage$/, "") })),
};

/* ── la liste ── `ici` : { ouvre(bete), refait() } */
function liste(ici) {
  const d = droits(F), obj = objets(), zone = el("div", { cls: "slots fo-l" }), n = N.formes.connues.length, tout = vue.tout ?? !n;
  const rang = (b) => { const on = connue(b); return el("div", {}, el("button", { cls: "nw", "data-forme": b.nom, on: () => ici.ouvre(b) }, b.nom, el("small", {}, resume(b, obj))),
    el("button", { cls: "fo-c", "aria-pressed": String(on), "aria-label": `${b.nom}: ${on ? "a form you know" : "not a form you know"}`, on: () => { basculeConnue(b); vue.tout = tout; ici.refait(); } }, on ? "Known" : "Learn")); };
  const dessine = () => { const q = vue.q.trim().toLowerCase(), l = (tout ? offertes(d) : toutes().filter(connue).sort((a, b) => a.nom.localeCompare(b.nom))).filter((b) => !tout || !q || b.nom.toLowerCase().includes(q) || `cr ${cr(b)}` === q);
    zone.replaceChildren(...(l.length ? l.map(rang) : [el("p", { cls: "note" }, tout ? "No form matches this search." : "No known form marked yet: open “All forms” and touch Learn.")])); };
  const saisie = tout && el("input", { type: "search", placeholder: "Search a beast, or CR 1", "aria-label": "Search the forms", autocomplete: "off", enterkeyhint: "search" });
  if (saisie) { saisie.value = vue.q; saisie.addEventListener("input", () => { vue.q = saisie.value; dessine(); }); }
  const choix = (mot, v) => el("button", { "aria-pressed": String(tout === v), on: () => { vue.tout = v; ici.refait(); } }, mot);
  dessine();
  return { d, obj, n, tete: [el("div", { cls: "fil", role: "group", "aria-label": "Forms" }, choix(`Known, ${n} of ${d.combien}`, false), choix("All forms", true)), saisie && el("div", { cls: "cherche" }, saisie)].filter(Boolean), zone };
}
const regle = (d) => `Druid ${d.niveau}${d.lune ? ", Circle of the Moon" : ""}: ${d.combien} known forms, CR ${{ 0.25: "1/4", 0.5: "1/2" }[d.max] || d.max} at most${d.vol ? "" : ", no Fly Speed"}.`;
/* les objets qui comptent, et ceux qu'on écarte quand le MJ dit non */
const sesObjets = (obj, refait) => [el("h2", {}, "Magic items in beast form"), obj.length ? el("div", { cls: "slots fo-l" }, obj.map((o) => el("div", {}, el("span", { cls: "nw fo-o" }, o.nom, el("small", {}, o.dit + (o.porte ? "" : ", carried"))),
  el("button", { cls: "fo-c", "aria-pressed": String(o.compte), "aria-label": `${o.nom}: ${o.compte ? "counted" : "not counted"}`, on: () => { gardeLesFormes((f) => { f.objets[o.nom] = !o.compte; }); refait(); } }, o.compte ? "Counted" : "Left out")))) : el("p", { cls: "note" }, "None of the magic items worn now changes a beast form."),
  el("p", { cls: "note" }, "Armor, shields and weapons merge with the form: they are not counted.")];
const collerUne = (apres) => btn("Paste a form from a book", "", () => coller((s) => { close(); if (gardeLesFormes((f) => { f.perso = [...f.perso, { sb: s }]; f.connues = [...f.connues]; })) { const p = N.formes.perso.at(-1); basculeConnue({ id: p.id }); apres({ ...p.sb, id: p.id }); } }), N.formes.perso.length >= 24);

/* ── le statblock d'une forme ── */
function laForme(b, { refait, parti }) {
  const r = forme(b, F, objets()), { sb } = r, on = connue(b);
  const pv = el("div", { cls: "sb-t" }, el("span", {}, "Hit Points"), el("b", {}, String(S.hp), el("i", {}, ` / ${F.max}`)), el("small", {}, `+${r.temp} temporary`));
  const actes = [journal.bouton(pliDeLaForme(r, F.nom, sectionsDe(sb.corps))), btn(on ? "Forget this form" : "Learn this form", on ? "" : "ok", () => { basculeConnue(b); refait(); }), btn("Export", "", () => exporter(sb)),
    b.id && btn("Delete", "ko", () => supprimer("this form", b.nom, () => { gardeLesFormes((f) => { f.perso = f.perso.filter((p) => p.id !== b.id); f.connues = f.connues.filter((k) => k !== b.id); }); parti(); }))].filter(Boolean);
  return { sb, corps: dessin(sb, sb.nom, { pv, J }), actes };
}

/* ── dans une fenêtre, depuis Traits ── */
const attente = () => el("p", { cls: "note" }, "Reading the beasts…"), rate = () => el("p", { cls: "note" }, "The beasts could not be read. Check the connection, then open this again.");
function fenetreUne(b) {
  const moi = () => fenetreUne(b), { sb, corps, actes } = laForme(b, { refait: moi, parti: fenetre });
  open(el("h3", {}, sb.nom), el("div", { cls: "st" }, sb.meta), el("div", { cls: "long sb fo-long" }, corps), el("div", { cls: "row" }, actes, btn("Back to the forms", "", fenetre)));
}
function fenetre() {
  const y = document.querySelector(".pop .fo-liste")?.scrollTop || 0, { d, obj, tete, zone } = liste({ ouvre: fenetreUne, refait: fenetre });
  open(el("h3", {}, "Animal forms"), el("div", { cls: "st" }, regle(d)), el("div", { cls: "fo-tete" }, tete), el("div", { cls: "long fo-long fo-liste" }, zone, sesObjets(obj, fenetre)), el("div", { cls: "row" }, collerUne(fenetreUne)));
  document.querySelector(".pop .fo-liste").scrollTop = y;
}
export function ouvrirFormes() {
  if (BETES) return fenetre();
  const zone = el("div", { cls: "long" }, attente()); open(el("h3", {}, "Animal forms"), zone);
  charge().then(() => { if (zone.isConnected && !document.getElementById("veil").hidden) fenetre(); }, () => zone.replaceChildren(rate()));
}
/** La ligne sous Wild Shape, dans Traits et dans Actions. */
export const rangDesFormes = () => el("div", { cls: "large fo-rang" }, btn("Animal forms", "ok", ouvrirFormes));

/* ── dans la page Notes ── */
/** @param {() => void} redessine la page, telle que la fiche la redessine */
export function pageFormes(redessine) {
  if (!BETES) { const p = attente(); charge().then(() => { if (p.isConnected) redessine(); }, () => p.replaceWith(rate())); return [el("h2", {}, "Animal forms"), p]; }
  const b = lue && toutes().find((x) => clef(x) === lue); if (!b) lue = null;
  const va = (x) => { lue = x && clef(x); redessine(); };
  if (b) {
    const { sb, corps, actes } = laForme(b, { refait: redessine, parti: () => va(null) });
    const tete = el("div", { cls: "sb-h" }, el("button", { cls: "sb-x", "aria-label": "Back to the animal forms", on: () => va(null) }, "‹ ", "Animal forms"), el("div", {}, el("h2", {}, sb.nom), el("em", {}, sb.meta))); tete.dataset.tete = "1";
    return [tete, el("div", { cls: "sb" }, corps, el("div", { cls: "nt-actes" }, actes))];
  }
  const { d, obj, tete, zone } = liste({ ouvre: va, refait: redessine });
  return [el("h2", {}, "Animal forms"), el("p", { cls: "note" }, regle(d)), ...tete, zone, ...sesObjets(obj, redessine), el("div", { cls: "nt-actes" }, collerUne(va))];
}
