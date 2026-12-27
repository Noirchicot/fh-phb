/* ══ LE VOLET DROIT GLISSE ═════════════════════════════════════════════════════
   Eric, 27/12, 19:29 : « De base elle est à droite de l'écran, à l'ouverture du volet droit je l'imagine glisser vers la
   gauche en se déployant. »
   Dans l'app Sowlreach (fhpc, ui/app/), c'est la fenêtre qui glisse : son bord droit tient, le gauche avance, la fiche est
   portée avec lui et le second écran sort derrière elle (sheet.js, la lune). Dans un onglet, la fenêtre ne bouge pas : la
   première moitié glisse à sa place en découvrant la seconde. C'est ce fichier. */
import { $ } from "./ui.js";

/** L'app qui tient cette fiche, ou rien : un onglet, ou le cadre de Sheet dans le builder. */
export const APP = (() => { try { return (window.name === "fh-sheet" && parent !== window && parent.sowlreach) || null; } catch { return null; } })();

if (APP) document.documentElement.classList.add("en-app");

const ELAN = "cubic-bezier(.3,.55,.15,1)";
const echelle = () => parseFloat(document.documentElement.style.getPropertyValue("--k")) || 1;
/* Chrome rend les mesures d'un élément agrandi par `zoom` telles qu'on les voit, d'autres moteurs avant l'échelle */
function mesure(e) {
  const r = e.getBoundingClientRect(), k = echelle(), f = Math.abs(r.width / 560 - k) <= Math.abs(r.width / 560 - 1) ? 1 : k;
  return { x: r.left * f, l: r.width * f };
}
/** Où est la première moitié. */
export const place = () => mesure($("main"));
/** Où elle sera une fois seule : au milieu. */
export const repliee = () => { const l = 560 * echelle(); return { x: (innerWidth - l) / 2, l }; };

let encours = [];
export const arrete = () => { for (const a of encours) a.cancel(); encours = []; };
/** Les deux moitiés sont à leur place dépliée. La première glisse depuis `de` (ou jusque-là, au repli), et la seconde ne se
    montre qu'à droite de son bord. */
export function glisse(de, replie = false) {
  arrete(); const m = $("main"), s = $("side");
  if (!m.animate || matchMedia("(prefers-reduced-motion:reduce)").matches) return Promise.resolve();
  const k = echelle(), a = place(), v = mesure(s), taille = de.l / a.l, dx = (de.x - a.x) / k;
  const couvre = (de.x + de.l - v.x) / k, large = v.l / k, marge = Math.max(0, innerWidth - v.x - v.l) / k + 2;
  const coupe = (gauche, droite) => `inset(-90px ${droite}px -900px ${gauche}px)`, o = { duration: replie ? 400 : 560, easing: ELAN, fill: "both" };
  const va = (e, plie, deplie) => e.animate(replie ? [deplie, plie] : [plie, deplie], o), tranche = { clipPath: "inset(-90px -6px -900px -4000px)", transformOrigin: "0 0", zIndex: 1 };
  encours = [
    va(m, { transform: `translateX(${dx}px) scale(${taille})` }, { transform: "none" }),
    /* le bandeau d'encre court d'un bord à l'autre de la fenêtre : il s'arrête ici au bord de la première moitié */
    va(m, tranche, tranche),
    va(s, { clipPath: coupe(Math.max(-6, Math.min(large, couvre + 6)), couvre >= large ? -marge : large - Math.max(0, couvre)) }, { clipPath: coupe(-6, -marge) })];
  const fin = Promise.all(encours.map((x) => x.finished)).catch(() => {});
  return replie ? fin : fin.then(arrete);
}
