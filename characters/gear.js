/* L'équipement : trois écrans du builder à ses cotes (375 × 500 blg), Gear ici, Pack et Wares à côté. La table des cotes, le
   jeton, les portes carrées et le collecteur sont ses modules, copiés sans retouche ; l'habit est dans builder-gear.css. */
import { ORGANES } from "./gear-disposition.js";
import { corpsDuJeton, motDuJeton } from "./jeton-objet.js";
import { portesCarrees } from "./porte-carree.js";
import { destinationDEnvoi } from "./collecteur-envoi.js";
import { el, open, card, close, btn } from "./ui.js";
import { F, habille } from "./etat.js";
import { fait } from "./calcul.js";
import { optAttaque } from "./jets.js";
import { avec } from "./menu.js";
import { G, total, libre, ranger, boutique, aUnCommun } from "./coffre.js";
import { ctx, carteObjet, carte, boire, motBoire, donner } from "./objet.js";
import { popupBourse } from "./bourse.js";
import { ecranWares, tally } from "./wares.js";
import { ecranPack, ouvrirPack } from "./pack.js";

const CLEF = { "BODY FORGING": "forge1", "BODY FORGING opt": "forge2", "HEAD/NECK 1": "tete1", "HEAD/NECK 2": "tete2", "TORSO/BACK 1": "torse1", "TORSO/BACK 2": "torse2", "TORSO/BACK 3": "torse3",
  "ARM/HAND 1": "fourreau1", "ARM/HAND 2": "fourreau2", BELT: "ceinture", "POCKET/WEAPON 1": "fourreau3", "POCKET/WEAPON 2": "fourreau4", "FOOT/LEG 1": "pied1", "FOOT/LEG 2": "pied2",
  "EXTRA STORAGE 1": "poche1", "EXTRA STORAGE 3": "poche2", "EXTRA STORAGE 2": "poche3", "EXTRA STORAGE 4": "poche4", "GROUND 1": "sol1", "GROUND 2": "sol2" };
const DEST = () => [{ valeur: "backpack", mot: "Backpack", actif: true }, { valeur: "party", mot: "Party bag", actif: aUnCommun() }];
const mot = (n) => n.replace(/\s+opt$/, "").replace(/\s+\d+$/, ""), num = (n) => (/\s+(\d+)$/.exec(n) || [])[1];

let root = null, vue = "gear", pret = false;
const at = (k) => (k === "collecteur" ? G.col : G.boites[k]);
function put(k, v) { if (k === "collecteur") G.col = v; else if (v) G.boites[k] = v; else delete G.boites[k]; }
/** Le corps a changé : la classe d'armure, les attaques et les sauvegardes se relisent. */
const bouge = () => { ctx.chiffres(); paintGear(); };
function move(from, to) { if (from === to) return; const a = at(from), b = at(to); put(to, a); put(from, b || null); bouge(); }
const harmonises = () => Object.values(G.boites).filter((o) => o?.attuned).length;

