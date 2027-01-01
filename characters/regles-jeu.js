/* Les règles que joue le personnage ouvert : Fate's Hand, ou le SRD seul. Les tables sont les mêmes ; le SRD n'a ni les
   sous-classes ni les dons de Fate's Hand, et garde ses propres mots là où Fate's Hand compte en points. Les langues de Fate's Hand sont celles de ses peuples ; le SRD a ses deux tables. */
import FH from "./niveaux.js";
import SRD from "./niveaux-srd.js";

const MAISON = "Fate’s Hand";
const dit = (c) => ([n, nom, x, ...r]) => [n, nom, SRD.cap[c]?.[nom] || x, ...r];
const seul = () => ({ ...FH,
  classes: Object.fromEntries(Object.entries(FH.classes).map(([c, k]) => [c, { ...k, comp: SRD.comp[c] || k.compSrd || [], pts: k.pts.map(() => [0, 0]), sous: k.sous.filter(([, de]) => de !== MAISON).map(([nom, de, sc, ...r]) => [nom, de, sc.map(dit(c)), ...r]), cap: k.cap.map(dit(c)) }])),
  dons: Object.fromEntries(Object.entries(FH.dons).filter(([, d]) => !d.fh).map(([n, d]) => [n, SRD.dons[n] ? { ...d, x: SRD.dons[n] } : d])),
  outils: FH.outilsSrd, anciens: {}, langues: SRD.langues });
export let N = FH;
/** La caractéristique d'un outil, offert ou gardé d'avant ; rien si ce n'est pas un outil. */
export const abDOutil = (n) => N.outils[n] || N.anciens[n];
/** @param {"fh"|"srd"|undefined} rules une fiche qui ne dit rien est une fiche Fate's Hand */
export const joue = (rules) => { N = rules === "srd" ? seul() : FH; };
/** Une classe d'un livre de la campagne (classe-livre.js) se range à côté des douze, pour les deux jeux de règles. */
export const poseClasse = (nom, k) => { FH.classes[nom] = k; if (N !== FH) N = seul(); };
/** Cette classe peut-elle apprendre ce sort ? Ceux de Fate's Hand (`fh`) ne vont qu'à qui joue Fate's Hand, et certains à une seule
    sous-classe de la liste (`sous_`, le chapitre : « Cleric (Life Domain) »). `sous` : les sous-classes du personnage. */
export const offert = (e, classe, sous = "") => Boolean(e.de_?.includes(classe)) && (!e.fh || N === FH) && (!e.sous_?.[classe] || sous.includes(e.sous_[classe]));
/** Le texte d'un livre peut donner l'Heroic Inspiration ; Fate's Hand n'en a pas, et la remplace par une relance. */
export const sansHeroic = (t) => (N === FH && t ? t.replace(/grants Heroic Inspiration to ([^.;]+)/g, "lets $1 each reroll one die before their next rest") : t);
/** Les classes qui choisissent chaque matin dans TOUTE leur liste. Une fiche ancienne qui prépare sans le dire est un druide ; un
    magicien (il a un `livre`) prépare dans son grimoire, et dans aucune liste. */
export const jourDe = (sp) => sp?.jour || (sp?.day && !sp.livre ? ["Druid"] : []);
