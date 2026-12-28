/* Repris de fhpc/ui/builder/craft.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import { variantesDe } from "./objet-crafte.js";
import { PALIERS_SRFH, joursArrondis, noteDeCraft } from "./bareme-srfh.js";
import { estPlanParchemin } from "./objet-crafte.js";
import { pieceDuPlan } from "./soulforge.js";
export const RANG_MAX = Math.max(...PALIERS_SRFH.map((p) => p.rang || 0));
export const ECHELLE_SOULFORGING = Object.freeze([
  { nom: "Common", valeur: 40 }, { nom: "Uncommon", valeur: 400 }, { nom: "Rare", valeur: 4000 },
  { nom: "Very Rare", valeur: 40000 }, { nom: "Legendary", valeur: 400000 }, { nom: "Epic", valeur: 4000000 },
]);
const NOMME_UN_PALIER = /very rare|legendary|uncommon|common|rare/gi;
export function paliterDeRarete(rarete) {
  const vus = new Set((String(rarete || "").match(NOMME_UN_PALIER) || []).map((m) => m.toLowerCase()));
  if (vus.size !== 1) return null;
  const [seul] = vus;
  return PALIERS_SRFH.find((p) => p.srd && p.nom.toLowerCase() === seul) || null;
}
export function palierLePlusProche(valeur) {
  if (!Number.isFinite(valeur) || valeur <= 0) return null;
  let vu = null;
  for (const p of PALIERS_SRFH) {
    if (!vu || Math.abs(p.valeur - valeur) < Math.abs(vu.valeur - valeur)) vu = p;
  }
  return vu;
}
export function categorieAffichee(valeur) {
  const p = palierLePlusProche(valeur);
  return p ? p.nom : null;
}
export function subtypeAccepte(subtype, base) {
  const st = String(subtype || "").trim();
  if (!st || !base || !base.name) return false;
  if (/^any\b/i.test(st)) return accepteUneFamille(st, base);
  return st.split(/,|\bor\b/).map((x) => x.trim()).filter(Boolean).includes(base.name);
}
export function pouvoirsDe(recordBase, itemsMagiques) {
  const base = (recordBase && recordBase.data) || {};
  const nom = base.name;
  if (!nom) return [];
  return (itemsMagiques || []).filter((it) => {
    const d = (it && it.data) || {};
    const st = String(d.subtype || "").trim();
    if (!st) return false;
    if (!paliterDeRarete(d.rarity)) return false;
    return subtypeAccepte(st, base);
  });
}
export function basesDe(plan, bases) {
  const st = plan && plan.data && plan.data.subtype;
  return (bases || []).filter((b) => subtypeAccepte(st, b && b.data));
}
const UN_BONUS = /(very rare|legendary|uncommon|common|rare)\s*\((\+\d)\)/gi;
export function bonusDe(plan) {
  const r = String((plan && plan.data && plan.data.rarity) || "");
  return [...r.matchAll(UN_BONUS)].map((m) => ({
    rarete: (PALIERS_SRFH.find((p) => p.srd && p.nom.toLowerCase() === m[1].toLowerCase()) || {}).nom,
    mot: m[2],
  })).filter((b) => b.rarete);
}
export function valeurDUnObjetCrafte(recette = {}) {
  const cote = coteDUnObjetCrafte(recette);
  return cote && cote.legal ? `${cote.venteUnitaire.toLocaleString("en-US")} GP` : null;
}
export function coteDUnObjetCrafte({ base, plan = null, bonus = null, pouvoirs = [] } = {}) {
  const palier = bonus ? (bonusDe(plan).find((b) => b.mot === bonus) || {}).rarete : null;
  if (bonus && !palier) return null;
  return coteDe({ base, bonus: palier, pouvoirs: (pouvoirs || []).map((p) => p && p.data && p.data.rarity) });
}
export function ouvertureX5(record, items, bases) {
  if (!record || !record.data) return null;
  if (estPlanAVariante(record)) return { plan: record, choix: {} };
  if (estPlanParchemin(record.data)) return { plan: record, choix: {} };
  if (pieceDuPlan(record.data)) return { plan: record, choix: {} };
  if (basesDe(record, bases).length && bonusDe(record).length) return { plan: record, choix: {} };
  if (!paliterDeRarete(record.data.rarity)) return null;
  const siennes = basesDe(record, bases);
  const famille = /^any\b/i.test(String(record.data.subtype || "").trim());
  if (!siennes.length || (siennes.length < 2 && !famille)) return null;
  const base = siennes[0];
  const planDeFamille = (items || []).find((i) => i && i.data
    && i.data.category === record.data.category
    && bonusDe(i).length && subtypeAccepte(i.data.subtype, base.data));
  if (!planDeFamille) return null;
  return { plan: planDeFamille, choix: { base: base.data.name, pouvoirs: [record.data.name] } };
}
export function estPlanAVariante(record) {
  return variantesDe(record && record.data).length >= 2;
}
export function recordDUneVariante(plan, mot) {
  const d = (plan && plan.data) || {};
  const v = variantesDe(d).find((x) => x.mot === mot);
  if (!v) return null;
  return { name: v.nom, data: { name: v.nom, rarity: v.rarete, category: d.category } };
}
export function coteDUneVariante({ variante, valeur, qte = 1 } = {}) {
  if (!variante || !Number.isFinite(valeur) || valeur <= 0) return { legal: false, raison: "rarete-illisible" };
  const note = noteDeCraft({ rarete: variante.rarete, consommable: /potion/i.test(String(variante.nom || "")),
    nom: variante.nom });
  const n = Math.max(1, Math.min(PLAFOND_QTE, Math.floor(qte) || 1));
  return {
    legal: true,
    magie: valeur, coutBase: 0,
    venteUnitaire: valeur, craftUnitaire: valeur / 2,
    qte: n, lot: 1, paiements: n,
    craftTotal: (valeur / 2) * n, venteTotale: valeur * n,
    categorie: variante.rarete, rarete: variante.rarete,
    temps: note ? texteDesJours(note.jours) : null,
  };
}
export function texteDesJours(n) {
  return Number.isFinite(n) ? `${n} ${n === 1 ? "day" : "days"}` : null;
}
export function seCrafteDansX5(record, bases, items = []) {
  return Boolean(ouvertureX5(record, items, bases));
}
export function planDUnObjetFini(record, plansAVariante = []) {
  const nom = String((record && record.data && record.data.name) || "").trim();
  if (!nom || estPlanAVariante(record)) return null;
  for (const plan of plansAVariante || []) {
    const v = variantesDe(plan && plan.data).find((x) => x.nom === nom);
    if (v) return { plan, choix: { variante: v.mot } };
  }
  return null;
}
export function ouvertureDepuisX2(record, items, bases, plansAVariante = []) {
  return ouvertureX5(record, items, bases) || planDUnObjetFini(record, plansAVariante);
}
const FAMILLES = [
  { champ: "weapon_category", mots: ["simple", "martial"] },
  { champ: "weapon_range", mots: ["melee", "ranged"] },
  { champ: "armor_category", mots: ["light", "medium", "heavy"] },
];
export function accepteUneFamille(subtype, base) {
  let corps = String(subtype || "").replace(/^any\s+/i, "");
  const sauf = /,?\s*except\s+(.+)$/i.exec(corps);
  if (sauf) {
    const exclus = sauf[1].split(/,|\bor\b|\band\b/).map((x) => x.trim()).filter(Boolean);
    if (exclus.includes(base.name)) return false;
    corps = corps.slice(0, sauf.index);
  }
  const mots = corps.toLowerCase().split(/[\s,]+|\bor\b/).map((x) => x.trim()).filter(Boolean);
  if (mots.includes(MOT_DE_LA_FAMILLE_MUNITION)) return estDonneeDeMunition(base);
  for (const { champ, mots: valeurs } of FAMILLES) {
    const voulus = mots.filter((m) => valeurs.includes(m));
    if (voulus.length) return voulus.includes(base[champ]);
  }
  if (mots.includes("weapon")) return Boolean(base.weapon_range);
  return false;
}
export const PLAFOND_QTE = 10;
export const LOT_MUNITION = 10;
export function estDonneeDeMunition(d) {
  if (estMunitionGenerique(d)) return true;
  return Boolean(d) && Number.isInteger(d.pack) && d.pack >= 1 && prixEnPO(d.cost) > 0;
}
const MOT_DE_LA_FAMILLE_MUNITION = "ammunition";
export function estMunitionGenerique(d) {
  return Boolean(d) && !Number.isInteger(d.pack)
    && String(d.name || "").trim().toLowerCase() === MOT_DE_LA_FAMILLE_MUNITION;
}
export function estBaseDeMunition(record) {
  return estDonneeDeMunition(record && record.data);
}
export function estMunition(recordBase) {
  const d = (recordBase && recordBase.data) || {};
  return d.category === "ammunition" || estDonneeDeMunition(d)
    || String(d.subtype || "").toLowerCase().includes("ammunition");
}
export function prixDUnLot(recordBase) {
  const d = (recordBase && recordBase.data) || {};
  if (estMunitionGenerique(d)) return 0;
  const paquet = Number.isInteger(d.pack) && d.pack >= 1 ? d.pack : 1;
  return prixEnPO(d.cost || "") * LOT_MUNITION / paquet;
}
export function paiementsDe(recordBase, qte) {
  const n = Math.max(1, Math.floor(qte) || 1);
  return Math.ceil(n / (estMunition(recordBase) ? LOT_MUNITION : 1));
}
export function piecesDUnAchat(record, jetons) {
  const n = Math.max(1, Math.floor(jetons) || 1);
  const d = (record && record.data) || {};
  return estBaseDeMunition(record) && Number.isInteger(d.pack) && d.pack >= 1 ? n * d.pack : n;
}
export function coteDe({ base, bonus, pouvoirs, qte = 1 } = {}) {
  const raretes = [bonus, ...(pouvoirs || [])].filter(Boolean);
  const paliers = raretes.map(paliterDeRarete);
  if (paliers.some((p) => !p)) return { legal: false, raison: "rarete-illisible" };
  if (!paliers.length) return { legal: false, raison: "sans-propriete" };
  const rang = paliers.reduce((n, p) => n + p.rang, 0);
  if (rang > RANG_MAX) return { legal: false, raison: "au-dela-de-la-limite", rang };
  const palier = PALIERS_SRFH.find((p) => p.rang === rang);
  const consommable = estMunition(base);
  const magie = consommable ? palier.valeur / 2 : palier.valeur;
  const coutBase = consommable ? prixDUnLot(base) : prixEnPO((base && base.data && base.data.cost) || "");
  const vente = magie + coutBase;
  const affiche = palierLePlusProche(consommable ? vente * 2 : vente);
  const jours = noteDeCraft({ rarete: affiche.nom, consommable }).jours;
  const craft = vente / 2;
  const lot = consommable ? LOT_MUNITION : 1;
  const n = Math.max(1, Math.min(PLAFOND_QTE, Math.floor(qte) || 1));
  const paiements = paiementsDe(base, n);
  return {
    legal: true,
    rang,
    magie,
    coutBase,
    venteUnitaire: vente,
    craftUnitaire: craft,
    qte: n, lot, paiements,
    craftTotal: craft * paiements,
    venteTotale: vente * paiements,
    categorie: affiche.nom,
    jours,
    temps: texteDesJours(jours),
  };
}
export function encorePossibles(dejaPris, candidats) {
  const socle = dejaPris.map(paliterDeRarete).filter(Boolean).reduce((n, p) => n + p.rang, 0);
  return (candidats || []).filter((c) => {
    const p = paliterDeRarete(c && c.data && c.data.rarity);
    return Boolean(p) && socle + p.rang <= RANG_MAX;
  });
}
export function enPieces(po) {
  if (!Number.isFinite(po) || po <= 0) return null;
  const c = { pp: 0, gp: 0, sp: 0, cp: 0 };
  if (po >= 1) c.gp = Math.round(po);
  else if (po >= 0.1) c.sp = Math.round(po * 10);
  else c.cp = Math.max(1, Math.round(po * 100));
  return c;
}
export function prixSaisi(texte) {
  const t = String(texte ?? "").trim();
  if (!t) return null;
  if (/^\d[\d,]*(\.\d+)?$/.test(t)) {
    const n = Number(t.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  const v = prixEnPO(t);
  if (v > 0) return v;
  return /^0+(\.0+)?\s*(gp|sp|cp)\b/i.test(t) ? 0 : null;
}
export function prixEnPO(cout) {
  const m = /^\s*([\d,.]+)\s*(GP|SP|CP)\b/i.exec(String(cout || ""));
  if (!m) return 0;
  const n = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  return n * { gp: 1, sp: 0.1, cp: 0.01 }[m[2].toLowerCase()];
}
