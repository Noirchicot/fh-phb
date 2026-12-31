/* Repris de fhpc/ui/builder/craft-soulforge.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import { lireLaCreature, ppDeLaGemme, motDuPP } from "./soulforge.js";
import { parseCout } from "./appuis.js";
export const TOUT = "";
export const LES_SIENNES = "mine";
export function creaturesDuSoulforge(monstres) {
  return (monstres || []).map((record) => ({ record, slug: record.slug, ...lireLaCreature(record) }))
    .filter((c) => c.pp !== null && c.type)
    .sort((a, b) => a.nom.localeCompare(b.nom));
}
export function catalyseursDuSoulforge(records) {
  return (records || []).map((record) => ({ record, slug: record.slug, nom: record.name,
    creature: record.data.creature, type: record.data.creature_type, cr: record.data.cr, pp: record.data.pp }))
    .sort((a, b) => a.pp - b.pp || a.nom.localeCompare(b.nom) || a.creature.localeCompare(b.creature));
}
export function gemmesDuSoulforge(records, possedees = new Map()) {
  return (records || []).map((record) => ({ record, slug: record.slug, nom: record.name, pp: ppDeLaGemme(record.data),
    cout: record.data.cost, valeur: record.data.value_gp, siennes: possedees.get(record.slug) || 0 }))
    .filter((g) => g.pp !== null)
    .sort((a, b) => (b.siennes > 0) - (a.siennes > 0) || a.valeur - b.valeur || a.nom.localeCompare(b.nom));
}
const uniques = (liste, clef) => [...new Set(liste.map(clef))];
export function offreDuFormulaire({ pieces, choix = {}, ppMax = Infinity, parCreature = false, siennes = new Map() }) {
  const possibles = pieces.filter((p) => p.pp <= ppMax);
  const tenues = possibles.some((p) => siennes.has(p.slug));
  const types = uniques(possibles, (p) => p.type).sort((a, b) => a.localeCompare(b));
  const connu = choix.type === TOUT || types.includes(choix.type) || (choix.type === LES_SIENNES && tenues);
  const type = connu ? choix.type : tenues ? LES_SIENNES : (types[0] ?? TOUT);
  const duType = possibles.filter((p) => (type === LES_SIENNES ? siennes.has(p.slug) : type === TOUT || p.type === type));
  const paliers = uniques(duType, (p) => p.pp).sort((a, b) => a - b);
  const voulu = Number.parseInt(choix.rarete, 10);
  const rarete = paliers.includes(voulu) ? voulu : null;
  const duPalier = duType.filter((p) => rarete === null || p.pp === rarete);
  const creatures = parCreature
    ? [...new Map(duPalier.map((p) => [p.creature, { nom: p.creature, cr: p.cr }])).values()]
      .sort((a, b) => a.nom.localeCompare(b.nom)) : [];
  const creature = creatures.some((c) => c.nom === choix.creature) ? choix.creature : TOUT;
  const offerts = duPalier.filter((p) => creature === TOUT || p.creature === creature);
  return { tenues, types, type, paliers, rarete, creatures, creature, offerts,
    choisi: offerts.find((p) => p.slug === choix.sort) || null };
}
export function gemmeChoisie(gemmes, choix, essencesTenues = []) {
  const besoin = essencesTenues.length ? Math.min(...essencesTenues.map((e) => e.pp)) : 0;
  return gemmes.find((g) => g.slug === choix.gemme) || gemmes.find((g) => g.pp >= besoin) || gemmes[0] || null;
}
export function coteDUneSoulgem({ gemme, qte = 1, essences = 0 }) {
  if (!gemme) return { prises: 0, achetees: 0, essences: 0, cout: null };
  const prises = Math.min(qte, gemme.siennes);
  const achetees = qte - prises;
  const unite = parseCout(gemme.cout || "");
  const cout = achetees > 0 && unite ? Object.fromEntries(Object.entries(unite).map(([k, v]) => [k, v * achetees])) : null;
  return { prises, achetees, essences: Math.min(qte, essences), cout };
}
export { motDuPP };
