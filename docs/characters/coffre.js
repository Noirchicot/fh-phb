/* ══ CE QU'IL POSSÈDE ══════════════════════════════════════════════════════════
   Le corps, le sac, la bourse, le sac commun de la campagne et le catalogue de la boutique. Aucun écran ici : Gear, Pack et
   Wares lisent ces données et demandent ces gestes. */
import { F, habille, inviter } from "./etat.js";
import { fait, portes } from "./calcul.js";
import { peutPayer, payerAvecMonnaie, enCuivre } from "./monnaie.js";
import { reserve, table } from "./transport.js";
import OBJETS from "./objets.js";
import A from "./arsenal.js";
import { ouvrirLAtelier, ouvrirLaForge, articleCrafte, recetteDe, basesDuType, gemmeDite } from "./atelier.js";
import { apresFateHand, catalogueDuLivre } from "./catalogue-livre.js";

export const PIECES = [["pp", "PP", "Platinum", 10], ["gp", "GP", "Gold", 1], ["sp", "SP", "Silver", 0.1], ["cp", "CP", "Copper", 0.01]];
/** boites : ce qu'il porte ; col : l'objet dans le collecteur de Gear, colDe : la case d'où il vient ; bourse : la page où elle
    est ouverte ; tally : la liste d'achats, payée d'un coup */
export const G = { boites: {}, col: null, colDe: null, dest: "backpack", sacs: { backpack: [] }, poches: [], or: { pp: 0, gp: 0, sp: 0, cp: 0 }, bourse: false, tally: [] };
export const total = () => Math.floor(enCuivre(G.or) / 100);

/** Le corps, le sac et la bourse du personnage ouvert, puis ce que le serveur a gardé. */
export function initGear(garde) {
  const d = structuredClone(F.gear || { or: {}, boites: {}, pack: [] });
  Object.assign(G, { boites: d.boites, col: null, colDe: null, dest: "backpack", sacs: { backpack: d.pack }, poches: [], or: { pp: 0, gp: 0, sp: 0, cp: 0, ...d.or }, bourse: false, tally: [] }); delete G.recus; Object.assign(G, garde);
  /* l'essai d'avant gardait un « Party bag » que personne d'autre ne voyait : ses objets reviennent dans le sac */
  if (G.sacs.party?.length) G.sacs.backpack.push(...G.sacs.party);
  G.sacs = { backpack: G.sacs.backpack }; G.bourse = false; G.poches = pochesSaines(G.poches); deborder(G.sacs.backpack, G.poches);
  commun.lu = false; commun.tout = []; commun.groupe = commun.porteur = commun.porteurs = commun.sacs = null;
  hote = null; inviter(false);
  habille(G.boites);
}

/* ── à qui est ce qu'on regarde : le personnage, ou un de ses sidekicks (Eric, 31/12 : « Ils peuvent avoir un gear et un pack ») ──
   Gear, Pack et Wares ne connaissent que G. Pour un sidekick, on met de côté ce que porte le personnage et G reçoit ce que porte
   le sidekick ; au retour, chacun reprend le sien. Pendant ce temps, rien de ce qu'il porte ne touche aux chiffres du personnage,
   et le sac commun reste celui du personnage. */
let hote = null; // { moi : ce que porte le personnage, qui : { id, nom, str, G, depose, soigne } }
const NU = () => ({ boites: {}, sacs: { backpack: [] }, poches: [], or: { pp: 0, gp: 0, sp: 0, cp: 0 } });
const lesSiennes = (g) => ({ boites: g.boites, sacs: { backpack: g.sacs.backpack }, poches: g.poches, or: g.or });
/** Le sidekick dont le Gear est ouvert, ou null : c'est alors celui du personnage. */
export const porteur = () => hote?.qui ?? null;
/** Ce que porte le personnage, même pendant qu'on regarde un sidekick : c'est ce que la campagne garde sous G. */
export const duPersonnage = () => (hote ? hote.moi : G);
/** Ce que porte le sidekick ouvert, tel qu'il est maintenant ; null chez le personnage. */
export const duPorteur = () => (hote ? lesSiennes(G) : null);
/** Ouvre le Gear d'un sidekick, ou revient à celui du personnage (null). Le collecteur se vide d'abord là où il était. */
export function chez(qui) {
  if (!qui && !hote) return;
  rendre(); G.tally = [];
  if (hote) { hote.qui.depose(lesSiennes(G)); Object.assign(G, hote.moi); hote = null; inviter(false); }
  if (!qui) return habille(G.boites);
  const g = qui.G && typeof qui.G === "object" ? qui.G : {}, or = { ...NU().or, ...(g.or && typeof g.or === "object" ? g.or : {}) };
  hote = { moi: { ...G }, qui };
  Object.assign(G, { boites: g.boites && typeof g.boites === "object" ? g.boites : {}, sacs: { backpack: Array.isArray(g.sacs?.backpack) ? g.sacs.backpack : [] }, poches: pochesSaines(g.poches), or, col: null, colDe: null, dest: "backpack", bourse: false, tally: [] }); deborder(G.sacs.backpack, G.poches);
  inviter(true);
}
/** Passe un objet à un autre : du personnage à un sidekick, d'un sidekick au personnage ou à un autre. `vers` : l'id du
    sidekick, ou null pour le personnage. L'objet a déjà quitté sa place. */
