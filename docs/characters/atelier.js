/* L'atelier : ce que l'écran Blueprint du builder (x5-ecran.js) et ses règles de craft (craft.js) demandent, dit avec le
   catalogue de la fiche. Le builder lit les « records » de ses couches ; la boutique de la fiche tient les mêmes faits sous une
   autre forme (outils/regles.py) : ici on les lui rend. Et dans l'autre sens : ce qu'un nom d'objet crafté dit de sa recette,
   pour que la fiche sache ce qu'il vaut, ce qu'il pèse et ce qu'il fait. Aucun écran ici. */
import A from "./arsenal.js";
import { ouvertureX5, coteDUneVariante, coteDUnObjetCrafte, recordDUneVariante, bonusDe, subtypeAccepte, prixEnPO } from "./craft.js";
import { variantesDe, estPlanParchemin, nomCrafte, texteDUneVariante } from "./objet-crafte.js";
import { PALIERS_SRFH } from "./bareme-srfh.js";
import { pieceDuPlan, nomDUnePiece, texteDUnePiece, lireLaCreature } from "./soulforge.js";

const rec = (data) => ({ name: data.name, data }), or = (c) => (c == null ? "" : `${c / 100} GP`);
/** bases : armes, armures, bouclier, munitions ; items : les objets magiques ; plans : ceux qui existent en plusieurs variantes */
const T = { B: null, bases: [], items: [], plans: [], parNom: new Map(), base: new Map(), variante: new Map() };

/** Le catalogue de la boutique, une fois lu. */
export function ouvrirLAtelier(B) {
  if (T.B === B) return T;
  const o = B.objets, prix = (n) => or(o[n]?.prix);
  T.B = B;
  T.bases = [...Object.entries(A.armes).map(([n, a]) => rec({ name: n, category: "weapon", cost: prix(n), weapon_category: a.cat.toLowerCase(), weapon_range: a.loin ? "ranged" : "melee" })),
    ...Object.entries(A.armures).map(([n, a]) => rec({ name: n, category: "armor", cost: prix(n), armor_category: a.cat.toLowerCase() })),
    ...(o.Shield ? [rec({ name: "Shield", category: "armor", cost: prix("Shield"), armor_category: "shield" })] : []),
    ...Object.entries(o).filter(([, a]) => a.lot && !a.cat && a.prix).map(([n, a]) => rec({ name: n, cost: or(a.prix), pack: a.lot }))];
  T.items = Object.entries(o).filter(([, a]) => a.cat).map(([n, a]) => rec({ name: n, rarity: a.m || "", category: a.cat, subtype: a.st || null, description: a.x || "" }));
  T.plans = T.items.filter((r) => variantesDe(r.data).length >= 2);
  T.parNom = new Map(T.items.map((r) => [r.data.name, r])); T.base = new Map(T.bases.map((r) => [r.data.name, r]));
  T.variante = new Map(T.plans.flatMap((plan) => variantesDe(plan.data).map((v) => [v.nom, { plan, variante: v }])));
  return T;
}
export const atelier = () => T;
/** Les armes et les armures sur lesquelles se bâtit un type du livre : « Any Medium or Heavy », « Longsword ». */
export const basesDuType = (st) => T.bases.filter((b) => b.data.category && subtypeAccepte(st, b.data)).map((b) => b.data.name);

/* ── le Soulforging : trois plans, Essence, Catalyst et Soulgem ── */
/** plans : par nom ; creatures, parts, gemmes : par nom aussi, dans la forme que les fiches du builder lisent */
const FORGE = { plans: new Map(), creatures: new Map(), parts: new Map(), gemmes: new Map() };
const parNom = (l) => new Map(l.map((data) => [data.name, { slug: data.name, name: data.name, data }]));
/** Le catalogue de la forge (page/forge.js), une fois lu. */
export function ouvrirLaForge(C) {
  const objets = Object.entries(C.objets);
  FORGE.plans = parNom(objets.filter(([, a]) => a.plan).map(([name, a]) => ({ name, description: a.x, blueprint: { yields: a.plan } })));
  FORGE.gemmes = parNom(objets.filter(([, a]) => a.gemme).map(([name, a]) => ({ name, value_gp: a.gemme, fh: a.fh, cost: `${(a.prix / 100).toLocaleString("en-US")} GP` })));
  FORGE.creatures = parNom(C.creatures.map(([name, creature_type, cr]) => ({ name, creature_type, cr })));
  FORGE.parts = parNom(C.parts.map(([name, creature, creature_type, cr, pp, power, effect, fits, description]) => ({ name, creature, creature_type, cr, pp, power, effect, fits, description })));
}
/** Une soulgem dit sa pierre dans sa note, la seule chose qui la suive jusque dans le sac commun. */
const GEMME = "Gem: ";
export const noteDeGemme = (nom) => GEMME + nom;
export const gemmeDite = (note) => (note?.startsWith(GEMME) ? note.slice(GEMME.length) : null);
/** « Soulgem (Ogre) » : ce que le nom d'une pièce de la forge en dit ; null pour tout autre nom.
    @returns {{piece:string, creature?:object, part?:object}|null} */
