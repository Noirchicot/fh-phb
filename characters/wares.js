/* Wares : la boutique du builder, ouverte depuis la fiche. Toucher un article le lit ; le poser dans le collecteur, puis
   Send, l'achète ; le lâcher sur la page d'à côté aussi. Rien n'est payé avant la question « Buy this item? ».
   Un article marqué d'une recette (une arme ou une armure magique à bâtir, un objet qui existe en plusieurs variantes) ouvre
   l'écran Blueprint du builder : on y choisit ce qu'on fabrique, on voit ce que ça coûte, et Send le paie et le range. */
import { el, card, close, btn, avis } from "./ui.js";
import { F } from "./etat.js";
import { construireLesWares, poserLesRoues, PAR_PAGE } from "./wares-ecran.js";
import { rechercheNeuve } from "./recherche-wares.js";
import { ICI } from "./collecteur-envoi.js";
import { construireX5 } from "./x5-ecran.js";
import { annoncerLEcart } from "./monnaie.js";
import { rendreLePoidsTouchable } from "./poids.js";
import { G, rayons, lireLesLivres, article, encombrement, capacite, lb, direPrix, peut, payer, aUnCommun, ranger, sePorte, porter, deposer, lireCommun, surLui, retirer } from "./coffre.js";
import { pieceDuPlan } from "./soulforge.js";
import { ctx, change, carteObjet, lireObjet, carte, preciser, acheter, livrer, prixNeuf, met, arrive } from "./objet.js";
import { atelier, ouverture, choisir, valeurDe, nomDeLEnvoi, cuivreDe, vivier, pieceDe, noteDeGemme } from "./atelier.js";

/** x5 : le plan ouvert dans l'écran Blueprint, avec ses choix ; null quand la boutique est à l'écran */
const W = { rayon: 0, sous: 0, page: 0, col: null, dest: "backpack", x5: null, cherche: false };
/** les réglages de la recherche : on les retrouve en la rouvrant */
const R_ = rechercheNeuve();
const DEST = () => [{ valeur: "backpack", mot: "Backpack - drop" }, { valeur: "gear", mot: "Wear it now" }, { valeur: "party", mot: "Party - drop", actif: aUnCommun() }, { valeur: "tally", mot: "Tally" }];
const va = (o) => { Object.assign(W, o); ctx.repeindre(); };
/** Dans la liste d'achats : payée d'un coup, quand on a fini de choisir. */
const note = (nom) => { const l = G.tally.find((x) => x.nom === nom); if (l) l.qte++; else G.tally.push({ nom, qte: 1 }); };
const vide = () => { W.col = null; };

/* ── l'écran Blueprint ── */
/** Un plan ne s'achète pas tel quel : il ouvre l'écran où l'on choisit ce qu'on fabrique. Lâché à côté (`lieu`), ses étapes passent d'abord, puis
    Send le livre là. @returns s'il s'est ouvert */
function plan(ref, { dest = W.dest, lieu = null, fini = null } = {}) {
  const o = ouverture(ref); if (!o) return false;
  va({ x5: { ...o, lieu, fini, choix: { ...o.choix, ...(lieu ? { destination: ICI, lieu: lieu.nom } : { destination: dest === "tally" ? "backpack" : dest }) }, alerte: "" } }); return true;
}
/** Soulforged Item aussi est un plan, mais son rite se joue à l'atelier : sa carte se lit, il ne s'achète pas. @returns s'il ne faut pas aller plus loin */
const seLit = (ref, ou) => { if (plan(ref, ou)) return true; if (!article(ref)?.plan) return false; lireObjet({ nom: ref, qte: 1 }, { neuf: true }, carte); return true; };
const FAIT = { Crafting: "crafted", Buying: "bought", Found: "found", essence: "harvested", catalyst: "harvested", soulgem: "infused" };
/** Une soulgem prend d'abord les gemmes et l'Essence qu'il a sur lui ; la bourse n'a payé que le reste. */
function prendre(n, dit) { for (const o of surLui().filter((o) => !o.locked && dit(o)).reverse()) { if (n < 1) return; const k = Math.min(n, o.qte); retirer(o, k); n -= k; } }
const mainsLibres = () => surLui().filter((o) => !o.locked);
/** Send : la bourse paie d'abord, puis l'objet part où on l'envoie. Crafté par lui, il le dit sur sa carte.
    L'écran se referme AVANT d'attendre le sac commun : le serveur peut mettre une seconde à répondre, et un second toucher
    sur Send paierait deux fois. */
