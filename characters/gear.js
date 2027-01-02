/* L'équipement : trois écrans du builder à ses cotes (375 × 500 blg), Gear ici, Pack et Wares à côté. La table des cotes, le
   jeton, les portes carrées et le collecteur sont ses modules, copiés sans retouche ; l'habit est dans builder-gear.css. */
import { ORGANES } from "./gear-disposition.js";
import { corpsDuJeton, motDuJeton } from "./jeton-objet.js";
import { portesCarrees, carreAMenu } from "./porte-carree.js";
import { destinationDEnvoi } from "./collecteur-envoi.js";
import { ajusterLesNoms } from "./nom-entier.js";
import { nomDePlace } from "./collecteur-envoi.js";
import { armerJeton, armerImmobile, fantome, montantDeLaBourse, MAINTIEN_EQUIPEMENT_MS } from "./appuis.js";
import { el, open, card, close, btn, avis } from "./ui.js";
import { F, S, habille } from "./etat.js";
import { fait, ailleurs } from "./calcul.js";
import { G, total, ranger, rendre, article, sePorte, porter, boutique, lireLesLivres, avecTexte, aUnCommun, porteur, confier } from "./coffre.js";
import { ctx, carteObjet, carte, boire, motBoire, donnerNeuf, acheter, livrer, objetNeuf, detruire } from "./objet.js";
import { popupBourse } from "./bourse.js";
import { ecranWares, ouvrirWares, tally } from "./wares.js";
import { ecranPack, ouvrirPack, dansLeSac, lieuDuSac } from "./pack.js";

const CLEF = { "BODY FORGING": "forge1", "BODY FORGING opt": "forge2", "HEAD/NECK 1": "tete1", "HEAD/NECK 2": "tete2", "TORSO/BACK 1": "torse1", "TORSO/BACK 2": "torse2", "TORSO/BACK 3": "torse3",
  "ARM/HAND 1": "fourreau1", "ARM/HAND 2": "fourreau2", BELT: "ceinture", "POCKET/WEAPON 1": "fourreau3", "POCKET/WEAPON 2": "fourreau4", "FOOT/LEG 1": "pied1", "FOOT/LEG 2": "pied2",
  "EXTRA STORAGE 1": "poche1", "EXTRA STORAGE 3": "poche2", "EXTRA STORAGE 2": "poche3", "EXTRA STORAGE 4": "poche4", "GROUND 1": "sol1", "GROUND 2": "sol2" };
/* les sidekicks du personnage (notes.js), que la fiche prête : chacun a son Gear et son Pack, et on se passe les objets par « Send » */
const sidekicks = () => ctx.sidekicks?.() || [], prenom = () => F.nom.split(/\s+/)[0] || "your character", VERS = "to:";
const DEST = () => { const p = porteur(); return [{ valeur: "backpack", mot: "Backpack - drop", actif: true }, { valeur: "party", mot: "Party - drop", actif: aUnCommun() },
  ...(p ? [{ valeur: VERS, mot: prenom(), actif: true }] : []), ...sidekicks().filter((s) => s.id !== p?.id).map((s) => ({ valeur: VERS + s.id, mot: s.nom, actif: true }))]; };
const mot = (n) => n.replace(/\s+opt$/, "").replace(/\s+\d+$/, ""), num = (n) => (/\s+(\d+)$/.exec(n) || [])[1];

let pret = false;
const at = (k) => (k === "collecteur" ? G.col : G.boites[k]);
function put(k, v) { if (k === "collecteur") G.col = v; else if (v) G.boites[k] = v; else delete G.boites[k]; }
/** Le corps a changé : la classe d'armure, les attaques et les sauvegardes se relisent. */
const bouge = () => { ctx.chiffres(); paintGear(); };
function move(from, to) {
  if (from === to) return;
  const a = at(from), b = at(to);
  if (from === "collecteur" && b) { rendre(); return bouge(); } // sur une case prise : il retourne d'où il vient
  put(to, a); put(from, b || null); if (to === "collecteur") G.colDe = from; else if (from === "collecteur") G.colDe = null;
  bouge();
}
const harmonises = () => Object.values(G.boites).filter((o) => o?.attuned).length;
/* trois objets harmonisés, et un de plus pour un Artificer aux niveaux 10, 14 et 18 */
const permis = () => { const n = porteur() ? 0 : Number(/Artificer (\d+)/.exec(F.cls)?.[1] || 0); return 3 + (n >= 10) + (n >= 14) + (n >= 18); }, EN_LETTRES = { 3: "three", 4: "four", 5: "five", 6: "six" };

