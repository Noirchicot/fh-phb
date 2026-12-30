/* Les organes communs : fabrique de nœuds, plateau de dés 3D, cartes et fenêtres. */
import { createDieHost, mount, rendreLeContexte, rollDurationMs } from "./dice3d.js";
import { ouvrirCarte, fermerCarte, carteOuverte, faitsDe, retient } from "./carte.js";

export const $ = (i) => document.getElementById(i);
export const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "on") n.addEventListener("click", v); else if (k === "cls") n.className = v; else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat(9).filter((k) => k != null && k !== false));
  return n;
};
/* Les dessins d'Eric, icônes (ico-) et objets de la forge d'âme (ink-), servent de masque : ils prennent l'encre du texte, de jour comme de nuit. */
export const encre = (nom, cls = "enc") => el("span", { cls, "aria-hidden": "true", style: `-webkit-mask-image:url(img/${nom}.webp);mask-image:url(img/${nom}.webp)` });
export const sg = (n) => (n < 0 ? "−" : "+") + Math.abs(n);
export const rnd = (f) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % f) + 1; };

/* ── le plateau ── */
let timer = 0, reveal = 0, tenue = 0;
/* l'offre de Heroic Inspiration (inspiration.js) vit et part avec le bandeau du jet */
let sinon = null;
const sansOffre = () => { $("relance").hidden = true; sinon = null; }, part = () => { $("mat").hidden = true; sansOffre(); }, sansChoix = () => { const f = sinon; part(); f?.(); };
/** Laisse le bandeau du jet en place, le temps de choisir ; f : ce qui arrive s'il part sans qu'on ait choisi. */
export const tiens = (ms, f = null) => { clearTimeout(timer); sinon = f; timer = setTimeout(sansChoix, ms); };
/** Le journal de la table s'y branche (gamelog.js) : `jet` entend chaque lancer, `bouton` donne celui d'une carte. */
export const journal = { jet: null, bouton: null };
/* le bandeau se pose sur l'identité, jamais sur le menu, sauf si la page a défilé ; Gear seul à l'écran n'a pas d'identité : sous le menu */
const pose = (m) => { const a = m.parentNode, r = a.getBoundingClientRect(), t = a.querySelector(".head"); a.style.setProperty("--mt", Math.max((t.offsetHeight ? t.offsetTop : a.querySelector(".main .rail").offsetHeight + 6) - 1, (8 - r.top) / (r.height / a.offsetHeight || 1)) + "px"); };
/** loin : le jet vient du journal lui-même (vtt.js), il n'y repart pas. */
export function show(label, formula, total, dies, state = "", after = null, loin = false) {
  const mat = $("mat");
  clearTimeout(timer); clearTimeout(reveal); sansOffre();
  $("dice").querySelectorAll(".fh-cd-static-die").forEach(rendreLeContexte);
  pose(mat); $("avis").hidden = true; mat.hidden = false; mat.className = "mat ink";
  const n = dies.reduce((t, d) => t + (d.sides === 100 ? 1.5 : 1), 0), px = n <= 3 ? 62 : n <= 4 ? 50 : 32;
  $("dice").classList.toggle("foule", px === 32);
  $("dice").replaceChildren(...dies.map((d, index) => { const h = createDieHost({ ...d, index, sizePx: px, settleSizePx: px, material: d.material || "ivory" }); h.classList.toggle("perdu", !!d.perdu); return h; }));
  $("dice").hidden = !dies.length;
  $("rl").textContent = label; $("rf").textContent = formula; $("rt").textContent = "";
  mount($("dice"));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || !dies.length;
  reveal = setTimeout(() => { $("rt").textContent = String(total); mat.classList.add("done"); if (state) mat.classList.add(state); after?.(); }, calm ? 0 : rollDurationMs + 60);
  tiens(6000);
  if (dies.length && !loin) journal.jet?.({ label, formula, total });
}
$("mat").addEventListener("click", () => { if ($("mat").classList.contains("done")) { clearTimeout(timer); sansChoix(); } });

/* le même bandeau pour dire ce qui vient de changer, avec ce qu'on peut faire ensuite */
export function avis({ ico, ton = "", titre, sous, acts = [] }) {
  const a = $("avis"), ferme = () => { a.hidden = true; };
  clearTimeout(tenue); clearTimeout(timer); clearTimeout(reveal); part(); pose(a);
  a.replaceChildren(encre(ico, "enc " + ton), el("span", { cls: "txt" }, el("b", {}, titre), el("span", {}, sous)), ...acts.map(([mot, f]) => el("button", { cls: "btn", on: () => { ferme(); f(); } }, mot)));
  a.hidden = false; tenue = setTimeout(ferme, 8000); a.onclick = (e) => { if (!e.target.closest("button")) ferme(); }; // le toucher le range : sur un téléphone il couvre le haut de la page
  /* là où il couvre la page, le toucher suivant le range, et fait ce qu'il venait faire */
  if (!a.parentNode.querySelector(".head").offsetHeight) addEventListener("pointerdown", (e) => { if (!a.contains(e.target)) ferme(); }, { once: true, capture: true });
}

