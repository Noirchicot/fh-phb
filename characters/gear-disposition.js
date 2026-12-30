/* Repris de fhpc/ui/builder/gear-disposition.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const DALLE  = { l: 375, h: 560 };
export const BELT_H = 60;
export const MARGE  = 4;
export const TOUCH  = 44;
export const JETON  = { l: 87, h: 48 };
export const PETIT  = 77;
export const MOYEN  = 105;
export const SP4 = 4, SP8 = 8;
export const LIGNES = [64, 120, 176, 232, 284, 336];
export const ECARTS = [8, 8, 8, 4, 4];
export const BARRE  = { y: 508, h: 44 };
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
  { nom: "BODY FORGING",     sorte: "jeton",  x:      4, y:     64, l:    87, h:   48 },
  { nom: "HEAD/NECK 1",      sorte: "jeton",  x:     99, y:     64, l:    87, h:   48 },
  { nom: "HEAD/NECK 2",      sorte: "jeton",  x:    190, y:     64, l:    87, h:   48 },
  { nom: "BODY FORGING opt", sorte: "jeton",  x:    284, y:     64, l:    87, h:   48 },
  { nom: "TORSO/BACK 1",     sorte: "jeton",  x:     49, y:    120, l:    87, h:   48 },
  { nom: "TORSO/BACK 2",     sorte: "jeton",  x:    144, y:    120, l:    87, h:   48 },
  { nom: "TORSO/BACK 3",     sorte: "jeton",  x:    239, y:    120, l:    87, h:   48 },
  { nom: "ARM/HAND 1",       sorte: "jeton",  x:     29, y:    176, l:    87, h:   48 },
  { nom: "BELT",             sorte: "jeton",  x:    144, y:    172, l:    87, h:   48 },
  { nom: "ARM/HAND 2",       sorte: "jeton",  x:    259, y:    176, l:    87, h:   48 },
  { nom: "POCKET/WEAPON 1",  sorte: "jeton",  x:     37, y:    232, l:    87, h:   48 },
  { nom: "POCKET/WEAPON 2",  sorte: "jeton",  x:    251, y:    232, l:    87, h:   48 },
  { nom: "EXTRA STORAGE 1",  sorte: "jeton",  x:      4, y:    284, l:    87, h:   48 },
  { nom: "FOOT/LEG 1",       sorte: "jeton",  x:     99, y:    284, l:    87, h:   48 },
  { nom: "FOOT/LEG 2",       sorte: "jeton",  x:    190, y:    284, l:    87, h:   48 },
  { nom: "EXTRA STORAGE 3",  sorte: "jeton",  x:    284, y:    284, l:    87, h:   48 },
  { nom: "EXTRA STORAGE 2",  sorte: "jeton",  x:      4, y:    336, l:    87, h:   48 },
  { nom: "GROUND 1",         sorte: "jeton",  x:     99, y:    336, l:    87, h:   48 },
  { nom: "GROUND 2",         sorte: "jeton",  x:    190, y:    336, l:    87, h:   48 },
  { nom: "EXTRA STORAGE 4",  sorte: "jeton",  x:    284, y:    336, l:    87, h:   48 },
  { nom: "PURSE",            sorte: "bouton", x:  196.5, y:  220.5, l:    44, h:   44, mot: "Purse", cran: "T1/600" },
  { nom: "MONTANT",          sorte: "voyant", x:  198.5, y:  222.5, l:    40, h:   40, mot: "999 gp", cran: "T1/400", dans: "PURSE", lignes: 2 },
  { nom: "SEND TO",          sorte: "bouton", x:     30, y:    412, l:    96, h:   40, cible: { x: 30, y: 410, l: 96, h: 44 }, mot: "Send to", cran: "T1/600" },
  { nom: "SEND COLLECTOR",   sorte: "jeton",  x:    144, y:    408, l:    87, h:   48 },
  { nom: "SEND",             sorte: "porte",  x:    249, y:    410, l:    77, h:   44, mot: "Send", cran: "T2/600" },
  { nom: "PARTY TALLY",      sorte: "bouton", x:     71, y:    462, l:    40, h:   40, cible: { x: 69, y: 460, l: 44, h: 44 }, mot: "Party Tally", cran: "T1/600", creation: false, lignes: 2, double: { dx: -DEMI_PAS_DES_CARRES } },
  { nom: "PORTES",           sorte: "groupe", x:    115, y:    460, l:   145, h:   44, mot: "Gear · Pack · Wares", double: { dx: -DEMI_PAS_DES_CARRES, dl: PAS_DES_CARRES } },
  { nom: "GEAR",             sorte: "porte-carree", x: 121.25, y:    462, l:    40, h:   40, cible: { x: 119.25, y: 460, l: 44, h: 44 }, dans: "PORTES", mot: "Gear", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "BACKPACK",         sorte: "porte-carree", x:  167.5, y:    462, l:    40, h:   40, cible: { x: 165.5, y: 460, l: 44, h: 44 }, dans: "PORTES", mot: "Pack", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "WARES",            sorte: "porte-carree", x: 213.75, y:    462, l:    40, h:   40, cible: { x: 211.75, y: 460, l: 44, h: 44 }, dans: "PORTES", mot: "Wares", cran: "T0/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "TALLY",            sorte: "bouton", x:    264, y:    462, l:    40, h:   40, cible: { x: 262, y: 460, l: 44, h: 44 }, mot: "Tally", cran: "T1/600", double: { dx: DEMI_PAS_DES_CARRES } },
  { nom: "LUNE",             sorte: "lune",   x: 98.125, y:    462, l:    40, h:   40, cible: { x: 96.125, y: 460, l: 44, h: 44 }, dans: "PORTES", mot: "Double", cran: "T0/600", grandEcran: true },
  { nom: "COMPANIONS",       sorte: "bouton", x:  106.5, y:    510, l:    77, h:   40, cible: { x: 106.5, y: 508, l: 77, h: 44 }, mot: "Companions", cran: "T1/600" },
  { nom: "DONE",             sorte: "bouton", x:  191.5, y:    510, l:    77, h:   40, cible: { x: 191.5, y: 508, l: 77, h: 44 }, mot: "Done", cran: "16/600" },
  { nom: "?",                sorte: "rond",   x:    345, y:    519, l:    22, h:   22, cible: { x: 331, y: 508, l: 44, h: 44 } },
];
