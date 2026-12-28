/* Repris de fhpc/src/build/soulforge.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const ECHELLE_PP = Object.freeze([
  { pp: 1, palier: "Common", gemme: 50, forge: 25, maturation: "a few hours" },
  { pp: 2, palier: "Uncommon", gemme: 100, forge: 100, maturation: "1 day" },
  { pp: 3, palier: "Uncommon+", gemme: 250, forge: 300, maturation: "2 days" },
  { pp: 4, palier: "Rare", gemme: 500, forge: 1000, maturation: "3 days" },
  { pp: 5, palier: "Rare+", gemme: 750, forge: 3000, maturation: "5 days" },
  { pp: 6, palier: "Very Rare", gemme: 1000, forge: 10000, maturation: "1 week" },
  { pp: 7, palier: "Very Rare+", gemme: 2500, forge: 22500, maturation: "2 weeks" },
  { pp: 8, palier: "Legendary", gemme: 5000, forge: 50000, maturation: "1 month" },
  { pp: 9, palier: "Legendary+", gemme: 10000, forge: 110000, maturation: "6 weeks" },
  { pp: 10, palier: "Epic", gemme: 25000, forge: 250000, maturation: "2 months" },
  { pp: 11, palier: "Epic+", gemme: 50000, forge: 560000, maturation: "3 months" },
].map(Object.freeze));
export const PP_MAX = 11;
export function lignePP(pp) { return ECHELLE_PP.find((l) => l.pp === pp) || null; }
export function motDuPP(pp) {
  const l = lignePP(pp);
  return l ? `PP ${l.pp} · ${l.palier}` : "";
}
export function lireLeCR(cr) {
  const m = /^\s*(\d+)(?:\s*\/\s*(\d+))?/.exec(String(cr ?? ""));
  if (!m) return null;
  const n = m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
  return Number.isFinite(n) ? n : null;
}
export function ppDuCR(cr) {
  const n = typeof cr === "number" ? cr : lireLeCR(cr);
  if (n === null || n < 1) return null;
  return Math.min(PP_MAX, Math.ceil(n / 2));
}
export function ppDeLaGemme(data) {
  const v = Number(data && data.value_gp);
  if (!Number.isFinite(v)) return null;
  let pp = null;
  for (const l of ECHELLE_PP) if (v >= l.gemme) pp = l.pp;
  return pp;
}
const TAILLES = /^(?:(?:Tiny|Small|Medium|Large|Huge|Gargantuan)\s+(?:or\s+)?)+/i;
export function typeDeCreature(data) {
  const d = data || {};
  if (typeof d.creature_type === "string" && d.creature_type) return d.creature_type;
  const s = String(d.size_type || "").replace(TAILLES, "").split(/[(,]/)[0].trim();
  const nuee = /^Swarm of \w+ (\w+)$/i.exec(s);
  if (!nuee) return s || null;
  return nuee[1] === "Undead" ? "Undead" : nuee[1].replace(/s$/, "");
}
export const ORGANE_DE_L_ESSENCE = Object.freeze({
  Aberration: "main eye", Beast: "heart", Celestial: "divine spark", Construct: "lifespark",
  Dragon: "heart", Elemental: "elemental core", Fey: "psyche", Fiend: "infernal spark",
  Giant: "marrow", Humanoid: "eye", Monstrosity: "heart", Ooze: "vesicle", Plant: "sap",
  Undead: "undying heart",
});
export function lireLaCreature(record) {
  const d = (record && record.data) || {};
  const m = /^\s*(\d+(?:\s*\/\s*\d+)?)/.exec(String(d.cr ?? ""));
  return { nom: (record && record.name) || d.name || "", type: typeDeCreature(d),
    cr: m ? m[1].replace(/\s/g, "") : "", pp: ppDuCR(d.cr) };
}
export const PIECES = Object.freeze(["essence", "catalyst", "soulgem"]);
export function pieceDuPlan(data) {
  const y = data && data.blueprint && data.blueprint.yields;
  return PIECES.includes(y) ? y : null;
}
export function nomDUnePiece(nomPlan, nom) {
  const tete = String(nomPlan || "").trim();
  const quoi = String(nom || "").trim();
  const entier = quoi ? `${tete} (${quoi})` : tete;
  return entier.length <= 100 ? entier : `${entier.slice(0, 99)}…`;
}
const MOT_DE_FAMILLE = { weapon: "Weapon", armor: "Armor", body: "Body Forging", wondrous: "Wondrous" };
export function famillesDuCatalyseur(data) {
  const f = (Array.isArray(data && data.fits) ? data.fits : []).filter((x) => MOT_DE_FAMILLE[x]);
  if (f.length === 4) return "every family (Versatile)";
  return f.map((x) => MOT_DE_FAMILLE[x]).join(", ");
}
export function texteDUnePiece({ piece, creature = null, catalyseur = null, gemme = null }) {
  const lignes = [];
  const origine = (c) => c && c.nom
    ? `Origin: ${c.nom}${c.type ? ` (${c.type}${c.cr ? `, CR ${c.cr}` : ""})` : ""}` : null;
  if (piece === "catalyst" && catalyseur) {
    const d = catalyseur;
    lignes.push(motDuPP(d.pp), origine({ nom: d.creature, type: d.creature_type, cr: d.cr }),
      "Stability: 30 days, or as long as Gentle Repose is cast on it every 10 days");
    const pour = famillesDuCatalyseur(d);
    if (pour) lignes.push(`Fits: ${pour}`);
    if (d.effect) lignes.push(`Effect${d.power ? ` (${d.power})` : ""}: ${d.effect}`);
    if (d.description) lignes.push(d.description);
  } else if (creature) {
    const l = lignePP(creature.pp);
    lignes.push(motDuPP(creature.pp), origine(creature));
    if (piece === "essence") {
      const organe = ORGANE_DE_L_ESSENCE[creature.type];
      if (organe) lignes.push(`Organ: ${organe}`);
      lignes.push("Stability: 1 hour, or 10 hours under Gentle Repose");
      if (l) lignes.push(`To infuse: cast Transfer Essence on a gem worth at least ${l.gemme.toLocaleString("en-US")} GP`);
    } else if (piece === "soulgem") {
      if (gemme && gemme.name) lignes.push(`Gem: ${gemme.name}${gemme.cost ? ` (${gemme.cost})` : ""}`);
      lignes.push("Stability: forever");
      if (l) lignes.push(`Carries one catalyst of at most ${l.pp} PP`);
    }
  }
  return lignes.filter(Boolean).join("\n");
}
