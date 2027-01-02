/* Repris de fhpc/ui/builder/x5-soulforge.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import * as D from "./x5-disposition.js";
import { PLAFOND_QTE } from "./craft.js";
import { formatCout } from "./appuis.js";
import { DESTINATIONS } from "./appuis.js";
import { lieuxDEnvoi } from "./collecteur-envoi.js";
import { pieceDuPlan, nomDUnePiece, motDuPP, lireLeCR, famillesDuCatalyseur } from "./soulforge.js";
import { creaturesDuSoulforge, catalyseursDuSoulforge, gemmesDuSoulforge, offreDuFormulaire, gemmeChoisie,
  coteDUneSoulgem, TOUT, LES_SIENNES } from "./craft-soulforge.js";
import { grilleDeJetons, rangeeDesPages, collecteur, pageCourante, borne } from "./x5-grille.js";
export const CRENEAU_PIECE = "x5:piece";
const px = (v) => `${Math.round(v * 100) / 100}px`;
function elx(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
export function estFicheSoulforge(o) {
  return Boolean(o && o.plan && pieceDuPlan(o.plan.data));
}
export function feuilleDuSoulforge(famille) {
  const g = D.GRILLES_SOULFORGE[famille];
  const c = D.GRILLE_SORTS;
  return `.x5 [data-organe="GRILLE"]{display:grid;grid-template-columns:repeat(${g.colonnes},${px(c.l)});`
    + `grid-auto-rows:${px(c.h)};gap:${px(c.ecart)};align-content:start}`
    + `.x5 .wares-case{grid-template-columns:minmax(0,1fr)}`
    + `.x5-sort.glisse-fantome,.x5-jeton.glisse-fantome{inline-size:${px(c.l)};block-size:${px(c.h)}}`;
}
const MOTS = {
  essence: { vide: "Essence collector — empty, drag a creature here", choisir: "Choose the creature you harvested.",
    manque: "choose a creature first" },
  catalyst: { vide: "Catalyst collector — empty, drag a part here", choisir: "Choose the part you harvested.",
    manque: "choose a part first" },
  soulgem: { vide: "Soulgem collector — empty, drag a creature here", choisir: "Choose the creature whose Essence fills the gem.",
    manque: "choose a creature first" },
};
export function construireX5Soulforge(o, pieces) {
  const { menu, laBourse, lePied, feuilleDesCotesX5 } = pieces;
  const { plan, soulforge = {}, choix = {}, surChoix = null, surAnnuler = null, surEnvoyer = null,
    surJeton = null, surInfo = null, alerte = "", bourse = null, bourseOuverte = false, surBourse = null,
    surFermerBourse = null, surMonnaie = null, surDepotVoisin = null } = o;
  const piece = pieceDuPlan(plan.data);
  const mots = MOTS[piece];
  const famille = piece === "essence" ? "essence" : "piece";
  const parPage = D.GRILLES_SOULFORGE[famille].colonnes * D.GRILLES_SOULFORGE[famille].rangees;
  const siennes = piece === "soulgem" ? (soulforge.essencesTenues || new Map()) : new Map();
  const vivier = piece === "catalyst" ? catalyseursDuSoulforge(soulforge.catalyseurs) : creaturesDuSoulforge(soulforge.creatures);
  const gemmes = piece === "soulgem" ? gemmesDuSoulforge(soulforge.gemmes, soulforge.gemmesTenues) : [];
  const gemme = piece === "soulgem" ? gemmeChoisie(gemmes, choix, vivier.filter((c) => siennes.has(c.slug))) : null;
  const offre = offreDuFormulaire({ pieces: vivier, choix, siennes, parCreature: piece === "catalyst",
    ppMax: gemme ? gemme.pp : Infinity });
  const { offerts, choisi } = offre;
  const { pages, page } = pageCourante({ offerts, choisi, page: choix.page, parPage });
  const qte = borne(Math.floor(Number(choix.qte)) || 1, 1, PLAFOND_QTE);
  const cote = { legal: Boolean(choisi), qte,
    ...coteDUneSoulgem({ gemme, qte, essences: choisi ? siennes.get(choisi.slug) || 0 : 0 }) };
  const n = elx("section", "x5");
  n.dataset.objet = "x5";
  n.dataset.ecran = "X5";
  n.dataset.famille = famille;
  n.dataset.piece = piece;
  n.setAttribute("role", "group");
  n.setAttribute("aria-label", plan.name);
  n.dataset.status = "crafting";
  const feuille = elx("style");
  feuille.setAttribute("data-fhpc", "x5");
  feuille.textContent = `${feuilleDesCotesX5({ grandEcran: Boolean(o.lune) })}\n${feuilleDuSoulforge(famille)}`;
  n.append(feuille);
  const titre = elx("h2", "x5-titre", `Blueprint: ${plan.name}`);
  titre.dataset.organe = "TITRE";
  n.append(titre);
  n.append(
    menu("RARITY", offre.rarete === null ? TOUT : String(offre.rarete),
      [{ valeur: TOUT, mot: "Any rarity" }, ...offre.paliers.map((p) => ({ valeur: String(p), mot: motDuPP(p) }))], surChoix),
    menu("CREATURE TYPE", offre.type,
      [...(offre.tenues ? [{ valeur: LES_SIENNES, mot: "Your Essences" }] : []), { valeur: TOUT, mot: "Any creature type" },
        ...offre.types.map((t) => ({ valeur: t, mot: t }))], surChoix));
  if (piece === "catalyst") {
    n.append(menu("CREATURE", offre.creature,
      [{ valeur: TOUT, mot: "Any creature" }, ...offre.creatures.map((c) => ({ valeur: c.nom, mot: `${c.nom} · CR ${c.cr}` }))], surChoix));
  } else if (piece === "soulgem") {
    n.append(menu("GEM", gemme ? gemme.slug : "", gemmes.map((g) => ({ valeur: g.slug,
      mot: `${g.nom} · up to PP ${g.pp} · ${g.siennes ? `you have ${g.siennes}` : g.cout}` })), surChoix));
  }
  n.append(grilleDeJetons({ organe: "GRILLE", offerts, choisi, page, parPage,
    etiquette: piece === "catalyst" ? "Catalyst parts" : "Creatures",
    clefDe: (p) => p.slug, nomDe: (p) => p.nom, marqueDe: (p) => `PP ${p.pp}`,
    sousDe: piece === "catalyst" && offre.creature === TOUT ? (p) => p.creature : null,
    creneau: CRENEAU_PIECE, cle: `x5:${piece}`,
    surChoisir: surChoix ? (slug) => surChoix("SORT", slug) : null,
    surInfo: surInfo ? (p) => surInfo({ piece, plan, ...ceQueCEst(p) }) : null }));
  n.append(...rangeeDesPages({ page, pages, groupe: "x5-pages-soulforge",
    surPage: surChoix ? (p) => surChoix("PAGE", p) : null }));
  function ceQueCEst(p) {
    return { creature: piece === "catalyst" ? null : p.record, catalyseur: piece === "catalyst" ? p.record : null,
      gemme: gemme ? gemme.record : null };
  }
  const note = elx("p", "x5-note");
  note.dataset.organe = "NOTE";
  note.append(elx("span", "x5-note-scribing", choisi ? `${motDuPP(choisi.pp)} · ${origine(choisi)}` : mots.choisir));
  const ligne2 = alerte ? elx("span", "x5-note-total x5-note-refus", alerte)
    : elx("span", "x5-note-total", choisi ? ceQuIlFaut() : "");
  if (alerte) ligne2.setAttribute("role", "alert");
  note.append(ligne2);
  n.append(note);
  function origine(p) {
    if (piece === "catalyst") return `${p.creature}, CR ${p.cr}`;
    return piece === "soulgem" ? `${p.nom} in ${gemme.nom}` : `${p.nom}, CR ${p.cr}`;
  }
  function ceQuIlFaut() {
    if (piece !== "soulgem") {
      const dc = 12 + lireLeCR(choisi.cr);
      return `Hunting DC ${dc} · nothing to pay · ${piece === "essence" ? "keeps for 1 hour"
        : `fits ${famillesDuCatalyseur(choisi.record.data)}`}`;
    }
    const pris = [cote.essences ? "your Essence" : "", cote.prises ? `${cote.prises} ${gemme.nom} from your gear` : ""].filter(Boolean);
    const achat = cote.cout ? `${cote.achetees} ${gemme.nom}: ${formatCout(cote.cout)} from your purse` : "";
    return [pris.length ? `Uses ${pris.join(" and ")}` : "", achat].filter(Boolean).join(" · ");
  }
  n.append(menu("QTY", String(qte),
    Array.from({ length: PLAFOND_QTE }, (_, k) => ({ valeur: String(k + 1), mot: String(k + 1) })), surChoix));
  const destination = choix.destination || "backpack";
  const destOk = lieuxDEnvoi(DESTINATIONS, choix).some((d) => d.valeur === destination && d.actif);
  const pret = Boolean(surEnvoyer) && cote.legal && destOk;
  const envoi = () => ({ plan, piece, ...ceQueCEst(choisi), cote, status: "Crafting", destination, cout: cote.cout });
  const nom = choisi ? nomDUnePiece(plan.name, choisi.nom) : null;
  n.append(collecteur({ nom, vide: mots.vide, creneau: CRENEAU_PIECE, clef: `x5:${piece}:posee`,
    surApercu: () => { if (surJeton) surJeton({ ...envoi(), nom }); },
    surVider: () => { if (surChoix) surChoix("SORT", null); },
    auVoisin: surDepotVoisin && pret ? (cible) => surDepotVoisin({ envoi: envoi(), cible }) : null }));
  n.append(...laBourse({ bourse, bourseOuverte, surBourse, surFermerBourse, surMonnaie }));
  if (o.lune) n.append(o.lune);
  n.append(...lePied({ destination, lieux: lieuxDEnvoi(DESTINATIONS, choix), surChoix, surAnnuler, pret, pourquoi: choisi ? "not available here" : mots.manque,
    mot: piece === "soulgem" ? "Infuse &\nSend" : D.ORGANES.find((x) => x.nom === "SEND" && x.famille === famille).mot,
    envoyer: () => surEnvoyer(envoi()) }));
  return { noeud: n, cote };
}
