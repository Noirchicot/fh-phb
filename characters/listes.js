/* Les listes de sorts des classes : les 339 du SRD, et ceux que Fate's Hand ajoute (chapitre New Spells). Qui a droit à quoi se lit
   dans regles-jeu.js (`offert`) : un personnage du SRD n'a que le SRD. */
import SRD from "./sorts-srd.js";
import FH from "./sorts-fh.js";
export default { ...SRD, ...FH };
