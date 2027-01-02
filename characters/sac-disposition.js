/* Repris de fhpc/ui/builder/sac-disposition.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const DALLE = { l: 375, h: 495 };
export const MARGE = 4;
export const TOUCH = 44;
export const JETON = { l: 78.3, h: 43.2 };
export const ROUE = { piste: 331, budget: 299, dominant: 71, secondaire: 57, margePct: 0.075,
                      tuile: 57, pas: 65, loupe: 1.2456, loupeX: 152.0,
                      hauteur: 32.11, hauteurDominante: 40 };
export const DALLES = { x: 0, y: 100, l: 375, h: 228, jour: 52.63 };
export const CESURE = 8;
export const MARGE_GRILLE = 17.55;
export const COLONNES = [17.55, 104.75, 191.95, 279.15];
export const RANGEES = [177.4, 227.1, 276.8];
export const BANDES_DU_GLISSER = { entete: 48, grille: 22 };
export const EDITION = { notice: { x: 0, y: 44, l: 375, h: 451 } };
export const PAS_DES_CARRES = 46.25;
export const DEMI_PAS_DES_CARRES = PAS_DES_CARRES / 2;
export const aQuatre = (o) => {
  if (!o.double) return o;
  const { dx = 0, dl = 0 } = o.double;
  return { ...o, x: o.x + dx, l: o.l + dl, ...(o.cible ? { cible: { ...o.cible, x: o.cible.x + dx, l: o.cible.l + dl } } : {}) };
};
export const etatsDuPied = (organes) => [organes.filter((o) => !(o.sorte === "lune" && o.grandEcran === true)), organes.map(aQuatre)];
export const ORGANES = [
  { nom: "ROUE",        sorte: "roue",     x:     22, y:      4, l:    331, h:    40, cible: { x: 22, y: 2, l: 331, h: 44 }, cran: "T1/600" },
  { nom: "LOUPE",       sorte: "loupe",    x:    152, y:      4, l:     71, h:    40, dans: "ROUE", mot: "Potions", cran: "T1/600", dominant: true },
  { nom: "EDITER",      sorte: "bouton",   x:   58.5, y:    296, l:     80, h:    40, cible: { x: 58.5, y: 294, l: 80, h: 44 }, dans: "NOTICE", mot: "Rename", cran: "T2/600" },
  { nom: "EFFACER",     sorte: "bouton",   x:  236.5, y:    296, l:     80, h:    40, cible: { x: 236.5, y: 294, l: 80, h: 44 }, dans: "NOTICE", mot: "Delete", cran: "T2/600" },
  { nom: "RECULER",     sorte: "bouton",   x:  144.5, y:    296, l:     40, h:    40, cible: { x: 144.5, y: 294, l: 40, h: 44 }, dans: "NOTICE", mot: "←", cran: "T4/600" },
  { nom: "AVANCER",     sorte: "bouton",   x:  190.5, y:    296, l:     40, h:    40, cible: { x: 190.5, y: 294, l: 40, h: 44 }, dans: "NOTICE", mot: "→", cran: "T4/600" },
  { nom: "AJOUT SAC",   sorte: "bouton",   x:   58.5, y:    340, l:     82, h:    40, cible: { x: 58.5, y: 338, l: 82, h: 44 }, dans: "NOTICE", mot: "+ Storage", cran: "T0/600" },
  { nom: "AJOUT DEHORS", sorte: "bouton",   x:  146.5, y:    340, l:     82, h:    40, cible: { x: 146.5, y: 338, l: 82, h: 44 }, dans: "NOTICE", mot: "+ Storage", cran: "T0/600" },
  { nom: "AJOUT PARTY", sorte: "bouton",   x:  234.5, y:    340, l:     82, h:    40, cible: { x: 234.5, y: 338, l: 82, h: 44 }, dans: "NOTICE", mot: "+ Party bag", cran: "T0/600" },
  { nom: "ENCART",      sorte: "bande",    x:      8, y:    384, l:    359, h:    20, dans: "NOTICE", mot: "ce que la section sous le viseur est, en une ligne" },
  { nom: "DONE",        sorte: "bouton",   x:    327, y:      4, l:     40, h:    40, cible: { x: 325, y: 2, l: 44, h: 44 }, dans: "NOTICE", mot: "done sections", cran: "T0/600" },
  { nom: "TUNER G",     sorte: "tuner",    x:     12, y:     14, l:     10, h:    20, cible: { x: 0, y: 2, l: 44, h: 44 }, dans: "ROUE" },
  { nom: "TUNER D",     sorte: "tuner",    x:    353, y:     14, l:     10, h:    20, cible: { x: 331, y: 2, l: 44, h: 44 }, dans: "ROUE" },
  { nom: "TRIER",       sorte: "bouton",   x:      8, y:     48, l:     40, h:    40, cible: { x: 6, y: 46, l: 44, h: 44 }, mot: "Sort", cran: "T0/600" },
  { nom: "TASSER",      sorte: "bouton",   x:    327, y:     48, l:     40, h:    40, cible: { x: 325, y: 46, l: 44, h: 44 }, mot: "sections", cran: "T0/600" },
  { nom: "POIDS TOTAL", sorte: "voyant",   x:     56, y:     48, l:    263, h:    14, mot: "Encumbrance : 46,5", cran: "T2/600" },
  { nom: "POIDS DETAIL", sorte: "voyant",   x:     56, y:     62, l:    263, h:    22, mot: "Gear 34,5   Backpack 12   Other 61", cran: "T1/400" },
  { nom: "DALLES",      sorte: "bande",    x:      0, y:    100, l:    375, h:   228, mot: "une dalle par section" },
  { nom: "SAC PRECEDENT", sorte: "tuner",  x:     20, y:    120, l:     12, h:    24, cible: { x: 4, y: 110, l: 44, h: 44 } },
  { nom: "SAC SUIVANT", sorte: "tuner",    x:    343, y:    120, l:     12, h:    24, cible: { x: 327, y: 110, l: 44, h: 44 } },
  { nom: "ENTETE NOM",  sorte: "voyant",   x:     48, y:    107, l:    279, h:    22, dans: "DALLES", mot: "Backpack - drop", cran: "T6/400" },
  { nom: "ENTETE PORTEUR", sorte: "bouton", x:  107.5, y:   132, l:    160, h:    28, cible: { x: 107.5, y: 129, l: 160, h: 44 }, dans: "DALLES", mot: "Carried by", cran: "T4/400" },
  { nom: "CASE 1.1",    sorte: "jeton",    x:  17.55, y:  177.4, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 1.2",    sorte: "jeton",    x: 104.75, y:  177.4, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 1.3",    sorte: "jeton",    x: 191.95, y:  177.4, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 1.4",    sorte: "jeton",    x: 279.15, y:  177.4, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 2.1",    sorte: "jeton",    x:  17.55, y:  227.1, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 2.2",    sorte: "jeton",    x: 104.75, y:  227.1, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 2.3",    sorte: "jeton",    x: 191.95, y:  227.1, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 2.4",    sorte: "jeton",    x: 279.15, y:  227.1, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 3.1",    sorte: "jeton",    x:  17.55, y:  276.8, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 3.2",    sorte: "jeton",    x: 104.75, y:  276.8, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 3.3",    sorte: "jeton",    x: 191.95, y:  276.8, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "CASE 3.4",    sorte: "jeton",    x: 279.15, y:  276.8, l:   78.3, h:  43.2, dans: "DALLES" },
  { nom: "NOTICE",      sorte: "bande",    x:      0, y:     44, l:    375, h:   451, mot: "le panneau du mode edit" },
  { nom: "COLLECTEUR",  sorte: "collecteur", x: 148.35, y:    343, l:   78.3, h:  43.2, cible: { x: 148.35, y: 343, l: 78.3, h: 43.2 }, mot: "SEND COLLECTOR", cran: "T1/600" },
  { nom: "SEND VERS",   sorte: "dropdown", x:     38, y:  344.6, l:     77, h:    40, cible: { x: 38, y: 342.6, l: 77, h: 44 }, mot: "Destination — Backpack - drop", cran: "T2/600" },
  { nom: "SEND",        sorte: "porte",    x:    260, y:  342.6, l:     77, h:    44, cible: { x: 260, y: 342.6, l: 77, h: 44 }, mot: "Send", cran: "T2/600" },
  { nom: "PARTY TALLY", sorte: "bouton",   x:     71, y:    395, l:     40, h:    40, cible: { x: 69, y: 393, l: 44, h: 44 }, mot: "Party Tally", cran: "T1/600", double: { dx: -DEMI_PAS_DES_CARRES } },
  { nom: "PORTES",      sorte: "groupe",   x:    115, y:    393, l:    145, h:    44, mot: "Gear · Pack · Wares", edition: { y: 448 }, double: { dx: -DEMI_PAS_DES_CARRES, dl: PAS_DES_CARRES } },
  { nom: "GEAR",        sorte: "porte-carree", x: 121.25, y:    395, l:     40, h:    40, cible: { x: 119.25, y: 393, l: 44, h: 44 }, dans: "PORTES", mot: "Gear", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "BACKPACK",    sorte: "porte-carree", x:  167.5, y:    395, l:     40, h:    40, cible: { x: 165.5, y: 393, l: 44, h: 44 }, dans: "PORTES", mot: "Pack", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "WARES",       sorte: "porte-carree", x: 213.75, y:    395, l:     40, h:    40, cible: { x: 211.75, y: 393, l: 44, h: 44 }, dans: "PORTES", mot: "Wares", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "TALLY",       sorte: "bouton",   x:    264, y:    395, l:     40, h:    40, cible: { x: 262, y: 393, l: 44, h: 44 }, mot: "Tally", cran: "T1/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "LUNE",        sorte: "lune",     x: 98.125, y:    395, l:     40, h:    40, cible: { x: 96.125, y: 393, l: 44, h: 44 }, dans: "PORTES", mot: "Double", cran: "T0/600", grandEcran: true },
  { nom: "PURSE",       sorte: "bouton",   x:  167.7, y:  446.2, l:   39.6, h:  39.6, cible: { x: 165.5, y: 444, l: 44, h: 44 }, mot: "Purse", cran: "T1/600" },
  { nom: "RANGEE",      sorte: "rangee",   x:    331, y:    444, l:     44, h:    44, cran: "—" },
  { nom: "?",           sorte: "rond",     x:    345, y:    455, l:     22, h:    22, cible: { x: 331, y: 444, l: 44, h: 44 }, mot: "?" },
];
export const FOND = { image: "sac-fond.webp", x: 90.48, y: 100, l: 194.03, h: 228, rapport: 0.851 };
