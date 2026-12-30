/* ══ LA CARTE ═════════════════════════════════════════════════════════════════════
   Un seul format pour tout le site (Eric, 30/12 : « standardiser ce format à l'ensemble du site », « verrouille les choix
   graphiques »). L'habit est dans carte.css, les familles et leurs grilles dans familles.js, les modèles dans modeles.js.

   ⭐ LE SEUL CODE QUI DESSINE UNE CARTE. Un écran qui veut une carte fait un modèle, puis appelle `ouvrirCarte`.

   Un modèle : { fam, kind?, name, sub?, src?, srcNom?, facts, tags?, body, conc?, or? }
     fam    une clé de FAMILLES ; elle donne l'emblème, le nom de famille et la grille
     kind   le nom à dire à la place de celui de la famille (« Origin Feat », « Metamagic Option »)
     src    la source en trois lettres, `*` compris (« MPM* ») ; srcNom : son nom entier, au survol
     facts  { « Size » : « Medium » } ou [[« Size », « Medium »]] ; une case de la grille sans valeur montre un tiret
     sans   les cases qui n'existent pas dans les règles jouées (Destiny au SRD) : elles sortent de la grille, sans tiret
     body   des paragraphes ; « **Trance.** suite » met le libellé en gras, « • » en tête fait un losange
     conc   la durée porte le signe de la concentration ; or : étiquettes dorées de jour aussi (Arcana, Vibration)
   ⛔ Tout passe en texte, jamais en HTML : une ligne du livre de campagne est écrite par des joueurs. */
import { FAMILLES, EMBLEMES, ANGLES } from "./familles.js";

const TIRET = "—", NS = "http://www.w3.org/2000/svg";
const n = (tag, attrs = {}, ...dedans) => {
  const x = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) x.setAttribute(k, v === true ? "" : v);
  x.append(...dedans.flat(9).filter((k) => k != null && k !== false && k !== "")); return x;
};
const dessin = (d, cadre = 32, cls = "") => {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", `0 0 ${cadre} ${cadre}`); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls);
  for (const t of [d].flat()) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", t); s.append(p); } return s;
};
/** L'emblème d'une famille, pour une liste ou un menu. */
export const embleme = (fam) => dessin(EMBLEMES[FAMILLES[fam]?.embleme || fam]);
/* le cadre : quatre angles, ceux du domaine, et le filet qui les relie (carte.css) */
const cadre = (domaine) => n("div", { class: "fc-cadre", "aria-hidden": "true" }, ["", " fc-droite", " fc-bas", " fc-droite fc-bas"].map((k) => dessin(ANGLES[domaine], 42, `fc-coin${k}`)));
const CROIX = "M6 6L18 18M6 18L18 6";

/** Les faits d'un modèle, toujours ceux de sa famille et dans son ordre. */
export function faitsDe(m) {
  const dits = Array.isArray(m.facts) ? Object.fromEntries(m.facts) : m.facts || {};
  return (FAMILLES[m.fam]?.grille || []).filter((k) => !m.sans?.includes(k)).map((k) => [k, dits[k] == null || dits[k] === "" ? TIRET : String(dits[k])]);
}
const enGras = (t) => t.split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? n("b", {}, x) : x));
const paragraphe = (t) => (t.startsWith("• ") ? n("p", { class: "fc-li" }, enGras(t.slice(2))) : n("p", {}, enGras(t)));
/* il reste du texte sous le bord : le bas s'estompe */
const suite = (t) => t.classList.toggle("fc-suite", t.scrollHeight - t.clientHeight - t.scrollTop > 6);

/** Un bouton de carte : { mot, ton: "ok" | "ko" | "info" | "", on } ou un bouton déjà fait (celui du journal de la fiche). */
function boutonDe(a, c) {
  if (a instanceof Node) return a;
  const b = n("button", { type: "button", class: `fc-btn${a.ton ? ` fc-${a.ton}` : ""}` }, a.mot); b.addEventListener("click", (e) => a.on?.(e, c)); return b;
}

/** L'élément d'une carte, prêt à poser où l'on veut.
    @param options.select { pris, non, on, mots? } le bouton Select, toujours là : `pris` le dit tenu, `non` dit pourquoi il est fermé
    @param options.actes  d'autres boutons, avant Select
    @param options.fermer ce que fait la croix ; sans elle, pas de croix
    @returns l'élément, avec `.dire(texte)` pour une ligne au-dessus des boutons */
