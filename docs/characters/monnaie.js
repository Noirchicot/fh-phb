/* Repris de fhpc/ui/builder/monnaie.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const PIECES = Object.freeze([["cp", 1], ["sp", 10], ["gp", 100], ["pp", 1000]]);
const VALEUR = Object.freeze(Object.fromEntries(PIECES));
const n = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
export function enCuivre(bourse) {
  if (!bourse) return 0;
  return PIECES.reduce((s, [k, v]) => s + n(bourse[k]) * v, 0);
}
export function peutPayer(bourse, cout) {
  if (!cout) return false;
  return enCuivre(bourse) >= enCuivre(cout);
}
export function payerAvecMonnaie(bourse, cout) {
  if (!peutPayer(bourse, cout)) return null;
  const b = Object.fromEntries(PIECES.map(([k]) => [k, n(bourse && bourse[k])]));
  let du = 0;
  for (const [k, v] of PIECES) {
    const voulu = n(cout[k]);
    const pris = Math.min(b[k], voulu);
    b[k] -= pris;
    du += (voulu - pris) * v;
  }
  while (du > 0) {
    const assez = PIECES.find(([k, v]) => b[k] > 0 && v >= du);
    if (assez) {
      const [k, v] = assez;
      b[k] -= 1;
      let rendu = v - du;
      du = 0;
      for (const [k2, v2] of [...PIECES].reverse()) {
        if (v2 >= v) continue;
        b[k2] += Math.floor(rendu / v2);
        rendu %= v2;
      }
    } else {
      const [k, v] = [...PIECES].reverse().find(([k2]) => b[k2] > 0);
      b[k] -= 1;
      du -= v;
    }
  }
  return b;
}
export function motDeLEcart(cuivre) {
  if (!Number.isFinite(cuivre) || cuivre === 0) return null;
  let reste = Math.abs(Math.trunc(cuivre));
  const morceaux = [];
  for (const [k, v] of [["gp", 100], ["sp", 10], ["cp", 1]]) {
    const q = Math.floor(reste / v);
    reste %= v;
    if (q) morceaux.push(`${q} ${k}`);
  }
  return `${cuivre > 0 ? "+" : "−"}${morceaux.join(" & ")}`;
}
export const DUREE_ANNONCE_MS = 1000;
let annonce = null;
const maintenant = () => Date.now();
export function annonceEnCours(t = maintenant()) {
  return annonce && t - annonce.debut < DUREE_ANNONCE_MS ? annonce : null;
}
export function noeudDAnnonce(racine = typeof document !== "undefined" ? document : null) {
  const a = annonceEnCours();
  if (!a || !racine || typeof racine.createElement !== "function") return null;
  const n = racine.createElement("span");
  n.className = "bourse-ecart";
  n.dataset.sens = a.sens;
  n.setAttribute("role", "status");
  n.textContent = a.mot;
  const caler = () => {
    if (typeof n.getAnimations !== "function") return;
    for (const x of n.getAnimations()) x.currentTime = Math.min(DUREE_ANNONCE_MS, maintenant() - a.debut);
  };
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(caler);
  setTimeout(() => n.remove(), Math.max(0, a.debut + DUREE_ANNONCE_MS - maintenant()));
  return n;
}
export function annoncerLEcart(cuivre, racine = typeof document !== "undefined" ? document : null) {
  const mot = motDeLEcart(cuivre);
  if (!mot || !racine) return null;
  annonce = { mot, sens: cuivre > 0 ? "gain" : "perte", debut: maintenant() };
  if (typeof racine.querySelectorAll === "function") {
    for (const vieille of racine.querySelectorAll(".bourse-ecart")) vieille.remove();
  }
  const montants = typeof racine.querySelectorAll === "function"
    ? [...racine.querySelectorAll('[data-organe="montant"]')] : [];
  let premier = null;
  for (const m of montants) {
    const n = noeudDAnnonce(racine);
    if (!n) break;
    m.append(n);
    premier = premier || n;
  }
  if (premier) return premier;
  if (!racine.body) return null;
  const n = noeudDAnnonce(racine);
  n.dataset.place = "haut";
  racine.body.append(n);
  return n;
}
