/* Le personnage ouvert (F, le bloc `fiche` de son document) et son état de jeu (S), partagés par toute la fiche. */
import SORTS from "./sorts.js";
import TRAITS from "./traits.js";
import OBJETS from "./objets.js";
import { vivant } from "./calcul.js";
import { joue } from "./regles-jeu.js";
import { applique } from "./modifie.js";

export const F = { nom: "", res: [], traits: [], att: [], spells: null, mag: null };
export const S = { hp: 0, temp: 0, insp: false, exh: 0, cond: [], hd: [], lum: null, ton: null, grp: 0, fil: 0, tab: 2, side: 1, mode: null, sat: null, // sat : la page ouverte à côté de Gear, sur un grand écran
  slots: [], pact: 0, used: {}, prep: [], conc: null, rage: false, sr: false, auto: true, des: {},
  main: null, // ce que le DM a changé à la main (modifie.js)
  ciel: null, ecoles: {}, // les lunes du jour, et l'école choisie pour un sort maison (ciel.js)
  livres: null, vu: null }; // les lignes de livre de ses niveaux (rejoue.js) ; le niveau, les points et les dés de vie de la dernière fois

export const mods = () => F.abil.map((s) => Math.floor((s - 10) / 2));
export const uses = (k) => F.res.find((r) => r.k === k);
export const spent = (k) => S.used[k] || 0;
export const left = (k) => uses(k).max - spent(k);
export const spend = (k, n = 1) => { S.used[k] = Math.max(0, Math.min(uses(k).max, spent(k) + n)); };

/** Ce que l'épuisement ôte à chaque d20 : 1 par niveau dans Fate's Hand, 2 dans le SRD. */
export const malus = () => S.exh * (F.rules === "srd" ? 2 : 1);

let base = null; // le bloc `fiche` du document, tel qu'il a été écrit
/** Ce qu'il porte maintenant décide de sa classe d'armure, de ses attaques, de ses sauvegardes. */
export const habille = (boites) => { if (invite) return; Object.assign(F, vivant(base, boites)); S.hp = Math.min(S.hp, F.max); };
/* Le Gear ouvert est celui d'un sidekick (coffre.js, `chez`) : ce qu'il porte ne change rien aux chiffres du personnage. */
let invite = false;
export const inviter = (oui) => { invite = Boolean(oui); };

/** Ce que donnerait un autre équipement, sans rien changer. */
export const essaie = (boites) => vivant(base, boites);

/** Des niveaux gagnés, changés ou défaits depuis la dernière fois, ici ou dans le builder : les points de vie gagnés sont pleins,
    les dés de vie neufs aussi, le reste ne bouge pas. Sans dernière fois, il était à son départ. */
function rattrape({ fiche: f, depart, prets = [] }, garde) {
  const v = garde.vu || (depart && { lvl: depart.lvl, max: depart.max, hd: depart.hd }), borne = (n, max) => Math.max(0, Math.min(max, n));
  if (!v || (v.lvl === f.lvl && v.max === f.max)) return;
  if (S.hp > 0) S.hp = Math.max(1, S.hp + f.max - v.max);
  S.hd = f.hd.map(([d, n]) => { const i = v.hd.findIndex(([x]) => x === d); return i < 0 ? n : borne((garde.hd?.[i] ?? v.hd[i][1]) + n - v.hd[i][1], n); });
  if (f.lvl > v.lvl) S.prep = [...new Set([...S.prep, ...prets])];
}
/** Ouvre un document de la campagne : ses chiffres, puis l'état gardé au serveur s'il y en a un.
    `textes` : ce que ce personnage a pris hors du SRD, en nos mots. Il voyage avec lui, jamais dans la page publique. */
export function ouvre(doc, garde) {
  const t = doc.fiche.textes || {};
  Object.assign(SORTS, t.sorts); Object.assign(TRAITS, t.traits); Object.assign(OBJETS, t.objets);
  joue(doc.fiche.rules); base = applique(doc.fiche, garde?.main);
  Object.assign(F, base, { nom: doc.name, portrait: garde?.S?.portrait || doc.portrait, insp: !!base.insp });
  /* l'Humain du SRD commence la journée avec Heroic Inspiration (Resourceful) */
  Object.assign(S, { hp: F.max, hd: F.hd.map(([, n]) => n), insp: F.insp }, garde);
  if (garde) rattrape(doc, garde); else if (doc.prets) S.prep = [...new Set([...S.prep, ...doc.prets])]; S.vu = { lvl: doc.fiche.lvl, max: doc.fiche.max, hd: doc.fiche.hd };
  /* un niveau gagné ou défait entre deux ouvertures : l'état gardé prend la forme de la fiche d'aujourd'hui */
  S.slots = (F.mag?.slots || []).map((n, i) => Math.min(n, S.slots[i] || 0)); S.hd = F.hd.map(([, n], i) => Math.min(n, S.hd[i] ?? n)); S.hp = Math.min(S.hp, F.max); S.pact = Math.min(S.pact, F.mag?.pact || 0);
  for (const r of F.res) if (S.used[r.k] > r.max) S.used[r.k] = r.max;
  S.prep = S.prep.filter((n) => SORTS[n]);
}