const fiche = (k) => avecTexte(at(k).nom, () => laFiche(k));
function laFiche(k) {
  const o = at(k); if (!o) return; const c = carteObjet(o), change = (m) => { o[m] = !o[m]; bouge(); fiche(k); };
  const flip = (m) => el("button", { cls: "tg", "aria-pressed": String(Boolean(o[m])), on: () => (m === "attuned" && !o.attuned && harmonises() >= permis() ? card({ title: `${EN_LETTRES[permis()][0].toUpperCase() + EN_LETTRES[permis()].slice(1)} at most`, sub: "Attunement", body: [el("p", {}, `You are already attuned to ${EN_LETTRES[permis()]} magic items. End one of them first; a new bond takes a Short Rest.`)], acts: [btn("OK", "ok", () => fiche(k))] }) : change(m)) }, { equipped: "Equipped", attuned: "Attuned", locked: "Locked" }[m]);
  const b = motBoire(o), dort = !o.attuned && (fait(o).at || ailleurs({ ...o, attuned: true })?.at);
  carte({ ...c, avant: [dort && el("p", {}, el("b", {}, "Asleep."), " This item gives nothing until you attune to it, over a Short Rest."), ...c.avant].filter(Boolean), pied: [...c.pied, el("div", { cls: "tgs" }, ["equipped", "attuned", "locked"].map(flip))] },
    b && btn(b, "ok", () => { if (o.qte > 1) o.qte--; else put(k, null); boire({ ...o, qte: 2 }, bouge); }), !o.locked && btn("Take it off", "", () => { put(k, null); ranger(o); close(); bouge(); }), !o.locked && btn("Destroy…", "", () => detruire(o, (n) => { if (o.qte > n) o.qte -= n; else put(k, null); bouge(); })));
}
function recap() {
  const l = ORGANES.filter((o) => o.sorte === "jeton" && G.boites[CLEF[o.nom]]);
  open(el("h3", {}, "Gear"), el("div", { cls: "st" }, `${porteur() ? porteur().nom : `Armor Class ${F.ac}`}, ${total()} gp in the purse`), el("hr"), el("div", { cls: "long" }, l.map((o) => el("div", { cls: "ln" }, el("span", {}, o.nom), el("b", {}, G.boites[CLEF[o.nom]].nom))), el("div", { cls: "ln" }, el("span", {}, "BACKPACK"), el("b", {}, G.sacs.backpack.map((o) => o.nom + (o.qte > 1 ? ` ×${o.qte}` : "")).join(", ") || "Empty")), !porteur() && F.gear?.note && el("p", {}, F.gear.note)),
    el("div", { cls: "row" }, btn("OK", "ok", close)));
}
const boutonAide = (page) => el("button", { cls: "aide", "aria-label": "Guide", on: () => aide(page) }, "?");
function aide(page = "gear") {
  card({ title: PAGES[page], sub: "How it works", body: [
    page === "wares" && el("p", {}, el("b", {}, "The shop."), " The two wheels choose a shelf: click an arrow or a neighbouring tile, roll the mouse wheel on an arrow, or slide a finger. To buy, put an item on “Drop here”, choose where it goes and press Send: nothing is paid before you confirm. Or drag it straight to Gear or Pack. Each time, you say whether it was bought, crafted or found, and each answer shows its price. A blueprint goes through its crafting steps first. On the first category, the magnifying glass finds an item by name."),
    page === "backpack" && el("p", {}, el("b", {}, "The pack."), " The wheel at the top goes from one bag to the next. Sort tidies the bag you are looking at."),
    page === "backpack" && el("p", {}, el("b", {}, "Bags."), " “edit sections” adds, renames, moves and deletes your bags. Backpack - drop receives all you send to the pack, and Party - drop all you send to the group; these two keep their name and always stay. Each bag holds twelve items: when a drop is full, the next item goes to another bag of the same kind, or to a new one. A Backpack Storage is carried: it counts in Encumbrance. An External Storage is kept away, on a horse or in a chest: it never weighs on you. A Party Storage belongs to the whole group, and so do its name and what is in it. Its name, its weight and who carries it are written above its items; for an External or a Party Storage, tap “Carried by” to choose. Only an empty bag can be deleted. To move an item into one, put it on “Drop here”, turn the wheel, then pick it up again and place it."),
    page !== "gear" && el("p", {}, el("b", {}, "Encumbrance."), " Tap it for the detail, and to choose who carries the party storage: the whole group, or one of you."),
    el("p", {}, el("b", {}, "Mouse."), " Click an item to pick it up: the free places turn blue, click one to put it there. Right-click opens its card."),
    el("p", {}, el("b", {}, "Finger."), " Hold an item to pick it up, then tap a blue place. A tap opens its card."),
    el("p", {}, "Dragging works too, and on another item the two trade places. To change your mind, click the item again or anywhere else."),
    el("p", {}, "What you wear counts at once: Armor Class, attacks and saves follow. An item on the ground, not equipped, or waiting for attunement counts for nothing."),
    el("p", {}, "To send something away, put it on “Drop here”, choose a destination and press Send. Dropped outside, it goes back to its place."),
    grand && el("p", {}, "The Double button opens Pack or Wares beside Gear: drag from one to the other.")].filter(Boolean), acts: [btn("OK", "ok", close)] });
}

