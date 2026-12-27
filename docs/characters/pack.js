/* Pack : le sac du builder, douze places par écran, puis le sac commun de la campagne. Glisser range ; le collecteur et Send
   portent l'objet, le donnent au groupe ou le vendent. */
import { el, card, close, btn } from "./ui.js";
import { construireLeSac, poserLesDalles, CASES_DU_SAC, COLS_GRILLE } from "./sac-ecran.js";
import { fait } from "./calcul.js";
import { G, article, commun, lireCommun, reprendre, aUnCommun, atelier, encombrement, capacite, pesee, lb, sePorte, ranger, poserSur, portesDuCorps } from "./coffre.js";
import { ctx, change, carteObjet, carte, met, boire, motBoire, vendre, donner, livrer } from "./objet.js";
import { tally } from "./wares.js";

/** dalle : l'écran du sac qu'on regarde ; col : ce que tient le collecteur, un objet du sac ou la clef d'un objet du groupe */
const P = { dalle: 0, col: null, dest: "gear" };
const siens = () => G.sacs.backpack, duGroupe = (c) => typeof c === "string" && c[0] === "p", objet = (c) => (duGroupe(c) ? commun.items.find((i) => "p" + i.id === c) : siens()[Number(c?.slice(1))]);
/** La clef de ce que tient le collecteur, ou null : l'objet a pu partir, ou changer de rang. */
const tenue = () => { if (!P.col || duGroupe(P.col)) return P.col; const i = siens().indexOf(P.col); return i < 0 ? null : "b" + i; };
const lache = (c) => { if (tenue() === c) P.col = null; };
const pages = () => Math.ceil((siens().length + 1) / CASES_DU_SAC); // toujours une place libre où lâcher un objet
const repeins = () => ctx.repeindre();

async function relire() { if (await lireCommun()) repeins(); else if (commun.dit) card({ title: "Party bag", sub: "No answer", body: [el("p", {}, commun.dit)], acts: [btn("Try again", "ok", () => { close(); relire(); }), btn("Close", "", close)] }); }
async function prend(i, suite) {
  if (await reprendre(i)) { P.col = null; if (suite) return suite(siens().find((o) => o.nom === i.name)); return repeins(); }
  repeins(); card({ title: "Too late", sub: "Party bag", body: [el("p", {}, `${i.name} is no longer in the party bag: someone took it first, or the table is not answering.`)], acts: [btn("OK", "ok", () => { close(); relire(); })] });
}
async function auGroupe(o) { if (!(await donner(o))) return; P.col = null; close(); repeins(); }

function lire(c) {
  const o = objet(c); if (!o) return;
  if (duGroupe(c)) return carte(carteObjet({ nom: o.name, qte: o.qty || 1 }, { sous: `Party bag${o.owner ? `, set aside for ${o.owner}` : ""}${o.note ? `, ${o.note}` : ""}` }), !atelier(o) && btn("Take it", "ok", () => { close(); prend(o); }));
  const b = motBoire(o);
  carte(carteObjet(o, { sous: o.locked ? "Locked in the pack" : undefined }), b ? btn(b, "ok", () => boire(o)) : sePorte(o) ? btn("Wear it", "ok", () => met(o)) : btn(o.qte > 1 ? "Use one" : "Use it", "ok", () => boire(o)),
    !o.locked && aUnCommun() && btn("Give to the party", "", () => auGroupe(o)), !o.locked && btn("Sell…", "", () => vendre(o)));
}
function envoyer() {
  const o = P.col && objet(tenue()); if (!o) return card({ title: "Nothing to send", sub: "The collector is empty", body: [el("p", {}, "Put an item on the Send collector first, then choose where it goes.")], acts: [btn("OK", "ok", close)] });
  if (duGroupe(P.col)) return prend(o, P.dest === "gear" ? (x) => sePorte(x) ? met(x) : repeins() : null);
  if (P.dest === "party") return auGroupe(o);
  if (P.dest === "sell") return vendre(o);
  if (P.dest === "gear" && sePorte(o)) { P.col = null; return met(o); }
  P.col = null; repeins();
}
const rang = (creneau, dalle) => { const [, r, col] = /case-(\d+)-(\d+)/.exec(creneau).map(Number); return dalle * CASES_DU_SAC + (r - 1) * COLS_GRILLE + col - 1; };
const deplacer = (o, k) => { const l = siens(); l.splice(l.indexOf(o), 1); l.splice(Math.min(k, l.length), 0, o); };
/** Lâché sur une place : du sac au groupe ou l'inverse, sinon un autre rang dans le sac. */
function placer(c, creneau) {
  const o = objet(c), groupe = P.dalle >= pages(); lache(c);
  if (duGroupe(c)) return groupe || atelier(o) ? repeins() : prend(o);
  if (groupe) return auGroupe(o);
  deplacer(o, rang(creneau, P.dalle)); repeins();
}

