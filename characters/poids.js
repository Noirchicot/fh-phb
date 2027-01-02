/* ══ CE QUI PÈSE SUR LUI ═══════════════════════════════════════════════════════
   La fenêtre ouverte depuis « Encumbrance », dans Pack et Wares. Eric, 30/12 : « On peut cliquer sur encumberance pour voir le
   détails et choisir qui dans le groupe porte le party bag ou s'il est répartie équitablement sur le groupe, c'est un popup ». */
import { $, el, card, close, btn } from "./ui.js";
import { G, aUnCommun, capacite, commun, confierLeCommun, encombrement, laisses, lb, lireCommun, nomDuSac, partDuCommun, pesee, pocheDe, portesDuCorps, surLui } from "./coffre.js";
import { ctx } from "./objet.js";

/** Où est le sac commun, en deux mots : sur sa tuile et sous son poids. */
export const ouEstLeCommun = (p) => (p.mele ? "several carriers" : p.autre ? `on ${p.autre}` : !p.porteur ? (p.nombre > 1 ? `shared by ${p.nombre}` : "on you") : p.porteur === p.moi ? "on you" : `on ${p.porteur.split(" ")[0]}`);
const phrase = (p) => (commun.sacs?.length && !commun.porteurs ? "All party storages count together. " : "") + (p.autre ? `${p.autre} carries the whole party storage, ${lb(p.poids)}: it weighs on nobody.` : p.porteur ? `${p.porteur === p.moi ? "You carry" : `${p.porteur} carries`} the whole party storage, ${lb(p.poids)}.`
  : `The party storage weighs ${lb(p.poids)}, shared equally by ${p.nombre === 1 ? "one character" : `${p.nombre} characters`}.`) + (p.moi ? "" : " This character is not in the group: it does not weigh here.");

let corps = null, enRoute = false;
/** Chaque sac a son porteur, et il y en a plusieurs : on les lit ici, on les confie dans Pack. */
const parSac = (p) => Boolean(commun.porteurs) && p.sacs.length > 1;
const vu = () => JSON.stringify([partDuCommun(), encombrement()]);
function choix(p) {
  const un = (v, mot, sous) => el("button", { type: "button", cls: "lc-o", "aria-pressed": String(!p.autre && p.porteur === v), on: () => (p.autre || p.porteur !== v) && confie(v) }, mot, el("small", {}, sous));
  return el("div", { cls: "voies", role: "group", "aria-label": "Who carries the party storage" }, un(null, "Shared equally", `${lb(p.poids / p.nombre)} each`), commun.groupe.map((n) => un(n, n, `${n === p.moi ? "you, " : ""}${lb(p.poids)}`)));
}
async function confie(v) {
  if (enRoute) return; enRoute = true; corps?.setAttribute("aria-busy", "true");
  let faute; try { faute = await confierLeCommun(v); } finally { enRoute = false; }
  if (ouverte()) voirLePoids(faute, false); ctx.repeindre();
}
/* fermée, une fenêtre reste dans la page, cachée : une réponse tardive ne doit pas la rouvrir */
const ouverte = () => Boolean(corps?.isConnected) && !$("veil").hidden;
/* « les conteneurs externes ont leur propre arithmétique, dissociée du porteur » (Eric, 30/12) : chacun son poids, jamais dans le total */
const auLoin = () => G.poches.filter((x) => x.dehors).map((x) => [x.nom, laisses().filter((o) => pocheDe(o) === x.id)]).filter(([, l]) => l.length > 0);
/** @param {string} faute ce qui vient d'échouer ; @param {boolean} relit un autre joueur a pu choisir entre-temps */
export function voirLePoids(faute = "", relit = true) {
  const p = partDuCommun(), poids = encombrement(), max = capacite(), loin = auLoin(), avant = vu();
  corps = el("div", {}, faute && el("p", { cls: "faute", role: "alert" }, faute),
    p ? parSac(p) ? [el("h4", {}, "Party storage"), p.sacs.map((s) => el("p", {}, el("b", {}, nomDuSac(s.id)), ` ${lb(s.poids)}, ${s.autre ? `carried by ${s.autre}, on nobody` : s.porteur ? `carried by ${s.porteur === p.moi ? "you" : s.porteur}` : p.nombre > 1 ? `shared by ${p.nombre}, ${lb(s.poids / p.nombre)} each` : "on you"}.`)), el("p", { cls: "aide" }, `${p.moi ? "" : "This character is not in the group: it does not weigh here. "}To change who carries a bag, open it in Pack and tap the button under its name.`)]
      : [el("h4", {}, "Party storage"), el("p", {}, phrase(p)), p.nombre > 1 && [choix(p), el("p", { cls: "aide" }, "The whole group sees the same choice.")]]
      : aUnCommun() && el("p", {}, commun.dit || (commun.lu ? "The server did not say who carries the party storage: its weight is not counted here." : "Looking for the party storage…")),
    loin.length > 0 && [el("h4", {}, "Not on you"), el("p", {}, loin.map(([nom, l]) => `${nom} ${lb(pesee(l))}`).join(", ") + (loin.length > 1 ? ". They count apart and never weigh on you." : ". It counts apart and never weighs on you."))]);
  card({ title: "Encumbrance", sub: `${lb(poids)} of ${max}${poids > max ? ", over what you can carry" : ""}`,
    facts: [["Gear", lb(pesee(portesDuCorps()))], ["Backpack", lb(pesee(surLui()))], p && ["Party storage", lb(p.part)]].filter(Boolean), body: [corps], acts: [btn("OK", "ok", close)] });
  if (relit && aUnCommun()) lireCommun().then(() => { if (vu() !== avant) ctx.repeindre(); if (ouverte() && !enRoute && (vu() !== avant || !p)) voirLePoids(faute, false); });
}
/** « Encumbrance » s'ouvre : un texte bleu, comme tout mot qui répond, et 44 à toucher. */
export function rendreLePoidsTouchable(organe) {
  const mot = organe.textContent; organe.textContent = ""; organe.dataset.ouvre = "oui";
  organe.append(el("button", { type: "button", cls: "poids-ouvre", "aria-label": `${mot}. See the detail and who carries the party storage`, on: () => voirLePoids() }, mot));
}
