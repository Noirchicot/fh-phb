/* ══ UN PERSONNAGE NÉ DANS MANAGE ═══════════════════════════════════════════════════════════════════════════════════
   Eric, 1/1/2027 : « Je devrais théoriquement être capable de créer un perso avec l'expert (Modify) à partir du lvl 1. » « New
   character » offre donc deux portes : le builder, pas à pas, ou Manage, où tout se choisit sur une seule liste.
   Le document neuf vient du builder (creation-pont.js, `neuf`) ; aucune règle n'est recopiée ici. Tant qu'il n'est pas fini, il porte
   `levels.creation` (journal.js) : il se rouvre dans Manage et non sur sa fiche, son état de jeu n'est pas écrit (la fiche naîtra de
   son document, équipement compris), et rien de ce qu'on y change n'est une retouche. Save, une fois tout choisi, retire la marque.

   Sans classe ou sans ses six scores, le builder ne calcule pas de fiche. Manage en a besoin d'une pour rejouer le journal : on lui
   en prête une, celle du même personnage avec un guerrier et des dix partout là où rien n'est choisi. Elle n'est écrite nulle part, et
   Manage dit en rouge ce qui manque au lieu de montrer ce qui est prêté. */
import { lisJournal } from "./journal.js";

/** Ce que le builder dit en plus d'un personnage qui n'est pas fini. */
export const AVEC = ["classe", "caracs", "inacheve", "points", "depart"];
export const PRETE = { classe: { quoi: "classe", id: "srd:class:en:fighter" }, caracs: { quoi: "caracs", methode: "free", valeurs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, tardif: false } };
export const enCreation = (doc) => !doc.fiche && lisJournal(doc).creation === true;
/** Une question au builder sur un personnage en création : tous les livres ouverts s'offrent. */
export const demande = (pont, doc, gestes = []) => pont.demande(doc, gestes, { avec: AVEC, ouvre: true });

/** Le document complété de ce qui lui manque, le temps d'en tirer une fiche. @returns {Promise<object|null>} */
export async function complete(pont, doc, inacheve) {
  const manque = ["classe", "caracs"].filter((q) => inacheve.includes(q)); if (!manque.length && doc.resolved) return doc;
  return (await demande(pont, doc, manque.map((q) => PRETE[q]))).doc || null;
}
/** La fiche de départ d'un personnage en création. @returns {Promise<{base?: object, mot?: string}>} */
export async function provisoire(pont, doc, dessine) {
  let r; try { r = await demande(pont, doc); } catch (e) { return { mot: e.message }; }
  if (!r.vue) return { mot: r.refus || r.mot || "The builder did not answer." };
  const d = await complete(pont, r.doc, r.vue.inacheve || []), base = d && await dessine(d); return base ? { base, vue: r.vue } : { mot: "The builder’s answer could not be drawn as a sheet." };
}
/* Ce qu'il prépare pour la journée est de l'état de jeu, et il n'en a pas avant d'être fini : cet appareil le retient d'un Save au suivant. */
const PRETS = (id) => "fh-prets-" + id;
export const pretsDe = (id) => { try { const l = JSON.parse(localStorage.getItem(PRETS(id))); return Array.isArray(l) ? l : null; } catch { return null; } };
export const retiensPrets = (id, l) => { try { l ? localStorage.setItem(PRETS(id), JSON.stringify(l)) : localStorage.removeItem(PRETS(id)); } catch { /* il les cochera sur sa fiche */ } return null; };
/** Un document neuf, prêt à partir au serveur. @returns {Promise<{doc?: object, mot?: string}>} */
export async function nait(pont, { nom, regles, campagne }) {
  let r; try { r = await pont.naissance({ nom, regles, livres: [], campagne: campagne || undefined }); } catch (e) { return { mot: e.absent ? "The builder on this site cannot make a character here yet: open the builder instead." : e.message }; }
  if (!r.doc) return { mot: "The builder on this site cannot make a character here yet: open the builder instead." };
  return { doc: { ...r.doc, name: nom, build: { ...r.doc.build, choices: [...r.doc.build.choices, { path: "levels.creation", value: true }] } } };
}
/** Fini : la marque s'en va, et le builder le trouvera avec ses étapes validées. */
export const fini = (doc) => ({ ...doc, build: { ...doc.build, choices: doc.build.choices.filter((c) => c.path !== "levels.creation"), confirmed: [...new Set([...(doc.build.confirmed || []), "concept", "species", "background", "destiny", "class", "abilities", "skills", "equipment"])].sort() } });
