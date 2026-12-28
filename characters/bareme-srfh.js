/* Repris de fhpc/ui/builder/bareme-srfh.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const PALIERS_SRFH = Object.freeze([
  { nom: "Common", rang: 1, jours: 5, cout: 50, valeur: 100, srd: true },
  { nom: "Common+", rang: null, jours: 7.5, cout: 125, valeur: 250, srd: false },
  { nom: "Uncommon", rang: 2, jours: 10, cout: 200, valeur: 400, srd: true },
  { nom: "Uncommon+", rang: 3, jours: 30, cout: 1100, valeur: 2200, srd: false },
  { nom: "Rare", rang: 4, jours: 50, cout: 2000, valeur: 4000, srd: true },
  { nom: "Rare+", rang: 5, jours: 87.5, cout: 11000, valeur: 22000, srd: false },
  { nom: "Very Rare", rang: 6, jours: 125, cout: 20000, valeur: 40000, srd: true },
  { nom: "Very Rare+", rang: 7, jours: 187.5, cout: 60000, valeur: 120000, srd: false },
  { nom: "Legendary", rang: 8, jours: 250, cout: 100000, valeur: 200000, srd: true },
  { nom: "Legendary+", rang: 9, jours: 312.5, cout: 140000, valeur: 280000, srd: false },
]);
export const BRASSAGE = Object.freeze({ nom: "Potion of Healing", rarete: "Common", jours: 1, cout: 25 });
export const joursArrondis = (j) => Math.ceil(j - 1e-9);
export function noteDeCraft({ rarete, consommable = false, coutBase = 0, nom = "" } = {}) {
  if (String(nom).trim() === BRASSAGE.nom) return { jours: BRASSAGE.jours, cout: BRASSAGE.cout, rarete: BRASSAGE.rarete };
  const p = PALIERS_SRFH.find((x) => x.nom === rarete);
  if (!p) return null;
  const div = consommable ? 2 : 1;
  const base = Number.isFinite(coutBase) && coutBase > 0 ? coutBase / 2 : 0;
  return { jours: joursArrondis(p.jours / div), cout: p.cout / div + base, rarete: p.nom };
}
export function texteDeLaNote(n) {
  if (!n) return "";
  const jours = `${n.jours} ${n.jours === 1 ? "day" : "days"}`;
  const or = n.cout >= 1 ? `${Math.round(n.cout).toLocaleString("en-US")} GP` : `${Math.round(n.cout * 10)} SP`;
  return `Crafting: ${jours} · ${or} · ${n.rarete}`;
}
export const SCRIBING_SRD = Object.freeze([
  { niveau: 0, jours: 1, cout: 15 },
  { niveau: 1, jours: 1, cout: 25 },
  { niveau: 2, jours: 3, cout: 100 },
  { niveau: 3, jours: 5, cout: 150 },
  { niveau: 4, jours: 10, cout: 1000 },
  { niveau: 5, jours: 25, cout: 1500 },
  { niveau: 6, jours: 40, cout: 10000 },
  { niveau: 7, jours: 50, cout: 12500 },
  { niveau: 8, jours: 60, cout: 15000 },
  { niveau: 9, jours: 120, cout: 50000 },
].map((l) => Object.freeze(l)));
export function scribingDuNiveau(niveau) {
  const l = SCRIBING_SRD.find((x) => x.niveau === niveau);
  return l ? { ...l, valeur: 2 * l.cout } : null;
}
export function noteDeScribing({ niveau, rarete } = {}) {
  const l = scribingDuNiveau(niveau);
  if (!l || typeof rarete !== "string" || !rarete) return null;
  return { jours: l.jours, cout: l.cout, rarete };
}