export function pieceDe(nom) {
  const m = /^(Essence|Catalyst|Soulgem) \((.+)\)$/.exec(nom), plan = m && FORGE.plans.get(m[1]); if (!plan) return null;
  const piece = pieceDuPlan(plan.data), de = (piece === "catalyst" ? FORGE.parts : FORGE.creatures).get(m[2]);
  return !de ? null : piece === "catalyst" ? { piece, part: de.data } : { piece, creature: lireLaCreature(de) };
}
const articleDePiece = (p) => ({ fh: 1, piece: p.piece, x: texteDUnePiece({ piece: p.piece, creature: p.creature, catalyseur: p.part }) });
/** Ce que les fiches de la forge consultent ; `sac` : ce qu'il a sous la main, pour se servir d'abord dans ses gemmes et ses Essences. */
export function vivier(sac) {
  const tenues = (clef) => { const m = new Map(); for (const o of sac) { const k = clef(o); if (k) m.set(k, (m.get(k) || 0) + o.qte); } return m; };
  const gemmesTenues = tenues((o) => FORGE.gemmes.has(o.nom) && o.nom); // une gemme d'un livre ne s'achète pas ici, mais celle qu'il a déjà sert
  return { creatures: [...FORGE.creatures.values()], catalyseurs: [...FORGE.parts.values()], gemmes: [...FORGE.gemmes.values()].filter((g) => g.data.fh || gemmesTenues.has(g.name)),
    gemmesTenues, essencesTenues: tenues((o) => { const p = pieceDe(o.nom); return p?.piece === "essence" && p.creature.nom; }) };
}

/** Ce que l'écran Blueprint ouvre pour cet article, comme dans le builder ; null s'il s'achète tel quel. */
export function ouverture(nom) {
  const forge = FORGE.plans.get(nom); if (forge) return pieceDuPlan(forge.data) ? { plan: forge, choix: {} } : null;
  const r = T.parNom.get(nom);
  return !r || estPlanParchemin(r.data) || pieceDuPlan(r.data) ? null : ouvertureX5(r, T.items, T.bases);
}

/** Ce que vaut un objet fini, par sa rareté : la table du SRD, la moitié pour une potion. */
const TABLE = new Map(PALIERS_SRFH.filter((p) => p.srd).map((p) => [p.nom.toLowerCase(), p.valeur]));
export function valeurDe(record) {
  const d = record?.data || {}, v = TABLE.get(String(d.rarity || "").split("(")[0].trim().toLowerCase());
  return { cout: Number.isFinite(v) ? `${(d.category === "potion" ? v / 2 : v).toLocaleString("en-US")} GP` : null };
}

/** Un choix fait sur l'écran : le même pas que dans le builder (equipment-step.mjs), à une différence près : une autre base
    garde les pouvoirs qu'elle accepte encore (le builder les ôte tous), pour que « Flame Tongue » ouvert depuis son jeton
    reste une lame de feu quand on choisit l'arme. @param f {plan, choix, alerte} */
export function choisir(f, organe, valeur) {
  if (organe === "PLAN") {
    const autre = T.plans.find((r) => r.data.name === valeur), { status, qte, destination } = f.choix;
    return autre ? { plan: autre, choix: { status, qte, destination }, alerte: "" } : f;
  }
  const c = { ...f.choix };
  if (organe === "PRIX") c.prix = String(valeur || "").trim() || null;
  else if (["ITEM", "BONUS", "POWER 1", "POWER 2", "VARIANT", "STATUS", "QTY"].includes(organe)) c.prix = null;
  if (organe === "QTY") c.qte = Number(valeur) || 1;
  if (organe === "ITEM") { const b = T.base.get(valeur); c.base = valeur; c.pouvoirs = (c.pouvoirs || []).filter((n) => n && b && subtypeAccepte(T.parNom.get(n)?.data.subtype, b.data)); }
  else if (organe === "BONUS") c.bonus = valeur || null;
  else if (organe === "VARIANT") c.variante = valeur;
  else if (organe === "POWER 1" || organe === "POWER 2") {
    const p = [...(c.pouvoirs || [])];
    p[organe === "POWER 1" ? 0 : 1] = valeur || null;
    c.pouvoirs = p.filter((x, i) => x || i === 0).slice(0, 2);
  } else if (organe === "STATUS") c.status = valeur;
  else if (organe === "SEND TO") c.destination = valeur;
  /* les fiches de la forge : un autre filtre est une autre grille ; une autre gemme garde la créature choisie */
  else if (organe === "SORT") c.sort = valeur;
  else if (organe === "PAGE") c.page = Number(valeur);
  const filtre = { RARITY: "rarete", "CREATURE TYPE": "type", CREATURE: "creature", GEM: "gemme" }[organe];
  if (filtre) { c[filtre] = valeur; c.page = null; if (organe !== "GEM") c.sort = null; if (organe === "CREATURE TYPE") c.creature = null; }
  return { ...f, choix: c, alerte: "" };
}