export function confier(o, vers, sidekicks) {
  const chezQui = vers == null ? hote?.moi : sidekicks.find((s) => s.id === vers);
  if (!chezQui) return false;
  if (vers == null) { ranger({ ...o, sac: undefined }, chezQui.sacs.backpack, chezQui.poches); return true; }
  const g = chezQui.G && typeof chezQui.G === "object" ? chezQui.G : NU(), sac = Array.isArray(g.sacs?.backpack) ? g.sacs.backpack : [], poches = pochesSaines(g.poches);
  ranger({ ...o, sac: undefined }, sac, poches); chezQui.depose({ ...NU(), ...g, sacs: { backpack: sac }, poches }); return true;
}

/* ── les sacoches : le sac se range en sections, comme dans le builder. G.poches est leur ordre sur la roue. « depot » est
   « Backpack - drop », là où arrive tout ce qu'on lui envoie, et « party » le premier sac commun, « Party - drop » : ces deux-là
   ne se renomment ni ne s'effacent (Eric, 01/01). Les autres sont au joueur, { id, nom, dehors, n } ; n : son nom est d'après le
   01/01 au soir, on n'y touche plus ; dehors : un rangement loin de lui (un cheval,
   un coffre), qui ne pèse pas ; porteur : qui le porte, un nom, pour mémoire. « g… » : un sac commun que le groupe a ajouté ; son nom est au serveur, ici n'est que sa place
   sur la roue. Un objet dit sa sacoche par `sac` ; sans lui, il est dans le drop. ── */
export const DEPOT = "depot", PARTY = "party";
export const auGroupeEst = (p) => p.id === PARTY || p.id[0] === "g";
/** Ce que montre un sac, et ce qu'il tient : au-delà, le drop déborde. */
export const CASES = 12;
const BASES = { depot: "Backpack - Storage", dehors: "External Storage", party: "Party - Storage" };
/* les noms que la fiche donnait avant : ils prennent le nouveau. Un nom choisi par le joueur reste. */
const AVANT = { depot: /^(?:(?:Backpack|Storage)(?: \d+)?)?$/, dehors: /^(?:Storage(?: \d+)?)?$/, party: /^Party bag(?: \d+)?$/ };
/** Le premier nom libre : « Backpack - Storage 1 », 2, 3… */
export const nomNeuf = (genre, pris) => { let n = 1; while (pris.includes(`${BASES[genre]} ${n}`)) n++; return `${BASES[genre]} ${n}`; };
const rangDeId = (x) => Number(/^s(\d+)$/.exec(x.id)?.[1]) || 0;
/** Une sacoche neuve, à placer sur la roue. */
export const pocheNeuve = (genre, poches) => ({ id: "s" + (Math.max(0, ...poches.map(rangDeId)) + 1), nom: nomNeuf(genre, poches.map((p) => p.nom)), n: 1, ...(genre === "dehors" ? { dehors: true } : {}) });
/* « Quand un drop est plein on déborde sur les autres sacs, s'il n'en existe pas tu en crée un » (Eric, 01/01) : les sacs qu'il porte,
   dans l'ordre où il les a créés, jamais un rangement loin de lui. */
const portees = (poches) => poches.filter((p) => p.id !== DEPOT && !auGroupeEst(p) && !p.dehors).sort((a, b) => rangDeId(a) - rangDeId(b));
const sacoche = (o, poches) => (o.sac && poches.some((p) => p.id === o.sac) ? o.sac : DEPOT);
const nombreDans = (id, l, poches) => l.filter((o) => sacoche(o, poches) === id).length;
function deborder(l, poches) {
  for (const o of l.filter((o) => sacoche(o, poches) === DEPOT).slice(CASES)) {
    let p = portees(poches).find((p) => nombreDans(p.id, l, poches) < CASES);
    if (!p) { const dernier = portees(poches).at(-1) || poches.find((x) => x.id === DEPOT); p = pocheNeuve("depot", poches); poches.splice(poches.indexOf(dernier) + 1, 0, p); }
    o.sac = p.id;
  }
}
function pochesSaines(l) {
  const vus = new Set(), p = (Array.isArray(l) ? l : []).filter((x) => x && typeof x.id === "string" && !vus.has(x.id) && vus.add(x.id))
    .map((x) => (x.id === DEPOT || auGroupeEst(x) ? { id: x.id } : { id: x.id, nom: String(x.nom ?? "").slice(0, 22), n: x.n ? 1 : 0, ...(x.dehors ? { dehors: true, ...(typeof x.porteur === "string" && x.porteur.trim() ? { porteur: x.porteur.trim().slice(0, 60) } : {}) } : {}) }));
  for (const x of p.filter((x) => x.n === 0).sort((a, b) => rangDeId(a) - rangDeId(b))) { const g = x.dehors ? "dehors" : "depot"; if (AVANT[g].test(x.nom.trim())) x.nom = nomNeuf(g, p.map((y) => y.nom)); x.n = 1; }
  if (!vus.has(DEPOT)) p.unshift({ id: DEPOT }); if (!vus.has(PARTY)) p.push({ id: PARTY });
  return p;
}
/** La sacoche où il est ; le sac, si la sienne n'existe plus. */
export const pocheDe = (o) => sacoche(o, G.poches);
const auLoin = (o) => Boolean(o.sac && G.poches.find((p) => p.id === o.sac)?.dehors);
/** Ce qu'il porte dans son sac, et ce qu'il a laissé dans un rangement loin de lui. */
export const surLui = () => G.sacs.backpack.filter((o) => !auLoin(o)), laisses = () => G.sacs.backpack.filter(auLoin);

