/* L'écran Gear du builder, à ses cotes (375 × 500 blg). La table des cotes, le jeton, les portes
   carrées et le collecteur sont les modules du builder, copiés sans retouche ; l'habit est dans builder-gear.css. */
import { ORGANES } from "./gear-disposition.js";
import { corpsDuJeton, motDuJeton } from "./jeton-objet.js";
import { portesCarrees } from "./porte-carree.js";
import { destinationDEnvoi } from "./collecteur-envoi.js";
import { el, open, card, close, btn, prose } from "./ui.js";
import { F, S } from "./etat.js";
import { damage, optAttaque } from "./jets.js";
import { avec } from "./menu.js";
import OBJETS from "./objets.js";

const CLEF = { "BODY FORGING": "forge1", "BODY FORGING opt": "forge2", "HEAD/NECK 1": "tete1", "HEAD/NECK 2": "tete2", "TORSO/BACK 1": "torse1", "TORSO/BACK 2": "torse2", "TORSO/BACK 3": "torse3",
  "ARM/HAND 1": "fourreau1", "ARM/HAND 2": "fourreau2", BELT: "ceinture", "POCKET/WEAPON 1": "fourreau3", "POCKET/WEAPON 2": "fourreau4", "FOOT/LEG 1": "pied1", "FOOT/LEG 2": "pied2",
  "EXTRA STORAGE 1": "poche1", "EXTRA STORAGE 3": "poche2", "EXTRA STORAGE 2": "poche3", "EXTRA STORAGE 4": "poche4", "GROUND 1": "sol1", "GROUND 2": "sol2" };
const DEST = [{ valeur: "backpack", mot: "Backpack", actif: true }, { valeur: "party", mot: "Party bag", actif: true }, { valeur: "tally", mot: "Tally", actif: false }, { valeur: "craft", mot: "Craft", actif: false }];
const PIECES = [["pp", "PP", "Platinum", 10], ["gp", "GP", "Gold", 1], ["sp", "SP", "Silver", 0.1], ["cp", "CP", "Copper", 0.01]];
export const G = { boites: {}, col: null, dest: "backpack", sacs: { backpack: [], party: [] }, or: { pp: 0, gp: 0, sp: 0, cp: 0 }, bourse: false };
/** Le corps, le sac et la bourse du personnage ouvert, puis ce que le serveur a gardé. */
export function initGear(garde) {
  const d = structuredClone(F.gear || { or: {}, boites: {}, pack: [] });
  Object.assign(G, { boites: d.boites, col: null, dest: "backpack", sacs: { backpack: d.pack, party: [] }, or: { pp: 0, gp: 0, sp: 0, cp: 0, ...d.or }, bourse: false }, garde);
}
const mot = (n) => n.replace(/\s+opt$/, "").replace(/\s+\d+$/, ""), num = (n) => (/\s+(\d+)$/.exec(n) || [])[1];
const total = () => Math.floor(PIECES.reduce((a, [k, , , v]) => a + G.or[k] * v, 0));

let root = null, ctx = null, voisin = null;
const at = (k) => (k === "collecteur" ? G.col : G.boites[k]);
function put(k, v) { if (k === "collecteur") G.col = v; else if (v) G.boites[k] = v; else delete G.boites[k]; }
function move(from, to) { if (from === to) return; const a = at(from), b = at(to); put(to, a); put(from, b || null); paintGear(); }
const firstFree = () => ["fourreau1", "fourreau2", "fourreau3", "fourreau4", "torse1", "torse2", "torse3", "ceinture", "poche1", "poche2", "poche3", "poche4"].find((k) => !G.boites[k]);

