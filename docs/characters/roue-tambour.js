/* Repris de fhpc/ui/builder/roue-tambour.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
export function coteDeLaCale({ piste, tuile, pas }) {
  return piste / 2 - tuile / 2 - (pas - tuile);
}
export function placeDeLaPlaque(piste, n) {
  if (!n) return 0;
  const lu = typeof n.offsetLeft === "number" ? n.offsetLeft : 0;
  const premiere = piste && piste.firstElementChild;
  if (!premiere || typeof getComputedStyle !== "function" || typeof n.getBoundingClientRect !== "function") return lu;
  const style = getComputedStyle(piste);
  let large = parseFloat(style.width);
  if (style.boxSizing !== "border-box") {
    for (const cote of ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"]) large += parseFloat(style[cote]) || 0;
  }
  if (!(large > 0)) return lu;
  const facteurZoom = piste.getBoundingClientRect().width / large;
  if (!(facteurZoom > 0)) return lu;
  const depart = typeof premiere.offsetLeft === "number" ? premiere.offsetLeft : 0;
  return Math.round(depart + (n.getBoundingClientRect().left - premiere.getBoundingClientRect().left) / facteurZoom);
}
export function monterLeTambour(o) {
  const roue = o.roue;
  const ruban = o.ruban;
  const crans = o.crans || [];
  const pas = o.pas;
  const n = crans.length;
  const actif = n ? Math.max(0, Math.min(o.actif | 0, n - 1)) : 0;
  const cale = () => {
    const c = document.createElement("span");
    c.className = "roue-cale";
    c.setAttribute("aria-hidden", "true");
    return c;
  };
  const tete = cale();
  if (o.tete) { tete.removeAttribute("aria-hidden"); tete.append(o.tete); }
  ruban.append(tete);
  for (const cran of crans) ruban.append(cran);
  ruban.append(cale());
  const rang = (i) => i;
  const section = (k) => k;
  const vise = rang(actif);
  roue.dataset.vise = String(vise);
  let marque = null;
  function habillerLaLoupe(item) {
    if (!o.loupe) return;
    const lieu = item && item.dataset ? item.dataset.lieu : undefined;
    if (lieu) o.loupe.dataset.lieu = lieu;
    else delete o.loupe.dataset.lieu;
  }
  const marquer = (k) => {
    if (marque) marque.dataset.dominant = "non";
    marque = crans[k] || null;
    if (marque) marque.dataset.dominant = "oui";
    habillerLaLoupe(marque);
  };
  marquer(vise);
  const viser = (i) => {
    const x = pas * rang(i);
    if (typeof roue.scrollTo === "function") roue.scrollTo({ left: x, behavior: "smooth" });
    else roue.scrollLeft = x;
  };
  for (let i = 0; i < n; i += 1) {
    if (crans[i].dataset && crans[i].dataset.inerte === "oui") continue;
    crans[i].addEventListener("click", () => viser(i));
  }
  let programmatique = false;
  roue.estProgrammatique = () => programmatique;
  roue.placer = (k) => {
    programmatique = true;
    roue.scrollLeft = pas * k;
    marquer(Math.round(k));
    (globalThis.requestAnimationFrame || setTimeout)(() => { programmatique = false; }, 0);
  };
  roue.poser = () => {
    if (roue.isConnected === false) return false;
    roue.placer(vise);
    return true;
  };
  roue.rang = rang;
  roue.section = section;
  roue.marquer = marquer;
  roue.vise = vise;
  roue.viser = viser;
  return roue;
}
