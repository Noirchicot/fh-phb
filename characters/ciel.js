/* ══ LE CIEL DU MOONKEEPER ══════════════════════════════════════════════════════
   Chaque jour, 1d10 par lune (chapitre Moonkeeper, « The sky is the limit ») : 1-2 absente, 3-9 présente, 10 dominante.
   Le tirage vit avec l'état de jeu (S.ciel). Il se lit à trois endroits : le bandeau sous les réserves, la ligne des Traits,
   et les sorts (page-sorts.js), qui demandent le jet d'Arcana ou rendent un point de sorcellerie.
   Eric, 27/12 : le popup dans Traits, un rappel sur le Main, « tj la possibilité de publier l'image » ; puis « ça va
   probablement aussi être lié à ses sorts et ses sorcery points, ou la nécessité de faire un jet avant d'avoir le droit de caster ». */
import { $, el, rnd, open, close, btn, prose, journal, range } from "./ui.js";
import { F, S } from "./etat.js";
import { avec } from "./menu.js";
import { envoyer } from "./gamelog.js";
import { carteSort } from "./page-sorts.js";
import SORTS from "./sorts.js";
import ECOLE, { PROBABLE } from "./ecoles.js";
import TRAITS from "./traits.js";

const TRAIT = "The sky is the limit";
/* dans l'ordre du chapitre ; Telva a deux faces, et les écoles des deux lui appartiennent */
const LUNES = [["telva", "Telva", ["Aulmyria", "Abjuration"], ["Ur-Nozgul", "Illusion", "Enchantment"]], ["trien", "Trien", ["", "Transmutation", "Conjuration"]], ["forgon", "Forgon", ["", "Evocation"]], ["ono", "Ono", ["", "Divination"]], ["cerkato", "Cerkato", ["", "Necromancy"]]]
  .map(([k, n, ...faces]) => ({ k, n, faces, ecoles: faces.flatMap(([, ...l]) => l) }));
export const ECOLES = LUNES.flatMap((l) => l.ecoles).sort();

const trait = () => F.traits.flatMap(([, l]) => l).find(([n]) => n === TRAIT);
/** Ce personnage lit-il le ciel ? */
export const veilleur = () => Boolean(trait());
/** Le tirage du jour, ou rien : pas encore lancé, ou un repos long est passé dessus. */
const jour = () => (S.ciel && !S.ciel.aube ? S.ciel.r : null);
const etat = (n) => (n == null ? "nu" : n <= 2 ? "absent" : n === 10 ? "dominant" : "present");
const sienne = () => { const t = F.traits.flatMap(([, l]) => l).find(([n]) => n === "Lunar Embodiment")?.[1] || ""; return LUNES.findIndex((l) => [l.n, ...l.faces.map(([f]) => f)].some((f) => f && t.includes(f))); };
const et = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);

/* ── ce que le ciel change à un sort ── */
/* « Tasha's Hideous Laughter » : l'apostrophe varie, et le SRD tait le nom du mage. La page est publique : ecoles.js ne garde qu'une
   empreinte de chaque nom (FNV-1a, la même que dans outils/ecoles.mjs), jamais un nom hors du SRD */
