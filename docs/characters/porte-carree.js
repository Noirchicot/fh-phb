/* Repris de fhpc/ui/builder/porte-carree.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export const PORTES_CARREES = Object.freeze([
  Object.freeze({ id: "gear", mot: "Gear", nom: "Gear" }),
  Object.freeze({ id: "backpack", mot: "Pack", nom: "Backpack" }),
  Object.freeze({ id: "wares", mot: "Wares", nom: "Wares" }),
]);
function el(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
export function porteCarree(porte, options = {}) {
  const b = el("button", "porte-carree");
  b.type = "button";
  b.dataset.porte = porte.id;
  b.setAttribute("aria-label", porte.nom);
  const image = el("span", "porte-carree-image");
  image.setAttribute("aria-hidden", "true");
  b.append(image, el("span", "porte-carree-mot", porte.mot));
  if (porte.id === options.courant) {
    b.setAttribute("aria-current", "page");
  } else {
    b.addEventListener("click", () => options.surPorte && options.surPorte(porte.id));
  }
  return b;
}
export function carreAMenu(porte, menu, options = {}) {
  const b = el("div", "porte-carree porte-double");
  b.dataset.porte = porte.id;
  if (options.actif) b.dataset.actif = "true";
  const image = el("span", "porte-carree-image");
  image.setAttribute("aria-hidden", "true");
  const mot = el("span", "porte-carree-mot", porte.mot);
  mot.setAttribute("aria-hidden", "true");
  b.append(image, mot, menu);
  return b;
}
export function portesCarrees(options = {}) {
  const g = el("div", "portes-carrees");
  if (options.avant) g.append(options.avant);
  for (const porte of PORTES_CARREES) g.append(porteCarree(porte, options));
  return g;
}
