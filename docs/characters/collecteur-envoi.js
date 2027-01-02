/* Repris de fhpc/ui/builder/collecteur-envoi.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
function el(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
export function collecteurDEnvoi({ retenu = null, creneau = "collecteur", resteCible = false } = {}) {
  const c = el("div", "gear-collecteur");
  c.dataset.organe = "collecteur";
  if (!retenu || resteCible) { c.dataset.creneau = creneau; c.dataset.vise = "false"; }
  c.dataset.compte = String(retenu ? 1 : 0);
  if (!retenu) {
    c.append(el("span", "gear-nom", "Drop here"));
    c.setAttribute("aria-label", "Send collector — empty");
    return c;
  }
  c.dataset.occupe = "oui";
  const objet = el("span", "jeton-nom", retenu.nom);
  if (retenu.qte > 1) objet.append(" ", el("span", "gear-qte", `×${retenu.qte}`));
  c.append(objet);
  c.setAttribute("aria-label", `Send collector — ${retenu.nom}`);
  return c;
}
export function destinationDEnvoi({ destinations = [], destination = null, surDestination = null, organe = "send-vers" } = {}) {
  const boite = el("div", "sac-destination");
  boite.dataset.organe = organe;
  const mot = el("span", "destination-mot", "Destination");
  mot.setAttribute("aria-hidden", "true");
  const choix = el("span", "destination-choix");
  choix.setAttribute("aria-hidden", "true");
  const s = el("select", "pipeline-dropdown");
  s.setAttribute("aria-label", "Send to");
  const dire = (v) => { const d = destinations.find((x) => x.valeur === v) || destinations.find((x) => x.actif !== false); choix.textContent = d ? d.mot : ""; };
  for (const d of destinations) {
    const opt = el("option", null, d.mot);
    opt.value = d.valeur;
    if (d.actif === false) opt.disabled = true;
    if (d.valeur === destination) opt.selected = true;
    s.append(opt);
  }
  dire(destination);
  s.addEventListener("change", () => { dire(s.value); if (surDestination) surDestination(s.value); });
  boite.append(mot, choix, s);
  return boite;
}
export const ICI = "ici";
export function lieuxDEnvoi(destinations, choix = {}) {
  const maison = destinations.filter((d) => d.valeur !== "craft");
  return choix.lieu ? [{ valeur: ICI, mot: choix.lieu, actif: true }, ...maison] : maison;
}
export const nomDePlace = (mot) => String(mot || "").toLowerCase().replace(/(^|[\s/])([a-z])/g, (_, a, l) => a + l.toUpperCase());
