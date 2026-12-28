/* Repris de fhpc/src/build/objet-crafte.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const NOM_MAX = 100;
export function lireLeBonus(valeur) {
  const m = typeof valeur === "string" ? /^\+([1-3])$/.exec(valeur.trim()) : null;
  return m ? Number(m[1]) : null;
}
export function nomCrafte({ base, bonus = null, pouvoirs = [] } = {}) {
  const tete = String(base || "").trim();
  const plus = lireLeBonus(bonus) ? ` +${lireLeBonus(bonus)}` : "";
  const noms = (pouvoirs || []).map((p) => String(p || "").trim()).filter(Boolean);
  const nom = `${tete}${plus}${noms.length ? ` (${noms.join(", ")})` : ""}`;
  return nom.length <= NOM_MAX ? nom : `${nom.slice(0, NOM_MAX - 1)}…`;
}
export function estCrafte({ bonus = null, pouvoirs = [], variante = null, sort = null } = {}) {
  return lireLeBonus(bonus) !== null || (pouvoirs || []).length > 0
    || (typeof variante === "string" && variante.trim() !== "")
    || Boolean(sort && typeof sort === "object" && sort.id);
}
const RARETE = "(Very Rare|Legendary|Uncommon|Common|Rare)";
const PALIER_DU_MOT = (m) => m.replace(/\b\w/g, (c) => c.toUpperCase()).replace("Very rare", "Very Rare");
const majuscules = (s) => String(s).trim()
  .replace(/(^|[\s(/-])([a-z])/g, (_, a, c) => a + c.toUpperCase()).replace(/\bOr\b/g, "or");
export function variantesDe(data) {
  const d = data || {};
  const nomPlan = String(d.name || "").trim();
  if (!nomPlan) return [];
  if (typeof d.subtype === "string" && d.subtype.trim()) return [];
  const racine = nomPlan.replace(/,\s*\+1,\s*\+2,?\s*or\s*\+3\s*$/i, "").trim();
  const r = String(d.rarity || "");
  const paires = [...r.matchAll(new RegExp(`${RARETE}\\s*\\(([^)]+)\\)`, "gi"))]
    .filter((m) => !/requires/i.test(m[2]));
  if (paires.length >= 2) {
    const out = [];
    for (const m of paires) {
      for (const mot of m[2].split(/\s+or\s+|,\s*/).map((x) => x.trim()).filter(Boolean)) {
        out.push({ mot, rarete: PALIER_DU_MOT(m[1].toLowerCase()),
          nom: /^\+\d$/.test(mot) ? `${racine} ${mot}` : `${racine} (${mot})` });
      }
    }
    return out;
  }
  const paragraphes = paragraphesDe(d.description);
  const rangee = new RegExp(`^([^\\d()]+?)\\s*(?:\\(([^)]+)\\))?\\s+\\d.*?\\s${RARETE}$`, "i");
  const table = paragraphes.map((p) => rangee.exec(p)).filter(Boolean);
  if (table.length >= 2) {
    return table.map((m) => {
      const mot = m[2] ? majuscules(m[2]) : "Standard";
      return { mot, rarete: PALIER_DU_MOT(m[3].toLowerCase()),
        nom: m[2] ? `${m[1].trim()} (${mot})` : m[1].trim() };
    });
  }
  const tete = new RegExp(`^([A-Z][^.()\\n]{0,40}?)\\s*\\(${RARETE}\\)\\.\\s`);
  const paras = paragraphes.map((p) => tete.exec(p)).filter(Boolean);
  if (paras.length >= 2) {
    return paras.map((m) => ({ mot: m[1].trim(), rarete: PALIER_DU_MOT(m[2].toLowerCase()),
      nom: `${racine} (${m[1].trim()})` }));
  }
  const tirees = variantesDuChoixDuMJ(d, racine, paragraphes);
  if (tirees.length) return tirees;
  return variantesNommees(d, racine, paragraphes);
}
const CHOIX_DU_MJ = /GM chooses the [^.]*?\b(?:size|type|kind)\b[^.]*?\bdetermines? (?:it|them) randomly|\b(?:size|type|kind), which the GM chooses or determines (?:it )?randomly/i;
const DE_EN_TETE = /\b\d*d\d+\b/gi;
const LIGNE_DE_TIRAGE = /^(\d{1,3})(?:\s*[–-]\s*\d{1,3})?\s+(\S.*)$/;
const COUPE_DE_COLONNE = /\s(?=\d{1,3}(?:\s*[–-]\s*\d{1,3})?\s+[A-Za-z])/;
function variantesDuChoixDuMJ(d, racine, paragraphes) {
  const ou = paragraphes.findIndex((p) => CHOIX_DU_MJ.test(p));
  if (ou < 0) return [];
  const palier = new RegExp(RARETE, "i").exec(String(d.rarity || ""));
  if (!palier) return [];
  const rarete = PALIER_DU_MOT(palier[1].toLowerCase());
  let colonnes = 1;
  const lignes = [];
  for (const p of paragraphes.slice(ou + 1)) {
    if (/^\d*d\d+\b/i.test(p) && !lignes.length) { colonnes = Math.max(1, (p.match(DE_EN_TETE) || []).length); continue; }
    if (!LIGNE_DE_TIRAGE.test(p)) { if (lignes.length) break; continue; }
    lignes.push(p);
  }
  const cases = lignes.flatMap((l) => (colonnes > 1 ? l.split(COUPE_DE_COLONNE) : [l]))
    .map((c) => LIGNE_DE_TIRAGE.exec(c.trim())).filter(Boolean)
    .map((m) => ({ de: Number(m[1]), mot: m[2].trim() }))
    .sort((a, b) => a.de - b.de);
  if (cases.length < 2) return [];
  return cases.map(({ mot: ligne }) => {
    const { mot, detail } = premiereColonne(ligne);
    return { mot, rarete, nom: `${racine} (${mot})`, ...(detail ? { detail } : {}) };
  });
}
const MESURE = /^\d[\d,.]*\s*[A-Za-z.]+(?:\s*×\s*\d[\d,.]*\s*[A-Za-z.]+)?/;
const MORCEAU = /\d[\d,.]*(?:\s*×\s*\d[\d,.]*)?\s*[A-Za-z.]+|[A-Za-z][A-Za-z' -]*[A-Za-z]/g;
function premiereColonne(ligne) {
  const s = String(ligne).trim();
  let mot;
  if (/^\d/.test(s)) mot = (MESURE.exec(s) || [s])[0];
  else if (/\d/.test(s)) mot = s.slice(0, s.search(/\d/)).trim();
  else mot = s.split(/\s+/)[0];
  const reste = s.slice(mot.length).trim();
  const detail = (reste.match(MORCEAU) || []).map((x) => x.trim()).join(" · ");
  return { mot, detail };
}
const CHOIX_NOMME = /\bGM chooses\b[^.]*?\b(?:randomly determines?|determines? (?:it |them )?randomly)\b/i;
const TITRE_DE_SECTION = /^([A-Z][a-z']+)\.\s+\S/;
const COUPE_DE_SECTION = /(?<=[.!?])\s+(?=[A-Z][a-z']+\.\s)/;
function sectionsNommees(d, paragraphes) {
  const nom = String(d.name || "").trim();
  const texte = String(d.description || "");
  if (!nom || !CHOIX_NOMME.test(texte)) return null;
  const exemple = new RegExp(`${nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\(([^)]+)\\)`, "i").exec(texte);
  if (!exemple) return null;
  const motDeLExemple = exemple[1].trim().toLowerCase();
  for (let i = 0; i < paragraphes.length; i += 1) {
    const morceaux = paragraphes[i].split(COUPE_DE_SECTION).map((x) => x.trim()).filter(Boolean);
    const titres = morceaux.map((m) => TITRE_DE_SECTION.exec(m));
    if (morceaux.length < 2 || titres.some((t) => !t)) continue;
    if (!titres.some((t) => t[1].toLowerCase() === motDeLExemple)) continue;
    return { index: i, sections: morceaux.map((texteDeSection, k) => ({ mot: titres[k][1], texte: texteDeSection })) };
  }
  return null;
}
function variantesNommees(d, racine, paragraphes) {
  const nommees = sectionsNommees(d, paragraphes);
  if (!nommees) return [];
  const palier = new RegExp(RARETE, "i").exec(String(d.rarity || ""));
  if (!palier) return [];
  const rarete = PALIER_DU_MOT(palier[1].toLowerCase());
  return nommees.sections.map(({ mot }) => ({ mot, rarete, nom: `${racine} (${mot})` }));
}
const TETE_COLLEE = /(?<=[.!?])\s+(?=[A-Z][^.()\n]{0,40}?\s*\((?:Very Rare|Legendary|Uncommon|Common|Rare)\)\.\s)/g;
function paragraphesDe(texte) {
  return String(texte || "").split(/\n+/).flatMap((p) => p.split(TETE_COLLEE)).map((x) => x.trim()).filter(Boolean);
}
export function nomDUneVariante(data, mot) {
  const v = variantesDe(data).find((x) => x.mot === mot);
  const nom = v ? v.nom : `${String((data && data.name) || "").trim()} (${mot})`;
  return nom.length <= NOM_MAX ? nom : `${nom.slice(0, NOM_MAX - 1)}…`;
}
const EST_UN_TIRAGE = /^\d+d\d+\b/i;
const EST_UNE_LIGNE_DE_TIRAGE = /^\d{1,3}\s*[–-]\s*\d{1,3}\s|^\d{1,3}\s/;
export function texteDUneVariante(data, mot) {
  const d = data || {};
  const texte = String(d.description || "");
  const variantes = variantesDe(d);
  const choisie = variantes.find((v) => v.mot === mot);
  if (!choisie) return texte;
  const autres = variantes.filter((v) => v !== choisie);
  const paras = paragraphesDe(texte);
  const nommees = sectionsNommees(d, paras);
  if (nommees && nommees.sections.length === variantes.length
      && nommees.sections.every((s, k) => s.mot === variantes[k].mot)) {
    const sienne = nommees.sections.find((s) => s.mot === choisie.mot);
    const motsDesAutres = nommees.sections.filter((s) => s !== sienne).map((s) => s.mot);
    return paras.map((p, i) => (i === nommees.index ? sienne.texte : p))
      .filter((p) => !motsDesAutres.some((m) => p.startsWith(`${m} `)))
      .join("\n\n");
  }
  const mots = (v) => v.mot.split(/\s+or\s+/i).map((m) => m.toLowerCase());
  const parle = (p, v) => mots(v).some((m) => new RegExp(`(^|[\\s(])${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([\\s).,]|$)`, "i").test(p));
  const tete = new RegExp(`^([A-Z][^.()\\n]{0,40}?)\\s*\\((Very Rare|Legendary|Uncommon|Common|Rare)\\)\\.\\s`);
  const proprietaire = [];
  let courant = null;
  paras.forEach((p, i) => {
    const m = tete.exec(p);
    const suivant = paras[i + 1] || "";
    if (m) courant = m[1].trim();
    else if (EST_UN_TIRAGE.test(p) || EST_UN_TIRAGE.test(suivant)) courant = null;
    proprietaire.push(courant);
  });
  const rangee = new RegExp(`^([^\\d()]+?)\\s*(?:\\(([^)]+)\\))?\\s+\\d.*?\\s(Very Rare|Legendary|Uncommon|Common|Rare)$`, "i");
  const dansUnTirage = (i) => { for (let k = i - 1; k >= 0; k -= 1) { if (EST_UN_TIRAGE.test(paras[k])) return true; if (!EST_UNE_LIGNE_DE_TIRAGE.test(paras[k])) return false; } return false; };
  let deuxColonnes = false;
  return paras.filter((p, i) => {
    if (proprietaire[i] && proprietaire[i] !== choisie.mot) return false;
    if (rangee.test(p) && !EST_UN_TIRAGE.test(p)) {
      const autre = autres.some((v) => parle(p, v)) && !parle(p, choisie);
      if (autre) return false;
    }
    if (EST_UNE_LIGNE_DE_TIRAGE.test(p) && dansUnTirage(i)) return parle(p, choisie) || !autres.some((v) => parle(p, v));
    return true;
  }).map((p) => {
    if (EST_UN_TIRAGE.test(p)) {
      const moitie = /^(.+?)\s+\1$/.exec(p);
      deuxColonnes = Boolean(moitie);
      return moitie ? moitie[1] : p;
    }
    if (!deuxColonnes || !EST_UNE_LIGNE_DE_TIRAGE.test(p)) { if (!EST_UNE_LIGNE_DE_TIRAGE.test(p)) deuxColonnes = false; return p; }
    const cases = p.split(COUPE_DE_COLONNE);
    return cases.find((c) => parle(c, choisie)) || p;
  }).join("\n\n");
}
const LIGNE_DE_PARCHEMIN = /^(Cantrip|\d)\s+(Very Rare|Legendary|Uncommon|Common|Rare)\s+(\d+)\s+\+(\d+)$/i;
const EN_TETE_DE_PARCHEMIN = /^Spell Level\s+Rarity\s+Save DC\s+Attack Bonus$/i;
export function raretesDuParchemin(data) {
  const vus = new Map();
  for (const p of paragraphesDe(data && data.description)) {
    const m = LIGNE_DE_PARCHEMIN.exec(p);
    if (!m) continue;
    const niveau = /cantrip/i.test(m[1]) ? 0 : Number(m[1]);
    if (!vus.has(niveau)) {
      vus.set(niveau, { niveau, rarete: PALIER_DU_MOT(m[2].toLowerCase()), dc: Number(m[3]), attaque: Number(m[4]) });
    }
  }
  return [...vus.values()].sort((a, b) => a.niveau - b.niveau);
}
export function estPlanParchemin(data) {
  return raretesDuParchemin(data).length >= 2;
}
export function nomDUnParchemin(nomPlan, nomSort) {
  const tete = String(nomPlan || "").trim();
  const sort = String(nomSort || "").trim();
  const nom = sort ? `${tete} (${sort})` : tete;
  return nom.length <= NOM_MAX ? nom : `${nom.slice(0, NOM_MAX - 1)}…`;
}
export function texteDUnParchemin(data, niveau) {
  const texte = String((data && data.description) || "");
  const lignes = raretesDuParchemin(data);
  if (!lignes.some((l) => l.niveau === niveau)) return texte;
  let enTeteVu = false;
  return paragraphesDe(texte).filter((p) => {
    if (EN_TETE_DE_PARCHEMIN.test(p)) { const garde = !enTeteVu; enTeteVu = true; return garde; }
    const m = LIGNE_DE_PARCHEMIN.exec(p);
    if (!m) return true;
    return (/cantrip/i.test(m[1]) ? 0 : Number(m[1])) === niveau;
  }).join("\n\n");
}