let enRoute = false;
async function envoyerDuBlueprint(e) {
  if (enRoute || !W.x5) return;
  const nom = nomDeLEnvoi(e), c = cuivreDe(e.cout), n = e.cote.qte;
  if (c && !peut(c)) return va({ x5: { ...W.x5, alerte: "Not enough coin in the purse." } });
  enRoute = true; if (c) payer(c);
  if (e.piece === "soulgem") { prendre(e.cote.prises, (o) => o.nom === e.gemme.name); prendre(e.cote.essences, (o) => { const p = pieceDe(o.nom); return p?.piece === "essence" && p.creature.nom === e.creature.name; }); }
  const { lieu, fini } = W.x5; W.x5 = null; fini?.(); change();
  const o = { nom, qte: n, equipped: false, attuned: false, locked: false, ...(e.piece ? (e.gemme ? { note: noteDeGemme(e.gemme.name) } : {}) : e.status === "Crafting" ? { note: `Crafted by ${F.nom}` } : {}) };
  let ou = "backpack", range = null;
  try {
    if (e.destination === ICI && lieu && W.poserLa) ou = await W.poserLa(o, lieu);
    else if (e.destination === "party" && aUnCommun() && (await deposer(o))) ou = "party";
    else { range = ranger(o); if (e.destination === "gear" && sePorte(range) && porter(range)) ou = "gear"; }
  } finally { enRoute = false; }
  change(); if (c) annoncerLEcart(-c);
  avis({ ico: "ico-heal", titre: `${nom}${n > 1 ? ` ×${n}` : ""}, ${FAIT[e.piece || e.status] || "made"}`, sous: `Now ${arrive[ou]}${c ? `, ${direPrix(c)} paid` : ""}`, acts: ou === "backpack" && range && sePorte(range) ? [["Wear it", () => met(range)]] : [] });
}
function ecranBlueprint({ lune }) {
  const T = atelier(), f = W.x5;
  const { noeud } = construireX5({ lune, plan: f.plan, bases: T.bases, itemsMagiques: T.items.filter((r) => r.data.subtype), plansFreres: T.plans, valeurDe, soulforge: pieceDuPlan(f.plan.data) ? vivier(mainsLibres()) : undefined, choix: f.choix, alerte: f.alerte || "",
    surChoix: (organe, valeur) => va({ x5: choisir(W.x5, organe, valeur) }), surAnnuler: () => va({ x5: null }),
    bourse: G.or, bourseOuverte: G.bourse === "wares", surBourse: () => { G.bourse = G.bourse === "wares" ? false : "wares"; ctx.repeindre(); },
    surJeton: (a) => lireObjet({ nom: a.nom, qte: 1 }, { neuf: true }, (c) => carte(c)), surInfo: ({ plan, creature, catalyseur }) => carte(carteObjet({ nom: `${plan.name} (${(creature || catalyseur).name})`, qte: 1 }, { neuf: true })), surEnvoyer: envoyerDuBlueprint });
  return { noeud, poser: () => {} };
}

function lire(ref) {
  if (seLit(ref)) return;
  lireObjet({ nom: ref, qte: 1 }, { neuf: true }, (c) => carte(c, btn("Buy…", "ok", () => preciser(ref, (nom) => acheter(nom, W.dest === "tally" ? "backpack" : W.dest))), btn("Add to the tally", "", () => preciser(ref, (nom) => { note(nom); close(); ctx.repeindre(); }))));
}
function envoyer() {
  if (!W.col) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Put an item on “Drop here” first, or open its card to buy it.")], acts: [btn("OK", "ok", close)] });
  if (W.dest === "tally") { note(W.col); return va({ col: null }); }
  acheter(W.col, W.dest, vide);
}
export function tally() {
  const total = G.tally.reduce((t, l) => t + (prixNeuf(l.nom) || 0) * l.qte, 0), sans = G.tally.filter((l) => prixNeuf(l.nom) == null).length;
  const tout = async () => { if (!payer(total)) return; close(); for (const l of G.tally.filter((l) => prixNeuf(l.nom) != null)) await livrer(l.nom, l.qte, "backpack"); G.tally = G.tally.filter((l) => prixNeuf(l.nom) == null); change(); annoncerLEcart(-total); };
  card({ title: "Tally", sub: G.tally.length ? `${direPrix(total)} in all` : "Your shopping list is empty", body: [...G.tally.map((l) => el("div", { cls: "ln qt" }, el("span", {}, l.nom, el("small", {}, prixNeuf(l.nom) == null ? " no known price" : ` ${direPrix(prixNeuf(l.nom))}`)), el("button", { cls: "tch", "aria-label": `One less ${l.nom}`, on: () => { if (--l.qte < 1) G.tally.splice(G.tally.indexOf(l), 1); ctx.repeindre(); tally(); } }, "−"), el("b", {}, String(l.qte)), el("button", { cls: "tch", "aria-label": `One more ${l.nom}`, on: () => { l.qte++; tally(); } }, "+"))),
    !G.tally.length && el("p", {}, "Choose Tally as the destination and press Send: items wait here, then you pay for everything at once."), G.tally.length > 0 && !peut(total) && el("p", {}, "Not enough coin in the purse."), sans > 0 && el("p", {}, "Items without a known price stay on the list: agree on them with the DM.")].filter(Boolean),
    acts: [G.tally.length > 0 && btn("Buy it all", "ok", tout, !total || !peut(total)), G.tally.length > 0 && btn("Clear the list", "", () => { G.tally = []; ctx.repeindre(); tally(); })].filter(Boolean) });
}