/* ── les places du corps ── */
const PLACES = { fourreau: ["fourreau1", "fourreau2", "fourreau3", "fourreau4"], torse: ["torse1", "torse2", "torse3"], tete: ["tete1", "tete2"], ceinture: ["ceinture"], pied: ["pied1", "pied2"], poche: ["poche1", "poche2", "poche3", "poche4"] };
const placeDe = (o) => { const x = fait(o), a = article(o.nom); return a?.place || (x.arme || x.bouclier || /^(Ring|Staff|Wand|Rod|Bracers|Gloves|Gauntlets)\b/.test(o.nom) ? "fourreau" : x.armure || /^(Cloak|Cape|Robe|Mantle)\b|Clothes/.test(o.nom) ? "torse" : /^Belt\b/.test(o.nom) ? "ceinture" : /^(Boots|Slippers)\b/.test(o.nom) ? "pied" : null); };
/** La première case libre pour lui : la sienne, sinon une autre qui le laisse à portée de main. */
export const libre = (o) => { const p = o && placeDe(o); return [...(PLACES[p] || []), ...(p && p !== "fourreau" ? [] : PLACES.fourreau), ...(p && p !== "fourreau" ? [] : PLACES.torse), "ceinture", ...PLACES.poche].find((k) => !G.boites[k]); };
export const sePorte = (o) => Boolean(o.porte || placeDe(o));

/* ── ranger, prendre ── */
/** Deux exemplaires du même objet s'empilent ; un objet harmonisé ou verrouillé reste à part. Sans sacoche dite, il va au drop ; plein,
    le drop déborde, d'abord sur la pile du même objet. @returns l'objet, tel qu'il est dans le sac */
export function ranger(o, l = G.sacs.backpack, poches = G.poches) {
  const pile = (sac) => l.find((x) => x.nom === o.nom && sacoche(x, poches) === sac && gemmeDite(x.note) === gemmeDite(o.note) && !x.attuned && !x.locked && !o.attuned && !o.locked && !x.ch && !o.ch); // la même sacoche ; un objet entamé reste à part
  const la = sacoche(o, poches); let m = pile(la);
  if (!m && la === DEPOT && nombreDans(DEPOT, l, poches) >= CASES) for (const p of portees(poches)) if ((m = pile(p.id))) break;
  if (m) { m.qte += o.qte; return m; }
  l.push({ ...o, equipped: false, ...(sePorte(o) ? { porte: true } : {}) }); const neuf = l.at(-1); deborder(l, poches); return neuf;
}
export function retirer(o, n = o.qte, l = G.sacs.backpack) { if (o.qte > n) o.qte -= n; else l.splice(l.indexOf(o), 1); }
/** Met sur le corps un objet du sac, un seul de la pile ; une armure ou un bouclier remplace celui qu'il porte. @returns la case, ou null si tout est pris */
export function porter(o) {
  const x = fait(o), deja = (x.armure || x.bouclier) && Object.keys(G.boites).find((c) => { const y = G.boites[c]; return y && !y.locked && /^(torse|fourreau)/.test(c) && (x.armure ? fait(y).armure : fait(y).bouclier); });
  const k = deja || libre(o); if (!k) return null;
  const lance = x.arme?.p.includes("Thrown"); // un lot de javelines se porte ensemble
  retirer(o, lance ? o.qte : 1); if (deja) { ranger(G.boites[deja]); delete G.boites[deja]; } // sa place au sac est libre d'abord
  G.boites[k] = { ...o, sac: undefined, qte: lance ? o.qte : 1, equipped: true }; habille(G.boites); return k;
}

/** Pose un objet du sac sur la case choisie, avec toute sa pile : ce qu'on glisse est ce qui bouge. */
export function poserSur(o, k) { if (G.boites[k]) return null; retirer(o); G.boites[k] = { ...o, sac: undefined, equipped: true }; habille(G.boites); return k; }
/** Sort l'objet du collecteur de Gear : sur la case d'où il vient, sinon une autre qui lui va, sinon dans le sac. */
export function rendre() {
  const o = G.col; if (!o) return;
  const k = G.colDe && !G.boites[G.colDe] ? G.colDe : libre(o);
  if (k) G.boites[k] = o; else ranger(o);
  G.col = G.colDe = null;
}

/* ── la boutique : lue une fois, quand on ouvre l'équipement ── */
/** SOCLE : le SRD (boutique.js) ; C : ce que Fate's Hand y ajoute (forge.js) ; L : les livres ouverts à ce personnage, lus au serveur ;
    B : tout ce que la fiche connaît, l'un par-dessus l'autre */
let B = null, SOCLE = null, C = null, demande = null, L = { cle: "", tout: [] }, RAYONS = null, pour = null;
/** Le catalogue : le SRD, puis les livres, puis Fate's Hand. Tous les objets se connaissent partout, seuls les rayons suivent les règles ;
    un nom que deux catalogues portent se lit dans celui qui a priorité, Fate's Hand quand ses règles sont là. */
