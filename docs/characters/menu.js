/* Clic droit à la souris, appui long au doigt : les options de ce qu'on touche, au lieu de son geste ordinaire. */
const OPTIONS = new WeakMap();
/** Donne ses options à un organe : f les ouvre. */
export const avec = (n, f) => { OPTIONS.set(n, f); n.classList.add("opt-d"); return n; };
const trouve = (n) => { for (; n && n !== document; n = n.parentNode) if (OPTIONS.has(n)) return OPTIONS.get(n); return null; };

let timer = 0, x = 0, y = 0, doigt = false, avale = 0;
const lache = () => clearTimeout(timer);
document.addEventListener("pointerdown", (e) => {
  lache(); doigt = e.pointerType !== "mouse"; x = e.clientX; y = e.clientY;
  const f = doigt && trouve(e.target); if (f) timer = setTimeout(() => { avale = performance.now(); f(); }, 460);
}, true);
document.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) lache(); }, true);
for (const n of ["pointerup", "pointercancel"]) document.addEventListener(n, () => { lache(); if (avale) avale = performance.now(); }, true);
document.addEventListener("scroll", lache, true);
document.addEventListener("contextmenu", (e) => { const f = trouve(e.target); if (!f) return; e.preventDefault(); if (!doigt) f(); }, true);
/* le doigt qui se relève après l'appui long ne lance pas, en plus, le geste ordinaire */
document.addEventListener("click", (e) => { if (avale && performance.now() - avale < 500) { e.stopPropagation(); e.preventDefault(); } avale = 0; }, true);