/* ce que sont les armures, en faits ; le reste vient d'objets.js (SRD) ou des attaques de la fiche */
const ARMURES = { "Leather Armor": ["Light Armor", "11 + Dexterity"], "Studded Leather": ["Light Armor", "12 + Dexterity"], "Glamoured Studded Leather": ["Light Armor, magic", "13 + Dexterity"], Shield: ["Shield", "+2"] };
const BOIRE = { "Potion of Healing": [2, 4, 2], "Potion of Greater Healing": [4, 4, 4] };
const dessin = (n) => (/Leather|Petal/.test(n) ? "ink-leather-l" : n === "Shield" ? "ink-shield-l" : /^Cloak/.test(n) ? "ink-cloak-l" : null);
/** La carte d'un objet, sans ses boutons. */
function carteObjet(o) {
  const nom = o.nom.replace(/, second$/, ""), a = ctx.attaque(nom); if (a) return { ...ctx.carte(a), title: o.nom };
  const ar = ARMURES[nom], x = OBJETS[nom], porte = ar || dessin(nom);
  return { ink: dessin(nom), title: o.nom, sub: ar ? ar[0] : x ? "Magic item" : o.porte || o.equipped ? "Worn or carried" : "In the pack", facts: [ar && ["Armor Class", ar[1]], o.qte > 1 && ["Quantity", o.qte]].filter(Boolean), log: true, acts: [btn("Close", "", close)],
    body: [...(x ? prose(x) : ar ? [] : [el("p", {}, "No rules text for this one. Ask the DM if it does something special.")]), porte && o.equipped && el("p", {}, `Counted in the Armor Class ${F.ac} on your main screen.`)].filter(Boolean) };
}
const avant = (acts, ...k) => [...acts.slice(0, -1), ...k.filter(Boolean), ...acts.slice(-1)];
function fiche(k) {
  const o = at(k), c = carteObjet(o), flip = (m) => el("button", { cls: "tg", "aria-pressed": String(o[m]), on: () => { o[m] = !o[m]; paintGear(); fiche(k); } }, { equipped: "Equipped", attuned: "Attuned", locked: "Locked" }[m]);
  card({ ...c, body: [...c.body, el("div", { cls: "tgs" }, ["equipped", "attuned", "locked"].map(flip))],
    acts: avant(c.acts, k !== "collecteur" && !o.locked && btn("Send away", "", () => { if (G.col) { const f = firstFree(); if (f) put(f, G.col); } G.col = o; put(k, null); paintGear(); close(); })) });
}
/* un objet du sac : le lire, le porter, ou en consommer un */
function duSac(k, i) {
  const l = G.sacs[k], o = l[i], c = carteObjet(o), b = BOIRE[o.nom], n = firstFree();
  const retire = () => { if (o.qte > 1) o.qte--; else l.splice(l.indexOf(o), 1); };
  card({ ...c, acts: avant(c.acts, o.porte ? btn("Wear", "ok", () => { l.splice(l.indexOf(o), 1); put(n, { ...o, equipped: true }); paintGear(); sac(); }, !n)
    : b ? btn(`Drink it, ${b[0]}d${b[1]} + ${b[2]}`, "ok", () => { retire(); close(); S.hp = Math.min(F.max, S.hp + damage(o.nom, b, "healing")); ctx.redessiner(); })
    : btn(o.qte > 1 ? "Use one" : "Use it", "ok", () => { retire(); sac(); })) });
}
function sac() {
  const l = (k) => (G.sacs[k].length ? G.sacs[k].map((o, i) => el("button", { cls: "ln pk", on: () => duSac(k, i) }, el("b", {}, o.nom), o.qte > 1 && el("span", {}, "×" + o.qte))) : [el("p", {}, "Empty.")]);
  open(el("h3", {}, "Pack"), el("div", { cls: "st" }, "Tap an item to read it, wear it or use it"), el("hr"), el("div", { cls: "long" }, el("h4", {}, "Backpack"), l("backpack"), el("h4", {}, "Party bag"), l("party"), F.gear?.note && el("p", {}, F.gear.note)), el("div", { cls: "row" }, btn("Close", "", close)));
}
function recap() {
  const l = ORGANES.filter((o) => o.sorte === "jeton" && G.boites[CLEF[o.nom]]);
  open(el("h3", {}, "Gear"), el("div", { cls: "st" }, `${total()} gp in the purse`), el("hr"), el("div", { cls: "long" }, l.map((o) => el("div", { cls: "ln" }, el("span", {}, o.nom), el("b", {}, G.boites[CLEF[o.nom]].nom))), el("div", { cls: "ln" }, el("span", {}, "BACKPACK"), el("b", {}, G.sacs.backpack.map((o) => o.nom + (o.qte > 1 ? ` ×${o.qte}` : "")).join(", ") || "Empty"))),
    el("div", { cls: "row" }, btn("Done", "ok", close)));
}
function wares() { card({ title: "Wares", sub: "The shop", body: [el("p", {}, "Buying and crafting stay in the builder. This test only carries the body, the pack and the purse.")], acts: [el("a", { cls: "btn info", href: "https://noirchicot.github.io/fhpc/ui/builder/index.html" }, "Open the builder"), btn("Close", "", close)] }); }
function aide() { card({ title: "Gear", sub: "How it works", body: [el("p", {}, "Tap an item to read its card; right-click or hold a weapon for its roll options. Drag it to another slot to move it; two items trade places."), el("p", {}, "Drop it on the Send collector, choose a destination and press Send. The pack keeps it until you wear it again.")], acts: [btn("OK", "ok", close)] }); }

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
function bourse() {
  const v = el("div", { cls: "gear-voile", on: (e) => { if (e.target === v) { G.bourse = false; paintGear(); } } }), b = el("div", { cls: "gear-bourse", role: "group", "aria-label": "Purse" }, el("h3", { cls: "gear-bourse-titre" }, "Purse"));
  b.append(el("div", { cls: "gear-bourse-grille" }, PIECES.map(([k, m, nom]) => {
    const champ = el("input", { cls: "gear-monnaie-saisie", inputmode: "numeric", placeholder: "1", "aria-label": `How many ${m} to add or remove` });
    const cran = (s) => { const x = el("button", { cls: "gear-monnaie-bouton", "aria-label": (s > 0 ? "Add " : "Remove ") + m, disabled: s < 0 && !G.or[k], on: () => { G.or[k] = Math.max(0, Math.min(99999, G.or[k] + s * (parseInt(champ.value, 10) || 1))); paintGear(); } }, s > 0 ? "+" : "−"); return x; };
    return el("div", { cls: "gear-monnaie" }, el("span", { cls: "gear-monnaie-tete" }, el("span", { cls: "gear-monnaie-mot" }, m), el("span", { cls: "gear-monnaie-nom" }, nom), el("span", { cls: "gear-monnaie-nom" }, "pieces")), el("span", { cls: "gear-monnaie-compte" }, String(G.or[k])), cran(1), champ, cran(-1));
  })), el("div", { cls: "gear-bourse-total" }, el("span", { cls: "gear-bourse-total-mot" }, "Total in GP"), el("span", { cls: "gear-bourse-total-valeur" }, String(total()))));
  v.append(b); return v;
}
function envoyer() {
  if (!G.col) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Drag an item onto the Send collector first.")], acts: [btn("OK", "ok", close)] });
  G.sacs[G.dest].push(G.col); G.col = null; paintGear();
}