function compose() {
  const srd = F.rules === "srd", k = `${srd} ${L.cle}`; if (pour === k) return; pour = k;
  const livres = Object.assign({}, ...L.tout.map((l) => l.objets));
  B = { ...SOCLE, objets: srd ? { ...C.objets, ...livres, ...SOCLE.objets } : { ...livres, ...SOCLE.objets, ...C.objets } };
  const garde = srd ? () => true : apresFateHand(livres, C.objets), aEux = L.tout.flatMap((l) => l.rayons.map((r) => ({ nom: r.nom, sous: r.sous.map((s) => ({ nom: s.nom, objets: s.objets.filter((n) => garde(n) && !SOCLE.objets[n]) })).filter((s) => s.objets.length) }))).filter((r) => r.sous.length);
  RAYONS = { tous: mele([...C.rayons, ...aEux]), ici: mele(srd ? aEux : [...C.rayons, ...aEux]) };
  ouvrirLAtelier(B); ouvrirLaForge({ ...C, objets: B.objets });
}
export const boutique = () => (demande ||= Promise.all([import("./boutique.js"), import("./forge.js")]).then(([b, f]) => { SOCLE = b.default; C = f.default; compose(); return B; }, (e) => { demande = null; throw e; }));
/** Lit au serveur ce que ses livres ouverts ajoutent à la boutique. Un livre qui n'a pas répondu se redemande à la prochaine ouverture.
    @returns {Promise<boolean>} si le catalogue a changé */
let enVol = null;
export const lireLesLivres = () => (enVol ||= lesLivres().finally(() => { enVol = null; }));
async function lesLivres() {
  await boutique();
  const lus = await Promise.all((table.livres || []).filter((b) => !b.own).map(async (b) => {
    const cle = `${b.id} ${b.version || ""}`, deja = L.tout.find((l) => l.cle === cle); if (deja) return deja;
    try {
      const u = encodeURIComponent(b.id), noms = await table.etagere(`/${u}`); if (!noms?.ok) return null;
      const w = noms.body.lines.find((x) => x.kind === "wares"); if (!w) return { cle, objets: {}, rayons: [] };
      const r = await table.etagere(`/${u}/${encodeURIComponent(w.id)}`); return r?.ok ? { cle, ...catalogueDuLivre(r.body.data, { id: b.id, name: b.name }) } : null;
    } catch { return null; }
  }));
  const tout = lus.filter(Boolean), cle = tout.map((l) => l.cle).join("|"); if (cle === L.cle) return false;
  L = { cle, tout }; compose(); return tout.some((l) => l.rayons.length);
}
/** Le texte d'un objet de livre vient quand on l'ouvre. `suite` part tout de suite quand rien ne manque. */
export function avecTexte(nom, suite) {
  const nu = nom.replace(/, second$/, "");
  const manque = () => { const r = B && recetteDe(nu), noms = r ? [...(r.pouvoirs || []).map((p) => p.data.name), r.plan?.data.name] : [B && nomDArticle(nu)]; return noms.map((n) => B?.objets[n]).filter((a) => a?.ligne && a.x == null); };
  const lis = () => Promise.all(manque().map(async (a) => { try { const r = await table.etagere(`/${encodeURIComponent(a.livre.id)}/${encodeURIComponent(a.ligne)}`); if (r?.ok) a.x = r.body.data?.description || ""; } catch { /* la carte dit alors qu'elle n'a pas de texte */ } }));
  return manque().length ? lis().then(suite) : suite();
}
const cherche = (n) => B?.objets[n] && n;
/** L'article qu'un nom désigne : « Iron Pot » est « Pot, Iron », « Studded Leather » est « Studded Leather Armor ». */
export function nomDArticle(nom) {
  if (!B) return null;
  const n = nom.replace(/, second$/, "").replace(/’|'/g, "’"), x = fait({ nom: n }), i = n.lastIndexOf(", "), mots = n.split(" ");
  return cherche(n) || (x.plus && !A.baties[n] ? cherche(x.bouclier ? "Shield, +1, +2, or +3" : x.arme ? "Weapon, +1, +2, or +3" : x.armure ? "Armor, +1, +2, or +3" : n.replace(/ \+\d$/, ", +1, +2, or +3")) : null) || cherche(n + " Armor") || (mots.length === 2 && cherche(`${mots[1]}, ${mots[0]}`)) || (i > 0 && cherche(n.slice(0, i))) || Object.keys(B.objets).find((k) => B.objets[k].v?.some(([v]) => v === "=" + n || (mots.length < 3 && v === n))) || null;
}
/** Un objet crafté (« Longsword +1 (Flame Tongue) », « Belt of Giant Strength (Hill) ») n'est pas au catalogue : son article se
    compose de sa recette, avec les règles de craft du builder. */
export const article = (nom) => { const c = B && articleCrafte(nom.replace(/, second$/, "")); if (c) return c; const n = nomDArticle(nom); return n ? B.objets[n] : null; };
/** Les rayons du SRD et ceux de `l`, fondus par nom. */
function mele(l) {
  const r = new Map(SOCLE.rayons.map((x) => [x.nom, x]));
  for (const x of l) {
    const sous = new Map((r.get(x.nom)?.sous || []).map((s) => [s.nom, s]));
    for (const s of x.sous) { const la = sous.get(s.nom)?.objets || [], objets = [...new Set([...la, ...s.objets])]; sous.set(s.nom, { nom: s.nom, objets: la.some((n) => SOCLE.objets[n]) ? objets.sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1)) : objets }); }
    r.set(x.nom, { nom: x.nom, sous: [...sous.values()] });
  }
  return [...r.values()].sort((a, b) => (a.nom < b.nom ? -1 : 1));
}
export const tousRayons = () => { compose(); return RAYONS.tous; };
/** Ce que Wares montre : le SRD et les livres ouverts ; avec Fate's Hand, ses rayons en plus, et ses gemmes d'abord. */
export const rayons = () => { compose(); return RAYONS.ici; };
/** Les bases possibles d'un article bâti sur une arme ou une armure. */
export const basesDe = (a) => (a.livre && a.st ? basesDuType(a.st) : !a.bases ? [] : a.bases === "armes" ? Object.keys(A.armes) : a.bases === "melee" ? Object.keys(A.armes).filter((n) => !A.armes[n].loin) : a.bases === "armures" ? Object.keys(A.armures) : a.bases);
/** Ce que vaut un objet possédé, en cuivre ; null quand rien ne le dit. */
export function valeur(nom, note) {
  const g = gemmeDite(note); if (g) return B?.objets[g]?.prix ?? null; // une soulgem vaut sa pierre
  const c = B && articleCrafte(nom.replace(/, second$/, "")); if (c) return c.prix == null ? null : c.prix / (c.lot || 1);
  const a = article(nom); if (!a) return null;
  const x = fait({ nom }), base = a.m && (x.arme || x.armure || x.bouclier) ? B.objets[nomDArticle(x.base)]?.prix || 0 : 0;
  if (a.plus) return x.plus ? a.plus[x.plus - 1] + base : null;
  if (a.v) { const v = a.v.find(([v]) => nom.endsWith(v.replace(/^=/, ""))); return v ? v[1] : null; }
  return a.prix == null ? null : (a.prix + base) / (a.lot || 1);
}
export const poidsDe = (o) => { const a = article(o.nom); return a?.lb == null ? null : (a.lb / (a.lot || 1)) * o.qte; };
export const pesee = (l) => l.reduce((t, o) => t + (poidsDe(o) || 0), 0);
export const encombrement = () => pesee([...Object.values(G.boites).filter(Boolean), ...surLui()]) + (partDuCommun()?.part || 0); // un rangement loin de lui ne pèse pas ; du sac commun, sa part
/** Le poids qu'il peut porter : 15 livres par point de Force, le double pour qui compte une taille de plus. */
export const capacite = () => (hote ? hote.qui.str * 15 : F.abil[0] * 15 * (F.traits.some(([, l]) => l.some(([n]) => n === "Powerful Build")) ? 2 : 1));
export const lb = (n) => `${Math.round(n * 10) / 10} lb`;

