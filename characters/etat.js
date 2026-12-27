/* Le personnage ouvert (F, le bloc `fiche` de son document) et son état de jeu (S), partagés par toute la fiche. */
import SORTS from "./sorts.js";
import TRAITS from "./traits.js";
import OBJETS from "./objets.js";
import { vivant } from "./calcul.js";

export const F = { nom: "", res: [], traits: [], att: [], spells: null, mag: null };
export const S = { hp: 0, temp: 0, insp: false, exh: 0, cond: [], hd: [], lum: null, ton: null, grp: 0, fil: 0, tab: 2, side: 1, mode: null,
  slots: [], pact: 0, used: {}, prep: [], conc: null, rage: false, sr: false, auto: true, des: {} };

export const mods = () => F.abil.map((s) => Math.floor((s - 10) / 2));
export const uses = (k) => F.res.find((r) => r.k === k);
export const spent = (k) => S.used[k] || 0;
export const left = (k) => uses(k).max - spent(k);
export const spend = (k, n = 1) => { S.used[k] = Math.max(0, Math.min(uses(k).max, spent(k) + n)); };

let base = null; // le bloc `fiche` du document, tel qu'il a été écrit
/** Ce qu'il porte maintenant décide de sa classe d'armure, de ses attaques, de ses sauvegardes. */
export const habille = (boites) => { Object.assign(F, vivant(base, boites)); S.hp = Math.min(S.hp, F.max); };

/** Ce que donnerait un autre équipement, sans rien changer. */
export const essaie = (boites) => vivant(base, boites);

/** Ouvre un document de la campagne : ses chiffres, puis l'état gardé au serveur s'il y en a un.
    `textes` : ce que ce personnage a pris hors du SRD, en nos mots. Il voyage avec lui, jamais dans la page publique. */
export function ouvre(doc, garde) {
  const t = doc.fiche.textes || {};
  Object.assign(SORTS, t.sorts); Object.assign(TRAITS, t.traits); Object.assign(OBJETS, t.objets);
  base = doc.fiche;
  Object.assign(F, base, { nom: doc.name, portrait: garde?.S?.portrait || doc.portrait });
  Object.assign(S, { hp: F.max, hd: F.hd.map(([, n]) => n) }, garde);
  /* un niveau gagné ou défait entre deux ouvertures : l'état gardé prend la forme de la fiche d'aujourd'hui */
  S.slots = (F.mag?.slots || []).map((n, i) => Math.min(n, S.slots[i] || 0)); S.hd = F.hd.map(([, n], i) => Math.min(n, S.hd[i] ?? n)); S.hp = Math.min(S.hp, F.max); S.pact = Math.min(S.pact, F.mag?.pact || 0);
  for (const r of F.res) if (S.used[r.k] > r.max) S.used[r.k] = r.max;
  S.prep = S.prep.filter((n) => SORTS[n]);
}
