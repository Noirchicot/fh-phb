/* Repris de fhpc/ui/builder/gear-disposition.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const DALLE  = { l: 375, h: 560 };
export const BELT_H = 60;
export const MARGE  = 4;
export const TOUCH  = 44;
export const JETON  = { l: 78.3, h: 43.2 };
export const DEBORD_DU_JETON = 1.5;
export const PETIT  = 77;
export const MOYEN  = 105;
export const SP4 = 4, SP8 = 8;
export const ETAGES = { tete: 6, torse: 59.3, ceinture: 107, bras: 130.3, poche: 177.5, pied: 224, reserve: 230.6, bas: 276.8 };
export const RANGS_DU_PIED = { collecteur: 403, carres: 453, bas: 504 };
export const BARRE  = { y: 504, h: 44 };
export const DALLES = [{ nom: "CORPS", y: 60, h: 328 }, { nom: "PIED", y: 396, h: 159 }];
export const PANTIN = { image: "pantin-h-contour.png", l: 441, h: 1400, echelle: 0.20714, x: 141.82, y: 85, rendu_h: 290 };
export const PAS_DES_CARRES = 46.25;
export const DEMI_PAS_DES_CARRES = PAS_DES_CARRES / 2;
export const aQuatre = (o) => {
  if (!o.double) return o;
  const { dx = 0, dl = 0 } = o.double;
  return { ...o, x: o.x + dx, l: o.l + dl, ...(o.cible ? { cible: { ...o.cible, x: o.cible.x + dx, l: o.cible.l + dl } } : {}) };
};
export const etatsDuPied = (organes) => [organes.filter((o) => !(o.sorte === "lune" && o.grandEcran === true)), organes.map(aQuatre)];
export const ORGANES = [
  { nom: "BODY FORGING",     sorte: "jeton",  x:      8, y:     66, l:  78.3, h: 43.2 },
  { nom: "HEAD/NECK 1",      sorte: "jeton",  x:  99.85, y:     66, l:  78.3, h: 43.2 },
  { nom: "HEAD/NECK 2",      sorte: "jeton",  x: 196.85, y:     66, l:  78.3, h: 43.2 },
  { nom: "BODY FORGING opt", sorte: "jeton",  x:  288.7, y:     66, l:  78.3, h: 43.2 },
  { nom: "TORSO/BACK 1",     sorte: "jeton",  x:  65.35, y:  119.3, l:  78.3, h: 43.2 },
  { nom: "TORSO/BACK 2",     sorte: "jeton",  x: 148.35, y:  119.3, l:  78.3, h: 43.2 },
  { nom: "TORSO/BACK 3",     sorte: "jeton",  x: 231.35, y:  119.3, l:  78.3, h: 43.2 },
  { nom: "ARM/HAND 1",       sorte: "jeton",  x:  58.35, y:  190.3, l:  78.3, h: 43.2 },
  { nom: "BELT",             sorte: "jeton",  x: 148.35, y:    167, l:  78.3, h: 43.2 },
  { nom: "ARM/HAND 2",       sorte: "jeton",  x: 238.35, y:  190.3, l:  78.3, h: 43.2 },
  { nom: "POCKET/WEAPON 1",  sorte: "jeton",  x:  63.35, y:  237.5, l:  78.3, h: 43.2 },
  { nom: "POCKET/WEAPON 2",  sorte: "jeton",  x: 233.35, y:  237.5, l:  78.3, h: 43.2 },
  { nom: "EXTRA STORAGE 1",  sorte: "jeton",  x:      8, y:  290.6, l:  78.3, h: 43.2 },
  { nom: "FOOT/LEG 1",       sorte: "jeton",  x:  99.35, y:    284, l:  78.3, h: 43.2 },
  { nom: "FOOT/LEG 2",       sorte: "jeton",  x: 197.35, y:    284, l:  78.3, h: 43.2 },
  { nom: "EXTRA STORAGE 3",  sorte: "jeton",  x:  288.7, y:  290.6, l:  78.3, h: 43.2 },
  { nom: "EXTRA STORAGE 2",  sorte: "jeton",  x:      8, y:  336.8, l:  78.3, h: 43.2 },
  { nom: "GROUND 1",         sorte: "jeton",  x:  88.85, y:  336.8, l:  78.3, h: 43.2 },
  { nom: "GROUND 2",         sorte: "jeton",  x: 207.85, y:  336.8, l:  78.3, h: 43.2 },
  { nom: "EXTRA STORAGE 4",  sorte: "jeton",  x:  288.7, y:  336.8, l:  78.3, h: 43.2 },
  { nom: "PURSE",            sorte: "bouton", x:  190.7, y:  212.5, l:  39.6, h: 39.6, cible: { x: 188.5, y: 211.8, l: 44, h: 44 }, mot: "Purse", cran: "T1/600" },
  { nom: "MONTANT",          sorte: "voyant", x:  192.5, y:  214.3, l:    36, h:   36, mot: "999 gp", cran: "T1/400", dans: "PURSE", lignes: 2 },
  { nom: "SEND TO",          sorte: "bouton", x:     38, y:  404.6, l:    77, h:   40, cible: { x: 38, y: 402.6, l: 77, h: 44 }, mot: "Send to", cran: "T2/600" },
  { nom: "SEND COLLECTOR",   sorte: "jeton",  x: 148.35, y:    403, l:  78.3, h: 43.2 },
  { nom: "SEND",             sorte: "porte",  x:    260, y:  402.6, l:    77, h:   44, mot: "Send", cran: "T2/600" },
  { nom: "PARTY TALLY",      sorte: "bouton", x:     71, y:    455, l:    40, h:   40, cible: { x: 69, y: 453, l: 44, h: 44 }, mot: "Party Tally", cran: "T1/600", creation: false, lignes: 2, double: { dx: -DEMI_PAS_DES_CARRES } },
  { nom: "PORTES",           sorte: "groupe", x:    115, y:    453, l:   145, h:   44, mot: "Gear · Pack · Wares", double: { dx: -DEMI_PAS_DES_CARRES, dl: PAS_DES_CARRES } },
  { nom: "GEAR",             sorte: "porte-carree", x: 121.25, y:    455, l:    40, h:   40, cible: { x: 119.25, y: 453, l: 44, h: 44 }, dans: "PORTES", mot: "Gear", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "BACKPACK",         sorte: "porte-carree", x:  167.5, y:    455, l:    40, h:   40, cible: { x: 165.5, y: 453, l: 44, h: 44 }, dans: "PORTES", mot: "Pack", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "WARES",            sorte: "porte-carree", x: 213.75, y:    455, l:    40, h:   40, cible: { x: 211.75, y: 453, l: 44, h: 44 }, dans: "PORTES", mot: "Wares", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "TALLY",            sorte: "bouton", x:    264, y:    455, l:    40, h:   40, cible: { x: 262, y: 453, l: 44, h: 44 }, mot: "Tally", cran: "T1/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "LUNE",             sorte: "lune",   x: 98.125, y:    455, l:    40, h:   40, cible: { x: 96.125, y: 453, l: 44, h: 44 }, dans: "PORTES", mot: "Double", cran: "T0/600", grandEcran: true },
  { nom: "COMPANIONS",       sorte: "bouton", x:  106.5, y:    506, l:    77, h:   40, cible: { x: 106.5, y: 504, l: 77, h: 44 }, mot: "Companions", cran: "T1/600" },
  { nom: "DONE",             sorte: "bouton", x:  191.5, y:    506, l:    77, h:   40, cible: { x: 191.5, y: 504, l: 77, h: 44 }, mot: "Done", cran: "16/600" },
  { nom: "?",                sorte: "rond",   x:    345, y:    515, l:    22, h:   22, cible: { x: 331, y: 504, l: 44, h: 44 } },
];