/* ── l'argent ── */
export const enPieces = (c) => ({ gp: Math.floor(c / 100), sp: Math.floor((c % 100) / 10), cp: Math.round(c % 10) });
export const direPrix = (c) => { const p = enPieces(c); return [["gp", "GP"], ["sp", "SP"], ["cp", "CP"]].filter(([k]) => p[k]).map(([k, m]) => `${p[k].toLocaleString("en-US")} ${m}`).join(" ") || "0 GP"; };
export const peut = (c) => c === 0 || peutPayer(G.or, enPieces(c));
export function payer(c) { if (!c) return true; const b = payerAvecMonnaie(G.or, enPieces(c)); if (!b) return false; Object.assign(G.or, b); return true; }
export function encaisser(c) { for (const [k, n] of Object.entries(enPieces(c))) G.or[k] = Math.min(99999, G.or[k] + n); }
/** Un achat arrive dans le sac ; un paquet tout fait s'ouvre, chaque chose à sa place. */
export function recevoir(nom, qte = 1) {
  const a = article(nom), l = a?.dedans ? a.dedans.map(([n, q]) => [n, q * qte]) : [[nom, qte * (a?.lot || 1)]];
  for (const [n, q] of l) ranger({ nom: n, qte: q, equipped: false, attuned: false, locked: false });
  return G.sacs.backpack.find((o) => o.nom === l[0][0]);
}
export const texteDe = (nom) => OBJETS[nom.replace(/, second$/, "")] || article(nom)?.x || null;
/** Les munitions magiques qu'il a sur lui pour cette arme, les plus fortes d'abord : [{ o, plus }]. `type` : « Arrows », « Crossbow Bolts »… */
export const munitionsMagiques = (type) => (!type ? [] : [...Object.values(G.boites).filter(Boolean), ...surLui()].map((o) => ({ o, plus: Number(new RegExp(`^${type} \\+([123])$`).exec(o.nom)?.[1] || 0) })).filter((m) => m.plus).sort((a, b) => b.plus - a.plus));
/** Une munition tirée : une de moins, où qu'elle soit. */
export function tirer(o) { const k = Object.keys(G.boites).find((c) => G.boites[c] === o); if (!k) return retirer(o, 1); if (o.qte > 1) o.qte--; else delete G.boites[k]; }
/** Les charges d'un objet magique, lues dans son texte : combien il en a, et ce qu'il en reprend à l'aube ([dés, faces, fixe], "all", ou rien).
    L'objet garde ce qu'il a dépensé dans `ch` ; sans `ch`, il est plein. @returns {{max:number, aube:(number[]|"all"|null)}|null} */
