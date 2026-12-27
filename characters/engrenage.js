/* Repris de fhpc/ui/builder/engrenage.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
const PIXELS_PAR_LIGNE = 100 / 3;
export function deltaEnPixels(ev) {
  const dy = Number(ev && ev.deltaY) || 0;
  const mode = Number(ev && ev.deltaMode) || 0;
  return mode === 1 ? dy * PIXELS_PAR_LIGNE : mode === 2 ? dy * 400 : dy;
}
export const SEUIL_ENGRENAGE = 28;
export const PAUSE_ENGRENAGE_MS = 160;
export const LUEUR_ENGRENAGE_MS = 800;
export const DEGRES_PAR_PAS = 30;
export const DUREE_ROTATION_MS = 240;
export const POINTS_DES_DENTS = (() => {
  const p = [];
  for (let t = 0; t < 12; t++) {
    for (const [ecart, rayon] of [[-15, 16], [-9, 20], [0, 20], [9, 20], [15, 16]]) {
      const a = (t * 30 + ecart) * Math.PI / 180;
      p.push(`${(20 + rayon * Math.cos(a)).toFixed(3)},${(20 + rayon * Math.sin(a)).toFixed(3)}`);
    }
  }
  return p.join(" ");
})();
const FLECHES = {
  droite: ["m15 14 5-5-5-5", "M4 20v-7a4 4 0 0 1 4-4h12"],
  gauche: ["M20 4v7a4 4 0 0 1-4 4H4", "m9 10-5 5 5 5"]
};
const NS = "http://www.w3.org/2000/svg";
let numero = 0;
function svg(doc, nom, attrs = {}, enfants = []) {
  const n = doc.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  for (const e of enfants) n.append(e);
  return n;
}
export function construireLEngrenage(doc = typeof document !== "undefined" ? document : null) {
  if (!doc) return null;
  const s = doc.createElement("span");
  s.className = "engrenage";
  s.setAttribute("aria-hidden", "true");
  if (typeof doc.createElementNS !== "function") return s;
  const id = `engrenage-degrade-${++numero}`;
  const degrade = svg(doc, "linearGradient", { id, x1: "0.179", y1: "0.117", x2: "0.821", y2: "0.883" }, [
    svg(doc, "stop", { offset: "0", class: "engrenage-clair" }),
    svg(doc, "stop", { offset: "1", class: "engrenage-sombre" })
  ]);
  const rotor = svg(doc, "g", { class: "engrenage-rotor", transform: "rotate(0 20 20)" }, [
    svg(doc, "polygon", { class: "engrenage-dents", points: POINTS_DES_DENTS, fill: `url(#${id})` })
  ]);
  const roue = svg(doc, "svg", { class: "engrenage-roue", viewBox: "0 0 40 40", focusable: "false" }, [
    svg(doc, "defs", {}, [degrade]),
    rotor,
    svg(doc, "circle", { class: "engrenage-moyeu", cx: 20, cy: 20, r: 4 })
  ]);
  s.append(roue);
  for (const [cote, traces] of Object.entries(FLECHES)) {
    s.append(svg(doc, "svg", { class: `engrenage-fleche ${cote}`, viewBox: "0 0 24 24", focusable: "false" },
      traces.map((d) => svg(doc, "path", { d }))));
  }
  return s;
}
const angles = new Map();
const lueurs = new Map();
export function angleDeLEngrenage(groupe = "belt") { return angles.get(groupe) || 0; }
function chevronsDuGroupe(doc, groupe) {
  return doc && typeof doc.querySelectorAll === "function" ? [...doc.querySelectorAll(`[data-engrenage="${groupe}"]`)] : [];
}
function illuminer(doc, groupe, cote) {
  for (const c of chevronsDuGroupe(doc, groupe)) c.dataset.direction = cote;
  if (lueurs.has(groupe)) clearTimeout(lueurs.get(groupe).minuterie);
  lueurs.set(groupe, { cote, minuterie: setTimeout(() => {
    for (const c of chevronsDuGroupe(doc, groupe)) delete c.dataset.direction;
    lueurs.delete(groupe);
  }, LUEUR_ENGRENAGE_MS) });
}
function tourner(doc, groupe, depuis, angle) {
  const calme = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const c of chevronsDuGroupe(doc, groupe)) {
    const rotor = typeof c.querySelector === "function" ? c.querySelector(".engrenage-rotor") : null;
    if (!rotor) continue;
    rotor.setAttribute("transform", `rotate(${angle} 20 20)`);
    if (!calme && typeof rotor.animate === "function") {
      const autour = (a) => `translate(20px, 20px) rotate(${a}deg) translate(-20px, -20px)`;
      rotor.animate([{ transform: autour(depuis) }, { transform: autour(angle) }],
        { duration: DUREE_ROTATION_MS, easing: "cubic-bezier(.2,.65,.25,1)" });
    }
  }
}
let tenu = null;
const veilles = new WeakSet();
const cleDuChevron = (c, groupe) => `${groupe}/${(c.dataset && c.dataset.sens) || ""}`;
export function chevronTenu() { return tenu; }
function veillerLaSouris(doc) {
  if (!doc || typeof doc.addEventListener !== "function" || veilles.has(doc)) return;
  veilles.add(doc);
  doc.addEventListener("pointermove", (ev) => {
    if (!tenu) return;
    const c = ev && ev.target && typeof ev.target.closest === "function" ? ev.target.closest("[data-engrenage]") : null;
    if (c && cleDuChevron(c, c.dataset.engrenage) === tenu) return;
    tenu = null;
    if (typeof doc.querySelectorAll === "function") for (const n of doc.querySelectorAll('[data-tenu="oui"]')) delete n.dataset.tenu;
  }, { passive: true });
}
export function armerEngrenage(chevron, { groupe = "belt", avancer } = {}) {
  if (!chevron || !groupe || typeof avancer !== "function") return chevron;
  chevron.dataset.engrenage = groupe;
  const cle = cleDuChevron(chevron, groupe);
  if (tenu === cle) chevron.dataset.tenu = "oui";
  veillerLaSouris(chevron.ownerDocument || (typeof document !== "undefined" ? document : null));
  chevron.addEventListener("pointerenter", (ev) => { if (ev && ev.pointerType === "mouse") tenu = cle; });
  if (lueurs.has(groupe)) chevron.dataset.direction = lueurs.get(groupe).cote;
  const roue = construireLEngrenage(chevron.ownerDocument || undefined);
  if (roue) {
    const rotor = typeof roue.querySelector === "function" ? roue.querySelector(".engrenage-rotor") : null;
    if (rotor) rotor.setAttribute("transform", `rotate(${angleDeLEngrenage(groupe)} 20 20)`);
    chevron.append(roue);
  }
  let cumul = 0, dernier = 0;
  chevron.addEventListener("wheel", (ev) => {
    if (!ev || ev.ctrlKey || !ev.deltaY) return;
    if (typeof ev.preventDefault === "function") ev.preventDefault();
    if (typeof ev.stopPropagation === "function") ev.stopPropagation();
    const doc = chevron.ownerDocument || (typeof document !== "undefined" ? document : null);
    const delta = deltaEnPixels(ev);
    const direction = -Math.sign(delta);
    illuminer(doc, groupe, direction > 0 ? "droite" : "gauche");
    const maintenant = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (maintenant - dernier > PAUSE_ENGRENAGE_MS || Math.sign(delta) !== Math.sign(cumul)) cumul = 0;
    dernier = maintenant;
    cumul += delta;
    if (Math.abs(cumul) < SEUIL_ENGRENAGE) return;
    const sens = Math.sign(cumul);        // +1 : le contenu vers la gauche (bas) · −1 : vers la droite (haut)
    cumul = 0;
    if (avancer(sens) === false) return;  // une borne, ou le pas d'avant encore en vol : la roue ne tourne pas
    const depuis = angleDeLEngrenage(groupe);
    const angle = depuis - sens * DEGRES_PAR_PAS; // haut : +30° (horaire) · bas : −30° (antihoraire)
    angles.set(groupe, angle);
    tourner(doc, groupe, depuis, angle);
  }, { passive: false });
  return chevron;
}