/** Le geste du builder : clic droit ou toucher pour voir, clic ou appui long pour prendre, puis on pose. Seules les cases libres
    s'allument ; lâché sur un autre objet, les deux échangent leurs places. */
function armer(n, k) {
  const onVoir = () => fiche(k);
  if (at(k).locked) return armerImmobile(n, { onVoir });
  armerJeton(n, { grammaire: true, maintien: MAINTIEN_EQUIPEMENT_MS, cle: `gear:${k}`, onVoir, accepte: (c) => !c.dataset.occupe,
    onLever: (x, y) => fantome.lever(n, x, y), onBouger: (x, y) => fantome.suivre(x, y), onPoser: () => fantome.ranger(),
    onDepot: (c) => move(k, c), onDepotVoisin: (c, cible) => versLeSac(k, c, cible), onHorsCible: k === "collecteur" ? () => { rendre(); bouge(); } : undefined });
}
function place(o) {
  const k = CLEF[o.nom], p = G.boites[k], e = el("div", { cls: "gear-emplacement" }), n = num(o.nom), nom = mot(o.nom) + (n ? " " + n : "");
  e.dataset.organe = k; if (k === "forge2") e.dataset.optionnelle = "oui";
  if (!k.startsWith("forge") && !p?.locked) { e.dataset.creneau = k; e.dataset.vise = "false"; if (!p && voisine()) e.dataset.recoitVoisin = "true"; }
  if (p) { e.dataset.occupe = "oui"; if (p.locked) e.dataset.verrouille = "oui"; e.append(...corpsDuJeton(p)); e.setAttribute("aria-label", `${nom}: ${motDuJeton(p)}`); armer(e, k); return e; }
  const s = el("span", { cls: "gear-nom" }); mot(o.nom).split("/").forEach((x, i) => { if (i) s.append("/", document.createElement("wbr")); s.append(x); });
  if (n) s.append(" ", el("span", { cls: "gear-numero" }, n));
  e.append(s); e.setAttribute("aria-label", nom + ", empty"); return e;
}
/** Un seul objet à la fois : plein, il n'est plus une destination. */
function collecteur() {
  const c = el("div", { cls: "gear-collecteur" }); c.dataset.organe = "collecteur"; c.dataset.compte = G.col ? "1" : "0";
  if (G.col) { c.dataset.occupe = "oui"; c.append(el("span", { cls: "jeton-nom" }, G.col.nom)); c.setAttribute("aria-label", "Send collector: " + G.col.nom); armer(c, "collecteur"); return c; }
  c.dataset.creneau = "collecteur"; c.dataset.vise = "false"; if (voisine()) c.dataset.recoitVoisin = "true";
  c.append(el("span", { cls: "gear-nom" }, "Drop here")); c.setAttribute("aria-label", "Send collector, empty"); return c;
}
async function envoyer() {
  if (!G.col) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Put an item on “Drop here” first.")], acts: [btn("OK", "ok", close)] });
  const o = G.col, vers = String(G.dest).startsWith(VERS) ? G.dest.slice(VERS.length) || null : undefined; G.col = G.colDe = null;
  if (G.dest === "party") await donnerNeuf(o);
  else if (vers !== undefined && confier(o, vers, sidekicks())) avis({ ico: "ico-manage", titre: `${o.nom}, handed over`, sous: `Now in the pack of ${vers ? sidekicks().find((s) => s.id === vers).nom : prenom()}` });
  else ranger(o);
  bouge();
}
/** La porte « Companions » : à qui est le Gear qu'on regarde, et les autres. */
function compagnons() {
  const p = porteur(), l = sidekicks().filter((s) => s.id !== p?.id);
  card({ title: "Companions", sub: p ? `This is the gear of ${p.nom}` : "This is your own gear",
    body: [el("p", {}, p || l.length ? "Each sidekick has a Gear and a Pack of its own; what it wears changes nothing on your sheet. To hand over an item, put it on “Drop here”, choose who gets it under “destination”, then Send." : "No sidekick yet. Add one in Notes, under Sidekicks: it gets a Gear and a Pack of its own.")],
    acts: [p && btn(`Back to ${prenom()}`, "ok", () => { close(); ctx.chezQui(null); }), ...l.map((s) => btn(s.nom, p ? "" : "ok", () => { close(); ctx.chezQui(s.id); }))] });
}