export function chargesDe(nom) {
  const t = article(nom)?.x || "", max = /\bha(?:s|ve) (\d+) charges\b/.exec(t); if (!max) return null;
  const r = /\bregains? (?:(all)|(\d+)d(\d+)(?: \+ (\d+))?|(\d+)) expended charges?/.exec(t);
  return { max: Number(max[1]), aube: !r ? null : r[1] ? "all" : r[5] ? [0, 0, Number(r[5])] : [Number(r[2]), Number(r[3]), Number(r[4] || 0)] };
}
export const portesDuCorps = () => portes(G.boites);

/* ── le sac commun ──
   C'est l'inventaire de la campagne que le site a déjà (page Party inventory, atelier de Soulforge) : ce que la fiche y
   met s'y voit, et l'inverse. Un personnage sans campagne n'en a pas. */
/** porteurs : qui porte chaque sac, { sac: { carrier, other } } ; null quand le serveur n'en tient qu'un pour tous.
    sacs : ceux que le groupe a ajoutés au premier, [{ id, name }] ; null quand le serveur ne sait pas en tenir plusieurs */
export const commun = { tout: [], lu: false, dit: "", groupe: null, porteur: null, porteurs: null, sacs: null, get items() { return this.tout.filter((i) => aMoi(i) && !piecesDe(i)); } };
export const aUnCommun = () => !hote && Boolean(table.code); // un sidekick n'a pas de part au sac commun
/** Ce que le groupe possède, et ce qui m'y est attribué ; les composants de l'atelier restent à l'atelier. */
export const aMoi = (i) => !i.owner || F.nom.toLowerCase().startsWith(i.owner.toLowerCase());
export const atelier = (i) => i.kind !== "other" || Boolean(i.soulforge) || i.subtype === "gem";
export async function lireCommun() {
  if (!aUnCommun()) return false;
  const code = table.code;
  try { const [r, p] = await Promise.all([reserve("GET", ""), partage("GET")]); if (table.code !== code) return false; if (!r.ok) throw 0; commun.tout = r.body.items; commun.lu = true; commun.dit = ""; reparti(p); } catch { commun.dit = "The party storage did not answer. Try again in a moment."; }
  return commun.lu;
}
/** Combien on en voit dans ce sac commun. */
const tenus = (id) => commun.items.filter((i) => sacDuGroupe(i) === id).length;
export const sacPlein = (id) => tenus(id) >= CASES;
/** Le sac commun qui le reçoit : celui qu'on a choisi, sinon le drop ; plein, le premier qui a de la place ; aucun, un neuf. */
async function sacOuvert(voulu) {
  if (!commun.lu) await lireCommun(); if (!commun.lu || !sacPlein(voulu)) return voulu;
  const place = () => [voulu, PARTY, ...(commun.sacs || []).map((s) => "g" + s.id)].find((id) => !sacPlein(id));
  for (let essai = 0; essai < 2; essai++) { // un autre a pu faire de la place, ou ajouter un sac : on relit avant d'en créer un
    await lireCommun(); const la = place(); if (la || !commun.sacs) return la || voulu;
    if (!(await changerLesSacs({ add: nomNeuf("party", nomsDuGroupe()) }))) return place() || voulu;
  }
  return voulu; // le serveur n'en veut pas d'autre : il reste au sac demandé, sur un second écran
}
export async function deposer(o, poche = PARTY) {
  poche = await sacOuvert(poche);
  try { const r = await reserve("POST", "", { ...(poche === PARTY ? {} : { bag: poche.slice(1) }), name: o.nom, qty: Math.min(999, o.qte), note: o.note || `From ${F.nom}`, kind: "other", subtype: "equipment", owner: null }); if (!r.ok) return false; commun.tout.push(r.body.item); return true; } catch { return false; }
}
/* Qui le porte (Eric, 30/12) : tout le groupe à parts égales, ou celui que la table a choisi ; le serveur le garde, tous lisent la
   même réponse. Un serveur d'avant ne connaît pas cette porte : le sac ne pèse alors sur personne, comme avant. */
const partage = async (methode, corps) => { try { return await table.partage(methode, corps); } catch { return null; } };
const reparti = (p) => { commun.groupe = p?.ok && p.body.group?.length ? p.body.group : null; commun.porteur = commun.groupe ? p.body.carrier : null; commun.porteurs = commun.groupe ? p.body.carriers ?? null : null; if (p?.ok) { commun.sacs = p.body.bags ?? null; placerLesSacs(); } };
/* la roue de ce personnage suit les sacs du groupe : un neuf arrive après les autres, un effacé s'en va */
function placerLesSacs() {
  const g = duPersonnage(), ids = (commun.sacs || []).map((s) => "g" + s.id); if (!commun.sacs) return;
  const l = g.poches.filter((p) => p.id[0] !== "g" || ids.includes(p.id));
  for (const id of ids) if (!l.some((p) => p.id === id)) l.splice(l.findLastIndex(auGroupeEst) + 1, 0, { id });
  g.poches = l;
}
/** Le sac commun où est cet objet ; le premier, si le sien a été effacé. */
export const sacDuGroupe = (i) => (i.bag && commun.sacs?.some((s) => s.id === i.bag) ? "g" + i.bag : PARTY);
/** Les sacs communs qu'on voit : le premier, et ceux que le serveur connaît. */
export const nomDuSac = (id) => { if (id === PARTY) return "Party - drop"; const k = (commun.sacs || []).findIndex((s) => "g" + s.id === id); return k < 0 ? null : nomsDuGroupe()[k]; };
/** Le nom de chaque sac que le groupe a ajouté. Ceux que la fiche nommait avant le 01/01 au soir se disent sous le nouveau ; le serveur n'est pas réécrit.
    Deux joueurs qui débordent au même instant peuvent créer deux sacs du même nom : le second se dit sous le suivant. */