/** Ranger le bandeau, pour ouvrir autre chose à sa place. */
export function range() { clearTimeout(timer); clearTimeout(tenue); clearTimeout(reveal); part(); $("avis").hidden = true; }
/** Toucher à côté ferme, et rien d'autre : ce tap ne lance pas ce qui se trouve dessous. */
export function dehors(ouvert, garde, ferme) {
  let t = 0;
  document.addEventListener("pointerdown", (e) => { if (ouvert() && !garde(e.target)) { ferme(); t = e.timeStamp; e.stopPropagation(); } }, true);
  document.addEventListener("click", (e) => { if (t && e.timeStamp - t < 700) { e.stopPropagation(); e.preventDefault(); } t = 0; }, true);
}

/* ── les cartes et les fenêtres ──
   Eric, 30/12, 02:33 : « Parfait je valide tu peux peupler tout le site web avec ces fiches ». Ce qui se lit (une arme, un sort, un don…)
   est une carte : un modèle, dessiné par carte.js. Ce qui se demande ou se règle est une fenêtre, dans le même habit, sans emblème ni
   grille. Pas de bouton Close (01:14, « on a la croix » ; 01:15, « cliquer en dehors ferme aussi ») : Cancel, Keep ou OK restent, ce sont des réponses. */
const COUCHE = 40; // celle de .veil : le résultat d'un dé (50) et ses options (45) se voient par-dessus la carte
let back = null, lue = null;
const CROIX = () => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", "M6 6L18 18M6 18L18 6"); s.append(p); return s; };
/** Une fenêtre ou une carte est ouverte. */
export const occupe = () => !$("veil").hidden || carteOuverte();
const range_ = () => { if ($("veil").hidden) return; $("veil").hidden = true; back?.focus?.({ preventScroll: true }); };
export function open(...kids) {
  fermerCarte();
  const pop = $("pop"), first = $("veil").hidden;
  if (first) back = document.activeElement;
  pop.replaceChildren(el("button", { cls: "fc-x", type: "button", "aria-label": "Close", on: close }, CROIX()), ...kids.flat().filter(Boolean));
  for (const r of pop.querySelectorAll(":scope > .row, :scope > form > .row")) { r.classList.add("fc-actes"); if (!r.childNodes.length) r.remove(); }
  $("veil").hidden = false;
  if (first) pop.focus({ preventScroll: true });
}
export function close() { fermerCarte(); range_(); }
retient($("veil"));
$("veil").addEventListener("click", (e) => { if (e.target === $("veil")) close(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("veil").hidden) close(); });
export const prose = (t) => t.split(/\n+/).map((p) => {
  const m = p.match(/^([A-Z][^.]{2,44}\.) (.+)$/s);
  return m && !/^(You|The|When|Once|In|As|While|If|On|A|An) /.test(m[1]) ? el("p", {}, el("b", {}, m[1]), " ", m[2]) : el("p", {}, p);
});
/** Un modèle de carte, dit au journal de la table : ses faits connus, son texte sans la mise en forme. */
export const plisDe = (m) => ({ title: m.name, sub: [m.kind, m.sub].filter(Boolean).join(", "), facts: faitsDe(m).filter(([, v]) => v !== "—"), text: (m.body || []).join("\n\n").replace(/\*\*/g, ""), foot: m.src === "SRD" ? "Text from the SRD 5.2 (CC-BY-4.0)." : m.srcNom || m.src || "" });
/** Une carte (`m`, un modèle de modeles.js, et ce que la page y ajoute : `avant` et `apres` son texte, `pied` au-dessus des boutons), ou, sans
    `m`, une fenêtre : image, titre, sous-titre, corps, boutons. `log` : elle peut partir au journal, telle quelle (true) ou dans la forme donnée. */
export function card({ m, avant, apres, pied, img, ink, tall, title, sub, facts, body, acts, log }) {
  acts = (acts || []).filter(Boolean); if (log) acts.push(journal.bouton(log === true ? (m ? plisDe(m) : { title, sub, facts, body }) : log));
  if (m) {
    /* la même carte redessinée (un autre rang de sort, « Equipped ») garde sa place dans le texte */
    const y = carteOuverte() && lue?.nom === m.name ? lue.c.place : 0;
    range_(); lue = { nom: m.name, c: ouvrirCarte(m, { actes: acts, avant, apres, pied, couche: COUCHE }) }; if (y) lue.c.place = y; return lue.c;
  }
  open(ink && encre(ink, "enc art"), img && el("img", { cls: "art" + (tall ? " tall" : ""), src: img, alt: "" }), el("h3", {}, title), sub && el("div", { cls: "st" }, sub),
    facts && el("div", { cls: "facts" }, facts.map(([k, v]) => el("div", {}, el("span", {}, k), " ", el("b", {}, v)))),
    el("hr"), body && el("div", { cls: "long" }, body), el("div", { cls: "row" }, acts));
}
export const btn = (label, cls, on, disabled) => el("button", { type: "button", cls: "btn " + cls, on, disabled }, label);
