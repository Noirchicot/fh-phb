/* Repris de fhpc/ui/builder/nom-entier.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const JETONS_NOMMES = ".gear-emplacement[data-occupe], .gear-collecteur[data-occupe], .sac-case[data-occupe], .wares-jeton:not(.x5-sort):not(.x5-jeton)";
const INTERLIGNES = [1, 0.94, 0.9, 0.87];
const SERRES = [0, 1, 2, 3];
export const ESSAIS = Object.freeze([
  ...[[1, 0], [0.94, 0], [0.94, 1]].map(([l, s]) => [l, s, false]),
  ...[[0.94, 0], [0.94, 1], [0.9, 0], [0.9, 1], [0.87, 0], [0.87, 1], [0.9, 2], [0.87, 2], [0.87, 3]].map(([l, s]) => [l, s, true]),
]);
export function feuilleDuNom() {
  const r = [];
  for (const l of INTERLIGNES) r.push(`[data-nom-ligne="${l}"]{--nom-ligne:${l}}`);
  for (const s of SERRES) if (s) r.push(`[data-nom-serre="${s}"]{--nom-serre:${-0.03 * s}em;--nom-cote:0px}`);
  r.push('[data-nom-haut="marques"]{--nom-haut:var(--objet-bande-serree)}');
  return r.join("\n");
}
const ATTRIBUTS = ["data-nom-ligne", "data-nom-serre", "data-nom-haut"];
const poser = (c, [ligne, serre, haut]) => {
  c.setAttribute("data-nom-ligne", String(ligne));
  if (serre) c.setAttribute("data-nom-serre", String(serre)); else c.removeAttribute("data-nom-serre");
  if (haut) c.setAttribute("data-nom-haut", "marques"); else c.removeAttribute("data-nom-haut");
};
const BOITE_EM = 1.21, CAPITALE = 0.38, JAMBAGE = 0.54;
function lignesPeintes(nom, serre) {
  const plage = document.createRange();
  const out = [];
  let corps = 0;
  for (const noeud of textesDe(nom)) {
    let p = 0;
    for (const mot of noeud.data.split(/(?<=[\s-])/)) {
      const net = mot.trimEnd();
      if (net) {
        plage.setStart(noeud, p);
        plage.setEnd(noeud, p + net.length);
        const r = plage.getBoundingClientRect();
        const boites = plage.getClientRects();
        if (boites.length) corps = corps || boites[0].height / BOITE_EM;
        if (corps && r.height > corps * 1.8) return null;
        const y = (r.top + r.bottom) / 2;
        const d = out[out.length - 1];
        if (d && Math.abs(d.y - y) <= corps * 0.3) { d.g = Math.min(d.g, r.left); d.d = Math.max(d.d, r.right); d.t += net; }
        else out.push({ y, g: r.left, d: r.right, t: net });
      }
      p += mot.length;
    }
  }
  return corps ? { lignes: out.map((l) => ({ ...l, d: l.d + serre * 0.03 * corps, h: l.y - CAPITALE * corps,
    b: l.y + (/[gjpqyQ(),;]/.test(l.t) ? JAMBAGE : CAPITALE) * corps, pied: l.y + CAPITALE * corps })), corps } : null;
}
function* textesDe(n) {
  for (const e of n.childNodes) { if (e.nodeType === 3) yield e; else if (e.childNodes) yield* textesDe(e); }
}
export const LIGNES_MAX = 3;
function tient(c, nom, essai, k, coupe = false) {
  const lu = lignesPeintes(nom, essai[1]);
  if (!lu) return false;
  if (coupe) lu.lignes = lu.lignes.slice(0, LIGNES_MAX);
  const b = c.getBoundingClientRect();
  const rayon = (parseFloat(getComputedStyle(c).borderTopLeftRadius) || 0) * k;
  const rentre = (d) => (d >= rayon ? 0 : rayon - Math.sqrt(Math.max(0, rayon * rayon - (rayon - d) * (rayon - d))));
  for (const l of lu.lignes) {
    const haut = l.h - b.top, bas = b.bottom - l.pied;
    if (haut < 2.6 * k || bas < 3.6 * k || b.bottom - l.b < 2.4 * k) return false;
    const cote = Math.max(rentre(haut), rentre(bas), 1.8 * k) + 0.04 * lu.corps;
    if (l.g < b.left + cote || l.d > b.right - cote) return false;
  }
  const air = 0.04 * lu.corps;
  for (const m of c.querySelectorAll('.jeton-marque[data-etat="oui"], .jeton-qte')) {
    const q = m.getBoundingClientRect();
    if (lu.lignes.some((l) => l.g < q.right + air && l.d > q.left - air && l.h < q.bottom + air && l.b > q.top)) return false;
  }
  return true;
}
const trouves = new Map();
function trouver(c, nom, k) {
  const entier = ESSAIS.find((essai) => { poser(c, essai); return tient(c, nom, essai, k); });
  if (entier) return { essai: entier, coupe: false };
  const dernier = ESSAIS[ESSAIS.length - 1], lu = lignesPeintes(nom, dernier[1]);
  if (!lu || lu.lignes.length <= LIGNES_MAX) return { essai: dernier, coupe: false };
  return { essai: ESSAIS.find((essai) => { poser(c, essai); return tient(c, nom, essai, k, true); }) || dernier, coupe: true };
}
function ajuster(c, k) {
  const nom = c.querySelector(".jeton-nom");
  if (!nom) return;
  const marques = [...c.querySelectorAll('.jeton-marque[data-etat="oui"]')].map((m) => m.dataset.marque).join("+");
  const qte = c.querySelector(".jeton-qte");
  const clef = `${nom.textContent}|${marques}|${qte ? qte.textContent : ""}|${c.classList.contains("gear-collecteur") ? "c" : ""}|${Math.round(k * 200)}`;
  c.setAttribute("data-nom", "entier");
  const su = trouves.get(clef) || trouver(c, nom, k);
  trouves.set(clef, su);
  c.setAttribute("data-nom", su.coupe ? "coupe" : "entier");
  poser(c, su.essai);
}
let veille = false;
function veiller() {
  if (veille) return;
  veille = true;
  let prevu = false;
  const refaire = () => {
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(() => { prevu = false; ajusterLesNoms(document); });
  };
  if (document.fonts) {
    const arrivee = () => { trouves.clear(); refaire(); };
    if (document.fonts.ready && document.fonts.status !== "loaded") document.fonts.ready.then(arrivee);
    if (typeof document.fonts.addEventListener === "function") document.fonts.addEventListener("loadingdone", arrivee);
  }
  addEventListener("resize", refaire);
  new MutationObserver(refaire).observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-texte-suit-zoom"] });
}
export function ajusterLesNoms(racine = document) {
  if (typeof document.createRange !== "function" || typeof getComputedStyle !== "function") return;
  let vus = 0;
  for (const c of racine.querySelectorAll(JETONS_NOMMES)) {
    if (c.classList.contains("glisse-fantome") || !c.isConnected) continue;
    const l = parseFloat(getComputedStyle(c).width), r = c.getBoundingClientRect();
    if (!(l > 0) || !(r.width > 0)) continue;
    ajuster(c, r.width / l);
    vus += 1;
  }
  for (const m of racine.querySelectorAll(".destination-choix")) {
    const l = parseFloat(getComputedStyle(m).lineHeight);
    if (l > 0 && m.isConnected) m.setAttribute("data-lignes", m.offsetHeight > l * 1.6 ? "2" : "1");
  }
  if (vus) veiller();
}
export const ATTRIBUTS_DU_NOM = Object.freeze(["data-nom", ...ATTRIBUTS]);
