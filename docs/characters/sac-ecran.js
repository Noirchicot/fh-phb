/* Repris de fhpc/ui/builder/sac-ecran.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import { DALLE, DALLES, EDITION, MARGE, JETON, ROUE, RANGEES, CESURE, BANDES_DU_GLISSER, ORGANES, FOND, aQuatre } from "./sac-disposition.js";
import { versionQuery } from "./appuis.js";
import { corpsDuJeton, motDuJeton } from "./jeton-objet.js";
import { monterLeTambour, coteDeLaCale, placeDeLaPlaque } from "./roue-tambour.js";
import { armerJeton, armerImmobile, fantome, MAINTIEN_EQUIPEMENT_MS } from "./appuis.js";
import { popupDeLaBourse, reglesDeLaBourse, montantDeLaBourse } from "./appuis.js";
import { portesCarrees } from "./porte-carree.js";
import { collecteurDEnvoi, destinationDEnvoi } from "./collecteur-envoi.js";
import { facteurZoomCourant } from "./appuis.js";
import { feuilleDuNom } from "./nom-entier.js";
import { popupDuPorteur } from "./porteur-conteneur.js";
import { armerEngrenage } from "./engrenage.js";
export const CHAMPS_DE_SECTION = Object.freeze(["nom", "fige", "renommable", "party", "dehors", "depot", "poids", "porteur"]);
export const CLEF_DE = Object.freeze({
  "ROUE": "roue", "TUNER G": "tuner-g", "TUNER D": "tuner-d",
  "LUNE": "lune",
  "LOUPE": "loupe",
  "SAC PRECEDENT": "sac-precedent", "SAC SUIVANT": "sac-suivant", "ENTETE NOM": "entete-nom", "ENTETE PORTEUR": "entete-porteur",
  "DALLES": "dalles",
  "TRIER": "trier", "TASSER": "sections",
  "POIDS TOTAL": "poids-total", "POIDS DETAIL": "poids-detail",
  "RECULER": "reculer", "AVANCER": "avancer", "EFFACER": "effacer", "EDITER": "editer",
  "NOTICE": "notice", "ENCART": "encart", "AJOUT SAC": "ajout-sac", "AJOUT DEHORS": "ajout-dehors",
  "AJOUT PARTY": "ajout-party",
  "DONE": "done",
  "COLLECTEUR": "collecteur", "TALLY": "tally", "PARTY TALLY": "party-tally", "PURSE": "purse",
  "SEND VERS": "send-vers", "BACKPACK": "backpack", "WARES": "wares", "GEAR": "gear", "SEND": "send",
  "RANGEE": "rangee", "PORTES": "portes", "?": "guide"
});
const clefDeCase = (nom) => nom.toLowerCase().replace(/\s/g, "-").replace(".", "-");
const CASE_RE = /^CASE (\d+)\.(\d+)$/;
const cases = ORGANES.map((o) => CASE_RE.exec(o.nom)).filter(Boolean);
export const RANGS_GRILLE = cases.reduce((m, c) => Math.max(m, Number(c[1])), 0);
export const COLS_GRILLE = cases.reduce((m, c) => Math.max(m, Number(c[2])), 0);
export const CASES_DU_SAC = RANGS_GRILLE * COLS_GRILLE;
const px = (v) => `${Math.round(v * 100) / 100}px`;
const HOTES_AU_DOM = new Set(["DALLES"]);
const hote = (o) => (o.dans && HOTES_AU_DOM.has(o.dans) ? ORGANES.find((p) => p.nom === o.dans) : null);
const pose = (o) => {
  const h = hote(o);
  const dx = h ? (h.cible ? h.cible.x : h.x) : 0;
  const dy = h ? (h.cible ? h.cible.y : h.y) : 0;
  const c = o.cible;
  const bords = c ? [o.y - c.y, (c.x + c.l) - (o.x + o.l), (c.y + c.h) - (o.y + o.h), o.x - c.x] : [];
  return c
    ? `left:${px(c.x - dx)};top:${px(c.y - dy)};width:${px(c.l)};height:${px(c.h)}` +
      (bords.some((b) => b !== 0) ? `;border-width:${bords.map(px).join(" ")}` : "")
    : `left:${px(o.x - dx)};top:${px(o.y - dy)};width:${px(o.l)};height:${px(o.h)}`;
};
export function feuilleDesCotesSac() {
  const regles = [];
  for (const o of ORGANES) {
    if (o.creation === false) continue;
    const id = CLEF_DE[o.nom] || (o.nom.startsWith("CASE ") ? clefDeCase(o.nom) : null);
    if (!id) continue;
    if (o.sorte === "porte-carree" || o.sorte === "rond" || o.sorte === "lune") continue;
    if (o.nom === "DONE") {
      regles.push(`.sac[data-mode="edition"] [data-organe="sections"]{${pose(o)}}`);
      continue;
    }
    regles.push(`.sac [data-organe="${id}"]{${pose(o)}}`);
    if (o.edition) regles.push(`.sac[data-mode="edition"] [data-organe="${id}"]{${pose({ ...o, ...o.edition })}}`);
    if (o.double) {
      const q = aQuatre(o).cible || aQuatre(o);
      regles.push(`.sac[data-lune="oui"] [data-organe="${id}"]{left:${px(q.x)};width:${px(q.l)}}`);
    }
  }
  regles.push(...reglesDeLaBourse(".sac", ORGANES.find((o) => o.nom === "PURSE"), DALLE));
  const ancreDuMontant = ORGANES.find((o) => o.nom === "PURSE");
  if (ancreDuMontant) {
    regles.push(`.sac .gear-montant{position:absolute;box-sizing:border-box;pointer-events:none;` +
      `left:${px(ancreDuMontant.x)};top:${px(ancreDuMontant.y)};` +
      `width:${px(ancreDuMontant.l)};height:${px(ancreDuMontant.h)}}`);
  }
  regles.push(`.sac .sac-cran{inline-size:${px(ROUE.tuile)};block-size:${px(ROUE.hauteur)};` +
    `padding-inline:${px(ROUE.tuile * ROUE.margePct)}}`);
  regles.push(`.sac .sac-ruban{gap:${px(ROUE.pas - ROUE.tuile)}}`);
  regles.push(`.sac .roue-cale{flex:0 0 auto;align-self:stretch;` +
    `inline-size:${px(coteDeLaCale(ROUE))}}`);
  regles.push(`.sac .sac-cran[data-dominant="oui"]{scale:${ROUE.loupe}}`);
  regles.push(`.sac .sac-loupe{border-radius:calc(var(--radius-md) * ${ROUE.loupe});`
    + `box-shadow:inset 0 0 0 calc(1px * ${ROUE.loupe}) var(--loupe-trait)}`);
  const gouttiere = CESURE;
  const jourHaut = DALLES.y - gouttiere;
  const jourBas = DALLES.y + DALLES.h + gouttiere;
  regles.push(`.sac > [data-bande="bande-haut"]{left:0;top:0;` +
    `width:${px(DALLE.l)};height:${px(jourHaut)}}`);
  regles.push(`.sac > [data-bande="bande-bas"]{left:0;top:${px(jourBas)};` +
    `width:${px(DALLE.l)};height:${px(DALLE.h - jourBas)}}`);
  regles.push(`.sac .sac-dalles{gap:${px(DALLES.jour)}}`);
  if (FOND) {
    regles.push(`.sac > .sac-fond{left:${px(FOND.x)};top:${px(FOND.y)};` +
      `width:${px(FOND.l)};height:${px(FOND.h)};` +
      `mask-image:url(./img/${FOND.image}${versionQuery(import.meta.url)});` +
      `-webkit-mask-image:url(./img/${FOND.image}${versionQuery(import.meta.url)})}`);
  }
  for (const cote of ["left", "right"]) {
    regles.push(`.sac > .sac-marge[data-cote="${cote === "left" ? "gauche" : "droite"}"]{${cote}:0;top:${px(DALLES.y)};` +
      `width:${px(BANDES_DU_GLISSER.grille)};height:${px(DALLES.h)}}`);
  }
  regles.push(feuilleDuNom());
  return regles.join("\n");
}
function el(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
function bouton(classe, mot, note, surClic) {
  const b = el("button", classe, mot);
  b.type = "button";
  if (note) b.setAttribute("aria-label", note);
  if (surClic) b.addEventListener("click", surClic);
  return b;
}
function roue(options, loupeNoeud, pisteNoeud) {
  const r = el("div", "sac-roue");
  r.dataset.organe = "roue";
  r.setAttribute("role", options.edition === true ? "group" : "tablist");
  r.setAttribute("aria-label", "Sections");
  const sections = options.sections || [];
  const n = sections.length;
  const edition = options.edition === true;
  const actif = n ? Math.max(0, Math.min(options.section | 0, n - 1)) : 0;
  const ruban = el("div", "sac-ruban");
  r.append(ruban);
  const crans = [];
  {
    for (let i = 0; i < n; i += 1) {
      const s = sections[i];
      const souslaLoupe = (i === actif);
      if (edition && souslaLoupe && options.renommage === true && s.renommable !== false) {
        const champ = el("input", "sac-cran sac-cran-champ");
        champ.type = "text";
        champ.value = s.nom;
        champ.maxLength = 22;
        champ.dataset.dominant = "oui";
        champ.dataset.snap = "oui";
        champ.dataset.position = String(i);
        champ.setAttribute("aria-label", "Section name");
        const valider = () => {
          if (champ.value.trim() === s.nom) return;
          if (options.surRenommer) options.surRenommer(i, champ.value);
        };
        champ.addEventListener("keydown", (ev) => {
          if (ev && ev.key === "Enter") { ev.preventDefault(); valider(); }
          if (ev && ev.key === "Escape") { champ.value = s.nom; champ.blur(); }
        });
        champ.addEventListener("blur", valider);
        champEnAttente = champ;
        champ.dataset.inerte = "oui";
        crans.push(champ);
        continue;
      }
      const t = el("button", "sac-cran", s.nom);
      t.type = "button";
      t.dataset.snap = "oui";
      t.dataset.position = String(i);
      t.dataset.dominant = souslaLoupe ? "oui" : "non";
      if (s.dehors === true) t.dataset.lieu = "dehors";
      else if (s.party === true) t.dataset.lieu = "party";
      else if (s.depot === true) t.dataset.lieu = "depot";
      if (!edition) { t.setAttribute("role", "tab"); t.setAttribute("aria-selected", String(souslaLoupe)); }
      crans.push(t);
    }
  }
  return monterLeTambour({ roue: r, ruban, crans, actif, pas: ROUE.pas, loupe: loupeNoeud });
}
export const REPOS_MS = 140;
export const VOL_MS = 450;
let placementEnAttente = null;
let champEnAttente = null;
export function poserLesDalles() {
  if (champEnAttente) {
    const c = champEnAttente;
    champEnAttente = null;
    if (c.isConnected !== false) {
      if (typeof c.focus === "function") c.focus();
      if (typeof c.select === "function") c.select();
    }
  }
  const f = placementEnAttente;
  if (!f) return;
  if (f() === true) placementEnAttente = null;
}
export const MAINTIEN_MS = 1500;
function regardeLeChevron(sens, options, pisteNoeud) {
  if (defilementVivant && defilementVivant.sens === sens) return;
  arreteLeDefilement();
  const agir = (pisteNoeud && typeof pisteNoeud.pousser === "function")
    ? () => pisteNoeud.pousser(sens)
    : (options.surTourner ? () => options.surTourner(sens) : null);
  if (!agir) return;
  agir();
  defilementVivant = { sens, minuteur: setInterval(agir, MARGE_MS) };
}
let defilementVivant = null;
export const MARGE_MS = 500;
export function margeDuGlisser(x, y) {
  const dalle = document.querySelector(".sac");
  if (!dalle || typeof dalle.getBoundingClientRect !== "function") return 0;
  const r = dalle.getBoundingClientRect();
  const k = facteurZoomCourant(document);
  if (!k) return 0;
  const haut = r.top + DALLES.y * k;
  const grille = r.top + RANGEES[0] * k;
  const bas = r.top + (RANGEES[RANGEES.length - 1] + JETON.h) * k;
  if (!(Number.isFinite(y) && y >= haut && y <= bas)) return 0;
  const l = (y < grille ? BANDES_DU_GLISSER.entete : BANDES_DU_GLISSER.grille) * k;
  const bordG = r.left;
  const bordD = r.left + DALLE.l * k;
  if (x >= bordG && x < bordG + l) return -1;
  if (x > bordD - l && x <= bordD) return 1;
  return 0;
}
export function arreteLeDefilement() {
  if (defilementVivant && defilementVivant.minuteur) clearInterval(defilementVivant.minuteur);
  defilementVivant = null;
}
function regardeLaMarge(x, y, options, pisteNoeud) {
  const sens = margeDuGlisser(x, y);
  if (defilementVivant && defilementVivant.sens === sens) return;
  arreteLeDefilement();
  if (sens === 0) return;
  const agir = (pisteNoeud && typeof pisteNoeud.pousser === "function")
    ? () => pisteNoeud.pousser(sens)
    : (options.surTourner ? () => options.surTourner(sens) : null);
  if (!agir) return;
  defilementVivant = { sens, minuteur: setInterval(agir, MARGE_MS) };
}
function glisserDuSac(noeud, index, options, surDepot, pisteNoeud, horsCible = undefined) {
  armerJeton(noeud, {
    onHorsCible: horsCible,
    cle: `sac:${index}`,
    maintien: MAINTIEN_EQUIPEMENT_MS,
    grammaire: true,
    onVoir: () => options.surJeton && options.surJeton(index),
    onTap: () => {},
    onLever: (x, y) => { fantome.lever(noeud, x, y); if (pisteNoeud) pisteNoeud.dataset.tenu = "oui"; },
    onBouger: (x, y) => { fantome.suivre(x, y); regardeLaMarge(x, y, options, pisteNoeud); },
    onPoser: () => { fantome.ranger(); arreteLeDefilement(); if (pisteNoeud) pisteNoeud.dataset.tenu = "non"; },
    onDepot: (creneau) => { arreteLeDefilement(); surDepot(creneau); },
    onDepotVoisin: options.surDepotVoisin
      ? (creneau) => { arreteLeDefilement(); options.surDepotVoisin(index, creneau); } : undefined,
    accepteVoisin: (cible) => cible.dataset.creneau !== "collecteur",
  });
}
export function poigneesDeLaSection(sections, rang) {
  const liste = Array.isArray(sections) ? sections : [];
  const s = Number.isInteger(rang) && rang >= 0 ? liste[rang] : undefined;
  if (!s) return { editer: false, effacer: false, reculer: false, avancer: false };
  return { editer: s.renommable !== false, effacer: s.fige !== true, reculer: rang > 0, avancer: rang < liste.length - 1 };
}
export function motDeLaSection(s) {
  if (!s) return "";
  if (typeof s.mot === "string") return s.mot;
  const fige = s.fige === true, sansNom = s.renommable === false;
  const quoi = s.party === true ? (fige ? "All you send to the party lands here." : "Shared by the whole party.")
    : fige ? "All you send to the pack lands here."
    : s.dehors === true ? "Kept away, on a horse or in a chest. It never weighs on you."
    : "Carried on you. It counts in Encumbrance.";
  const refus = fige && sansNom ? " It cannot be renamed or deleted."
    : fige ? " It cannot be deleted." : sansNom ? " It cannot be renamed." : "";
  return quoi + refus;
}
function notice(options) {
  const n = el("div", "sac-notice");
  n.dataset.organe = "notice";
  n.setAttribute("role", "group");
  n.setAttribute("aria-label", "Edit sections");
  const poignee = (clef, mot, aide, faire, eteinte) => {
    const b = bouton("bouton gear-porte sac-poignee", mot, aide, faire);
    b.dataset.organe = clef;
    if (eteinte) b.disabled = true;
    return b;
  };
  const bouge = (sens) => options.surDeplacerSection && options.surDeplacerSection(sens);
  const permis = poigneesDeLaSection(options.sections, options.section | 0);
  const poignees = {
    editer: poignee("editer", "Rename", "Rename this section",
      () => options.surEditer && options.surEditer(), !permis.editer),
    reculer: poignee("reculer", "\u2190", "Move this section left", () => bouge(-1), !permis.reculer),
    avancer: poignee("avancer", "\u2192", "Move this section right", () => bouge(1), !permis.avancer),
    effacer: poignee("effacer", "Delete", "Delete this section",
      () => options.surSupprimer && options.surSupprimer(), !permis.effacer)
  };
  if (options.renommage === true) poignees.editer.dataset.on = "true";
  n.append(poignees.editer, poignees.reculer, poignees.avancer, poignees.effacer);
  for (const [clef, ou, quoi, genre, aide] of [
    ["ajout-sac", "Backpack", "Storage", "depot", "New backpack storage, carried on you"],
    ["ajout-dehors", "External", "Storage", "dehors", "New external storage, kept away from you"],
    ["ajout-party", "Party", "Storage", "party", "New party storage"]]) {
    const b = bouton("bouton gear-porte sac-ajout", "", aide,
      () => options.surAjouter && options.surAjouter(genre));
    b.dataset.organe = clef;
    b.dataset.lieu = genre;
    b.append(el("span", "sac-ajout-plus", "+"),
             el("span", "sac-ajout-ou", ou),
             el("span", "sac-ajout-quoi", quoi));
    n.append(b);
  }
  if (options.interrupteur) n.append(options.interrupteur);
  const sections = Array.isArray(options.sections) ? options.sections : [];
  const mot = el("p", "sac-encart", motDeLaSection(sections[options.section | 0]));
  mot.dataset.organe = "encart";
  mot.setAttribute("aria-live", "polite");
  n.append(mot);
  const suivre = (rang) => {
    const p = poigneesDeLaSection(options.sections, rang);
    for (const clef of Object.keys(poignees)) poignees[clef].disabled = !p[clef];
    mot.textContent = motDeLaSection(sections[rang]);
  };
  return { noeud: n, suivre };
}
function tuner(sens, options, pisteNoeud, organe = sens < 0 ? "tuner-g" : "tuner-d") {
  const pousse = () => {
    if (pisteNoeud && typeof pisteNoeud.pousser === "function") pisteNoeud.pousser(sens);
    else if (options.surTourner) options.surTourner(sens);
  };
  const b = bouton("sac-tuner", "", sens < 0 ? "Previous section" : "Next section", pousse);
  b.dataset.organe = organe;
  b.dataset.sens = sens < 0 ? "gauche" : "droite";
  armerEngrenage(b, { groupe: "sac-roue", avancer: (s) => {
    if (pisteNoeud && typeof pisteNoeud.pousser === "function") return pisteNoeud.pousser(s);
    if (options.surTourner) options.surTourner(s);
    return true;
  } });
  return b;
}
function enTete(section, rang, options) {
  const nom = el("p", "sac-entete");
  nom.dataset.organe = "entete-nom";
  nom.append(el("span", "sac-entete-mot", section.nom || ""));
  if (section.poids) nom.append(el("span", "sac-entete-poids", section.poids));
  const q = section.porteur;
  if (!q || !q.mot) return [nom];
  const choix = q.choix === true && typeof options.surPorteur === "function";
  const b = choix
    ? bouton("gear-porte sac-porteur", q.mot, `${q.mot} — choose who carries ${section.nom}`, () => options.surPorteur(rang))
    : el("p", "sac-entete-mention", q.mot);
  b.dataset.organe = "entete-porteur";
  if (choix) b.dataset.porte = "porteur";
  return [nom, b];
}
function case_(id, objet, options, pisteNoeud) {
  const c = el("div", "sac-case");
  c.dataset.organe = id;
  if (!objet) {
    c.dataset.creneau = id;
    c.dataset.vise = "false";
    if (options.recoitVoisin === true) c.dataset.recoitVoisin = "true";
    c.setAttribute("aria-label", "Empty");
    return c;
  }
  c.dataset.occupe = "oui";
  c.append(...corpsDuJeton(objet));
  c.setAttribute("aria-label", motDuJeton(objet));
  if (objet.locked === true) {
    c.dataset.verrouille = "oui";
    armerImmobile(c, { onVoir: () => options.surJeton && options.surJeton(objet.index) });
  } else {
    glisserDuSac(c, objet.index, options, (creneau) => {
      if (creneau === "collecteur") { if (options.surCollecte) options.surCollecte(objet.index); }
      else if (options.surPlacer) options.surPlacer(objet.index, creneau);
    }, pisteNoeud);
  }
  return c;
}
function collecteur(options, retenu, pisteNoeud) {
  const c = collecteurDEnvoi({ retenu, creneau: "collecteur" });
  if (!retenu) return c;
  glisserDuSac(c, retenu.index, options, (creneau) => {
    if (creneau === "collecteur") return;
    if (options.surPlacer) options.surPlacer(retenu.index, creneau);
  }, pisteNoeud, () => { if (options.surVider) options.surVider(retenu.index); });
  return c;
}
export const ORGANES_D_ECHANGE = Object.freeze([
  Object.freeze({ id: "party-tally", mot: "Party Tally", inerte: true }),
  Object.freeze({ id: "tally", mot: "Tally" }),
  Object.freeze({ id: "purse", mot: "Purse" })
]);
export function construireLeSac(options = {}) {
  const noeud = el("section", "sac");
  const piste = el("div", "sac-dalles");
  piste.dataset.organe = "dalles";
  noeud.dataset.ecran = "SB3.1";
  const edition = options.edition === true;
  noeud.dataset.mode = edition ? "edition" : "repos";
  const feuille = el("style");
  feuille.dataset.fhpc = "sac";
  feuille.textContent = feuilleDesCotesSac();
  noeud.append(feuille);
  for (const clef of ["bande-haut", "bande-bas"]) {
    const bande = el("div", "sac-bande dalle-simple");
    bande.dataset.bande = clef;
    bande.setAttribute("aria-hidden", "true");
    noeud.append(bande);
  }
  if (FOND) {
    const f = el("div", "sac-fond");
    f.setAttribute("aria-hidden", "true");
    noeud.append(f);
  }
  const loupe = el("div", "sac-loupe");
  loupe.dataset.organe = "loupe";
  loupe.setAttribute("aria-hidden", "true");
  const r = roue(options, loupe, piste);
  noeud.append(r, loupe, tuner(-1, options, piste), tuner(1, options, piste));
  const sectionsVues = options.sections || [];
  const figee = sectionsVues[Math.max(0, options.section | 0)];
  let suivreLesPoignees = null;
  const trier = bouton("bouton gear-porte sac-outil", "Sort", "Sort this section",
    () => options.surTrier && options.surTrier());
  trier.dataset.organe = "trier";
  trier.dataset.porte = "trier";
  const sections = bouton("bouton gear-porte sac-outil", "",
    edition ? "Done editing sections" : "Edit sections",
    () => options.surSections && options.surSections());
  sections.append(el("span", "sac-etage", edition ? "done" : "edit"),
                  el("span", "sac-etage", "sections"));
  sections.dataset.organe = "sections";
  sections.dataset.porte = "sections";
  sections.dataset.on = edition ? "true" : "false";
  sections.setAttribute("aria-pressed", edition ? "true" : "false");
  noeud.append(trier);
  if (edition && figee) {
    const panneau = notice({ ...options, interrupteur: sections });
    noeud.append(panneau.noeud);
    suivreLesPoignees = panneau.suivre;
  }
  else noeud.append(sections);
  const p = options.poids || {};
  const total = el("p", "sac-poids", p.encombrement || "");
  total.dataset.organe = "poids-total";
  const detail = el("p", "sac-poids");
  detail.dataset.organe = "poids-detail";
  for (const part of [p.gear, p.backpack, p.autre]) {
    const n = el("span", "sac-poids-part");
    n.append(el("span", "sac-poids-mesure", (part && part.poids) || ""),
             el("span", "sac-poids-compte", (part && part.compte) || ""));
    detail.append(n);
  }
  noeud.append(total, detail);
  const dalles = options.dalles || [{ objets: options.objets || [] }];
  for (let d = 0; d < dalles.length; d += 1) {
    const dalle = el("div", "sac-dalle dalle-simple");
    dalle.dataset.snap = "oui";
    dalle.dataset.dalle = String(d);
    const lieuDeLaDalle = (options.sections || [])[dalles[d].section | 0] || null;
    if (lieuDeLaDalle && lieuDeLaDalle.dehors === true) dalle.dataset.lieu = "dehors";
    else if (lieuDeLaDalle && lieuDeLaDalle.party === true) dalle.dataset.lieu = "party";
    else if (lieuDeLaDalle && lieuDeLaDalle.depot === true) dalle.dataset.lieu = "depot";
    if (lieuDeLaDalle) dalle.append(...enTete(lieuDeLaDalle, dalles[d].section | 0, options));
    const objets = dalles[d].objets || [];
    const retenu = objets.find((o) => o && o.index === options.retenu) || null;
    for (let r = 0; r < RANGS_GRILLE; r += 1) {
      for (let c = 0; c < COLS_GRILLE; c += 1) {
        const o = objets[r * COLS_GRILLE + c] || null;
        dalle.append(case_(`case-${r + 1}-${c + 1}`, o && o === retenu ? null : o, options, piste));
      }
    }
    piste.append(dalle);
  }
  noeud.append(piste);
  const fleches = [-1, 1].map((sens) => tuner(sens, options, piste, sens < 0 ? "sac-precedent" : "sac-suivant"));
  const marges = ["gauche", "droite"].map((cote) => {
    const m = el("div", "sac-marge");
    m.dataset.cote = cote;
    m.setAttribute("aria-hidden", "true");
    return m;
  });
  noeud.append(...fleches, ...marges);
  const bornerLesFleches = (k) => {
    [k <= 0, k >= dalles.length - 1].forEach((bout, i) => { fleches[i].disabled = bout; marges[i].dataset.bout = bout ? "oui" : "non"; });
  };
  bornerLesFleches(options.dalle | 0);
  let largeurCache = 0;
  const largeurDalle = () => (largeurCache || (largeurCache = piste.clientWidth || DALLE.l));
  const xDeLaDalle = (k) => {
    const n = piste.children[Math.max(0, Math.min(piste.children.length - 1, k))];
    return (n && typeof n.offsetLeft === "number") ? placeDeLaPlaque(piste, n) : largeurDalle() * k;
  };
  const premiereDalleDe = (section) => {
    const k = dalles.findIndex((d) => (d.section | 0) === section);
    return k < 0 ? 0 : k;
  };
  const dalleDuCran = (cran) => premiereDalleDe(Math.max(0, r.section(cran)));
  let enAttente = false;
  let repos = null;
  let derniereDalle = options.dalle | 0;
  const suivre = () => {
    enAttente = false;
    const l = largeurDalle();
    if (!(l > 0)) return;
    const p = r.scrollLeft / ROUE.pas;
    const bas = Math.floor(p);
    const f = p - bas;
    const a = dalleDuCran(bas);
    const b = dalleDuCran(bas + 1);
    piste.scrollLeft = xDeLaDalle(a) + (xDeLaDalle(b) - xDeLaDalle(a)) * f;
    r.marquer(Math.round(p));
    bornerLesFleches(dalleDuCran(Math.round(p)));
  };
  const arrete = () => {
    repos = null;
    if (r.isConnected === false) return;
    const k = dalleDuCran(Math.round(r.scrollLeft / ROUE.pas));
    const x = xDeLaDalle(k);
    if (Math.round(piste.scrollLeft) !== Math.round(x)) piste.scrollLeft = x;
    if (suivreLesPoignees && dalles[k]) suivreLesPoignees(Number.isInteger(dalles[k].section) ? dalles[k].section : k);
    if (k === derniereDalle || !dalles[k]) return;
    derniereDalle = k;
    if (options.surDalle) options.surDalle(k);
  };
  r.addEventListener("scroll", () => {
    if (!enAttente) {
      enAttente = true;
      (typeof requestAnimationFrame === "function" ? requestAnimationFrame : setTimeout)(suivre);
    }
    if (repos) clearTimeout(repos);
    repos = setTimeout(arrete, REPOS_MS);
  }, { passive: true });
  piste.pousser = (sens) => {
    const maintenant = typeof performance !== "undefined" ? performance.now() : Date.now();
    const k0 = piste.visee && maintenant - piste.visee.quand < VOL_MS
      ? piste.visee.k : Math.round(r.scrollLeft / ROUE.pas);
    const k = k0 + sens;
    const fin = r.scrollWidth > r.clientWidth ? Math.round((r.scrollWidth - r.clientWidth) / ROUE.pas) : Infinity;
    if (k < 0 || k > fin) return false;
    piste.visee = { k, quand: maintenant };
    const x = k * ROUE.pas;
    if (typeof r.scrollTo === "function") r.scrollTo({ left: x, behavior: "smooth" });
    else r.scrollLeft = x;
    return true;
  };
  placementEnAttente = () => {
    const x = ROUE.pas * r.vise;
    if (typeof r.scrollTo === "function") r.scrollTo({ left: x, behavior: "auto" });
    else r.scrollLeft = x;
    const pris = Math.round(r.scrollLeft) === Math.round(x);
    if (pris) { piste.scrollLeft = xDeLaDalle(options.dalle | 0); r.marquer(r.vise); }
    return pris;
  };
  const objets = (dalles[options.dalle | 0] || dalles[0] || {}).objets || [];
  const retenu = objets.find((o) => o && o.index === options.retenu) || null;
  noeud.append(collecteur(options, retenu, piste));
  const compteurs = options.compteurs || {};
  for (const { id, mot } of ORGANES_D_ECHANGE) {
    const b = bouton("gear-bouton", "", mot, () => options.surPorte && options.surPorte(id));
    b.dataset.organe = id;
    if (id !== "purse") b.dataset.compte = String(compteurs[id] || 0);
    if (ORGANES_D_ECHANGE.find((o) => o.id === id).inerte) b.disabled = true;
    noeud.append(b);
  }
  noeud.append(destinationDEnvoi({ destinations: (options.destinations || []).map((d) => ({ ...d, actif: Boolean(d.actif) })),
    destination: options.destination, surDestination: options.surDestination }));
  if (options.lune) noeud.dataset.lune = "oui";
  const rangee = el("div", "sac-rangee");
  rangee.dataset.organe = "rangee";
  rangee.dataset.rangee = "sac";
  rangee.dataset.pied = "equipement";
  const carres = portesCarrees({ courant: "backpack", surPorte: options.surPorte, avant: options.lune || null });
  carres.dataset.organe = "portes";
  const send = bouton("gear-porte", "Send", "Send — clears the collector and sends",
    () => options.surPorte && options.surPorte("send"));
  send.dataset.porte = "send";
  send.dataset.organe = "send";
  noeud.append(send, carres, rangee);
  noeud.append(montantDeLaBourse(options));
  if (options.bourseOuverte) noeud.append(popupDeLaBourse(options));
  if (options.porteurs) noeud.append(popupDuPorteur(options.porteurs));
  return { noeud };
}