/* ── deux pages côte à côte ──
   À droite, la page que les portes pilotent. Sur un grand écran, le carré « Double » en ouvre une autre à gauche (S.sat), qui a ses propres
   portes ; un objet glissé de l'une à l'autre y va. */
const PAGES = { gear: "Gear", backpack: "Backpack", wares: "Wares" }, demis = { droite: null, gauche: null };
let vue = "gear", grand = false, surVoisine = null, ouvertes = [];
/** La page de gauche, ou null. Deux fois la même ne servirait à rien : Gear prend alors sa place, ou le sac à côté de Gear. */
const voisine = () => (!grand || !S.sat ? null : S.sat !== vue ? S.sat : vue === "gear" ? "backpack" : "gear");
function va(cote, p) { if (cote === "gauche") S.sat = p; else vue = p; G.bourse = false; paintGear(); }
/* un carré à côté des portes ; l'écran Blueprint, qui n'a pas de portes, garde la lune ronde, comme dans le builder */
function lune(cote, ronde = false) {
  if (!grand || cote === "gauche") return null;
  const v = voisine(), s = el("select", { cls: ronde ? "lune-ecrans" : "porte-double-choix", "aria-label": "Second screen" }, el("option", { value: "", disabled: true, hidden: true, selected: true }), Object.keys(PAGES).filter((p) => p !== vue && p !== v).map((p) => el("option", { value: p }, PAGES[p])), v && el("option", { value: "close" }, "Close side screen"));
  s.value = ""; if (ronde) { s.dataset.organe = "lune"; if (v) s.dataset.actif = "true"; }
  s.addEventListener("change", () => { const p = s.value; s.blur(); if (p) surVoisine(p === "close" ? null : p); }); return ronde ? s : carreAMenu({ id: "double", mot: "Double" }, s, { actif: Boolean(v) });
}
/** Un objet de Gear lâché dans Pack, à côté. */
async function versLeSac(k, creneau, cible) { const o = at(k); put(k, null); if (k === "collecteur") G.colDe = null; const fini = dansLeSac(o, creneau, Number(cible.closest("[data-dalle]").dataset.dalle)); bouge(); await fini; ctx.repeindre(); }
/** Où un article de Wares a été lâché, à côté : une case, le collecteur, ou la page elle-même quand le doigt n'a visé aucune case libre.
    Des mots, pas un nœud : l'écran Blueprint s'ouvre entre le geste et la livraison, et tout est redessiné. */
function lieuDe(cible) {
  const creneau = cible.dataset.creneau || "";
  if (cible.querySelector(".sac") || cible.closest(".sac")) return { page: "backpack", creneau, ...lieuDuSac(cible.closest("[data-dalle]")) };
  return { page: "gear", creneau, nom: !creneau ? "Gear" : creneau === "collecteur" ? "Backpack - drop" : nomDePlace(Object.keys(CLEF).find((n) => CLEF[n] === creneau)) };
}
/** Pose ce qu'on a là où on l'a lâché, ou au plus près : une case prise entre-temps l'envoie au sac. @returns où il est */
function poserLa(o, { page, creneau, dalle }) {
  if (page === "backpack") return dansLeSac(o, creneau, dalle);
  if (creneau && creneau !== "collecteur" && !G.boites[creneau]) { G.boites[creneau] = { ...o, equipped: true }; return /^sol/.test(creneau) ? "sol" : "gear"; }
  const x = ranger(o); return !creneau && sePorte(x) && porter(x) ? "gear" : "backpack";
}
/** Un article de Wares lâché à côté : comment il l'a eu, à quel prix, puis il est là où on l'a posé. Un pack s'ouvre toujours dans le sac. */
const acheterIci = (nom, lieu, fini) => acheter(nom, (x, n, note) => (article(x)?.dedans ? livrer(x, n, "backpack") : poserLa(objetNeuf(x, n, note), lieu)), fini, article(nom)?.dedans ? "Backpack - drop" : lieu.nom);

