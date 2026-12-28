/* Les organes communs : fabrique de nœuds, plateau de dés 3D, parchemin. */
import { createDieHost, mount, rendreLeContexte, rollDurationMs } from "./dice3d.js";
import { habilleEnParchemin } from "./parchemin.js";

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

/* ── le parchemin ── */
let back = null;
export function open(...kids) {
  const pop = $("pop"), first = $("veil").hidden;
  if (first) back = document.activeElement;
  pop.replaceChildren(habilleEnParchemin(pop, () => 10), ...kids.flat().filter(Boolean));
  $("veil").hidden = false;
  if (first) pop.focus({ preventScroll: true });
}
export function close() { $("veil").hidden = true; back?.focus?.({ preventScroll: true }); }
$("veil").addEventListener("click", (e) => { if (e.target === $("veil")) close(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("veil").hidden) close(); });
export const prose = (t) => t.split(/\n+/).map((p) => {
  const m = p.match(/^([A-Z][^.]{2,44}\.) (.+)$/s);
  return m && !/^(You|The|When|Once|In|As|While|If|On|A|An) /.test(m[1]) ? el("p", {}, el("b", {}, m[1]), " ", m[2]) : el("p", {}, p);
});
/** Une carte : image, titre, sous-titre, corps, boutons. `log` : elle peut partir au journal, telle quelle (true) ou dans la forme donnée. */
export function card({ img, ink, tall, title, sub, facts, body, acts, log }) {
  if (log) acts = [...(acts || []).slice(0, -1), journal.bouton(log === true ? { title, sub, facts, body } : log), ...(acts || []).slice(-1)];
  open(ink && encre(ink, "enc art"), img && el("img", { cls: "art" + (tall ? " tall" : ""), src: img, alt: "" }), el("h3", {}, title), sub && el("div", { cls: "st" }, sub),
    facts && el("div", { cls: "facts" }, facts.map(([k, v]) => el("div", {}, el("span", {}, k), " ", el("b", {}, v)))),
    el("hr"), body && el("div", { cls: "long" }, body), acts && el("div", { cls: "row" }, acts));
}
export const btn = (label, cls, on, disabled) => el("button", { type: "button", cls: "btn " + cls, on, disabled }, label);
