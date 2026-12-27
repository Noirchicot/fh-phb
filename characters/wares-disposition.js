/* Repris de fhpc/ui/builder/wares-disposition.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import { ORGANES as ORGANES_DU_SAC } from "./sac-disposition.js";
export const DALLE = { l: 375, h: 495 };
export const REMBOURRAGE = 4;
export const REMBOURRAGE_PIED_BAS = 3;
export const ECART = 8;
export const TOUCH = 44;
export const JETON = { l: 87, h: 48 };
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
export const COLONNES_GRILLE = 3;
export const RANGEES_GRILLE = 4;
export const REMBOURRAGE_GRILLE = 6;
export const RENDU_GRILLE = Object.freeze({
  jetons: { l: 277, h: 216 },
  gouttiere: 49,
  colonnes: [49, 144, 239],
  rangees: [106, 162, 218, 274],
});
export const JOUR = Math.round(DALLE.l * (ECART / ROUE.tuile) * 100) / 100;
const DU_SAC = Object.freeze(Object.fromEntries(ORGANES_DU_SAC.map((o) => [o.nom, o])));
function dePack(nom) {
  const o = DU_SAC[nom];
  if (!o) throw new Error(`wares-disposition : « ${nom} » n'est pas au plan du sac`);
  const { dans, ...reste } = o;
  return { ...reste, dalle: "PIED" };
}
export const RANGEE = { l: 367, h: TOUCH, borne: TOUCH, porte: { l: 77, h: TOUCH }, carre: { l: 40, h: 40 }, rond: 22 };
export const PORTES = Object.freeze(["gear", "backpack", "wares", "send"]);
const Y_RANGEE = 448;
const X_SEND = (DALLE.l - RANGEE.porte.l) / 2;
const G_CARRES = (X_SEND - REMBOURRAGE - 3 * RANGEE.carre.l) / 4;
function carre(nom, mot, rang) {
  const x = REMBOURRAGE + G_CARRES + rang * (RANGEE.carre.l + G_CARRES);
  const y = Y_RANGEE + (TOUCH - RANGEE.carre.h) / 2;
  return { nom, sorte: "porte-carree", dalle: "PIED", x, y, l: RANGEE.carre.l, h: RANGEE.carre.h,
           cible: { x: x - (TOUCH - RANGEE.carre.l) / 2, y: Y_RANGEE, l: TOUCH, h: TOUCH }, mot, cran: "T0/600" };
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
  { nom: "PISTE",               sorte: "piste",      dalle: "GRILLE",  x: RENDU_GRILLE.gouttiere, y: RENDU_GRILLE.rangees[0], l: RENDU_GRILLE.jetons.l, h: RENDU_GRILLE.jetons.h },
  { nom: "CHEVRON G",           sorte: "chevron",    dalle: "GRILLE",  x: 14,     y: 194, l: 21,  h: 40, cible: { x: 2, y: 192, l: 44, h: 44 }, mot: "page précédente" },
  { nom: "CHEVRON D",           sorte: "chevron",    dalle: "GRILLE",  x: 340,    y: 194, l: 21,  h: 40, cible: { x: 329, y: 192, l: 44, h: 44 }, mot: "page suivante" },
  { nom: "COMPTE OBJETS",       sorte: "voyant",     dalle: "GRILLE",  x: 4,      y: 238, l: 41,  h: 14, mot: "33", cran: "T1/600" },
  { nom: "COMPTE PAGES",        sorte: "voyant",     dalle: "GRILLE",  x: 330,    y: 238, l: 41,  h: 14, mot: "1/3", cran: "T1/600" },
  dePack("LUNE"),
  dePack("PARTY TALLY"),
  dePack("TALLY"),
  dePack("COLLECTEUR"),
  dePack("PURSE"),
  { ...(({ x, y, l, h }) => ({ x, y, l, h }))(DU_SAC.PURSE), nom: "MONTANT", sorte: "voyant", dalle: "PIED", dans: "PURSE", mot: "0 gp", cran: "T1/600" },
  (() => {
    const purse = DU_SAC.PURSE, envoi = DU_SAC["SEND VERS"], rangee = DU_SAC.RANGEE;
    const axe = purse.x + purse.l / 2;
    const gauche = envoi.cible.x + envoi.cible.l + REMBOURRAGE;
    const h = 28;
    const bas = purse.y + purse.h;
    return { nom: "ENCOMBREMENT", sorte: "voyant", dalle: "PIED", x: gauche, y: bas + (rangee.y - bas - h) / 2,
             l: 2 * (axe - gauche), h, mot: "Encumbrance : 0 lb", cran: "T1/600" };
  })(),
  dePack("SEND VERS"),
  { nom: "RANGEE",              sorte: "rangee",     dalle: "PIED",    x: 4,      y: Y_RANGEE, l: 367, h: 44, cran: "—" },
  carre("GEAR", "Gear", 0),
  carre("BACKPACK", "Pack", 1),
  carre("WARES", "Wares", 2),
  { nom: "SEND",                sorte: "porte",      dalle: "PIED",    x: X_SEND, y: Y_RANGEE, l: 77,  h: 44, cible: { x: X_SEND, y: Y_RANGEE, l: 77, h: 44 }, mot: "Send", cran: "T2/600" },
  { nom: "?",                   sorte: "rond",       dalle: "PIED",    x: 345,    y: 459, l: 22,  h: 22, cible: { x: 331, y: 448, l: 44, h: 44 }, mot: "?", coquille: true },
];
const PX = { l: 649, h: 600 };
const FOND_H = 228;
export const FOND = {
  image: "wares-fond.webp",
  px: PX,
  rapport: PX.l / PX.h,
  h: FOND_H,
  l: FOND_H * (PX.l / PX.h),
  x: (DALLE.l - FOND_H * (PX.l / PX.h)) / 2,
  y: DALLES[1].y + REMBOURRAGE_GRILLE - (FOND_H - RENDU_GRILLE.jetons.h) / 2,
};
export const CLEF_DE = Object.freeze({
  "ROUE CATEGORIES": "roue-categories",
  "ROUE SOUS-CATEGORIES": "roue-sous-categories",
  "LOUPE CATEGORIES": "loupe-categories",
  "LOUPE SOUS-CAT": "loupe-sous-categories",
  "TUNER CATEGORIES G": "tuner-categories-g",
  "TUNER CATEGORIES D": "tuner-categories-d",
  "TUNER SOUS-CAT G": "tuner-sous-categories-g",
  "TUNER SOUS-CAT D": "tuner-sous-categories-d",
  "CHEVRON G": "page-precedente",
  "CHEVRON D": "page-suivante",
  "COMPTE OBJETS": "compte-objets",
  "COMPTE PAGES": "compte-pages",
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
  const organes = ORGANES.filter((o) => o.dalle === "PIED" && o.coquille !== true && !dansLaRangee(o));
  const lignes = (bords) => [...new Set(bords.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const colonnes = lignes([0, DALLE.l, ...organes.flatMap((o) => { const b = boiteDe(o); return [b.x, b.x + b.l]; })]);
  const rangees = lignes([0, dalle.h, ...organes.flatMap((o) => { const b = boiteDe(o); return [b.y - dalle.y, b.y + b.h - dalle.y]; })]);
  return { organes, colonnes, rangees };
}
export function sommeVerticale() {
  const dalles = DALLES.reduce((n, d) => n + d.h, 0);
  return dalles + BLEED * (DALLES.length - 1);
}
export function hauteurGrille(rangees = RANGEES_GRILLE) {
  return REMBOURRAGE_GRILLE * 2 + rangees * JETON.h + (rangees - 1) * ECART;
}