/** Le catalogue, article par article, avec sa place en rayon. Un résultat touché mène à l'article : les roues et la page se rangent sur lui, sa carte s'ouvre. */
const laRecherche = (R) => ({ rayons: R.map((r) => r.nom), etat: R_, surFermer: () => va({ cherche: false }),
  objets: R.flatMap((r, i) => r.sous.flatMap((s, j) => s.objets.map((nom, k) => { const p = prixNeuf(nom), a = article(nom); return { ref: nom, nom, rayon: r.nom, etagere: s.nom, prix: p, prixTexte: p == null ? (a?.v || a?.plus ? "Varies" : "") : direPrix(p), payable: p != null && peut(p), plan: Boolean(ouverture(nom)), place: [i, j, k] }; }))),
  surChoix: (o) => { const [rayon, sous, k] = o.place; va({ cherche: false, rayon, sous, page: Math.floor(k / PAR_PAGE), la: null }); lire(o.ref); } });

/** Ouvrir la boutique relit le sac commun, sans rien demander : sa part compte dans Encumbrance. */
export const ouvrirWares = async () => { const avant = encombrement(), [lu, neuf] = await Promise.all([lireCommun(), lireLesLivres()]); if (neuf || (lu && encombrement() !== avant)) ctx.repeindre(); };
export function ecranWares(porte, { lune, luneRonde, ici: aCote }) {
  if (aCote) W.poserLa = aCote.poserLa;
  if (W.x5) return ecranBlueprint({ lune: luneRonde });
  const R = rayons(), ici = () => `${R[W.rayon]?.nom}|${R[W.rayon]?.sous[W.sous]?.nom}`;
  /* un livre qui arrive, d'autres règles : on reste sur le même rayon par son nom, sinon on revient au premier */
  if (W.la && W.la !== ici()) { const [r, s] = W.la.split("|"), i = R.findIndex((x) => x.nom === r), j = R[i]?.sous.findIndex((x) => x.nom === s) ?? -1; Object.assign(W, j < 0 ? { rayon: 0, sous: 0, page: 0 } : { rayon: i, sous: j }); }
  W.la = ici(); if (W.page * PAR_PAGE >= R[W.rayon].sous[W.sous].objets.length) W.page = 0;
  const r = R[W.rayon], poids = encombrement(), max = capacite();
  const { noeud } = construireLesWares({ categories: R, categorie: W.rayon, sousCategories: r.sous, sousCategorie: W.sous, page: W.page,
    plaques: r.sous.map((s, k) => { const d = k === W.sous ? W.page * PAR_PAGE : 0; return { nom: s.nom, compte: s.objets.length, pages: Math.ceil(s.objets.length / PAR_PAGE), objets: s.objets.slice(d, d + PAR_PAGE).map((n) => ({ ref: n, nom: n, recette: Boolean(ouverture(n) || article(n)?.dedans) })) }; }),
    compteTally: G.tally.reduce((t, l) => t + l.qte, 0), sections: DEST(), destination: W.dest, retenu: W.col && { nom: W.col }, bourseOuverte: G.bourse === "wares", lune, encombrement: `Encumbrance : ${lb(poids)}${poids > max ? ", too heavy" : ` of ${max}`}`,
    surCategorie: (i) => va({ rayon: i, sous: 0, page: 0, la: null }), surSousCategorie: (i) => va({ sous: i, page: 0, la: null }), surPage: (s) => { const n = Math.ceil(r.sous[W.sous].objets.length / PAR_PAGE); va({ page: (W.page + s + n) % n }); },
    surJeton: lire, surDepot: (ref) => seLit(ref) || preciser(ref, (nom) => { close(); va({ col: nom }); }), surRetenu: () => lire(W.col), surVider: () => va({ col: null }),
    surDepotVoisin: aCote && ((ref, cible) => { const lieu = aCote.lieuDe(cible); seLit(ref, { lieu }) || preciser(ref, (nom) => aCote.acheterIci(nom, lieu)); }), surRetenuVoisin: aCote && ((cible) => aCote.acheterIci(W.col, aCote.lieuDe(cible), vide)),
    surDepotPorte: (ref, p) => seLit(ref, { dest: p }) || preciser(ref, (nom) => acheter(nom, p)), surRecherche: () => va({ cherche: true }), recherche: W.cherche ? laRecherche(R) : null, accepteVoisin: () => true, surDestination: (v) => { W.dest = v; },
    surPorte: (p) => (p === "send" ? envoyer() : porte(p)), surBouton: (b) => { if (b === "purse") { G.bourse = "wares"; ctx.repeindre(); } else tally(); } });
  rendreLePoidsTouchable(noeud.querySelector('[data-organe="encombrement"]'));
  return { noeud, poser: poserLesRoues };
}
