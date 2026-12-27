/* Le personnage ouvert (F, le bloc `fiche` de son document) et son état de jeu (S), partagés par toute la fiche. */
import SORTS from "./sorts.js";
import TRAITS from "./traits.js";
import OBJETS from "./objets.js";

export const F = { nom: "", res: [], traits: [], att: [], spells: null, mag: null };
export const S = { hp: 0, temp: 0, insp: false, exh: 0, cond: [], hd: [], lum: null, ton: null, grp: 0, fil: 0, tab: 2, side: 1, mode: null,
  slots: [], pact: 0, used: {}, prep: [], conc: null, rage: false, sr: false, auto: true };

export const mods = () => F.abil.map((s) => Math.floor((s - 10) / 2));
export const uses = (k) => F.res.find((r) => r.k === k);
export const spent = (k) => S.used[k] || 0;
export const left = (k) => uses(k).max - spent(k);
export const spend = (k, n = 1) => { S.used[k] = Math.max(0, Math.min(uses(k).max, spent(k) + n)); };

/** Ouvre un document de la campagne : ses chiffres, puis l'état gardé au serveur s'il y en a un.
    `textes` : ce que ce personnage a pris hors du SRD, en nos mots. Il voyage avec lui, jamais dans la page publique. */
export function ouvre(doc, garde) {
  const t = doc.fiche.textes || {};
  Object.assign(SORTS, t.sorts); Object.assign(TRAITS, t.traits); Object.assign(OBJETS, t.objets);
  Object.assign(F, doc.fiche, { nom: doc.name, portrait: garde?.S?.portrait || doc.portrait });
  Object.assign(S, { hp: F.max, hd: F.hd.map(([, n]) => n), slots: (F.mag?.slots || []).map(() => 0) }, garde);
}
