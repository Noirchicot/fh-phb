/* Heroic Inspiration : « you can expend it to reroll any die immediately after rolling it, and you must use the new roll. »
   La case de la fiche dit si on l'a (S.insp). Tant qu'on l'a, le résultat d'un jet propose ses dés sous le bandeau : on en
   touche un, il se relance, la case s'éteint. Ne rien toucher ne coûte rien.
   Règle du SRD seul. Eric, 27/12, 19:15 : « y'en a pas » en Fate's Hand. Ni case, ni relance, même si une fiche d'avant l'avait
   allumée. */
import { $, el, rnd, show, tiens, range } from "./ui.js";
import { F, S } from "./etat.js";

let peindre = () => {};
export const initInspiration = (f) => { peindre = f; };
const OFFRE = 6; // autant de dés au plus : les plus bas d'abord

/** Un jet dont chaque dé peut être relancé.
    @param faces [6, 6, 20] : un dé par case ; `vus` : leurs valeurs, tirées ici si on ne les donne pas
    @param attente { dc, rendre(total, vite) } : un sort attend ce jet. Il apprend le total une seule fois : tout de suite s'il est
                 réussi ou si rien ne peut le relancer, sinon quand on a relancé ou gardé le dé ; `vite` : le bandeau est déjà parti
    @param lire  (vus) => [formule, total, dés à montrer, état, suite, seul] : la même lecture pour le premier jet et pour le
                 second ; `seul` : un autre dé va suivre (Destinée), rien n'est proposé */
export function jet(label, faces, lire, attente = null, vus = faces.map(rnd), relance = false) {
  const [formule, total, des, etat = "", suite, seul] = lire(vus);
  show(label, formule + (relance ? ", Heroic reroll" : ""), total, des, etat, () => {
    const libre = F.rules === "srd" && S.insp && !relance && !seul; suite?.();
    if (attente && !suite && (!libre || total >= attente.dc)) return attente.rendre(total);
    if (libre) offre(label, faces, lire, attente, vus, total);
  });
  return { vus, total };
}
function offre(label, faces, lire, attente, vus, total) {
  const rang = vus.map((v, i) => [v / faces[i], i]).sort((a, b) => a[0] - b[0]).slice(0, OFFRE).map(([, i]) => i), o = $("relance");
  const refait = (i) => { S.insp = false; peindre(); jet(label, faces, lire, attente, vus.map((v, k) => (k === i ? rnd(faces[k]) : v)), true); };
  o.replaceChildren(el("span", {}, "Heroic Inspiration"), ...rang.map((i) => el("button", { cls: "btn", "aria-label": `Reroll the d${faces[i]} that shows ${vus[i]}, with Heroic Inspiration`, on: () => refait(i) },
    rang.length > 1 ? "" : "Reroll ", el("b", {}, String(vus[i])), el("small", {}, ` d${faces[i]}`))));
  if (attente) o.append(el("button", { cls: "btn", on: () => { range(); attente.rendre(total, true); } }, "Keep ", el("b", {}, String(total))));
  if (rang.length > 1) o.firstChild.append(el("small", {}, "Tap a die to reroll it"));
  o.hidden = false; tiens(12000, attente && (() => attente.rendre(total, true)));
}
