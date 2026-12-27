/* Ce que cet appareil retient : quels personnages on y a ouverts, avec quel code et quel nom.
   Le site et le builder ont la même adresse, donc le même carnet : un code entré d'un côté vaut de l'autre. Sa forme est
   un contrat avec le builder (fhpc, ui/builder/campagne.mjs).
   fh-carnet   : [{ role: "player" | "dm", code, name, title, key?, sheet?: { id, name, quoi, face?, ton?, fiche? } }], le dernier en tête
   fh-campagne : { role, code, name }, la campagne où l'on est ; le builder y range les personnages qu'il crée */
const CLEF = "fh-carnet", ICI = "fh-campagne";
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sans mémoire, on redemande */ } };
/* un personnage garde sa ligne quand son nom change : c'est son id qui compte */
const meme = (a, b) => a.code === b.code && a.role === b.role && (a.name === b.name || Boolean(a.sheet?.id && a.sheet.id === b.sheet?.id));

/** Relu à chaque fois : le builder écrit dans le même carnet, d'un autre onglet. Une ligne par personnage. */
export const lignes = () => { const l = lire(CLEF); return (Array.isArray(l) ? l : []).filter((x, i, t) => x?.code && x.name && t.findIndex((y) => meme(y, x)) === i); };
/** Range en tête ce qu'on vient d'ouvrir. role : "player" ou "dm" ; key : la clé du DM, demandée une seule fois. */
export function retiens(x) { ecrire(CLEF, [x, ...lignes().filter((y) => !meme(x, y))].slice(0, 24)); }
export function oublie(x) { ecrire(CLEF, lignes().filter((y) => !meme(x, y))); }
/** La campagne où l'on est : le prochain personnage du builder y naîtra. */
export const entreDans = ({ role, code, name }) => ecrire(ICI, { role, code, name });
export function sors() { try { localStorage.removeItem(ICI); } catch { /* rien à oublier */ } }