export const nomsDuGroupe = () => { const l = (commun.sacs || []).map((s) => s.name); l.forEach((n, k) => { if (AVANT.party.test(n) || (/^Party - Storage \d+$/.test(n) && l.indexOf(n) < k)) l[k] = nomNeuf("party", l); }); return l; };
/** Ajoute, renomme ou efface un sac commun, pour tout le groupe : { add }, { rename, name } ou { remove }. @returns {Promise<string>} ce qui a empêché, ou "" */
export async function changerLesSacs(corps) {
  const p = await partage("PUT", corps); if (p?.ok) { reparti(p); return ""; }
  return !p?.status ? "The campaign server did not answer. Nothing was changed; try again." : p.status === 400 ? "A party storage’s name takes letters, digits, spaces and . - _ ’ only." : p.status === 404 ? "This bag is no longer there: someone in the group deleted it." : p.status === 413 ? "The group already has as many bags as it can hold." : "Someone else has just changed the bags. Try again.";
}
/** Passe un objet du groupe d'un sac commun à un autre. */
export async function changerDeSac(i, poche) {
  try { const r = await reserve("POST", "/" + encodeURIComponent(i.id), { action: "update", bag: poche === PARTY ? null : poche.slice(1) }); if (!r.ok) return false; const k = commun.tout.findIndex((x) => x.id === i.id); if (k >= 0) commun.tout[k] = r.body.item; return true; } catch { return false; }
}
const plat = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
/** Ce que le sac commun pèse sur lui, sac par sac : au groupe à parts égales, à l'un d'eux, ou à un porteur écrit à la main (`autre`,
    une mule), qui ne pèse sur personne. `poids` : tout, mis de côté compris ; `moi` : son nom dans le groupe, ou null ; `porteur` et
    `autre` : ceux du seul sac, ou de tous quand c'est le même ; `mele` : les sacs ne sont pas tous au même.
    @returns {{poids:number, part:number, nombre:number, porteur:(string|null), autre:(string|null), mele:boolean, moi:(string|null), sacs:object[]}|null} null : on ne le sait pas */
export function partDuCommun() {
  if (hote || !commun.lu || !commun.groupe) return null;
  const nombre = commun.groupe.length, moi = commun.groupe.find((n) => plat(n) === plat(F.nom)) ?? null;
  const sacs = [PARTY, ...(commun.sacs || []).map((s) => "g" + s.id)].map((id) => {
    const dit = commun.porteurs?.[clefDuSac(id)], porteur = dit ? dit.carrier : commun.porteur, autre = dit?.other ?? null, poids = pesee(commun.tout.filter((i) => sacDuGroupe(i) === id).map((i) => ({ nom: i.name, qte: i.qty || 1 })));
    return { id, poids, porteur, autre, part: !moi || autre ? 0 : porteur ? (porteur === moi ? poids : 0) : poids / nombre };
  });
  const somme = (k) => sacs.reduce((t, s) => t + s[k], 0), [un] = sacs, mele = sacs.some((s) => s.porteur !== un.porteur || s.autre !== un.autre);
  return { poids: somme("poids"), part: somme("part"), nombre, moi, sacs, mele, porteur: mele ? null : un.porteur, autre: mele ? null : un.autre };
}
/** Le nom d'un sac commun pour le serveur, quand il s'agit de son porteur. */
const clefDuSac = (id) => (id === PARTY ? "first" : id.slice(1));
/** Confier un sac à quelqu'un du groupe, à tous (""), ou à un nom écrit à la main. Un serveur d'avant n'en tient qu'un : il vaut pour tous.
    @returns {Promise<string>} ce qui a empêché, ou "" */
export async function confierLeCommun(qui, sac = PARTY) {
  const p = await partage("PUT", !commun.porteurs ? { carrier: qui || null } : { bag: clefDuSac(sac), ...(!qui || commun.groupe?.includes(qui) ? { carrier: qui || null } : { other: qui }) }); if (p?.ok) { reparti(p); return ""; }
  return !p?.status ? "The campaign server did not answer. Nothing was changed; try again." : p.status === 404 ? (commun.porteurs ? "This character, or this bag, is no longer in the group." : "This character is no longer in the group.") : p.status === 400 ? "A carrier’s name takes letters, digits, spaces and . - _ ’ only." : p.body.error || "Nothing was changed.";
}
/** Prendre au sac commun : le serveur retire d'abord, pour que deux joueurs ne prennent pas le même objet.
    Un objet fabriqué garde le nom de qui l'a fait. */
