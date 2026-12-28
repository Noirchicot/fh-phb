/* Un jet écrit pour AboveVTT, et son résultat relu : le calcul seul, sans page ni réseau (essais : outils/jet-lie.mjs).
   La table (fh-table, rolls.mjs) n'accepte que cette grammaire : 1d20+7, 2d20kh1+7, 4d6min3+5, 2d8+1d6-1d4+3. */

/** La main du lanceur en une formule. des : [{ f, n, m }] ; mode : 1 garde le plus haut des deux d20, −1 le plus bas ; bas : plancher de
    chaque dé, hors d20 ; null quand rien ne s'ajoute (AboveVTT veut un dé d'abord, et pas en moins). */
export function expression({ des, mode = 0, fixe = 0, bas = 0, crit = false }) {
  const t = des.flatMap(({ f, n, m }) => f === 20 && mode ? Array(n).fill([m, `2d20k${mode > 0 ? "h" : "l"}1`]) : [[m, `${n * (crit && f < 20 ? 2 : 1)}d${f}${bas > 1 && f < 20 ? "min" + bas : ""}`]]);
  t.sort((a, b) => a[0] - b[0]);
  return !t.length || t[0][0] ? null : t.map(([m, x], i) => (m ? "-" : i ? "+" : "") + x).join("") + (fixe ? (fixe > 0 ? "+" : "-") + Math.abs(fixe) : "");
}
const DEGATS = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
/** Des dégâts d'un type connu : AboveVTT propose au MJ de les appliquer. Le reste est un jet, sans plus. */
export const genreDegats = (type) => { const t = String(type || "").toLowerCase(); return t === "heal" ? t : DEGATS.includes(t) ? `${t} damage` : "roll"; };
/** Une arme magique ajoute des dés d'un autre type (Flame Tongue) : des dégâts, sans type unique. */
export const genreMele = (genre, types) => (genre.endsWith(" damage") && types.some((t) => t && genreDegats(t) !== genre) ? "damage" : genre);
export const genreTest = (nom) => (/ save$/i.test(nom) ? "save" : "check");

/** Le d20 que le total a gardé ; 0 quand il n'y en a pas, ou plusieurs. */
export const naturel = (des) => { const l = des.filter((d) => d.f === 20 && !d.out); return l.length === 1 ? l[0].v : 0; };
/** Les dés tels qu'ils sont tombés là-bas, pour le plateau d'ici. */
export const montre = (des) => { const n = naturel(des); return des.map((d) => ({ sides: d.f, result: d.v, material: d.f === 20 && !d.out && (n === 20 || n === 1) ? (n === 20 ? "crit" : "fumble") : "ivory", perdu: Boolean(d.out) })); };
