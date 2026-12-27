/* ══ LA DESTINÉE D'UN SCORE ═════════════════════════════════════════════════════
   Ce qu'un Destiny Score ouvre : la puissance (VP par repos long, rang de Vibration le plus haut) et les dés. Une seule table, que
   lisent la barre de Destinée (destiny.js) et le rappel des arcanes quand on monte de niveau (rejoue.js). */
export const DES = [4, 6, 8, 10, 12];
export const potency = (s) => (s <= 4 ? 1 : s <= 7 ? 2 : s <= 9 ? 3 : s <= 11 ? 4 : s <= 13 ? 5 : 6);
export const slots = (s) => Math.min(5, potency(s));