function fiche(k) {
  const o = at(k), c = carteObjet(o), change = (m) => { o[m] = !o[m]; bouge(); fiche(k); };
  const flip = (m) => el("button", { cls: "tg", "aria-pressed": String(Boolean(o[m])), on: () => (m === "attuned" && !o.attuned && harmonises() > 2 ? card({ title: "Three at most", sub: "Attunement", body: [el("p", {}, "You are already attuned to three magic items. End one of them first; a new bond takes a Short Rest.")], acts: [btn("OK", "ok", () => fiche(k))] }) : change(m)) }, { equipped: "Equipped", attuned: "Attuned", locked: "Locked" }[m]);
  const b = motBoire(o), dort = fait(o).at && !o.attuned;
  carte({ ...c, body: [...c.body, dort && el("p", {}, el("b", {}, "Asleep."), " This item gives nothing until you attune to it, over a Short Rest."), el("div", { cls: "tgs" }, ["equipped", "attuned", "locked"].map(flip))].filter(Boolean) },
    b && btn(b, "ok", () => { if (o.qte > 1) o.qte--; else put(k, null); boire({ ...o, qte: 2 }, bouge); }), !o.locked && btn("Take it off", "", () => { put(k, null); ranger(o); close(); bouge(); }));
}
function recap() {
  const l = ORGANES.filter((o) => o.sorte === "jeton" && G.boites[CLEF[o.nom]]);
  open(el("h3", {}, "Gear"), el("div", { cls: "st" }, `Armor Class ${F.ac}, ${total()} gp in the purse`), el("hr"), el("div", { cls: "long" }, l.map((o) => el("div", { cls: "ln" }, el("span", {}, o.nom), el("b", {}, G.boites[CLEF[o.nom]].nom))), el("div", { cls: "ln" }, el("span", {}, "BACKPACK"), el("b", {}, G.sacs.backpack.map((o) => o.nom + (o.qte > 1 ? ` ×${o.qte}` : "")).join(", ") || "Empty")), F.gear?.note && el("p", {}, F.gear.note)),
    el("div", { cls: "row" }, btn("Done", "ok", close)));
}
function aide() { card({ title: "Gear", sub: "How it works", body: [el("p", {}, "Tap an item to read its card; right-click or hold a weapon for its roll options. Drag it to another place to move it; two items trade places."), el("p", {}, "What you wear counts at once: Armor Class, attacks and saves follow. An item on the ground, not equipped, or waiting for attunement counts for nothing."), el("p", {}, "To send something away, drop it on the Send collector, choose a destination and press Send. Pack holds the rest and Wares is the shop.")], acts: [btn("OK", "ok", close)] }); }

/* taper lit la carte, glisser déplace */
function armer(n, k) {
  let glisse = false; // le clic qui suit un glisser n'ouvre pas la carte
  n.tabIndex = 0; n.setAttribute("role", "button");
  n.addEventListener("click", () => { if (!glisse) fiche(k); });
  n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fiche(k); } });
  n.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const x0 = e.clientX, y0 = e.clientY, z = n.getBoundingClientRect().width / n.offsetWidth || 1; let on = false, vise = null;
    n.setPointerCapture(e.pointerId);
    const cible = (x, y) => { n.style.pointerEvents = "none"; const c = document.elementFromPoint(x, y)?.closest?.("[data-creneau]"); n.style.pointerEvents = ""; return c && c !== n && root.contains(c) ? c : null; };
    const bouge = (m) => {
      if (!on && Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return;
      if (at(k).locked) return;
      on = true; n.dataset.leve = "oui"; n.style.translate = `${(m.clientX - x0) / z}px ${(m.clientY - y0) / z}px`;
      const c = cible(m.clientX, m.clientY); if (c !== vise) { if (vise) vise.dataset.vise = "false"; if (c) c.dataset.vise = "true"; vise = c; }
    };
    const fin = (m) => {
      n.removeEventListener("pointermove", bouge); n.removeEventListener("pointerup", fin); n.removeEventListener("pointercancel", fin);
      n.style.translate = ""; delete n.dataset.leve;
      if (m.type === "pointercancel") return vise && (vise.dataset.vise = "false");
      if (!on) return;
      glisse = true; setTimeout(() => { glisse = false; });
      const but = vise && vise.dataset.creneau; if (vise) vise.dataset.vise = "false";
      if (but && !at(but)?.locked) move(k, but);
    };
    n.addEventListener("pointermove", bouge); n.addEventListener("pointerup", fin); n.addEventListener("pointercancel", fin);
  });
}
function place(o) {
  const k = CLEF[o.nom], p = G.boites[k], e = el("div", { cls: "gear-emplacement" }), n = num(o.nom), nom = mot(o.nom) + (n ? " " + n : "");
  e.dataset.organe = k; if (k === "forge2") e.dataset.optionnelle = "oui";
  if (!k.startsWith("forge")) { e.dataset.creneau = k; e.dataset.vise = "false"; }
  if (p) { e.dataset.occupe = "oui"; if (p.locked) e.dataset.verrouille = "oui"; e.append(...corpsDuJeton(p)); e.setAttribute("aria-label", `${nom}: ${motDuJeton(p)}`); armer(e, k); const a = ctx.attaque(p.nom); return a ? avec(e, () => optAttaque(a)) : e; }
  const s = el("span", { cls: "gear-nom" }); mot(o.nom).split("/").forEach((x, i) => { if (i) s.append("/", document.createElement("wbr")); s.append(x); });
  if (n) s.append(" ", el("span", { cls: "gear-numero" }, n));
  e.append(s); e.setAttribute("aria-label", nom + ", empty"); return e;
}
function collecteur() {
  const c = el("div", { cls: "gear-collecteur" }); c.dataset.organe = "collecteur"; c.dataset.creneau = "collecteur"; c.dataset.vise = "false"; c.dataset.compte = G.col ? "1" : "0";
  if (G.col) { c.dataset.occupe = "oui"; c.append(el("span", { cls: "jeton-nom" }, G.col.nom)); c.setAttribute("aria-label", "Send collector: " + G.col.nom); armer(c, "collecteur"); }
  else { c.append(el("span", { cls: "gear-nom" }, "Send collector")); c.setAttribute("aria-label", "Send collector, empty"); }
  return c;
}
async function envoyer() {
  if (!G.col) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Drag an item onto the Send collector first.")], acts: [btn("OK", "ok", close)] });
  const o = G.col; if (G.dest === "party") { G.sacs.backpack.push(o); G.col = null; await donner(o); } else { ranger(o); G.col = null; }
  bouge();
}
/** Gear, Pack ou Wares. La boutique se charge la première fois qu'on ouvre l'équipement ; Gear n'attend pas après elle. */
function va(p) { vue = p; G.bourse = false; if (p === "backpack") ouvrirPack(); paintGear(); }