export function paintGear() {
  if (!root) return;
  const b = (cls, organe, label, on, ...k) => { const x = el("button", { cls, "aria-label": label, on }, ...k); x.dataset.organe = organe; return x; };
  const dalle = (n) => { const d = el("div", { cls: "gear-dalle", "aria-hidden": "true" }); d.dataset.dalle = n; return d; };
  const done = b("gear-porte", "done", "Done, read the summary", recap, "Done"); done.dataset.porte = "done";
  const comp = b("gear-porte", "companions", "Companions, not here yet", null, "Companions"); comp.dataset.porte = "companions"; comp.disabled = true;
  const tally = b("gear-bouton", "tally", "Tally, not here yet"), party = b("gear-bouton", "party-tally", "Party Tally, not here yet"); tally.disabled = party.disabled = true;
  const send = b("gear-porte", "", "Send, clears the collector", envoyer, "Send"); send.dataset.porte = "send"; delete send.dataset.organe;
  const montant = el("div", { cls: "gear-montant", "aria-hidden": "true" }, `${total()} gp`); montant.dataset.organe = "montant";
  const rang = el("div", { cls: "gear-rangee" }, el("div", { cls: "rangee-majeurs" }, portesCarrees({ courant: "gear", surPorte: (p) => (p === "wares" ? wares() : sac()) }), send)); rang.dataset.rangee = "gear"; rang.dataset.pied = "equipement";
  root.replaceChildren(dalle("corps"), dalle("pied"), el("div", { cls: "gear-pantin", "aria-hidden": "true" }), ...ORGANES.filter((o) => CLEF[o.nom]).map(place), collecteur(),
    b("gear-bouton", "purse", `Purse, ${total()} gp`, () => { G.bourse = true; paintGear(); }), montant, tally, party, destinationDEnvoi({ destinations: DEST, destination: G.dest, surDestination: (v) => { G.dest = v; }, organe: "send-to" }), done, comp, rang, el("button", { cls: "aide", "aria-label": "Guide", on: aide }, "?"), ...(G.bourse ? [bourse()] : []));
}
export function gearScreen(o) { ctx = o; root = el("section", { cls: "gear dalle-intermediaire", "aria-label": "Gear" }); root.dataset.cesure = "true"; paintGear(); return root; }