/** Le nom de ce que l'écran envoie : « Longsword +1 (Flame Tongue) », « Belt of Giant Strength (Hill) », comme dans le builder. */
export const nomDeLEnvoi = (e) => (e.piece ? nomDUnePiece(e.plan.name, (e.creature || e.catalyseur).name) : e.variante ? e.variante.nom : nomCrafte({ base: e.base.data.name, bonus: e.bonus ? e.bonus.mot : null, pouvoirs: e.pouvoirs.map((p) => p.data.name) }));
/** Ce qu'il coûte, en pièces de cuivre. */
export const cuivreDe = (c) => (c ? (c.pp || 0) * 1000 + (c.gp || 0) * 100 + (c.sp || 0) * 10 + (c.cp || 0) : 0);

/** Ce que le nom d'un objet crafté dit de sa recette ; null pour un nom du catalogue ou un nom libre. */
export function recetteDe(nom) {
  if (!T.B || T.B.objets[nom] || pieceDe(nom)) return null;
  const v = T.variante.get(nom); if (v) return v;
  const m = /^(.+?)(?: (\+[1-3]))?(?: \(([^()]+)\))?$/.exec(nom), base = m && T.base.get(m[1]);
  if (!base || (!m[2] && !m[3])) return null;
  const pouvoirs = (m[3] ? m[3].split(", ") : []).map((n) => T.parNom.get(n));
  if (pouvoirs.some((p) => !p || !subtypeAccepte(p.data.subtype, base.data))) return null;
  const plan = T.items.find((i) => bonusDe(i).length && subtypeAccepte(i.data.subtype, base.data)) || null;
  return plan || !m[2] ? { base, bonus: m[2] || null, pouvoirs, plan } : null;
}
const tete = (r) => { const a = T.B.objets[r.data.name]; return `${r.data.name}. ${(a?.x || "").trim()}`; };
/** L'article d'un objet crafté, dans la forme de la boutique : rareté, harmonisation, prix en cuivre, poids, texte, place. */
export function articleCrafte(nom) {
  const p = pieceDe(nom); if (p) return articleDePiece(p);
  const r = recetteDe(nom); if (!r) return null;
  const o = T.B.objets;
  if (r.variante) {
    const a = o[r.plan.data.name], fini = recordDUneVariante(r.plan, r.variante.mot), cote = coteDUneVariante({ variante: r.variante, valeur: prixEnPO(valeurDe(fini).cout || ""), qte: 1 });
    return { m: r.variante.rarete, cat: a.cat, ...(a.livre ? { livre: a.livre } : {}), x: a.livre ? a.x : texteDUneVariante(r.plan.data, r.variante.mot), ...(a.at ? { at: 1 } : {}), ...(a.place ? { place: a.place } : {}), ...(a.boire ? { boire: 1 } : {}),
      ...(cote.legal ? { prix: Math.round(cote.venteUnitaire * 100) } : {}), ...(a.cat === "potion" ? { lb: 0.5 } : {}) };
  }
  const livre = r.pouvoirs.map((p) => o[p.data.name]?.livre).find(Boolean);
  const a = o[r.base.data.name] || {}, cote = coteDUnObjetCrafte({ base: r.base, plan: r.plan, bonus: r.bonus, pouvoirs: r.pouvoirs });
  return { m: cote?.legal ? cote.categorie : "", cat: r.plan?.data.category || "weapon", x: [...(r.bonus && r.plan ? [(o[r.plan.data.name]?.x || "").trim()] : []), ...r.pouvoirs.map(tete)].filter(Boolean).join("\n\n"),
    ...(r.pouvoirs.some((p) => o[p.data.name]?.at) ? { at: 1 } : {}), ...(livre ? { livre } : {}), ...(a.place ? { place: a.place } : {}), ...(a.lb != null ? { lb: a.lb } : {}), ...(a.lot ? { lot: a.lot } : {}),
    ...(cote?.legal ? { prix: Math.round(cote.venteUnitaire * 100 * (a.lot || 1) / cote.lot) } : {}) };
}