export async function reprendre(i) {
  try { const r = await reserve("DELETE", "/" + i.id); commun.tout = commun.tout.filter((x) => x.id !== i.id); if (!r.ok) return false; ranger({ nom: i.name, qte: i.qty || 1, equipped: false, attuned: false, locked: false, ...(/^(Crafted by|Gem:) /.test(i.note || "") ? { note: i.note } : {}) }); return true; } catch { return false; }
}

/* ── les pièces qu'on envoie ── Eric, 01/01 : « la bourse peut être mieux faite dropdown pour envoyer à un autre joueur ».
   La bourse d'un autre ne s'écrit pas d'ici : elle est dans sa fiche, peut-être ouverte. Les pièces voyagent donc par l'inventaire de la
   campagne, dans un objet à son nom ; sa fiche le retire du serveur, puis crédite sa bourse. La note dit tout, `owner` n'accepte pas
   toutes les lettres d'un nom. */
const NOTE = /^Coins \| for: (.*?) \| from: (.*?) \| pp (\d+), gp (\d+), sp (\d+), cp (\d+)$/, MAX = 99999;
/** Les pièces que porte un objet de l'inventaire, ou null. */
export function piecesDe(i) { const m = NOTE.exec(i.note || ""); return m && { pour: m[1], de: m[2], or: { pp: Number(m[3]), gp: Number(m[4]), sp: Number(m[5]), cp: Number(m[6]) } }; }
/** « 2 PP, 5 GP » */
export const direPieces = (m) => PIECES.filter(([k]) => m[k]).map(([k, mot]) => `${m[k].toLocaleString("en-US")} ${mot}`).join(", ");
const ajoute = (or, m) => { for (const [k] of PIECES) or[k] = Math.max(0, Math.min(MAX, (or[k] || 0) + (m[k] || 0))); };
export const gagner = (m) => ajoute(G.or, m);
/** Assez dans la bourse, au besoin en faisant de la monnaie. */
export const peutDonner = (m) => peutPayer(G.or, m);
export function depenser(m) { const b = payerAvecMonnaie(G.or, m); if (!b) return false; Object.assign(G.or, b); return true; }
/** Les autres personnages du groupe, une fois le sac commun lu. */
export const lesAutres = () => (aUnCommun() && commun.groupe ? commun.groupe.filter((n) => plat(n) !== plat(F.nom)) : []);
/** Au personnage (null) ou à un de ses sidekicks : tout est ici, rien ne passe par le serveur. */
export function donnerPieces(m, vers, sidekicks) {
  const s = vers == null ? null : sidekicks.find((x) => x.id === vers); if ((vers == null ? !hote : !s) || !depenser(m)) return false;
  if (!s) ajoute(hote.moi.or, m); else { const g = s.G && typeof s.G === "object" ? s.G : {}, or = { ...NU().or, ...g.or }; ajoute(or, m); s.depose({ ...NU(), ...g, or }); }
  return true;
}
/** À un autre joueur. Les pièces quittent la bourse d'abord, et y reviennent si le serveur ne les a pas prises. @returns {Promise<boolean>} */
export async function envoyerPieces(m, pour) {
  const or = G.or, avant = { ...or }; if (!depenser(m)) return false;
  const pris = Object.fromEntries(PIECES.map(([k]) => [k, avant[k] - or[k]])), net = (n) => n.replace(/\s*\|\s*/g, " ");
  try { const r = await reserve("POST", "", { name: `${direPieces(m)} for ${pour}`.slice(0, 80), qty: 1, note: `Coins | for: ${net(pour)} | from: ${net(F.nom)} | ${PIECES.map(([k]) => `${k} ${m[k] || 0}`).join(", ")}`, kind: "other", subtype: "equipment", owner: pour }); if (r.ok) return true; } catch { /* rien n'est parti */ }
  ajoute(or, pris); return false;
}
/* un envoi dont la réponse s'est perdue : s'il n'est plus là à la lecture suivante, c'est bien nous qui l'avons retiré */
const doute = new Map(); let releve = null;
/** Prend les pièces qu'on lui a envoyées. Le serveur les retire d'abord, pour qu'un second écran ne les compte pas aussi ; `G.recus` retient
    les derniers envois reçus, car l'inventaire peut montrer un instant ce qui vient d'en partir. @returns {Promise<object[]>} ce qui est arrivé */
export const recevoirPieces = () => (releve ||= lesPieces().finally(() => { releve = null; }));
async function lesPieces() {
  const code = table.code, arrive = [], moi = plat(F.nom); if (!code) return arrive;
  const prend = (id, p) => { const g = duPersonnage(); ajoute(g.or, p.or); g.recus = [...(g.recus || []), id].slice(-40); doute.delete(id); arrive.push(p); };
  try {
    const r = await reserve("GET", ""); if (!r.ok || table.code !== code) return arrive;
    const recu = (id) => (duPersonnage().recus || []).includes(id);
    for (const [id, p] of doute) if (!r.body.items.some((i) => i.id === id)) prend(id, p);
    for (const i of r.body.items) {
      const p = piecesDe(i); if (!p || plat(p.pour) !== moi) continue;
      let ok; try { ok = (await reserve("DELETE", "/" + i.id)).ok; } catch { if (!recu(i.id)) doute.set(i.id, p); continue; }
      if (ok && !recu(i.id)) prend(i.id, p); else doute.delete(i.id);
    }
  } catch { /* au prochain passage */ }
  return arrive;
}
