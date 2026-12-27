/* Ce que cet appareil retient : quels personnages on y a ouverts, avec quel code et quel nom.
   Le site et le builder ont la même adresse, donc le même carnet : un code entré d'un côté vaut de l'autre. Sa forme est
   un contrat avec le builder (fhpc, ui/builder/campagne.mjs).
   fh-carnet   : [{ role: "player" | "dm", code, name, title, key?, sheet?: { id, name, quoi, face?, ton?, fiche? } }], le dernier en tête
   fh-campagne : { role, code, name }, la campagne où l'on est ; le builder y range les personnages qu'il crée */
/* fh-compte   : { name, code, role }, qui est connecté sur cet appareil : un joueur, ou le DM avec sa clé */
const CLEF = "fh-carnet", ICI = "fh-campagne", COMPTE = "fh-compte", NAISSANCE = "fh-naissance";
const lire = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sans mémoire, on redemande */ } };
/* un personnage garde sa ligne quand son nom change : c'est son id qui compte */
const meme = (a, b) => a.code === b.code && a.role === b.role && (a.name === b.name || Boolean(a.sheet?.id && a.sheet.id === b.sheet?.id));

/** Relu à chaque fois : le builder écrit dans le même carnet, d'un autre onglet. Une ligne par personnage. */
export const lignes = () => { const l = lire(CLEF); return (Array.isArray(l) ? l : []).filter((x, i, t) => x?.code && x.name && t.findIndex((y) => meme(y, x)) === i); };
/** Range en tête ce qu'on vient d'ouvrir. role : "player" ou "dm" ; key : la clé du DM, demandée une seule fois. */
export function retiens(x) { ecrire(CLEF, [x, ...lignes().filter((y) => !meme(x, y))].slice(0, 24)); }
export function oublie(x) { ecrire(CLEF, lignes().filter((y) => !meme(x, y))); }
/** La campagne où l'on est par l'ancienne porte : le prochain personnage du builder y naîtra. */
export const entreDans = ({ role, code, name }) => ecrire(ICI, { role, code, name });
/* fh-naissance : { campaign, title, rules: "fh" | "srd", books: [{ id, name }], player, at }, ce qu'on a choisi pour le personnage
   que le builder va commencer. Il le lit en s'ouvrant sur « #new », puis l'efface. */
export function naissance(x) { ecrire(NAISSANCE, { ...x, at: Date.now() }); sors(); }
function sors() { try { localStorage.removeItem(ICI); } catch { /* rien à oublier */ } }
export const compte = () => { const c = lire(COMPTE); return c?.name && c.code ? { player: c.name, code: c.code, role: c.role } : null; };
export const connecte = ({ player, code, role }) => ecrire(COMPTE, { name: player, code, role });
/** Se déconnecter : cet appareil oublie le compte, la clé du DM et les campagnes qu'il a ouvertes. Rien n'est effacé ailleurs. */
export function deconnecte() { for (const k of [COMPTE, CLEF, ICI]) try { localStorage.removeItem(k); } catch { /* rien à oublier */ } }
