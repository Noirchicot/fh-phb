/* Repris de fhpc/ui/builder/x5-grille.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import { corpsDuJeton } from "./jeton-objet.js";
import { armerJeton, fantome, MAINTIEN_EQUIPEMENT_MS } from "./appuis.js";
import { armerEngrenage } from "./engrenage.js";
function elx(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
export const borne = (n, min, max) => Math.max(min, Math.min(max, n));
export function pageCourante({ offerts, choisi, page, parPage }) {
  const pages = Math.max(1, Math.ceil(offerts.length / parPage));
  const voulue = Number.isInteger(page) ? page : (choisi ? Math.floor(offerts.indexOf(choisi) / parPage) : 0);
  return { pages, page: borne(voulue, 0, pages - 1) };
}
export function grilleDeJetons({ organe, etiquette, offerts, choisi, page, parPage, clefDe, nomDe,
  sousDe = null, marqueDe = null, creneau, cle, surChoisir = null, surInfo = null }) {
  const grille = elx("div", "x5-sorts");
  grille.dataset.organe = organe;
  grille.setAttribute("role", "list");
  grille.setAttribute("aria-label", etiquette);
  for (const x of offerts.slice(page * parPage, (page + 1) * parPage)) {
    const c = elx("div", "wares-case");
    c.setAttribute("role", "listitem");
    const b = elx("button", "wares-jeton x5-sort");
    b.type = "button";
    const clef = clefDe(x);
    const sous = sousDe ? sousDe(x) : "";
    const marque = marqueDe ? marqueDe(x) : "";
    b.dataset.sort = clef;
    b.setAttribute("aria-pressed", x === choisi ? "true" : "false");
    b.setAttribute("aria-label", [nomDe(x), sous, marque, x === choisi ? "chosen" : ""].filter(Boolean).join(", "));
    b.append(...corpsDuJeton({ nom: nomDe(x) }));
    if (sous) b.append(elx("span", "x5-sous", sous));
    if (marque) {
      const m = elx("span", "jeton-qte", marque);
      m.setAttribute("aria-hidden", "true");
      b.querySelector(".jeton-marques").append(m);
    }
    const choisir = () => { if (surChoisir) surChoisir(clef); };
    armerJeton(b, {
      grammaire: true,
      cle: `${cle}:${clef}`,
      onVoir: surInfo ? () => surInfo(x) : undefined,
      accepte: (cible) => cible.dataset.creneau === creneau,
      onLever: (px, py) => fantome.lever(b, px, py),
      onBouger: (px, py) => fantome.suivre(px, py),
      onPoser: () => fantome.ranger(),
      onTap: () => {},
      onDepot: (vise) => { if (vise === creneau) choisir(); },
    });
    b.addEventListener("click", (ev) => { if (ev && ev.detail === 0) choisir(); });
    c.append(b);
    grille.append(c);
  }
  return grille;
}
export function rangeeDesPages({ page, pages, groupe, surPage = null }) {
  const out = [];
  const vers = (sens) => surPage(String((page + sens + pages) % pages));
  if (pages > 1) {
    for (const [nom, sens, mot, dit] of [["PAGE G", -1, "‹", "Previous page"], ["PAGE D", 1, "›", "Next page"]]) {
      const c = elx("button", "wares-chevron x5-page", mot);
      c.type = "button";
      c.dataset.organe = nom;
      c.dataset.sens = sens < 0 ? "gauche" : "droite";
      c.setAttribute("aria-label", dit);
      if (surPage) c.addEventListener("click", () => vers(sens));
      armerEngrenage(c, { groupe, avancer: (s) => { if (!surPage) return false; vers(s); return true; } });
      out.push(c);
    }
  }
  const compte = elx("span", "wares-compte x5-pages", `${page + 1}/${pages}`);
  compte.dataset.organe = "PAGES";
  out.push(compte);
  return out;
}
export function collecteur({ nom, vide, creneau, clef, surApercu = null, surVider = null, auVoisin = null }) {
  if (!nom) {
    const creux = elx("div", "gear-collecteur x5-collecteur");
    creux.dataset.organe = "JETON";
    creux.dataset.creneau = creneau;
    creux.dataset.vise = "false";
    creux.dataset.compte = "0";
    creux.dataset.rempli = "false";
    creux.setAttribute("aria-label", vide);
    return creux;
  }
  const jeton = elx("button", "wares-jeton x5-jeton x5-collecteur");
  jeton.type = "button";
  jeton.dataset.organe = "JETON";
  jeton.dataset.creneau = creneau;
  jeton.dataset.vise = "false";
  jeton.dataset.rempli = "true";
  jeton.setAttribute("aria-label", `${nom} — preview`);
  jeton.append(...corpsDuJeton({ nom }));
  const apercu = () => { if (surApercu) surApercu(); };
  armerJeton(jeton, {
    maintien: MAINTIEN_EQUIPEMENT_MS,
    grammaire: true,
    cle: clef,   // 🖐️ LOT 361 — LE jeton de l'écran : ce qui survit à un repeint
    onVoir: apercu,
    onTap: () => {},
    onLever: (x, y) => fantome.lever(jeton, x, y),
    onBouger: (x, y) => fantome.suivre(x, y),
    onPoser: () => fantome.ranger(),
    onDepot: () => {},   // lâché sur un créneau (lui-même) : il reste
    onHorsCible: () => { if (surVider) surVider(); },
    onDepotVoisin: auVoisin ? (c, cible) => auVoisin(cible) : undefined,
    accepteVoisin: (cible) => cible.dataset.creneau === "collecteur",
  });
  jeton.addEventListener("click", (ev) => { if (ev && ev.detail === 0) apercu(); });
  return jeton;
}
