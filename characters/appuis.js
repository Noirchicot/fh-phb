/* Ce que Wares et Pack demandent à la coquille du builder, tenu ici par les organes de la fiche : le glisser et son
   fantôme, la bourse, l'échelle. Leurs écrans, eux, sont ceux du builder (outils/equipement.mjs). */
import { total, G } from "./coffre.js";
import { popupBourse } from "./bourse.js";

export const versionQuery = () => "", MAINTIEN_EQUIPEMENT_MS = 500;
/** L'agrandissement de l'écran : la fiche entière est mise à l'échelle d'un bloc. */
const zoomDe = (n) => n.getBoundingClientRect().width / n.offsetWidth || 1;
export const facteurZoomCourant = () => { const n = document.querySelector(".gear"); return n ? zoomDe(n) : 1; };

/* ── le fantôme : une copie qui suit le doigt, au-dessus de tout ── */
let copie = null, k = 1;
export const fantome = {
  lever(n, x, y) {
    this.ranger(); k = zoomDe(n);
    const c = n.cloneNode(true); c.style.cssText = `position:static;translate:none;inline-size:${n.offsetWidth}px;block-size:${n.offsetHeight}px;margin:0`;
    copie = document.createElement("div"); copie.className = "gear fantome"; copie.setAttribute("aria-hidden", "true"); copie.style.zoom = k; copie.append(c); document.body.append(copie);
    this.demi = [n.offsetWidth / 2, n.offsetHeight / 2]; this.suivre(x, y);
  },
  suivre(x, y) { if (copie) { copie.style.left = x / k - this.demi[0] + "px"; copie.style.top = y / k - this.demi[1] + "px"; } },
  ranger() { copie?.remove(); copie = null; }
};

/** Toucher lit, glisser déplace. Un dépôt hors de toute case rend l'objet, ou le lâche si l'écran le veut. */
export function armerJeton(n, o) {
  let glisse = false; n.style.touchAction = "none"; if (n.tagName !== "BUTTON") { n.tabIndex = 0; n.setAttribute("role", "button"); }
  n.addEventListener("click", () => { if (!glisse) o.onVoir?.(); });
  n.addEventListener("keydown", (e) => { if (n.tagName !== "BUTTON" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); o.onVoir?.(); } });
  n.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    const x0 = e.clientX, y0 = e.clientY, racine = n.closest(".gear"); let on = false, vise = null;
    n.setPointerCapture(e.pointerId);
    const cible = (x, y) => { const c = document.elementsFromPoint(x, y).map((z) => z.closest?.("[data-creneau]")).find(Boolean); return c && c !== n && racine.contains(c) ? c : null; };
    const montre = (c) => { if (c === vise) return; if (vise) vise.dataset.vise = "false"; if (c) c.dataset.vise = "true"; vise = c; };
    const bouge = (m) => {
      if (!on) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return; on = true; n.dataset.leve = "oui"; o.onLever?.(m.clientX, m.clientY); }
      o.onBouger?.(m.clientX, m.clientY); montre(cible(m.clientX, m.clientY));
    };
    const fin = (m) => {
      n.removeEventListener("pointermove", bouge); n.removeEventListener("pointerup", fin); n.removeEventListener("pointercancel", fin); delete n.dataset.leve;
      if (!on) return;
      glisse = true; setTimeout(() => { glisse = false; });
      const but = vise?.dataset.creneau; montre(null); o.onPoser?.();
      if (m.type === "pointercancel") return;
      if (but) o.onDepot?.(but); else o.onHorsCible?.();
    };
    n.addEventListener("pointermove", bouge); n.addEventListener("pointerup", fin); n.addEventListener("pointercancel", fin);
  });
}
/** Un objet verrouillé se lit et ne bouge pas. */
export function armerImmobile(n, { onVoir } = {}) { n.tabIndex = 0; n.setAttribute("role", "button"); n.addEventListener("click", () => onVoir?.()); n.addEventListener("keydown", (e) => { if (e.key === "Enter") onVoir?.(); }); }

/* ── la bourse ── */
export function montantDeLaBourse() {
  const m = document.createElement("div"), t = total(), nombre = document.createElement("span"), unite = document.createElement("span");
  m.className = "gear-montant"; m.dataset.organe = "montant"; m.setAttribute("aria-hidden", "true"); m.dataset.empile = String(String(t).length > 2);
  nombre.className = "gear-montant-nombre"; nombre.textContent = t >= 10000 ? `${Math.floor(t / 1000)}K` : t.toLocaleString("en-US"); unite.className = "gear-montant-unite"; unite.textContent = "gp"; m.append(nombre, unite); return m;
}
export const popupDeLaBourse = () => popupBourse(G);
/** Le popup se centre sur la bourse, et reste dans la dalle : les cotes du builder (186 × 218, 6 de marge). */
export function reglesDeLaBourse(portee, ancre, dalle, haut = 0) {
  const serre = (v, max) => Math.min(Math.max(v, 6), max - 6);
  return ancre ? [`.gear ${portee} .gear-bourse{left:${serre(ancre.x + ancre.l / 2 - 93, dalle.l - 186)}px;top:${serre(ancre.y + ancre.h / 2 - 109, dalle.h - haut - 218)}px}`] : [];
}