/** Redessine les pages ouvertes. */
export function paintGear() {
  if (!demis.droite) return;
  const avant = ouvertes; ouvertes = [vue, voisine()]; if (ouvertes.includes("backpack") && !avant.includes("backpack")) ouvrirPack(); else if (ouvertes.includes("wares") && !avant.includes("wares")) ouvrirWares();
  dessine("droite", vue); dessine("gauche", voisine());
}
/* La boutique se charge la première fois qu'on ouvre l'équipement ; Gear n'attend pas après elle. */
function dessine(cote, page) {
  const root = demis[cote], double = Boolean(voisine()); if (!page) return root.replaceChildren();
  root.dataset.vue = page; root.setAttribute("aria-label", PAGES[page]); if (double) root.dataset.demiEcran = cote; else delete root.dataset.demiEcran;
  root.dataset.recoitPage = String(double && page !== "wares"); // un article de Wares y va où qu'il tombe (pageVoisineSous, glisser.js)
  if (page === "gear") return corps(root, cote);
  if (!pret) return root.replaceChildren(el("p", { cls: "attend", role: "status" }, "Opening the shop…"));
  const { noeud, poser } = (page === "wares" ? ecranWares : ecranPack)((p) => va(cote, p), { lune: lune(cote), luneRonde: lune(cote, true), ici: double ? { lieuDe, acheterIci, poserLa } : null, double }); root.replaceChildren(noeud, boutonAide(page)); poser(); ajusterLesNoms(root);
}
function corps(root, cote) {
  const b = (cls, organe, label, on, ...k) => { const x = el("button", { cls, "aria-label": label, on }, ...k); x.dataset.organe = organe; return x; };
  const dalle = (n) => { const d = el("div", { cls: "gear-dalle", "aria-hidden": "true" }); d.dataset.dalle = n; return d; };
  const done = b("gear-porte", "done", "Done, read the summary", recap, "Done"); done.dataset.porte = "done";
  const chezQui = porteur(), comp = b("gear-porte", "companions", chezQui ? `Companions: this is the gear of ${chezQui.nom}` : "Companions: the gear of your sidekicks", compagnons, "Companions"); comp.dataset.porte = "companions"; if (chezQui) comp.dataset.actif = "true";
  const liste = b("gear-bouton", "tally", "Tally", tally), party = b("gear-bouton", "party-tally", "Party Tally, not here yet"); party.disabled = true; party.dataset.compte = 0; liste.dataset.compte = G.tally.length; // vides, ils ne se montrent pas (la feuille)
  const send = b("gear-porte", "send", "Send, clears the collector", envoyer, "Send"); send.dataset.porte = "send";
  /* le carré du double écran, quand il y en a un : la feuille centre alors les quatre */
  const double = lune(cote); if (double) root.dataset.lune = "oui"; else delete root.dataset.lune;
  const carres = portesCarrees({ courant: "gear", surPorte: (p) => va(cote, p), avant: double }); carres.dataset.organe = "portes";
  root.replaceChildren(...[dalle("corps"), dalle("pied"), el("div", { cls: "gear-pantin", "aria-hidden": "true" }), ...ORGANES.filter((o) => CLEF[o.nom]).map(place), collecteur(),
    b("gear-bouton", "purse", `Purse, ${total()} gp`, () => { G.bourse = "gear"; paintGear(); }), montantDeLaBourse(), destinationDEnvoi({ destinations: DEST(), destination: G.dest, surDestination: (v) => { G.dest = v; }, organe: "send-to" }), send, party, carres, liste, comp, done, boutonAide("gear"), G.bourse === "gear" && popupBourse(G)].filter(Boolean));
  ajusterLesNoms(root);
}
/** Les deux moitiés, vides : la page les pose, puis `paintGear` les remplit (un sac ouvert à sa troisième page a besoin d'être là).
    @param {{grand:boolean, surVoisine:(page:string|null) => void}} o ce que la fiche prête ; `grand` : la fenêtre a la place de deux écrans */
export function gearScreen(o) {
  ({ grand, surVoisine } = o); Object.assign(ctx, o, { repeindre: paintGear, chiffres: () => { habille(G.boites); o.chiffres(); } });
  for (const cote of ["droite", "gauche"]) { demis[cote] = el("section", { cls: "gear dalle-intermediaire" }); demis[cote].dataset.cesure = "true"; }
  if (!pret) boutique().then(() => { pret = true; paintGear(); lireLesLivres().then((neuf) => neuf && ctx.repeindre()); }, () => { for (const r of Object.values(demis)) if (r.dataset.vue && r.dataset.vue !== "gear") r.replaceChildren(el("p", { cls: "attend", role: "status" }, "The shop did not load. Check the connection, then open this screen again.")); });
  return demis;
}