/* ── ce qui vient d'à côté, ou y va ── */
/** Un objet de Gear, ou un achat, lâché sur une place du sac ; dans l'écran du groupe, il est pour le groupe. @returns où il est */
export async function dansLeSac(o, creneau, cible) {
  const dalle = Number(cible.closest("[data-dalle]").dataset.dalle), n = pages(), avant = siens().length, x = ranger(o);
  if (dalle >= n) return (await donner(x, o.qte)) ? "party" : "backpack";
  if (siens().length > avant) deplacer(x, rang(creneau, dalle)); // sinon il a rejoint sa pile
  return "backpack";
}
export const livrerIci = (nom, n, creneau, cible) => (article(nom)?.dedans ? livrer(nom, n, "backpack") : dansLeSac({ nom, qte: n * (article(nom)?.lot || 1), equipped: false, attuned: false, locked: false }, creneau, cible));
/** Un objet du sac lâché sur une case libre de Gear : il y va avec sa pile. */
function porterSur(c, k) {
  const o = objet(c), pose = (x) => { if (x) poserSur(x, k); change(); }; lache(c);
  if (duGroupe(c)) prend(o, pose); else pose(o);
}
const ORDRE = (o) => { const x = fait(o); return x.arme ? 0 : x.armure || x.bouclier ? 1 : motBoire(o) ? 2 : x.magie || article(o.nom)?.m ? 3 : 4; };
const trier = () => { const l = siens().splice(0); l.forEach((o) => ranger(o)); siens().sort((a, b) => ORDRE(a) - ORDRE(b) || a.nom.localeCompare(b.nom)); P.col = null; repeins(); };

/** Ouvrir le sac relit celui du groupe : un autre joueur a pu y passer. */
export const ouvrirPack = () => { P.col = null; if (aUnCommun()) relire(); };
export function ecranPack(porte, { lune, double }) {
  const retenu = tenue(), n = pages(), jeton = (o, i) => ({ index: "b" + i, nom: o.nom, qte: o.qte, locked: o.locked, attuned: o.attuned }), tenu = retenu && objet(retenu), dalles = [];
  for (let k = 0; k < n; k++) dalles.push({ section: k, objets: Array.from({ length: CASES_DU_SAC }, (_, i) => { const o = siens()[k * CASES_DU_SAC + i]; return o ? jeton(o, k * CASES_DU_SAC + i) : null; }) });
  const sections = dalles.map((_, k) => ({ nom: k ? `Backpack ${k + 1}` : "Backpack" }));
  if (aUnCommun()) for (let k = 0; k < Math.max(1, Math.ceil(commun.items.length / CASES_DU_SAC)); k++) {
    dalles.push({ section: n + k, objets: Array.from({ length: CASES_DU_SAC }, (_, i) => { const o = commun.items[k * CASES_DU_SAC + i]; return o ? { index: "p" + o.id, nom: o.name, qte: o.qty || 1, locked: atelier(o) } : null; }) });
    sections.push({ nom: k ? `Party bag ${k + 1}` : "Party bag", party: true });
  }
  P.dalle = Math.min(P.dalle, dalles.length - 1);
  /* l'objet tenu reste dans le collecteur quelle que soit la page ouverte */
  if (tenu) { const t = dalles.flatMap((d) => d.objets).find((o) => o?.index === retenu); for (const d of dalles) if (!d.objets.includes(t)) d.objets.push(t); } else P.col = null;
  const groupe = duGroupe(retenu), dest = [...(groupe ? [{ valeur: "backpack", mot: "Backpack" }] : []), { valeur: "gear", mot: "Wear it" }, ...(groupe ? [] : [{ valeur: "party", mot: "Party bag", actif: aUnCommun() }, { valeur: "sell", mot: "Sell it" }])];
  if (!dest.some((d) => d.valeur === P.dest)) P.dest = dest[0].valeur;
  const porte_ = pesee(portesDuCorps()), poids = encombrement(), max = capacite();
  const { noeud } = construireLeSac({ sections, section: P.dalle, dalle: P.dalle, dalles, retenu: tenu && retenu, compteurs: { tally: G.tally.length }, destinations: dest, destination: P.dest, bourseOuverte: G.bourse === "backpack", lune, recoitVoisin: double, surDepotVoisin: double && porterSur,
    poids: { encombrement: `Encumbrance : ${lb(poids)}${poids > max ? `, over the ${max} you can carry` : ` of ${max}`}`, gear: { poids: `Gear ${lb(porte_)}`, compte: `${portesDuCorps().length} items` }, backpack: { poids: `Backpack ${lb(pesee(siens()))}`, compte: `${siens().reduce((t, o) => t + o.qte, 0)} items` }, autre: aUnCommun() ? { poids: "Party bag", compte: commun.lu ? `${commun.items.length} items` : "opening" } : null },
    surDalle: (k) => { P.dalle = k; }, surJeton: lire, surTrier: trier, surCollecte: (c) => { P.col = duGroupe(c) ? c : objet(c); repeins(); }, surPlacer: placer, surVider: () => { P.col = null; repeins(); }, surDestination: (v) => { P.dest = v; },
    surPorte: (p) => (p === "send" ? envoyer() : p === "purse" ? (G.bourse = "backpack", repeins()) : p === "tally" ? tally() : porte(p)) });
  noeud.querySelector('[data-organe="sections"]').remove(); // ici les sections se comptent toutes seules
  return { noeud, poser: poserLesDalles };
}
