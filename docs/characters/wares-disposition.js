/* Repris de fhpc/ui/builder/wares-disposition.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import { ORGANES as ORGANES_DU_SAC, aQuatre, etatsDuPied, COLONNES, RANGEES, JETON, MARGE_GRILLE } from "./sac-disposition.js";
export { aQuatre, etatsDuPied, JETON };
export const DALLE = { l: 375, h: 495 };
export const REMBOURRAGE = 4;
export const REMBOURRAGE_PIED_BAS = 7;
export const ECART = 8;
export const TOUCH = 44;
export const BLEED = 8;
export const DALLES = Object.freeze([
  { nom: "TAMBOUR", y: 0,   h: 92,  mot: "les deux étages de la roue" },
  { nom: "GRILLE",  y: 100, h: 228, mot: "les douze jetons et les deux gouttières" },
  { nom: "PIED",    y: 336, h: 159, mot: "les Tally, le collecteur, la bourse, Send to, la rangée" },
]);
export const ROUE = {
  piste: 331, budget: 299, dominant: 71, secondaire: 57, margePct: 0.075,
  tuile: 57, pas: 65, loupe: 1.2456, loupeX: 152.0,
  hauteur: 32.11, hauteurDominante: 40,
  cale: 129,
};
export const ECART_ETAGES = 4;
export const PAR_PAGE = 12;
export const COLONNES_GRILLE = COLONNES.length;
export const RANGEES_GRILLE = RANGEES.length;
const auCentieme = (v) => Math.round(v * 100) / 100;
export const ECART_COLONNES = auCentieme(COLONNES[1] - COLONNES[0] - JETON.l);
export const ECART_RANGEES = auCentieme(RANGEES[1] - RANGEES[0] - JETON.h);
export const PIED_DE_GRILLE = auCentieme(DALLES[1].y + DALLES[1].h - RANGEES[RANGEES.length - 1] - JETON.h);
export const RENDU_GRILLE = Object.freeze({
  jetons: { l: auCentieme(COLONNES_GRILLE * JETON.l + (COLONNES_GRILLE - 1) * ECART_COLONNES),
            h: auCentieme(RANGEES_GRILLE * JETON.h + (RANGEES_GRILLE - 1) * ECART_RANGEES) },
  gouttiere: MARGE_GRILLE,
  colonnes: COLONNES,
  rangees: RANGEES,
});
export const JOUR = Math.round(DALLE.l * (ECART / ROUE.tuile) * 100) / 100;
const DU_SAC = Object.freeze(Object.fromEntries(ORGANES_DU_SAC.map((o) => [o.nom, o])));
function dePack(nom) {
  const o = DU_SAC[nom];
  if (!o) throw new Error(`wares-disposition : « ${nom} » n'est pas au plan du sac`);
  const { dans, ...reste } = o;
  return { ...reste, dalle: "PIED" };
}
function enTete(nom, chezPack, sorte, reste) {
  const o = dePack(chezPack);
  return { ...o, ...reste, nom, sorte, dalle: "GRILLE" };
}
export const RANGEE = { l: 367, h: TOUCH, borne: TOUCH, porte: { l: 77, h: TOUCH }, carre: { l: 40, h: 40 }, rond: 22 };
export const PORTES = Object.freeze(["gear", "backpack", "wares", "send"]);
function carre(nom) {
  const o = DU_SAC[nom];
  if (!o) throw new Error(`wares-disposition : « ${nom} » n'est pas au plan du sac`);
  return { ...o, dalle: "PIED" };
}
export const ORGANES = [
  { nom: "ROUE CATEGORIES",     sorte: "roue",       dalle: "TAMBOUR", x: 22,     y: 4,   l: 331, h: 40, cible: { x: 22, y: 2, l: 331, h: 44 }, cran: "T1/600" },
  { nom: "ROUE SOUS-CATEGORIES", sorte: "roue",      dalle: "TAMBOUR", x: 22,     y: 48,  l: 331, h: 40, cible: { x: 22, y: 46, l: 331, h: 44 }, cran: "T1/600" },
  { nom: "LOUPE CATEGORIES",    sorte: "loupe", dalle: "TAMBOUR", dans: "ROUE CATEGORIES",      x: 152, y: 4,  l: 71, h: 40, cran: "T1/600", dominant: true },
  { nom: "LOUPE SOUS-CAT",      sorte: "loupe", dalle: "TAMBOUR", dans: "ROUE SOUS-CATEGORIES", x: 152, y: 48, l: 71, h: 40, cran: "T1/600", dominant: true },
  { nom: "TUNER CATEGORIES G",  sorte: "tuner", dalle: "TAMBOUR", dans: "ROUE CATEGORIES",      x: 4,   y: 18, l: 10, h: 20, cible: { x: 0, y: 2, l: 44, h: 44 } },
  { nom: "TUNER CATEGORIES D",  sorte: "tuner", dalle: "TAMBOUR", dans: "ROUE CATEGORIES",      x: 361, y: 18, l: 10, h: 20, cible: { x: 331, y: 2, l: 44, h: 44 } },
  { nom: "TUNER SOUS-CAT G",    sorte: "tuner", dalle: "TAMBOUR", dans: "ROUE SOUS-CATEGORIES", x: 4,   y: 62, l: 10, h: 20, cible: { x: 0, y: 46, l: 44, h: 44 } },
  { nom: "TUNER SOUS-CAT D",    sorte: "tuner", dalle: "TAMBOUR", dans: "ROUE SOUS-CATEGORIES", x: 361, y: 62, l: 10, h: 20, cible: { x: 331, y: 46, l: 44, h: 44 } },
  { nom: "SEARCH", sorte: "porte", dalle: "TAMBOUR", dans: "ROUE CATEGORIES", x: 59.5, y: 4, l: 77, h: 40, cible: { x: 59.5, y: 2, l: 77, h: 44 }, mot: "Search", cran: "T2/600" },
  { nom: "PISTE",               sorte: "piste",      dalle: "GRILLE",  x: RENDU_GRILLE.gouttiere, y: RENDU_GRILLE.rangees[0], l: RENDU_GRILLE.jetons.l, h: RENDU_GRILLE.jetons.h },
  enTete("CHEVRON G", "SAC PRECEDENT", "chevron", { mot: "page précédente" }),
  enTete("CHEVRON D", "SAC SUIVANT", "chevron", { mot: "page suivante" }),
  enTete("TITRE", "ENTETE NOM", "voyant", { mot: "Adventuring Gear" }),
  { nom: "COMPTE",              sorte: "voyant",     dalle: "GRILLE",  x: 48,     y: 132, l: 279, h: 22, mot: "33 items, page 1 of 3", cran: "T2/400" },
  carre("LUNE"),
  dePack("PARTY TALLY"),
  dePack("TALLY"),
  dePack("COLLECTEUR"),
  dePack("PURSE"),
  { ...(({ x, y, l, h }) => ({ x, y, l, h }))(DU_SAC.PURSE), nom: "MONTANT", sorte: "voyant", dalle: "PIED", dans: "PURSE", mot: "0 gp", cran: "T1/600" },
  (() => {
    const purse = DU_SAC.PURSE;
    const l = 92, h = 28;
    const gauche = REMBOURRAGE, droite = purse.x - REMBOURRAGE;
    return { nom: "ENCOMBREMENT", sorte: "voyant", dalle: "PIED", x: gauche + (droite - gauche - l) / 2, y: purse.y + (purse.h - h) / 2,
             l, h, mot: "Encumbrance : 0 lb", cran: "T1/600" };
  })(),
  dePack("SEND VERS"),
  { ...dePack("SEND"), sorte: "porte" },
  { ...dePack("PORTES"), sorte: "groupe" },
  carre("GEAR"),
  carre("BACKPACK"),
  carre("WARES"),
  { ...dePack("RANGEE"), sorte: "rangee" },
  { nom: "?",                   sorte: "rond",       dalle: "PIED",    x: 345,    y: 455, l: 22,  h: 22, cible: { x: 331, y: 444, l: 44, h: 44 }, mot: "?", coquille: true },
];
const PX = { l: 649, h: 600 };
const FOND_H = DALLES[1].h;
export const FOND = {
  image: "wares-fond.webp",
  px: PX,
  rapport: PX.l / PX.h,
  h: FOND_H,
  l: FOND_H * (PX.l / PX.h),
  x: (DALLE.l - FOND_H * (PX.l / PX.h)) / 2,
  y: DALLES[1].y,
};
export const CLEF_DE = Object.freeze({
  "ROUE CATEGORIES": "roue-categories",
  "ROUE SOUS-CATEGORIES": "roue-sous-categories",
  "SEARCH": "recherche",
  "LOUPE CATEGORIES": "loupe-categories",
  "LOUPE SOUS-CAT": "loupe-sous-categories",
  "TUNER CATEGORIES G": "tuner-categories-g",
  "TUNER CATEGORIES D": "tuner-categories-d",
  "TUNER SOUS-CAT G": "tuner-sous-categories-g",
  "TUNER SOUS-CAT D": "tuner-sous-categories-d",
  "CHEVRON G": "page-precedente",
  "CHEVRON D": "page-suivante",
  "TITRE": "titre",
  "COMPTE": "compte",
  "LUNE": "lune",
  "PARTY TALLY": "party-tally",
  "TALLY": "tally",
  "ENCOMBREMENT": "encombrement",
  "COLLECTEUR": "collecteur",
  "PISTE": "piste",
  "PURSE": "purse",
  "MONTANT": "montant",
  "SEND VERS": "send-vers",
  "RANGEE": "rangee",
  "BACKPACK": "backpack",
  "WARES": "wares",
  "GEAR": "gear",
  "SEND": "send",
  "PORTES": "portes",
  "?": "aide",
});
export function pistesDuPied() {
  const dalle = DALLES.find((d) => d.nom === "PIED");
  const rangee = ORGANES.find((o) => o.nom === "RANGEE");
  const boiteDe = (o) => o.cible || o;
  const dansLaRangee = (o) => {
    const b = boiteDe(o);
    return o !== rangee && b.x >= rangee.x && b.y >= rangee.y &&
      b.x + b.l <= rangee.x + rangee.l && b.y + b.h <= rangee.y + rangee.h;
  };
  const dansUnGroupe = (o) => ORGANES.some((g) => g.sorte === "groupe" && g.nom === o.dans);
  const organes = ORGANES.filter((o) => o.dalle === "PIED" && o.coquille !== true && !dansLaRangee(o) && !dansUnGroupe(o));
  const lignes = (bords) => [...new Set(bords.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const bords = (o) => { const b = boiteDe(o); return [b.x, b.x + b.l]; };
  const colonnes = lignes([0, DALLE.l, ...organes.flatMap((o) => [...bords(o), ...(o.double ? bords(aQuatre(o)) : [])])]);
  const rangees = lignes([0, dalle.h, ...organes.flatMap((o) => { const b = boiteDe(o); return [b.y - dalle.y, b.y + b.h - dalle.y]; })]);
  return { organes, colonnes, rangees };
}
export function sommeVerticale() {
  const dalles = DALLES.reduce((n, d) => n + d.h, 0);
  return dalles + BLEED * (DALLES.length - 1);
}
export const EN_TETE = auCentieme(RANGEES[0] - DALLES[1].y);
export function hauteurGrille(rangees = RANGEES_GRILLE) {
  return auCentieme(EN_TETE + rangees * JETON.h + (rangees - 1) * ECART_RANGEES + PIED_DE_GRILLE);
}
