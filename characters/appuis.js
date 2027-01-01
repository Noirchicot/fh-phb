/* Ce que Gear, Pack et Wares demandent à la coquille du builder, tenu ici par les organes de la fiche : la copie qui suit le
   doigt, la bourse, l'échelle. Le geste (armer, puis poser) est celui du builder, dans glisser.js ; leurs écrans aussi
   (outils/equipement.mjs). */
import * as geste from "./glisser.js";
import { total, G, aUnCommun } from "./coffre.js";
import { popupBourse, LARGE, HAUT } from "./bourse.js";

export { MAINTIEN_EQUIPEMENT_MS } from "./glisser.js";
export const versionQuery = () => "";
/** L'agrandissement de l'écran : la fiche entière est mise à l'échelle d'un bloc. */
const zoomDe = (n) => n.getBoundingClientRect().width / n.offsetWidth || 1;
export const facteurZoomCourant = () => { const n = document.querySelector(".gear"); return n ? zoomDe(n) : 1; };

/* ── le texte garde sa taille (builder, NORMES §0 bis) ── */
/* Les boîtes suivent l'agrandissement, le texte non. Un moteur qui agrandit aussi le texte (Mac, PC, Android) le voit donc
   compensé ; Safari sur iPad ne l'agrandit pas, et rien ne se compense. On le mesure, comme le builder (echelle.mjs) : le même
   texte avec et sans zoom 2. */
{
  const sonde = document.createElement("div"); sonde.className = "sonde-texte"; sonde.setAttribute("aria-hidden", "true");
  for (const c of ["sonde-zoome", "sonde-temoin"]) { const b = document.createElement("div"), s = document.createElement("span"); b.className = c; s.textContent = "0000000000"; b.append(s); sonde.append(b); }
  const mesure = () => {
    if (!sonde.isConnected) document.body.append(sonde);
    const a = sonde.children[0].firstElementChild.getBoundingClientRect().width, b = sonde.children[1].firstElementChild.getBoundingClientRect().width;
    if (a > 0 && b > 0) document.documentElement.dataset.texteSuitZoom = a / b > 1.5 ? "oui" : "non";
  };
  if (document.body) mesure(); else addEventListener("DOMContentLoaded", mesure, { once: true });
}

/* ── le fantôme : une copie qui suit le doigt, au-dessus de tout ── */
/* ce que le geste écrit sur l'objet tenu dit qu'il est pris ; la copie, elle, n'en porte rien et reste opaque */
const DU_GESTE = ["glisse", "glissable", "deplacement", "destination", "flash", "vise", "creneau", "recoitVoisin"];
let copie = null, k = 1;
export const fantome = {
  lever(n, x, y) {
    this.ranger(); k = zoomDe(n);
    const c = n.cloneNode(true); for (const d of DU_GESTE) delete c.dataset[d];
    c.style.cssText = `position:static;translate:none;inline-size:${n.offsetWidth}px;block-size:${n.offsetHeight}px;margin:0`;
    copie = document.createElement("div"); copie.className = "gear fantome"; copie.setAttribute("aria-hidden", "true"); copie.style.zoom = k; copie.style.setProperty("--zoom-ecran", k); copie.append(c); document.body.append(copie);
    this.demi = [n.offsetWidth / 2, n.offsetHeight / 2]; this.suivre(x, y);
  },
  suivre(x, y) { if (copie) { copie.style.left = x / k - this.demi[0] + "px"; copie.style.top = y / k - this.demi[1] + "px"; } },
  ranger() { copie?.remove(); copie = null; }
};

/* ── le geste ── */
/* Il répond quand le doigt se lève ; après un toucher, le navigateur envoie un clic au même endroit, donc sur la carte qui
   vient de s'ouvrir, et la refermerait. Ce clic-là ne compte pas. Un objet qu'on a porté, lui, n'en est pas suivi. */
let toucher = false;
addEventListener("pointerdown", (e) => { toucher = e.pointerType !== "mouse"; }, true);
const sansClic = (f) => f && ((...a) => {
  if (toucher) { const avale = (e) => { e.stopPropagation(); e.preventDefault(); }; document.addEventListener("click", avale, { capture: true, once: true }); setTimeout(() => document.removeEventListener("click", avale, true), 350); }
  return f(...a);
});
/** Au clavier, Entrée ou Espace lit l'objet, comme le clic droit et le toucher. */
function auClavier(n, onVoir) {
  if (n.tagName === "BUTTON") return n.addEventListener("click", (e) => { if (!e.detail) onVoir?.(); });
  n.tabIndex = 0; n.setAttribute("role", "button");
  n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onVoir?.(); } });
}
export function armerJeton(n, o) {
  auClavier(n, o.onVoir);
  geste.armerJeton(n, { ...o, onLever: (x, y) => { toucher = false; o.onLever?.(x, y); }, onVoir: sansClic(o.onVoir), onDepot: sansClic(o.onDepot), onDepotVoisin: sansClic(o.onDepotVoisin) });
}
/** Un objet verrouillé se lit et ne bouge pas : la souris qui veut le prendre reçoit un refus. */
export function armerImmobile(n, { onVoir } = {}) { auClavier(n, onVoir); geste.armerImmobile(n, { onVoir }); }

/* ── où part ce que l'écran Blueprint fabrique : les lieux de la fiche. La liste d'achats ne prend pas un objet crafté. ── */
export const DESTINATIONS = [{ valeur: "backpack", mot: "Backpack - drop", actif: true }, { valeur: "gear", mot: "Wear it now", actif: true },
  { valeur: "party", mot: "Party - drop", get actif() { return aUnCommun(); } }];

/* ── un prix, lu et écrit : « 1,000 GP » et les pièces qu'il demande ── */
export function parseCout(t) { const m = /^([\d,]+) (CP|SP|GP|PP)$/.exec(t || ""); return m && { pp: 0, gp: 0, sp: 0, cp: 0, [m[2].toLowerCase()]: Number(m[1].replace(/,/g, "")) }; }
export const formatCout = (c) => ["pp", "gp", "sp", "cp"].filter((k) => c?.[k]).map((k) => `${c[k].toLocaleString("en-US")} ${k.toUpperCase()}`).join(" ") || "0 GP";

/* ── la bourse ── */
export function montantDeLaBourse() {
  const m = document.createElement("div"), t = total(), nombre = document.createElement("span"), unite = document.createElement("span");
  m.className = "gear-montant"; m.dataset.organe = "montant"; m.setAttribute("aria-hidden", "true"); m.dataset.empile = String(String(t).length > 2);
  nombre.className = "gear-montant-nombre"; nombre.textContent = t >= 10000 ? `${Math.floor(t / 1000)}K` : t.toLocaleString("en-US"); unite.className = "gear-montant-unite"; unite.textContent = "gp"; m.append(nombre, unite); return m;
}
export const popupDeLaBourse = () => popupBourse(G);
/** Le popup se centre sur la bourse, et reste dans la dalle : les cotes de bourse.js, 6 de marge. */
export function reglesDeLaBourse(portee, ancre, dalle, haut = 0) {
  const serre = (v, max) => Math.min(Math.max(v, 6), max - 6);
  return ancre ? [`.gear ${portee} .gear-bourse{left:${serre(ancre.x + ancre.l / 2 - LARGE / 2, dalle.l - LARGE)}px;top:${serre(ancre.y + ancre.h / 2 - HAUT / 2, dalle.h - haut - HAUT)}px}`] : [];
}
