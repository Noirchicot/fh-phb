/* Les règles que joue le personnage ouvert : Fate's Hand, ou le SRD seul. Les tables sont les mêmes ; le SRD n'a ni les
   sous-classes ni les dons de Fate's Hand, et garde ses propres mots là où Fate's Hand compte en points. Les langues de Fate's Hand sont celles de ses peuples ; le SRD a ses deux tables. */
import FH from "./niveaux.js";
import SRD from "./niveaux-srd.js";

const MAISON = "Fate’s Hand";
const seul = () => ({ ...FH,
  classes: Object.fromEntries(Object.entries(FH.classes).map(([c, k]) => [c, { ...k, comp: SRD.comp[c], pts: k.pts.map(() => [0, 0]), sous: k.sous.filter(([, de]) => de !== MAISON), cap: k.cap.map(([n, nom, x, ...r]) => [n, nom, SRD.cap[c]?.[nom] || x, ...r]) }])),
  dons: Object.fromEntries(Object.entries(FH.dons).filter(([, d]) => !d.fh).map(([n, d]) => [n, SRD.dons[n] ? { ...d, x: SRD.dons[n] } : d])),
  langues: SRD.langues });
export let N = FH;
/** @param {"fh"|"srd"|undefined} rules une fiche qui ne dit rien est une fiche Fate's Hand */
export const joue = (rules) => { N = rules === "srd" ? seul() : FH; };
