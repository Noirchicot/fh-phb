/* Repris de fhpc/ui/builder/wares-ecran.mjs par outils/equipement.mjs, sans ses commentaires. Ne pas retoucher ici. */
import {
  DALLE, DALLES, REMBOURRAGE, EN_TETE, PIED_DE_GRILLE, ECART_COLONNES, ECART_RANGEES, ECART, ECART_ETAGES, TOUCH, JETON, ROUE,
  RENDU_GRILLE, RANGEE, PAR_PAGE, COLONNES_GRILLE, RANGEES_GRILLE, FOND, CLEF_DE,
  ORGANES, JOUR, pistesDuPied, aQuatre,
} from "./wares-disposition.js";
import { popupDeRecherche } from "./recherche-wares.js";
import { monterLeTambour, coteDeLaCale, placeDeLaPlaque } from "./roue-tambour.js";
import { REPOS_MS } from "./sac-ecran.js";
import { corpsDuJeton, motDuJeton } from "./jeton-objet.js";
import { ORGANES_D_ECHANGE } from "./sac-ecran.js";
import { portesCarrees } from "./porte-carree.js";
import { collecteurDEnvoi, destinationDEnvoi } from "./collecteur-envoi.js";
import { popupDeLaBourse, reglesDeLaBourse, montantDeLaBourse } from "./appuis.js";
import { armerJeton, fantome, MAINTIEN_EQUIPEMENT_MS } from "./appuis.js";
import { versionQuery } from "./appuis.js";
import { feuilleDuNom } from "./nom-entier.js";
import { armerEngrenage } from "./engrenage.js";
const px = (n) => `${Math.round(n * 1000) / 1000}px`;
const CRENEAU_COLLECTEUR = "wares:collecteur";
const CRENEAU_PORTE = "wares:porte-";
let poseSurUnePorte = 0;
let rouesEnAttente = [];
export function placeDeLaPiste(p, xs) {
  const n = xs.length;
  if (n < 1) return 0;
  const bas = Math.max(0, Math.min(Math.floor(p), n - 1));
  const haut = Math.min(bas + 1, n - 1);
  const f = Math.max(0, Math.min(p - bas, 1));
  return xs[bas] + (xs[haut] - xs[bas]) * f;
}
let pisteEnAttente = null;
export function poserLesRoues() {
  const restent = [];
  let posees = 0;
  for (const r of rouesEnAttente) {
    if (r.poser && r.poser() === true) posees += 1;
    else restent.push(r);
  }
  rouesEnAttente = restent;
  if (pisteEnAttente && pisteEnAttente.poser && pisteEnAttente.poser() === true) pisteEnAttente = null;
  return posees;
}
function el(balise, classe, texte) {
  const n = document.createElement(balise);
  if (classe) n.className = classe;
  if (texte !== undefined) n.textContent = texte;
  return n;
}
function bouton(classe, mot, nom, surClic) {
  const b = el("button", classe, mot);
  b.type = "button";
  if (nom) b.setAttribute("aria-label", nom);
  if (surClic) b.addEventListener("click", surClic);
  return b;
}
export function feuilleDesCotesWares() {
  const [tambour, grille, pied] = DALLES;
  const r = [];
  r.push(`.wares{display:grid;grid-template-rows:${px(tambour.h)} ${px(grille.h)} ${px(pied.h)};` +
         `gap:${px(ECART)};width:${px(DALLE.l)};height:${px(DALLE.h)}}`);
  r.push(`.wares-tambour{display:grid;grid-template-rows:${px(ROUE.hauteurDominante)} ${px(ROUE.hauteurDominante)};` +
         `row-gap:${px(ECART_ETAGES)};padding:${px(REMBOURRAGE)} 0;` +
         `grid-template-columns:${px(22)} 1fr ${px(22)}}`);
  r.push(`.wares-etage{grid-column:2;display:block;height:${px(ROUE.hauteurDominante)}}`);
  r.push(`.wares-tambour > [data-etage="1"]{grid-row:1}`);
  r.push(`.wares-tambour > [data-etage="2"]{grid-row:2}`);
  r.push(`.wares-tuner{align-self:center;justify-self:center;` +
         `min-inline-size:${px(TOUCH)};min-block-size:${px(TOUCH)}}`);
  r.push(`.wares-tuner[data-organe$="-g"]{grid-column:1;justify-self:start}`);
  r.push(`.wares-tuner[data-organe$="-d"]{grid-column:3;justify-self:end}`);
  r.push(`.wares-ruban{display:flex;block-size:100%;align-items:center;` +
         `gap:${px(ROUE.pas - ROUE.tuile)}}`);
  r.push(`.wares .roue-cale{flex:0 0 auto;align-self:stretch;` +
         `inline-size:${px(coteDeLaCale(ROUE))}}`);
  const ch = ORGANES.find((x) => x.nom === "SEARCH").cible, rq = ORGANES.find((x) => x.nom === "ROUE CATEGORIES");
  r.push(`.wares .roue-cale:has(> .wares-chercher){display:grid;align-items:center;grid-template-rows:100%;grid-template-columns:${px(ch.x - rq.x)} ${px(ch.l)} 1fr}`);
  r.push(`.wares-chercher{grid-column:2;inline-size:${px(ch.l)};block-size:${px(ch.h)}}`);
  r.push(`.wares-piste{display:flex;gap:${px(JOUR)};position:relative;` +
         `overflow-x:hidden;overflow-y:hidden;scroll-snap-type:none;touch-action:pan-y}`);
  const chevron = ORGANES.find((o) => o.nom === "CHEVRON G"), titre = ORGANES.find((o) => o.nom === "TITRE"), compte = ORGANES.find((o) => o.nom === "COMPTE");
  r.push(`.wares-grille{flex:0 0 auto;inline-size:100%;block-size:100%;` +
         `display:grid;grid-template-columns:${px(chevron.cible.l)} 1fr ${px(chevron.cible.l)};` +
         `grid-template-rows:${px(EN_TETE)} 1fr;padding-inline:${px(REMBOURRAGE)};padding-block:0 ${px(PIED_DE_GRILLE)}}`);
  r.push(`.wares-grille > .wares-chevron{grid-row:1;align-self:start;margin-block-start:${px(chevron.cible.y - DALLES[1].y)}}`);
  r.push(`.wares-grille > .wares-chevron[data-sens="gauche"]{grid-column:1}.wares-grille > .wares-chevron[data-sens="droite"]{grid-column:3}`);
  r.push(`.wares-entete{grid-column:2;grid-row:1;display:grid;grid-template-rows:${px(titre.h)} ${px(compte.h)};` +
         `row-gap:${px(compte.y - titre.y - titre.h)};padding-block-start:${px(titre.y - DALLES[1].y)};align-content:start}`);
  r.push(`.wares-cases{display:grid;grid-template-columns:repeat(${COLONNES_GRILLE},${px(JETON.l)});` +
         `grid-template-rows:repeat(${RANGEES_GRILLE},${px(JETON.h)});gap:${px(ECART_RANGEES)} ${px(ECART_COLONNES)}}`);
  const url = `url("./img/${FOND.image}${versionQuery(import.meta.url)}")`;
  r.push(`.wares-fond{grid-column:1/-1;grid-row:1/-1;place-self:start center;` +
         `width:${px(FOND.l)};height:${px(FOND.h)};` +
         `mask-image:${url};-webkit-mask-image:${url}}`);
  r.push(`.wares-cases{grid-column:1/-1;grid-row:2;justify-self:center}`);
  {
    const { organes, colonnes, rangees } = pistesDuPied();
    const pistes = (lignes) => lignes.slice(1).map((v, i) => px(v - lignes[i])).join(" ");
    r.push(`.wares-pied{display:grid;grid-template-columns:${pistes(colonnes)};` +
           `grid-template-rows:${pistes(rangees)};padding:0}`);
    const dalle = DALLES.find((d) => d.nom === "PIED");
    const ligne = (lignes, v) => lignes.indexOf(Math.round(v * 1000) / 1000) + 1;
    for (const o of organes) {
      const b = o.cible || o;
      const aire = `${ligne(rangees, b.y - dalle.y)} / ${ligne(colonnes, b.x)} / ` +
                   `${ligne(rangees, b.y + b.h - dalle.y)} / ${ligne(colonnes, b.x + b.l)}`;
      r.push(`.wares-pied > [data-organe="${CLEF_DE[o.nom]}"]{grid-area:${aire}}`);
      if (o.double) {
        const q = aQuatre(o).cible || aQuatre(o);
        r.push(`.wares[data-lune="oui"] .wares-pied > [data-organe="${CLEF_DE[o.nom]}"]{grid-column:` +
               `${ligne(colonnes, q.x)} / ${ligne(colonnes, q.x + q.l)}}`);
      }
    }
  }
  {
    const m = ORGANES.find((o) => o.nom === "MONTANT");
    const enc = ORGANES.find((x) => x.nom === "ENCOMBREMENT");
    r.push(`.wares [data-organe="montant"]{inline-size:${px(m.l)};block-size:${px(m.h)};` +
           `place-self:center;pointer-events:none;position:relative}`);
    r.push(`.wares [data-organe="encombrement"]{inline-size:${px(enc.l)};` +
           `block-size:${px(enc.h)};display:grid;place-items:center;text-align:center;` +
           `line-height:${px(enc.h / 2)};overflow:hidden;` +
           `font-size:var(--t1);color:var(--text-soft)}`);
  }
  const boite = (clef, o) => {
    const c = o.cible || o;
    const bords = [o.y - c.y, (c.x + c.l) - (o.x + o.l), (c.y + c.h) - (o.y + o.h), o.x - c.x];
    r.push(`.wares [data-organe="${clef}"]{inline-size:${px(c.l)};block-size:${px(c.h)}` +
      (bords.some((b) => b !== 0)
        ? `;border-style:solid;border-color:transparent;background-clip:padding-box` +
          `;border-width:${bords.map(px).join(" ")}`
        : "") + `}`);
  };
  for (const nom of ["COLLECTEUR", "PURSE", "SEND VERS", "PARTY TALLY", "TALLY"]) {
    const o = ORGANES.find((x) => x.nom === nom);
    if (o) boite(CLEF_DE[nom], o);
  }
  r.push(`.wares-cran{inline-size:${px(ROUE.tuile)};block-size:${px(ROUE.hauteur)};` +
         `padding-inline:${px(ROUE.tuile * ROUE.margePct)}}`);
  r.push(`.wares-cran[data-dominant="oui"]{scale:${ROUE.loupe}}`);
  r.push(`.wares-loupe{grid-column:2;place-self:center;` +
         `inline-size:${px(ROUE.dominant)};block-size:${px(ROUE.hauteurDominante)};` +
         `border-radius:calc(var(--radius-md) * ${ROUE.loupe});` +
         `box-shadow:inset 0 0 0 calc(1px * ${ROUE.loupe}) var(--loupe-trait)}`);
  r.push(...reglesDeLaBourse(".wares", ORGANES.find((o) => CLEF_DE[o.nom] === "purse"), DALLE, 0));
  r.push(`.wares-jeton.glisse-fantome{inline-size:${px(JETON.l)};block-size:${px(JETON.h)}}`);
  r.push(feuilleDuNom());
  return r.join("\n");
}
function tuner(clef, sens, roue, nb) {
  const b = bouton("wares-tuner", sens < 0 ? "‹" : "›",
    sens < 0 ? "Previous" : "Next",
    () => { const k = Math.round(roue.scrollLeft / ROUE.pas) + sens;
            roue.viser(Math.max(0, Math.min(k, nb - 1))); });
  b.dataset.organe = clef;
  b.dataset.sens = sens < 0 ? "gauche" : "droite";
  armerEngrenage(b, { groupe: clef.replace(/-[gd]$/, ""), avancer: (s) => {
    const maintenant = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (roue.visee && maintenant - roue.visee.quand < 450
        && Math.abs(roue.scrollLeft - roue.visee.k * ROUE.pas) > 2) return false;
    const k0 = Math.round(roue.scrollLeft / ROUE.pas);
    const k = Math.max(0, Math.min(k0 + s, nb - 1));
    if (k === k0) return false;
    roue.viser(k);
    roue.visee = { k, quand: maintenant };
    return true;
  } });
  return b;
}
function loupeDeRecherche() {
  const SVG = "http://www.w3.org/2000/svg", s = document.createElementNS(SVG, "svg");
  s.setAttribute("viewBox", "0 0 18 18");
  s.setAttribute("aria-hidden", "true");
  for (const [forme, traits] of [["circle", { cx: 7.5, cy: 7.5, r: 5 }], ["line", { x1: 11.2, y1: 11.2, x2: 15.5, y2: 15.5 }]]) {
    const n = document.createElementNS(SVG, forme);
    for (const [k, v] of Object.entries(traits)) n.setAttribute(k, String(v));
    s.append(n);
  }
  return s;
}
function porteDeLaRecherche(o) {
  if (!o.surRecherche) return null;
  const plan = ORGANES.find((x) => x.nom === "SEARCH");
  const b = bouton("wares-chercher", "", "Search Wares", () => o.surRecherche());
  b.append(loupeDeRecherche());
  b.dataset.porte = "recherche";
  b.dataset.organe = CLEF_DE[plan.nom];
  b.dataset.loin = (o.categorie | 0) > 0 ? "oui" : "non";
  return b;
}
function etage(nom, items, actif, surViser, suiveur, tete = null) {
  const roue = el("div", "wares-roue wares-etage");
  roue.dataset.organe = CLEF_DE[nom];
  roue.setAttribute("role", "tablist");
  roue.setAttribute("aria-label", nom === "ROUE CATEGORIES" ? "Categories" : "Sub-categories");
  const ruban = el("div", "wares-ruban");
  roue.append(ruban);
  const loupe = el("div", "wares-loupe");
  loupe.dataset.organe = nom === "ROUE CATEGORIES" ? "loupe-categories" : "loupe-sous-categories";
  loupe.setAttribute("aria-hidden", "true");
  const crans = items.map((it, i) => {
    const c = bouton("wares-cran", it.nom, it.nom);
    c.dataset.snap = "oui";
    c.dataset.position = String(i);
    c.setAttribute("role", "tab");
    c.setAttribute("aria-selected", String(i === actif));
    return c;
  });
  let minuteur = null;
  let suiviEnAttente = false;
  roue.addEventListener("scroll", () => {
    if (roue.estProgrammatique && roue.estProgrammatique()) return;
    if (suiveur && !suiviEnAttente) {
      suiviEnAttente = true;
      const frame = typeof requestAnimationFrame === "function" ? requestAnimationFrame : setTimeout;
      frame(() => { suiviEnAttente = false; suiveur(roue.scrollLeft / ROUE.pas); });
    }
    const k = Math.max(0, Math.min(Math.round(roue.scrollLeft / ROUE.pas), items.length - 1));
    roue.marquer(k);
    if (tete) tete.dataset.loin = k > 0 ? "oui" : "non";
    if (minuteur) clearTimeout(minuteur);
    minuteur = setTimeout(() => { if (k !== actif && surViser) surViser(k); }, REPOS_MS);
  });
  monterLeTambour({ roue, ruban, crans, actif, pas: ROUE.pas, loupe, tete });
  rouesEnAttente.push(roue);
  const court = nom === "ROUE CATEGORIES" ? "categories" : "sous-categories";
  const rang = nom === "ROUE CATEGORIES" ? "1" : "2";
  const organes = [tuner(`tuner-${court}-g`, -1, roue, items.length), roue, loupe,
                   tuner(`tuner-${court}-d`, +1, roue, items.length)];
  for (const n of organes) n.dataset.etage = rang;
  return organes;
}
function jeton(item, o) {
  const b = bouton("wares-jeton", undefined, motDuJeton(item));
  b.dataset.refId = item.ref;
  b.append(...corpsDuJeton(item));
  armerJeton(b, {
    maintien: MAINTIEN_EQUIPEMENT_MS,
    grammaire: true,
    cle: `wares:${item.ref}`,   // 🖐️ LOT 361 — l'objet du catalogue : ce qui survit à un repeint (voir `glisser.mjs`)
    onVoir: () => o.surJeton && o.surJeton(item.ref),
    onTap: () => {},
    onLever: (x, y) => fantome.lever(b, x, y),
    onBouger: (x, y) => fantome.suivre(x, y),
    onPoser: () => fantome.ranger(),
    onDepot: (creneau) => {
      if (creneau === CRENEAU_COLLECTEUR && o.surDepot) o.surDepot(item.ref);
      else if (String(creneau).startsWith(CRENEAU_PORTE) && o.surDepotPorte) { poseSurUnePorte = Date.now(); o.surDepotPorte(item.ref, creneau.slice(CRENEAU_PORTE.length)); }
    },
    onDepotVoisin: o.surDepotVoisin ? (creneau, cible) => o.surDepotVoisin(item.ref, cible) : undefined,
    pageVoisine: true,
    accepteVoisin: o.accepteVoisin || ((cible) => cible.dataset.creneau === "collecteur"),
  });
  return b;
}
function enTete(nom, objets, page, pages, surPage) {
  const e = el("div", "wares-entete");
  const t = el("p", "sac-entete");
  t.dataset.organe = "titre";
  t.append(el("span", "sac-entete-mot", nom));
  const c = el("p", "sac-entete-mention", `${objets} item${objets === 1 ? "" : "s"}${pages > 1 ? `, page ${page + 1} of ${pages}` : ""}`);
  c.dataset.organe = "compte";
  e.append(t, c);
  if (pages <= 1) return [e];
  const chevron = (sens) => {
    const gauche = sens < 0;
    const b = bouton("wares-chevron", gauche ? "‹" : "›", gauche ? "Previous page" : "Next page", () => surPage && surPage(sens));
    b.dataset.organe = gauche ? "page-precedente" : "page-suivante";
    b.dataset.sens = gauche ? "gauche" : "droite";
    armerEngrenage(b, { groupe: "wares-pages", avancer: (v) => { if (surPage) surPage(v); return Boolean(surPage); } });
    return b;
  };
  return [chevron(-1), e, chevron(1)];
}
export function construireLesWares(o = {}) {
  const noeud = el("div", "wares");
  noeud.dataset.ecran = "wares";
  rouesEnAttente = [];
  pisteEnAttente = null;
  const feuille = el("style");
  feuille.dataset.fhpc = "wares";
  feuille.textContent = feuilleDesCotesWares();
  noeud.append(feuille);
  const piste = el("div", "wares-piste");
  piste.dataset.organe = "piste";
  const suivre = (p) => {
    if (piste.isConnected === false) return;
    const xs = [];
    for (const n of piste.children) xs.push(placeDeLaPlaque(piste, n));
    if (xs.length) piste.scrollLeft = placeDeLaPiste(p, xs);
  };
  const tambour = el("div", "wares-tambour wares-dalle");
  tambour.append(
    ...etage("ROUE CATEGORIES", o.categories || [], o.categorie | 0, o.surCategorie, null, porteDeLaRecherche(o)),
    ...etage("ROUE SOUS-CATEGORIES", o.sousCategories || [], o.sousCategorie | 0, o.surSousCategorie,
             suivre),
  );
  const plaques = Array.isArray(o.plaques) && o.plaques.length
    ? o.plaques
    : [{ nom: "", objets: o.objets || [], compte: o.compte, pages: o.pages }];
  const courante = Math.max(0, Math.min(o.sousCategorie | 0, plaques.length - 1));
  const pages = Math.max(1, (plaques[courante] || {}).pages | 0 || 1);
  for (let k = 0; k < plaques.length; k += 1) {
    const p = plaques[k] || { objets: [] };
    const grille = el("div", "wares-grille wares-dalle");
    grille.dataset.plaque = String(k);
    if (k !== courante) grille.setAttribute("inert", "");
    const fond = el("div", "wares-fond");
    fond.setAttribute("aria-hidden", "true");
    grille.append(fond);
    const cases = el("div", "wares-cases");
    cases.setAttribute("role", "list");
    for (const item of (p.objets || []).slice(0, PAR_PAGE)) {
      const c = el("div", "wares-case");
      c.setAttribute("role", "listitem");
      c.append(jeton(item, o));
      cases.append(c);
    }
    const pagesDeK = Math.max(1, p.pages | 0 || 1);
    const pageDeK = k === courante ? (o.page | 0) : 0;
    grille.append(...enTete(p.nom || ((o.sousCategories || [])[k] || {}).nom || "", p.compte ?? (p.objets || []).length, pageDeK, pagesDeK, k === courante ? o.surPage : null), cases);
    piste.append(grille);
  }
  pisteEnAttente = {
    poser() {
      if (piste.isConnected === false) return false;
      const n = piste.children[courante];
      if (n && typeof n.offsetLeft === "number") piste.scrollLeft = placeDeLaPlaque(piste, n);
      return true;
    },
  };
  const pied = el("div", "wares-pied wares-dalle");
  if (o.lune) noeud.dataset.lune = "oui";
  const compteurs = { "party-tally": 0, tally: o.compteTally || 0 };
  for (const { id, mot, inerte } of ORGANES_D_ECHANGE) {
    if (id === "purse") continue;
    const b = bouton("gear-bouton", "", mot, () => o.surBouton && o.surBouton(id));
    b.dataset.organe = id;
    b.dataset.compte = String(compteurs[id] || 0);
    if (inerte) b.disabled = true;
    pied.append(b);
  }
  const collecteur = collecteurDEnvoi({ retenu: o.retenu || null, creneau: CRENEAU_COLLECTEUR, resteCible: true });
  if (o.retenu) {
    const ouvrir = (ev) => {
      if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
      if (o.surRetenu) o.surRetenu();
    };
    armerJeton(collecteur, {
      maintien: MAINTIEN_EQUIPEMENT_MS,
      grammaire: true,
      cle: "wares:collecteur",
      onVoir: () => ouvrir(),
      onTap: () => {},
      onLever: (x, y) => fantome.lever(collecteur, x, y),
      onBouger: (x, y) => fantome.suivre(x, y),
      onPoser: () => fantome.ranger(),
      onDepot: () => {},
      onHorsCible: () => { if (o.surVider) o.surVider(); },
      onDepotVoisin: o.surRetenuVoisin ? (creneau, cible) => o.surRetenuVoisin(cible) : undefined,
      pageVoisine: true,
    });
  }
  pied.append(collecteur);
  const motDeLOrgane = (ORGANES_D_ECHANGE.find((x) => x.id === "purse") || {}).mot || "Purse";
  const purse = bouton("gear-bouton", "", motDeLOrgane,
    () => o.surBouton && o.surBouton("purse"));
  purse.dataset.organe = "purse";
  const montant = montantDeLaBourse(o);
  montant.dataset.organe = "montant";
  pied.append(purse, montant);
  const poids = el("div", "wares-encombrement", o.encombrement || "");
  poids.dataset.organe = "encombrement";
  pied.append(poids);
  pied.append(destinationDEnvoi({ destinations: o.sections || [], destination: o.destination,
    surDestination: o.surDestination }));
  pied.append(sendDuPied(o), portesDuPied(o));
  pied.append(rangeeDuPied());
  noeud.append(tambour, piste, pied);
  if (o.bourseOuverte) noeud.append(popupDeLaBourse(o));
  if (o.recherche) noeud.append(popupDeRecherche(o.recherche));
  return { noeud };
}
function portesDuPied(o) {
  const surPorte = (id) => { if (Date.now() - poseSurUnePorte > 400 && o.surPorte) o.surPorte(id); };
  const carres = portesCarrees({ courant: "wares", surPorte, avant: o.lune || null });
  carres.dataset.organe = "portes";
  for (const b of carres.children) b.dataset.organe = b.dataset.porte === "double" ? CLEF_DE.LUNE : b.dataset.porte;
  if (o.surDepotPorte) for (const b of carres.children) if (["gear", "backpack"].includes(b.dataset.porte)) { b.dataset.creneau = CRENEAU_PORTE + b.dataset.porte; b.dataset.vise = "false"; }
  return carres;
}
function sendDuPied(o) {
  const plan = ORGANES.find((x) => CLEF_DE[x.nom] === "send");
  const send = bouton("wares-porte", plan.mot, "Send — clears the collector and sends", () => o.surPorte && o.surPorte("send"));
  send.dataset.porte = "send";
  send.dataset.organe = "send";
  return send;
}
function rangeeDuPied() {
  const r = el("div", "wares-rangee");
  r.dataset.rangee = "wares";
  r.dataset.organe = "rangee";
  r.dataset.pied = "equipement";
  return r;
}
export { PAR_PAGE, RANGEE };