export function paintGear() {
  if (!root) return;
  root.dataset.vue = vue;
  if (vue === "gear") return corps();
  if (!pret) return root.replaceChildren(el("p", { cls: "attend", role: "status" }, "Opening the shop…"));
  const { noeud, poser } = (vue === "wares" ? ecranWares : ecranPack)(va); root.replaceChildren(noeud); poser();
}
function corps() {
  const b = (cls, organe, label, on, ...k) => { const x = el("button", { cls, "aria-label": label, on }, ...k); x.dataset.organe = organe; return x; };
  const dalle = (n) => { const d = el("div", { cls: "gear-dalle", "aria-hidden": "true" }); d.dataset.dalle = n; return d; };
  const done = b("gear-porte", "done", "Done, read the summary", recap, "Done"); done.dataset.porte = "done";
  const comp = b("gear-porte", "companions", "Companions, not here yet", null, "Companions"); comp.dataset.porte = "companions"; comp.disabled = true;
  const liste = b("gear-bouton", "tally", "Tally", tally), party = b("gear-bouton", "party-tally", "Party Tally, not here yet"); party.disabled = true; liste.dataset.compte = G.tally.length;
  const send = b("gear-porte", "", "Send, clears the collector", envoyer, "Send"); send.dataset.porte = "send"; delete send.dataset.organe;
  const montant = el("div", { cls: "gear-montant", "aria-hidden": "true" }, `${total()} gp`); montant.dataset.organe = "montant";
  const rang = el("div", { cls: "gear-rangee" }, el("div", { cls: "rangee-majeurs" }, portesCarrees({ courant: "gear", surPorte: va }), send)); rang.dataset.rangee = "gear"; rang.dataset.pied = "equipement";
  root.replaceChildren(dalle("corps"), dalle("pied"), el("div", { cls: "gear-pantin", "aria-hidden": "true" }), ...ORGANES.filter((o) => CLEF[o.nom]).map(place), collecteur(),
    b("gear-bouton", "purse", `Purse, ${total()} gp`, () => { G.bourse = true; paintGear(); }), montant, liste, party, destinationDEnvoi({ destinations: DEST(), destination: G.dest, surDestination: (v) => { G.dest = v; }, organe: "send-to" }), done, comp, rang, el("button", { cls: "aide", "aria-label": "Guide", on: aide }, "?"), ...(G.bourse ? [popupBourse(G)] : []));
}
export function gearScreen(o) {
  Object.assign(ctx, o, { repeindre: paintGear, chiffres: () => { habille(G.boites); o.chiffres(); } });
  root = el("section", { cls: "gear dalle-intermediaire", "aria-label": "Gear" }); root.dataset.cesure = "true"; paintGear();
  if (!pret) boutique().then(() => { pret = true; paintGear(); }, () => { if (vue !== "gear") root.replaceChildren(el("p", { cls: "attend", role: "status" }, "The shop did not load. Check the connection, then open this screen again.")); });
  return root;
}
