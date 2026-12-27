/* Le portrait : le toucher l'agrandit (Eric, 27/12), propose d'en charger un autre et de l'envoyer au journal.
   L'image choisie est réduite ici, dans le navigateur, puis cadrée : l'une pour la carte, l'autre pour le médaillon. */
import { el, open, close, btn } from "./ui.js";

const TYPES = "image/jpeg,image/png,image/webp", GRAND = 480, FACE = 222, LEGER = { grand: 340, face: 170, q: 0.72 }; // LEGER : rangé avec l'état de jeu, qui est plus petit
/** Une image de la page ou une image rangée dans le document ; jamais une adresse extérieure. */
export const sure = (u) => (/^(img\/[\w-]+\.\w+$|data:image\/)/.test(u || "") ? u : null);
const lire = (f) => new Promise((ok, non) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => ok(i); i.onerror = () => { URL.revokeObjectURL(u); non(new Error("image")); }; i.src = u; });
const tire = (i, x, y, l, h, L, H, q = 0.84) => { const c = document.createElement("canvas"); c.width = L; c.height = H; const k = c.getContext("2d"); k.fillStyle = "#777"; k.fillRect(0, 0, L, H); k.imageSmoothingQuality = "high"; k.drawImage(i, x, y, l, h, 0, 0, L, H); return c.toDataURL("image/jpeg", q); };

/** Ouvre le choix d'un fichier, puis le cadrage. garde({ face, grand }, leger) enregistre ; retour() revient à la carte. */
export function choisir(garde, retour) {
  const c = el("input", { type: "file", accept: TYPES, hidden: true });
  c.addEventListener("change", async () => { const f = c.files[0]; c.remove(); if (!f) return; try { cadrer(await lire(f), garde, retour); } catch { rate("This file could not be read as a picture. Try a JPEG, a PNG or a WebP.", retour); } });
  document.body.append(c); c.click();
}
export const rate = (mot, retour) => open(el("h3", {}, "Not changed"), el("hr"), el("p", {}, mot), el("div", { cls: "row" }, btn("Back", "ok", retour)));

/* Le visage se cadre au doigt : glisser déplace, la réglette grossit. */
function cadrer(img, garde, retour) {
  const W = img.naturalWidth, H = img.naturalHeight, petit = Math.min(W, H), B = 260;
  let cote = Math.max(1, petit * 0.7), x = (W - cote) / 2, y = Math.max(0, H * 0.05);
  const vue = el("div", { cls: "cadrage", role: "img", "aria-label": "The part shown on the sheet. Drag to move it." }), regle = el("input", { type: "range", min: "20", max: "100", value: "50", "aria-label": "Size of the frame" });
  const pose = () => { x = Math.max(0, Math.min(W - cote, x)); y = Math.max(0, Math.min(H - cote, y)); const k = B / cote; Object.assign(vue.style, { backgroundImage: `url(${img.src})`, backgroundSize: `${W * k}px ${H * k}px`, backgroundPosition: `${-x * k}px ${-y * k}px` }); };
  regle.addEventListener("input", () => { const c = petit * (120 - regle.value) / 100, cx = x + cote / 2, cy = y + cote / 2; cote = Math.min(petit, c); x = cx - cote / 2; y = cy - cote / 2; pose(); });
  vue.addEventListener("pointerdown", (e) => {
    vue.setPointerCapture(e.pointerId); let px = e.clientX, py = e.clientY; const z = vue.getBoundingClientRect().width / B;
    const bouge = (m) => { x -= (m.clientX - px) / z * cote / B; y -= (m.clientY - py) / z * cote / B; px = m.clientX; py = m.clientY; pose(); }, fin = () => { vue.removeEventListener("pointermove", bouge); };
    vue.addEventListener("pointermove", bouge); vue.addEventListener("pointerup", fin, { once: true }); vue.addEventListener("pointercancel", fin, { once: true });
  });
  const ok = btn("Use this portrait", "ok", async () => {
    ok.disabled = true; const fais = (g, f, q) => { const k = Math.min(1, g / W, g * 1.17 / H); return { face: tire(img, x, y, cote, cote, f, f, q), grand: tire(img, 0, 0, W, H, Math.round(W * k), Math.round(H * k), q) }; };
    const p = fais(GRAND, FACE), leger = fais(LEGER.grand, LEGER.face, LEGER.q); URL.revokeObjectURL(img.src); (await garde(p, leger)) ? retour() : rate("The campaign did not take the new portrait. The old one is still there.", retour);
  });
  open(el("h3", {}, "Frame the face"), el("div", { cls: "st" }, "Drag to move, slide to zoom. The whole picture stays on the big portrait."), el("hr"), vue, regle, el("div", { cls: "row" }, btn("Cancel", "", retour), ok)); pose();
}
