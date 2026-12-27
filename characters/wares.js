/* Wares : la boutique du builder, ouverte depuis la fiche. Toucher un article le lit ; le poser dans le collecteur, puis
   Send, l'achète ; le lâcher sur la page d'à côté aussi. Rien n'est payé avant la question « Buy this item? ». */
import { el, card, close, btn } from "./ui.js";
import { construireLesWares, poserLesRoues, PAR_PAGE } from "./wares-ecran.js";
import { annoncerLEcart } from "./monnaie.js";
import { G, rayons, encombrement, capacite, lb, direPrix, peut, payer, aUnCommun } from "./coffre.js";
import { ctx, change, carteObjet, carte, preciser, acheter, livrer, prixNeuf } from "./objet.js";

const W = { rayon: 0, sous: 0, page: 0, col: null, dest: "backpack" };
const DEST = () => [{ valeur: "backpack", mot: "Backpack" }, { valeur: "gear", mot: "Wear it now" }, { valeur: "party", mot: "Party bag", actif: aUnCommun() }, { valeur: "tally", mot: "Tally" }];
const va = (o) => { Object.assign(W, o); ctx.repeindre(); };
/** Dans la liste d'achats : payée d'un coup, quand on a fini de choisir. */
const note = (nom) => { const l = G.tally.find((x) => x.nom === nom); if (l) l.qte++; else G.tally.push({ nom, qte: 1 }); };
const vide = () => { W.col = null; };

function lire(ref) {
  carte(carteObjet({ nom: ref, qte: 1 }, { neuf: true }), btn("Buy…", "ok", () => preciser(ref, (nom) => acheter(nom, W.dest === "tally" ? "backpack" : W.dest))), btn("Add to the tally", "", () => preciser(ref, (nom) => { note(nom); close(); ctx.repeindre(); })));
}
function envoyer() {
  if (!W.col) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Put an item on the Send collector first, or open its card to buy it.")], acts: [btn("OK", "ok", close)] });
  if (W.dest === "tally") { note(W.col); return va({ col: null }); }
  acheter(W.col, W.dest, vide);
}
export function tally() {
  const total = G.tally.reduce((t, l) => t + (prixNeuf(l.nom) || 0) * l.qte, 0), sans = G.tally.filter((l) => prixNeuf(l.nom) == null).length;
  const tout = async () => { if (!payer(total)) return; close(); for (const l of G.tally.filter((l) => prixNeuf(l.nom) != null)) await livrer(l.nom, l.qte, "backpack"); G.tally = G.tally.filter((l) => prixNeuf(l.nom) == null); change(); annoncerLEcart(-total); };
  card({ title: "Tally", sub: G.tally.length ? `${direPrix(total)} in all` : "Your shopping list is empty", body: [...G.tally.map((l) => el("div", { cls: "ln qt" }, el("span", {}, l.nom, el("small", {}, prixNeuf(l.nom) == null ? " no known price" : ` ${direPrix(prixNeuf(l.nom))}`)), el("button", { cls: "tch", "aria-label": `One less ${l.nom}`, on: () => { if (--l.qte < 1) G.tally.splice(G.tally.indexOf(l), 1); ctx.repeindre(); tally(); } }, "−"), el("b", {}, String(l.qte)), el("button", { cls: "tch", "aria-label": `One more ${l.nom}`, on: () => { l.qte++; tally(); } }, "+"))),
    !G.tally.length && el("p", {}, "Choose Tally as the destination and press Send: items wait here, then you pay for everything at once."), G.tally.length > 0 && !peut(total) && el("p", {}, "Not enough coin in the purse."), sans > 0 && el("p", {}, "Items without a known price stay on the list: agree on them with the DM.")].filter(Boolean),
    acts: [G.tally.length > 0 && btn("Buy it all", "ok", tout, !total || !peut(total)), G.tally.length > 0 && btn("Clear the list", "", () => { G.tally = []; ctx.repeindre(); tally(); }), btn("Close", "", close)].filter(Boolean) });
}

export function ecranWares(porte, { lune, acheterIci }) {
  const R = rayons(), r = R[W.rayon], poids = encombrement(), max = capacite();
  const { noeud } = construireLesWares({ categories: R, categorie: W.rayon, sousCategories: r.sous, sousCategorie: W.sous, page: W.page,
    plaques: r.sous.map((s, k) => { const d = k === W.sous ? W.page * PAR_PAGE : 0; return { nom: s.nom, compte: s.objets.length, pages: Math.ceil(s.objets.length / PAR_PAGE), objets: s.objets.slice(d, d + PAR_PAGE).map((n) => ({ ref: n, nom: n })) }; }),
    compteTally: G.tally.reduce((t, l) => t + l.qte, 0), sections: DEST(), destination: W.dest, retenu: W.col && { nom: W.col }, bourseOuverte: G.bourse === "wares", lune, encombrement: `Encumbrance : ${lb(poids)}${poids > max ? ", too heavy" : ` of ${max}`}`,
    surCategorie: (i) => va({ rayon: i, sous: 0, page: 0 }), surSousCategorie: (i) => va({ sous: i, page: 0 }), surPage: (s) => { const n = Math.ceil(r.sous[W.sous].objets.length / PAR_PAGE); va({ page: (W.page + s + n) % n }); },
    surJeton: lire, surDepot: (ref) => preciser(ref, (nom) => { close(); va({ col: nom }); }), surRetenu: () => lire(W.col), surVider: () => va({ col: null }),
    surDepotVoisin: acheterIci && ((ref, cible) => preciser(ref, (nom) => acheterIci(nom, cible))), surRetenuVoisin: acheterIci && ((cible) => acheterIci(W.col, cible, vide)), accepteVoisin: () => true, surDestination: (v) => { W.dest = v; },
    surPorte: (p) => (p === "send" ? envoyer() : porte(p)), surBouton: (b) => { if (b === "purse") { G.bourse = "wares"; ctx.repeindre(); } else tally(); } });
  return { noeud, poser: poserLesRoues };
}