export function dessinerCarte(m, { select, actes = [], fermer } = {}) {
  const fam = FAMILLES[m.fam]; if (!fam) throw new Error(`carte.js : famille inconnue, ${m.fam}`);
  const faits = faitsDe(m), mot = n("p", { class: "fc-mot", role: "status" }), c = n("article", { class: `fc-carte fc-d${fam.domaine}${m.or ? " fc-or" : ""}` });
  c.dire = (...t) => { mot.replaceChildren(...t.flat(9)); suite(texte); };
  const x = fermer && n("button", { type: "button", class: "fc-x", "aria-label": "Close" }, dessin(CROIX, 24)); x && x.addEventListener("click", () => fermer());
  const titre = n("h1", { class: "fc-nom" }, m.name), texte = n("div", { class: "fc-texte", tabindex: "0", role: "region", "aria-label": `${m.name}, text` }, (m.body || []).map(paragraphe));
  const rang = n("div", { class: "fc-actes" }, actes.filter(Boolean).map((a) => boutonDe(a, c)), select && boutonSelect(select, c, fermer));
  c.append(cadre(fam.domaine),
    n("header", { class: "fc-tete" }, m.src && n("span", { class: "fc-src", title: m.srcNom }, m.src), x || "",
      n("div", { class: "fc-famille" }, embleme(m.fam), m.kind || fam.nom), titre, m.sub && n("div", { class: "fc-sous" }, m.sub)),
    faits.length ? n("dl", { class: `fc-faits${{ 4: " fc-4", 8: " fc-8" }[faits.length] || ""}`, style: `--fc-n:${Math.min(4, faits.length)}` },
      faits.map(([k, v]) => n("div", {}, n("dt", {}, k), n("dd", k === "Duration" && m.conc ? { title: "Concentration" } : {}, k === "Duration" && m.conc && dessin(EMBLEMES.conc), v)))) : n("hr", { class: "fc-filet" }),
    ...(m.tags?.length ? [n("div", { class: "fc-tags" }, m.tags.map((t) => n("span", {}, t)))] : []), texte, mot, ...(rang.childNodes.length ? [rang] : []));
  texte.addEventListener("scroll", () => suite(texte), { passive: true });
  if (typeof ResizeObserver === "function") new ResizeObserver(() => suite(texte)).observe(texte);
  if (select?.non && !select.pris) c.dire(select.non);
  return c;
}

/* Eric, 30/12, 01:47 : « Toujours un bouton sélectionner. » Il est là même fermé, et dit alors pourquoi. `on` peut prendre son temps
   (une promesse) : la carte se ferme une fois le choix fait. Une phrase rendue par `on` se lit sur la carte, qui reste ouverte. */
function boutonSelect(s, c, fermer) {
  const [prends, tenu] = s.mots || ["Select", "Selected"], ferme = Boolean(s.ferme ?? s.non) && !s.pris;
  const b = n("button", { type: "button", class: `fc-btn fc-ok fc-select${s.pris ? " fc-pris" : ""}`, "aria-pressed": String(Boolean(s.pris)), "aria-disabled": ferme ? "true" : null }, s.pris ? tenu : prends);
  let court = false;
  b.addEventListener("click", async () => {
    if (court) return; if (ferme) return void c.dire(s.non || "Not open to this character."); court = true; b.setAttribute("aria-busy", "true");
    try { const mot = await s.on?.(); if (typeof mot === "string" && mot) return void c.dire(mot); fermer?.(); }
    catch (e) { c.dire(e?.message || "It could not be done."); } finally { court = false; b.removeAttribute("aria-busy"); }
  });
  return b;
}

let ouverte = null;
/** Ouvre une carte par-dessus tout, Manage et son volet compris. La croix, un clic à côté et Échap la ferment, et rendent la main au
    bouton d'où l'on vient (retrouvé par son `data-k` quand la page s'est redessinée entre-temps).
    @param options celles de `dessinerCarte`, et `surFermeture`
    @returns {{ carte, fermer }} */
export function ouvrirCarte(m, options = {}) {
  ouverte?.fermer();
  const dou = document.activeElement, clef = dou?.dataset?.k, boite = n("div", { class: "fc-boite" }), voile = n("dialog", { class: "fc-voile", "aria-label": m.name, "data-fc": "" }, boite);
  const fermer = () => {
    if (ouverte !== moi) return; ouverte = null;
    removeEventListener("keydown", clavier, true); removeEventListener("resize", mesure);
    voile.close?.(); voile.remove();
    const retour = dou?.isConnected ? dou : clef ? [...document.querySelectorAll("[data-k]")].find((x) => x.dataset.k === clef) : null; retour?.focus?.({ preventScroll: true });
    options.surFermeture?.();
  };
  /* Échap ferme la carte, et elle seule : la page dessous ne l'entend pas */
  const clavier = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); fermer(); } };
  /* à la mesure de la fiche (--kp, posé par sheet.js), jamais plus petite que l'écran d'un téléphone ne la demande */
  /* ce qui ne se plie pas (l'en-tête, la grille, les boutons, quatre lignes de texte) garde sa place : sur un écran très bas, c'est le voile qui défile */
  const mesure = () => { const z = Math.max(1, Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--kp")) || 1), k = innerWidth < 640 ? 1 : z; boite.style.zoom = k === 1 ? "" : String(k); const haut = Math.floor((innerHeight - (innerWidth < 640 ? 16 : 32)) / k), pose = (h) => boite.style.setProperty("--fc-haut", `${h}px`);
    pose(haut); const actes = carte.querySelector(".fc-actes") || carte.querySelector(".fc-texte"), depasse = actes.offsetTop + actes.offsetHeight + 26 - carte.offsetHeight; if (depasse > 0) pose(haut + depasse); };
  const carte = dessinerCarte(m, { ...options, fermer }), moi = { carte, fermer }; ouverte = moi;
  boite.append(carte); document.body.append(voile);
  voile.addEventListener("cancel", (e) => { e.preventDefault(); fermer(); });
  voile.addEventListener("click", (e) => { if (e.target === voile || e.target === boite) fermer(); });
  addEventListener("keydown", clavier, true); addEventListener("resize", mesure);
  voile.showModal ? voile.showModal() : voile.setAttribute("open", ""); mesure();
  carte.tabIndex = -1; carte.focus({ preventScroll: true });
  const t = carte.querySelector(".fc-texte"); suite(t); document.fonts?.ready.then(() => { if (ouverte === moi) mesure(); suite(t); });
  return moi;
}
export const fermerCarte = () => ouverte?.fermer();
export const carteOuverte = () => Boolean(ouverte);