export const empreinte = (n) => { let h = 0x811c9dc5; for (const c of n.replace(/['’]/g, "’").toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 0x01000193); return (h >>> 0).toString(36); };
const PAR_NOM = new Map(Object.entries(ECOLE).flatMap(([k, l]) => l.split(" ").map((e) => [e, k])));
/** L'école qu'un sort porte, ou que son nom donne ; rien pour un sort maison. */
export const ecoleSure = (n) => SORTS[n]?.k || PAR_NOM.get(empreinte(n)) || PAR_NOM.get(empreinte(n.replace(/^\p{L}+['’]s /u, ""))) || null;
/** L'école d'un sort ; celle d'un sort maison se choisit une fois sur sa carte. */
export const ecoleDe = (n) => ecoleSure(n) || S.ecoles?.[n] || PROBABLE[empreinte(n)] || null;
/** @returns {null | {lune:string, etat:"absent"|"present"|"dominant", dc:number, rabais:number}} rien : pas de Moonkeeper, pas de ciel, pas d'école, ou un sort que l'objet lance lui-même */
export function cielDe(n) {
  const r = veilleur() && jour(), i = r ? LUNES.findIndex((l) => l.ecoles.includes(ecoleDe(n))) : -1; if (i < 0 || F.spells.free?.[n] === "staff") return null;
  const e = etat(r[i]); return { lune: LUNES[i].n, etat: e, dc: 10 + SORTS[n].l, rabais: e === "dominant" ? 1 : 0 };
}
const siens = () => [...new Set([...F.spells.cantrips, ...F.spells.known, ...S.prep])];

/* ── les astres ── */
const astre = (i, n) => el("span", { cls: "lu", "data-l": LUNES[i].k, "data-e": etat(n), "aria-hidden": "true" });
const dit = (i, n) => `${LUNES[i].n} ${n == null ? "not rolled" : etat(n)}`;
/* l'arc que suivent les lunes, et des étoiles toujours aux mêmes places : l'image envoyée à la table est découpée dans ce décor */
const HAUT = [62, 46, 40, 46, 62];
function decor() {
  let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const etoiles = Array.from({ length: 70 }, () => { const x = h() * 100, y = h() * 98, t = h(); return `<path d="M${x.toFixed(2)} ${y.toFixed(1)}h.001" stroke-width="${(0.7 + t * t * 1.5).toFixed(2)}" opacity="${(0.25 + h() * 0.6).toFixed(2)}"/>`; }).join("");
  const s = el("span", { cls: "decor", "aria-hidden": "true" }); // rien d'autre que ces nombres n'entre dans ce dessin
  s.innerHTML = `<svg viewBox="0 0 100 190" preserveAspectRatio="none"><g stroke="#fff" stroke-linecap="round" fill="none">${etoiles}<path d="M0 74.4Q50 5.6 100 74.4" stroke="#e8dcc0" stroke-width="1" stroke-dasharray="1 5" opacity=".5"/></g></svg>`;
  return s;
}
/** La scène : les cinq lunes sur leur arc. `touche` : ce que fait une lune qu'on touche. */
export function scene(r, touche, choisie = null, moi = sienne()) {
  return el("div", { cls: "ciel", role: "group", "aria-label": "The five moons" }, decor(), LUNES.map((l, i) => el(touche ? "button" : "span", { cls: "ast", style: `--y:${HAUT[i]}px;--i:${i}`, "data-e": etat(r?.[i]), "aria-label": touche && `${dit(i, r?.[i])}${r ? `, ${r[i]}` : ""}`, "aria-pressed": touche && String(i === choisie), on: touche && (() => touche(i)) },
    el("span", { cls: "orbe" }, astre(i, r?.[i]), el("b", {}, r ? String(r[i]) : "")), el("span", { cls: "nom" }, l.n, i === moi && el("i", { title: "Your moon" })), el("span", { cls: "dit" }, r ? etat(r[i]) : ""), el("span", { cls: "ecs" }, l.ecoles.map((e) => el("span", {}, e))))));
}

/* ── le parchemin ── */
let choisie = null, leve = false, redessine = () => {};
export const brancherCiel = (f) => { redessine = f; };
const cartel = (i, titre, ...k) => el("div", { cls: "cl" }, astre(i, jour()[i]), el("div", {}, el("p", {}, el("b", {}, LUNES[i].n), " ", titre), ...k));
/* ce que le ciel ferme et ce qu'il allège, avec les sorts du personnage que cela touche */
function effets() {
  const r = jour(), de = (e) => LUNES.map((_, i) => i).filter((i) => etat(r[i]) === e), clos = de("absent"), forts = de("dominant"), sans = F.spells ? siens().filter((n) => !ecoleDe(n)) : [];
  const jetons = (i, mot) => { const l = F.spells ? siens().filter((n) => LUNES[i].ecoles.includes(ecoleDe(n))) : []; return l.length ? el("div", { cls: "jts" }, l.map((n) => el("button", { on: () => carteSort(n) }, n, mot && el("small", {}, `DC ${10 + SORTS[n].l}`)))) : null; };
  return [clos.length ? [el("h4", {}, "Closed today"), el("p", { cls: "aide" }, "Arcana DC 10 + spell level to cast. A failure keeps the slot."), clos.map((i) => cartel(i, et(LUNES[i].ecoles), jetons(i, true)))] : null,
    forts.length ? [el("h4", {}, "Stronger today"), el("p", { cls: "aide" }, "Sorcery Point costs tied to these schools are reduced by 1."), forts.map((i) => cartel(i, et(LUNES[i].ecoles), jetons(i)))] : null,
    !clos.length && !forts.length ? el("p", {}, "All eight schools are open. Nothing changes for your spells today.") : null,
    clos.length && sans.length ? [el("h4", {}, "School to choose"), el("div", { cls: "jts" }, sans.map((n) => el("button", { on: () => carteSort(n) }, n)))] : null].flat(9).filter(Boolean);
}
/* une lune touchée : ce qu'elle fait, et son nombre qui se corrige (un dé lancé à la table, un ciel que le DM impose) */
function detail(i) {
  const r = jour(), n = r[i], l = LUNES[i], moi = i === sienne(), pose = (v) => { S.ciel.r = r.map((x, k) => (k === i ? v : x)); ciel(); redessine(); };
  const pas = (d) => el("button", { cls: "tch", "aria-label": `${l.n} ${d > 0 ? "plus" : "minus"} 1`, disabled: n + d < 1 || n + d > 10, on: () => pose(n + d) }, d > 0 ? "+" : "−");
  return [el("h4", {}, `${l.n} is ${etat(n)}`), l.faces[1] ? l.faces.map(([f, ...e]) => el("p", {}, el("b", {}, f + "."), " ", et(e))) : el("p", {}, et(l.ecoles)), moi && el("p", { cls: "aide" }, "Your moon."),
    el("p", {}, { absent: "Its schools are closed: Arcana, DC 10 + the spell’s level, before you cast. A failure keeps the slot.", present: "Its schools are open.", dominant: "Its schools are open, and their Sorcery Point costs are reduced by 1." }[etat(n)]),
    el("div", { cls: "regle" }, el("span", {}, "Set by hand"), pas(-1), el("b", {}, String(n)), pas(1), el("button", { cls: "tch mot", on: () => pose(rnd(10)) }, "Reroll"), el("button", { cls: "tch mot", on: () => { choisie = null; ciel(); } }, "Back"))];
}
const ouvert = () => !$("veil").hidden && $("pop").querySelector(".ciel");
/** Ouvre le ciel, ou le redessine. */
export function ciel() {
  const r = jour(), avant = r && S.ciel.avant, regle = TRAITS[trait()[2]?.x || TRAIT]?.x || "";
  open(el("h3", {}, "The sky"), el("div", { cls: "st" }, leve ? "The moons are rising" : r ? "Rolled for today. Touch a moon to read it or to correct it." : S.ciel ? "A new day. The moons have not been rolled yet." : "The moons have not been rolled yet."),
    scene(leve ? null : r, r && !leve ? (i) => { choisie = choisie === i ? null : i; ciel(); } : null, choisie),
    el("div", { cls: "long effets" }, leve ? null : !r ? prose(regle) : choisie != null ? detail(choisie) : effets()),
    el("div", { cls: "row" }, btn(r ? "Roll a new sky" : "Roll the sky", "ok", rouler, leve), avant && !leve && btn("Undo", "", () => { S.ciel = { r: avant, aube: false }; choisie = null; ciel(); redessine(); }), !leve && journal.bouton(r ? pli() : { title: TRAIT, sub: "Moonkeeper", body: prose(regle) }), btn("Close", "", close)));
}
export const ouvreCiel = () => { choisie = null; range(); ciel(); };

/* ── le jet : les cinq lunes se lèvent, leur nombre tourne, elles se posent l'une après l'autre ── */
export function rouler() {
  if (leve) return;
  const r = LUNES.map(() => rnd(10)); S.ciel = { r, aube: false, avant: jour() }; choisie = null; leve = true; range(); ciel();
  const fini = () => { leve = false; if (ouvert()) ciel(); redessine(); if (S.auto) envoyer(pli()); };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fini();
  const sc = $("pop").querySelector(".ciel"), a = [...sc.querySelectorAll(".ast")], poses = new Set(); sc.classList.add("leve"); // elles montent allumées ; chacune s'éteint ou se couronne en se posant
  for (const x of a) x.querySelector(".lu").dataset.e = "present";
  const tourne = setInterval(() => a.forEach((x, i) => { if (!poses.has(i)) x.querySelector("b").textContent = rnd(10); }), 70);
  a.forEach((x, i) => setTimeout(() => { poses.add(i); x.dataset.e = x.querySelector(".lu").dataset.e = etat(r[i]); x.querySelector("b").textContent = r[i]; x.querySelector(".dit").textContent = etat(r[i]); x.classList.add("pose"); }, 800 + i * 260));
  setTimeout(() => { clearInterval(tourne); fini(); }, 800 + 5 * 260 + 250);
}
/** Un repos long : le ciel d'hier ne vaut plus, celui du jour reste à lancer. */
export const aube = () => { if (!veilleur()) return false; if (S.ciel) S.ciel = { ...S.ciel, aube: true, avant: null }; return true; };

/** Ce que la table reçoit : les cinq lunes en image, puis ce qu'elles changent, en mots. */
function pli() {
  const r = jour(), de = (e) => LUNES.map((l, i) => [l, r[i]]).filter(([, n]) => etat(n) === e), noms = (l) => et(l.map(([x, n]) => `${x.n} (${n})`)), ecs = (l) => et(l.flatMap(([x]) => x.ecoles)), [a, p, d] = ["absent", "present", "dominant"].map(de);
  return { title: "The sky", sub: "Moonkeeper, the moons of the day", pics: LUNES.map((l, i) => `ciel-${l.k}-${r[i]}.webp`),
    text: [a.length && `Absent: ${noms(a)}. ${ecs(a)} closed: Arcana, DC 10 + the spell’s level, before casting. A failure keeps the slot.`, d.length && `Dominant: ${noms(d)}. ${ecs(d)}: Sorcery Point costs reduced by 1.`, p.length && `Present: ${noms(p)}.`].filter(Boolean).join("\n\n") };
}

/* ── les rappels ── */
/** Le bandeau du Main, sous les réserves : il ouvre le ciel ; tant qu'il n'est pas lancé, il le lance. */
export function bandeau() {
  const b = $("ciel"); if (!veilleur()) { b.hidden = true; return; }
  const r = jour(), moi = sienne();
  b.classList.toggle("nu", !r); b.setAttribute("aria-label", r ? `The sky: ${LUNES.map((_, i) => dit(i, r[i])).join(", ")}. Open it` : "Roll the sky of the day");
  b.replaceChildren(...(r ? LUNES.map((l, i) => el("span", { cls: "cel", "data-e": etat(r[i]) }, astre(i, r[i]), el("span", {}, el("span", { cls: "lb" }, l.n, i === moi && el("i")), el("small", {}, etat(r[i]))))) : [el("span", { cls: "lb" }, "The sky"), el("span", { cls: "file" }, LUNES.map((_, i) => astre(i))), el("span", { cls: "lb fort" }, "Roll the sky")]));
  b.onclick = r ? ouvreCiel : rouler;
}
/** La ligne des Traits. */
export function ligneCiel([n, sub]) {
  const r = jour(), l = (e) => LUNES.filter((_, i) => etat(r[i]) === e).map((x) => x.n), a = r && l("absent"), d = r && l("dominant");
  return avec(el("div", { cls: "large" }, el("button", { cls: "nw", on: ouvreCiel }, n, el("small", {}, r ? [a.length && `${et(a)} absent`, d.length && `${et(d)} dominant`].filter(Boolean).join(", ") || "All five moons are present" : `${sub}, not rolled yet`)),
    r ? el("button", { cls: "file", "aria-label": "Open the sky", on: ouvreCiel }, LUNES.map((_, i) => astre(i, r[i]))) : el("button", { cls: "tch mot", on: rouler }, "Roll the sky")), ouvreCiel);
}
export const estCiel = ([n]) => n === TRAIT;
