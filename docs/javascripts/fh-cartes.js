/* ══ CE QUI A UNE CARTE, SUR LES PAGES DU SITE ══════════════════════════════════
   Eric, 30/12, 02:33 : « Parfait je valide tu peux peupler tout le site web avec ces fiches ».
   Un signe partout le même : l'emblème de sa famille devant un nom, dans la couleur de son domaine ; un nom cité dans une phrase n'en prend
   que la couleur. Toucher le nom ouvre la carte. Les longues listes repliées (339 sorts, 258 objets, le glossaire, le matériel) deviennent un
   index : le nom et une ligne, le texte entier sur la carte. Sans JavaScript, la page garde tout son texte.
   Ce fichier marque les noms ; les cartes et leurs données (characters/cartes-site.js) ne viennent qu'au premier geste. */
import { embleme, fermerCarte } from "../characters/carte.js";
import { FAMILLES } from "../characters/familles.js";
import { SORTS, COMPETENCES, OUTILS } from "../characters/noms.js";

const CHEZ = new URL("../characters/", import.meta.url), cle = (t) => String(t || "").normalize("NFD").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const FAM = { item: "gear", wonder: "magic" }, familleDe = (quoi, fam) => FAMILLES[fam || FAM[quoi] || quoi];
document.documentElement.dataset.lum ||= "nuit"; // le site est toujours en nuit : ses cartes aussi

/* ── ouvrir ── */
let module = null;
const habit = () => new Promise((ok) => { const l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("carte.css", CHEZ).href }); l.onload = l.onerror = () => ok(); document.head.append(l); });
const charge = () => (module ||= Promise.all([import("../characters/cartes-site.js"), habit()]).then(([m]) => m).catch((e) => { module = null; throw e; }));
let tour = 0;
/** Ouvre la carte de `d` ({ quoi, nom, … } ou une fonction qui le rend) ; `secours` quand elle ne vient pas (hors ligne). */
export async function ouvre(d, { options, secours, bouton } = {}) {
  const moi = ++tour; bouton?.setAttribute("aria-busy", "true");
  try { const [m, x] = await Promise.all([charge(), typeof d === "function" ? d() : d]); if (moi === tour) await m.ouvre(x, options); }
  catch (e) { console.warn("carte :", e); secours?.(); } finally { bouton?.removeAttribute("aria-busy"); }
}

/* ── marquer ── */
/** Le bouton d'un nom. @param nue : l'emblème seul (le nom est déjà un lien) @param cite : dans une phrase, la couleur seule */
export function bouton(nom, d, { fam, nue, cite, secours, options } = {}) {
  const f = familleDe(typeof d === "function" ? "" : d.quoi, fam), b = document.createElement("button"); b.type = "button"; b.className = `fh-fc fh-fc-d${f.domaine}${cite ? " fh-fc-cite" : ""}`; b.setAttribute("aria-haspopup", "dialog");
  if (!cite) b.append(embleme(f.embleme)); if (nue) b.setAttribute("aria-label", `${nom}, card`); else b.append(...(typeof nom === "string" ? [nom] : nom));
  b.addEventListener("pointerenter", () => void charge().catch(() => {}), { once: true });
  b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); ouvre(d, { secours, bouton: b, options: typeof options === "function" ? options() : options }); });
  return b;
}
const COLLE = ".headerlink,.fh-tag,.fh-source,em,span";
/** Remplace le nom d'un titre ou d'une case par son bouton ; ce qui le suit (étiquette « FH », ancre) reste où il est. */
function pose(el, d, o = {}) {
  if (!el || el.querySelector(".fh-fc")) return; const lien = el.querySelector(":scope > a:not(.headerlink)");
  if (lien) return void el.prepend(bouton(lien.textContent, d, { ...o, nue: true }), " ");
  const fort = el.querySelector(":scope > strong,:scope > b"), chez = fort || el, corps = []; for (const n of chez.childNodes) { if (n.nodeType === 1 && n.matches(COLLE)) break; corps.push(n); }
  while (corps.length && !corps.at(-1).textContent.trim()) corps.pop(); if (!corps.length) return;
  const apres = corps.at(-1).nextSibling, blanc = /\s$/.test(corps.at(-1).textContent), b = bouton(corps, d, o); chez.insertBefore(b, apres); if (blanc && apres) b.after(" ");
}
const nomDe = (el) => { const c = el.cloneNode(true); c.querySelectorAll(".headerlink,.fh-tag,.fh-source,span").forEach((x) => x.remove()); return c.textContent.replace(/[✦📖*⏳]/gu, "").replace(/\s+/g, " ").trim().replace(/'/g, "’"); };

/* ── lire la page : ses éléments en paragraphes de carte (**gras**, • puce) ── */
const HORS = ".headerlink,.fh-tag,img,figure,nav,script,style,button.fh-fc > svg,.admonition,aside,.fh-srd-cite__attr,details";
function enLigne(el) {
  let t = ""; for (const n of el.childNodes) { if (n.nodeType === 3) t += n.textContent; else if (n.nodeType !== 1 || n.matches(HORS) || n.matches("ul,ol,table,dl")) continue; else if (n.matches("br")) t += " "; else if (n.matches("strong,b")) { const x = enLigne(n).replace(/\*\*/g, "").trim(); t += x ? `**${x}**${/\s$/.test(n.textContent) ? " " : ""}` : ""; } else t += enLigne(n); }
  return t.replace(/\s+/g, " ");
}
/* « **Nom** — suite » et « **Nom :** suite » s'écrivent comme sur une carte : « **Nom.** Suite » */
const range = (t) => t.trim().replace(/^\*\*([^*]+?)[.:]?\*\*\s*(?:—|–|:)\s*(.)/, (_, a, b) => `**${a}.** ${b.toUpperCase()}`).replace(/^\*\*([^*]+):\*\*/, "**$1.**");
export function lignes(els) {
  const l = [];
  for (const el of els) {
    if (el.nodeType === 1 && el.matches(".admonition") && /^Prerequisite/.test(el.querySelector(".admonition-title")?.textContent.trim() || "")) { const [p, ...r] = lignes([...el.children].slice(1)); l.push(`**Prerequisite.** ${p.replace(/\*\*/g, "")}`, ...r); continue; }
    if (el.nodeType !== 1 || el.matches(HORS) || el.matches("hr")) continue;
    if (el.matches("ul,ol")) for (const li of el.children) { const t = range(enLigne(li)); if (t) l.push(/^\*\*[^*]+\.\*\*/.test(t) ? t : `• ${t}`); const s = [...li.children].filter((x) => x.matches("ul,ol,table")); const p = [...li.children].filter((x) => x.matches("p")).length > 1 ? [] : s; l.push(...lignes(p)); }
    else if (el.matches("table")) l.push(...tableau(el)); else if (el.matches("h3,h4,h5,h6")) l.push(`**${enLigne(el).replace(/\*\*/g, "").trim()}**`);
    else if (el.matches("p")) { const t = range(enLigne(el)); if (t) l.push(t); } else l.push(...lignes(el.children));
  }
  return l;
}
/* une ligne de tableau se lit seule : sa première case, puis chaque case avec son titre */
function tableau(t) {
  const tetes = [...t.querySelectorAll("thead th")].map((x) => enLigne(x).replace(/\*\*/g, "").trim()), l = [];
  for (const r of t.querySelectorAll("tbody tr")) { const c = [...r.children].map((x) => enLigne(x).trim()); if (c.length < 2) { if (c[0]) l.push(`**${c[0].replace(/\*\*/g, "")}**`); continue; }
    const tete = c[0].replace(/\*\*/g, "").trim(), reste = c.slice(1).map((x, i) => [tetes[i + 1], x]).filter(([, x]) => x && x !== "—"); l.push(`• **${/^[\d–-]+$/.test(tete) && tetes[0] ? `${tetes[0]} ${tete}` : tete}.** ${reste.map(([h, x]) => (reste.length > 1 && h ? `${h}: ${x.replace(/\*\*/g, "")}` : x)).join("; ")}`); }
  return l;
}
/** Ce qui suit un titre, jusqu'au prochain titre de son rang ou au-dessus (ou `stop`). */
function section(h, stop = "") { const rang = Number(h.tagName[1]), l = []; for (let n = h.nextElementSibling; n; n = n.nextElementSibling) { if ((/^H[1-6]$/.test(n.tagName) && Number(n.tagName[1]) <= rang) || (stop && n.matches(stop))) break; l.push(n); } return l; }
const lit = async (url) => new DOMParser().parseFromString(await (await fetch(url)).text(), "text/html").querySelector("article");

/* ── les pages ── */
const art = document.querySelector("article.md-content__inner"), chemin = location.pathname.replace(/index\.html$/, "").split("/").filter(Boolean), page = chemin.at(-1) || "", dossier = chemin.at(-2) || "";
const tous = (s, d = art) => [...(d?.querySelectorAll(s) || [])];

/** Une longue liste citée du SRD devient un index : un nom, sa ligne, et la carte. */
function index(dl, quoi, fam) {
  dl.classList.add("fh-fc-index");
  for (const dt of tous(":scope > dt", dl)) {
    const dd = dt.nextElementSibling, nom = nomDe(dt), meta = dd?.querySelector(".fh-spell-meta"), ligne = document.createElement("div"); if (dd?.tagName !== "DD") continue;
    dt.before(ligne); ligne.append(dt, dd); const secours = () => { dd.hidden = false; };
    const x = () => { const c = dd.cloneNode(true); c.querySelectorAll(".fh-spell-meta,.fh-spell-classes").forEach((z) => z.remove()); return c.textContent.split(/\n+/).map((p) => p.trim()).filter(Boolean); };
    const b = bouton(nom, quoi === "rule" ? () => ({ quoi, nom, x: x() }) : { quoi, nom, magique: fam === "magic" }, { fam: fam || quoi, secours }); dt.replaceChildren(b);
    if (meta) { const s = document.createElement("small"); s.textContent = brefMeta(meta.textContent, quoi); b.append(s); }
    dd.hidden = true; if ("onbeforematch" in dd) dd.setAttribute("hidden", "until-found"); ligne.dataset.nom = nom;
  }
}
/* « evocation · Action · 60 feet · V, S · Instantaneous » : l'école, le temps et la portée suffisent à choisir */
const brefMeta = (t, quoi) => { const p = t.split(" · "); return quoi === "spell" ? [p[0][0].toUpperCase() + p[0].slice(1), ...p.slice(1, 3)].join(" · ").replace("feet", "ft.") : t.replace("(Requires Attunement)", "· Attunement").replace(/ {2,}/g, " "); };
const tables = (quoi, fam, garde = () => true) => (t) => tous("tbody tr", t).forEach((r) => { const c = r.children[0]; if (r.children.length < 2 || c.tagName !== "TD" || !garde(nomDe(c))) return; pose(c, { quoi, nom: nomDe(c) }, { fam }); });

const PAGES = {
  spells() { tous("dl.fh-srd-cite__list").forEach((d) => index(d, "spell")); for (const h of tous("h2")) { const nom = nomDe(h); if (SORTS.includes(nom)) pose(h, { quoi: "spell", nom }); } },
  "magic-items"() { tous("dl.fh-srd-cite__list").forEach((d) => index(d, "item", "magic")); for (const h of tous("h2")) if (h.id !== "every-magic-item") pose(h, () => { const s = section(h); return { quoi: "wonder", nom: nomDe(h), tete: s[0]?.textContent, x: lignes(s.slice(1)) }; }, { fam: "magic" }); },
  "rules-glossary"() { tous("dl.fh-srd-cite__list").forEach((d) => index(d, "rule")); },
  feats() {
    const ici = (nom, h) => (h ? () => ({ quoi: "feat", nom, x: lignes(section(h)) }) : { quoi: "feat", nom }), siens = new Map(tous("h2,h3").filter((h) => h.nextElementSibling?.querySelector(".fh-edition")).map((h) => [nomDe(h), h]));
    for (const [nom, h] of siens) pose(h, ici(nom, h), { fam: "feat" });
    tous("dl.fh-srd-cite__list dt").forEach((dt) => pose(dt, { quoi: "feat", nom: nomDe(dt) }, { fam: "feat" }));
    tous("table td:first-child strong").forEach((s) => { const nom = s.textContent.trim(); if (nom !== "Skilled") pose(s, ici(nom, siens.get(nom)), { fam: "feat" }); });
  },
  equipment() {
    const [armes, armures, outils, matos] = ["Weapon", "Armor", "Tool", "Item"].map((n) => tous("table.fh-srd-table").filter((t) => t.querySelector("th")?.textContent === n));
    armes.forEach(tables("item", "weapon")); armures.forEach(tables("item", "armor")); outils.forEach(tables("tool")); matos.forEach(tables("item", "gear", (n) => n !== "Ammunition"));
    const definit = (titre, genre) => { let n = document.getElementById(titre); while (n && !n.matches?.("dl") && !n.querySelector?.("dl")) n = n.nextElementSibling; tous("dt", n).forEach((dt) => pose(dt, { quoi: "rule", nom: nomDe(dt), genre, x: dt.nextElementSibling.textContent.split(/\n+/).map((p) => p.trim()).filter(Boolean) }, { fam: "rule" })); };
    definit("reading-a-weapon", "Weapon Property"); definit("weapon-mastery", "Mastery Property");
  },
  "skills-and-tools"() {
    const outils = new Map(OUTILS.map((o) => [cle(o).split(" ")[0], o]));
    for (const t of tous("table")) { const h = t.querySelector("th")?.textContent.trim(); if (h !== "Skill" && h !== "Tool") continue;
      for (const c of tous("tbody td:first-child", t)) { const nom = nomDe(c), o = h === "Tool" && (OUTILS.find((x) => cle(x) === cle(nom)) || (/’s$|’$/.test(nom) && outils.get(cle(nom)))); if (h === "Skill" && COMPETENCES.includes(nom)) pose(c, { quoi: "skill", nom }); else if (o) pose(c, { quoi: "tool", nom: o }); } }
    garrot(document.getElementById("the-garrot"));
  },
  trainings() { tous("td strong").filter((s) => /^The Garrot$/.test(s.textContent)).forEach((s) => pose(s, async () => leGarrot(await lit("../battlefield/")), { fam: "training" })); },
  battlefield() { garrot(document.getElementById("the-garrot-new")); },
  "fates-hand-mechanic"() { for (const h of tous("h3")) { const nom = /^(?:0|[IVX]+)\. (.+)$/.exec(nomDe(h))?.[1]; if (nom) pose(h, { quoi: "arcana", nom }); } },
  "soulforge-crafting"() {
    for (const t of tous("table")) { const tetes = tous("thead th", t).map((x) => x.textContent.trim());
      if (tetes[1] === "Path") tous("tbody tr", t).forEach((r) => { const v = r.children[1].textContent.trim(); pose(r.children[1], { quoi: "soulcore", voie: v }); });
      if (tetes[0] === "PP" && tetes[1] === "Tier") tous("tbody tr", t).forEach((r) => pose(r.children[1], { quoi: "soulgem", pp: Number(r.children[0].textContent) })); }
  },
  species() { for (const h of tous("h2")) { const l = section(h).flatMap((x) => tous("a", x)).find((a) => /full entry/.test(a.textContent)); if (l) pose(h, async () => peuple(await lit(l.href)), { fam: "species" }); } },
  classes() { for (const h of tous("h2")) if (section(h).some((x) => tous("a", x).some((a) => /full entry/.test(a.textContent)))) pose(h, { quoi: "class", nom: nomDe(h) }); },
};
const leGarrot = (a) => { const h = a.querySelector("[id^=the-garrot]"); return { quoi: "training", nom: "The Garrot", x: lignes(section(h)) }; };
const garrot = (h) => h && pose(h, () => (page === "battlefield" ? leGarrot(art) : lit("../battlefield/").then(leGarrot)), { fam: "training" });
/** Une espèce se lit sur sa page : ses traits, et les tableaux qu'ils annoncent. */
function peuple(a) { const nom = nomDe(a.querySelector("h1")), t = [...a.querySelectorAll("p > strong:only-child")].find((s) => s.textContent.trim() === "Traits")?.parentElement, l = []; for (let n = t?.nextElementSibling; n && !/^H[12]$|^HR$/.test(n.tagName); n = n.nextElementSibling) if (!/Creature type/.test(n.textContent)) l.push(n); return { quoi: "species", nom, x: lignes(l) }; }

/** Une page de classe : la classe, ses capacités, sa sous-classe ; les liens de la table de progression ouvrent la carte de la capacité. */
function classe() {
  const nom = nomDe(art.querySelector("h1")); pose(art.querySelector("h1"), { quoi: "class", nom }); let sous = ""; const par = new Map();
  for (const h of tous(".fh-pcfh__feature,.fh-pcfh__subclass")) {
    if (h.matches(".fh-pcfh__subclass")) { sous = nomDe(h).split(": ").at(-1); pose(h, { quoi: "subclass", nom: sous }); continue; }
    const [, niveau, titre] = /^Level (\d+): (.+)$/.exec(nomDe(h)) || []; if (!titre) continue;
    const chez = sous, d = () => ({ quoi: "feature", fam: chez ? "subfeature" : "feature", nom: titre, niveau, classe: chez ? `${nom} · ${chez}` : nom, src: h.querySelector(".fh-tag") ? "FHD" : "SRD", x: lignes(section(h, ".fh-pcfh__feature,.fh-pcfh__subclass,.admonition")) }); par.set(h.id, d); pose(h, d, { fam: chez ? "subfeature" : "feature" });
  }
  for (const a of tous("a.fh-lien")) { const d = par.get(decodeURIComponent(a.hash.slice(1))); if (d) a.replaceWith(bouton(a.textContent, d, { fam: "feature", cite: true })); }
}
/** Une sous-classe de Fate's Hand : elle, et ses capacités sous leur niveau. */
const DE = { "college-of-banners": "Bard", "silent-blade": "Rogue", "spell-rigger": "Rogue", moonkeeper: "Sorcerer" };
function sousClasse() {
  const h1 = art.querySelector("h1"), nom = nomDe(h1), l = []; let niveau = 0;
  for (const h of tous("h2,h3")) { const n = /^Level (\d+)(?: — (.+))?$/.exec(nomDe(h)); if (h.tagName === "H2") { niveau = n ? Number(n[1]) : 0; if (!n?.[2]) continue; } if (!niveau) continue;
    const cap = { h, niveau, nom: n?.[2] || nomDe(h), x: () => lignes(h.tagName === "H2" ? section(h, "h3") : section(h)) }; l.push(cap); pose(h, () => ({ quoi: "feature", fam: "subfeature", nom: cap.nom, niveau, classe: `${DE[page]} · ${nom}`, src: "FHD", x: cap.x(), ...{ niveau: cap.niveau } }), { fam: "subfeature" }); }
  pose(h1, () => ({ quoi: "subclass", nom, classe: DE[page], x: lignes(section(h1, "h2")), caps: l.map((c) => ({ niveau: c.niveau, nom: c.nom, x: c.x() })) }), { fam: "subclass" });
}
function arcane() {
  const h = art.querySelector("h1"), nom = nomDe(h).replace(/^(?:0|[IVX]+)\. /, ""); pose(h, { quoi: "arcana", nom });
  tous("table tbody td:nth-child(2) strong").forEach((s) => pose(s, { quoi: "vibration", nom: s.textContent.trim(), arcane: nom }));
}
/** Un nom de sort en italique, dans une phrase. */
/* dans ces chapitres, un mot en italique nomme une propriété d'arme, pas le sort du même nom */
const AUTRE = /^(equipment|battlefield|crafting)$/.test(page) ? ["Light", "Slow", "Shield"] : [], connus = new Map(SORTS.filter((n) => !AUTRE.includes(n)).map((n) => [cle(n), n]));
export function cite(racine) { for (const e of racine?.querySelectorAll("em,i") || []) { const nom = connus.get(cle(e.textContent)); if (nom && !e.closest("a,button,dt,h1,h2,h3,summary") && !e.children.length && /^[A-Z]/.test(e.textContent.trim())) e.replaceChildren(bouton(e.textContent, { quoi: "spell", nom }, { cite: true })); } }

/* ── le lien direct (#spell-acid-splash) déplie la liste et ouvre la carte ── */
function direct() {
  const id = decodeURIComponent(location.hash.slice(1)), el = id ? document.getElementById(id) : null, b = el?.closest(".fh-fc-index") && el.querySelector(".fh-fc"); if (!b) return;
  el.closest("details")?.setAttribute("open", ""); requestAnimationFrame(() => { b.scrollIntoView({ block: "center" }); b.click(); });
}

/* ── les pages à part : les rites noirs, le tarot, l'atelier ── */
/** Un rite : sa fiche de faits, son effet, ce qui le précise, son ambiance. */
function rite(a) {
  const faits = [...a.querySelectorAll("dl.facts:not(.sub) > dt")].map((k) => [k.textContent.trim(), [...(k.nextElementSibling.querySelector(".sl") ? k.nextElementSibling.children : [k.nextElementSibling])].map((x) => enLigne(x).replace(/\*\*/g, "").trim()).join(" ")]), haut = /(\d+)[–-](\d+)/.exec(a.dataset.nav || ""), suite = [];
  for (const n of a.children) { if (n.matches("dl.sub")) suite.push(...[...n.querySelectorAll("dt")].map((k) => `**${k.textContent.trim()}.** ${enLigne(k.nextElementSibling).trim()}`)); else if (n.matches("p:not(.what)")) suite.push(range(enLigne(n))); }
  return { quoi: "ritual", nom: nomDe(a.querySelector("h3")), dit: a.querySelector(".what")?.textContent.trim(), faits, suite, niveau: Number(a.dataset.level) || 0, a: haut ? Number(haut[2]) : 0, plus: /\+/.test(a.dataset.nav || ""), sous: a.dataset.own ? "It has its own rules" : "" };
}
/** Ce qu'une page redessine garde ses cartes. */
const veille = (el, pose) => { if (!el) return; let prevu = 0; const o = new MutationObserver(() => { prevu ||= requestAnimationFrame(() => { prevu = 0; fait(); }); }), fait = () => { o.disconnect(); pose(el); o.observe(el, { childList: true, subtree: true }); }; fait(); };
const AILLEURS = {
  "dark-rituals.html"() { document.querySelectorAll("article.rit").forEach((a) => pose(a.querySelector("h3"), () => rite(a), { fam: "ritual" })); cite(document.querySelector("main") || document.body); },
  "tarot.html"() {
    veille(document.getElementById("result"), (r) => { const h = r.querySelector("h2"); if (!h || !/^Major/.test(r.querySelector(".eyebrow")?.textContent || "")) return; const nom = nomDe(h); pose(h, { quoi: "arcana", nom });
      r.querySelectorAll("table.vib td:nth-child(2)").forEach((c) => pose(c, { quoi: "vibration", nom: nomDe(c), arcane: nom })); cite(r.querySelector("table.vib")); });
  },
  "soulforge-workshop.html"() {
    const L = globalThis.SF_DATA?.catalysts || [], S = globalThis.SF_SOULCORE2, par = new Map(), qui = new Map(); for (const x of L) { par.set(`${x.catalyst_name}|${x.creature}`, x); const c = qui.get(x.creature) || qui.set(x.creature, { creature: x.creature, cr: x.cr, type: x.type, pp: Math.max(1, x.pp_cap || 1) }).get(x.creature); c.esprit ||= Boolean(x.spirit); }
    /* les boutons de la carte sont ceux du cadre qu'elle ouvre : le même geste, sans chercher le cadre */
    const gestes = (cadre) => () => ({ actes: [["soulc", "+ Workshop"], ["soulg", "+ Workshop"], ["invc", "+ Inventory"], ["invg", "+ Inventory"]].map(([k, mot]) => { const b = cadre.querySelector(`button[data-${k}]`); return b && { mot, ton: "ok", on: () => { fermerCarte(); b.click(); } }; }).filter(Boolean) });
    const catalyseur = (cadre, el, creature) => { const court = nomDe(el).replace(/’/g, "'"), clef = cadre.querySelector("[data-soulc],[data-invc]"), x = par.get(clef?.dataset.soulc || clef?.dataset.invc) || L.find((z) => z.creature === creature && (z.catalyst_name.replace(/’/g, "'") === court || z.catalyst_name.replace(/’/g, "'").startsWith(court))); if (x) pose(el, { quoi: "catalyst", x, nom: nomDe(el) }, { options: gestes(cadre) }); };
    const gemme = (cadre, el, pp, essence) => { const c = qui.get(el.textContent.trim()); if (c) pose(el, { quoi: "soulgem", ...c, pp: pp || c.pp, essence: essence && !c.esprit }, { options: gestes(cadre) }); };
    const chacun = (r, s, f) => r.querySelectorAll(s).forEach(f);
    veille(document.getElementById("kList"), (r) => chacun(r, ".fr.cat", (c) => catalyseur(c, c.querySelector("b.t"), c.querySelector(".crl")?.textContent)));
    veille(document.getElementById("cDetail"), (r) => { chacun(r, ".fr.cat", (c) => catalyseur(c, c.querySelector("b.t"), r.querySelector(".xhead h2")?.textContent)); chacun(r, ".fr.xess", (c) => gemme(c, c.querySelector(".xm .o b"), 0, true)); });
    veille(document.getElementById("iCats"), (r) => chacun(r, ".fr.cat", (c) => catalyseur(c, c.querySelector("b.t"), c.querySelector(".o b")?.textContent)));
    veille(document.getElementById("iGems"), (r) => chacun(r, ".fr.gem", (c) => gemme(c, c.querySelector(".o b"), Number(c.querySelector(".dia b")?.textContent))));
    /* l'inventaire tient sur une ligne : le nom y déplie déjà le reste, où « View » ouvre la carte */
    veille(document.getElementById("invCols"), (r) => chacun(r, ".fr.ivr:is(.cat,.gem)", (c) => { const plus = c.querySelector(".cib"), nom = c.querySelector(".cih b.t"); if (!plus || plus.querySelector(".fh-fc")) return; const creature = plus.querySelector(".o b")?.textContent, z = c.matches(".cat") ? L.find((y) => y.creature === creature && (y.catalyst_name === nom.textContent || y.catalyst_name.startsWith(nom.textContent))) : qui.get(nom.textContent.trim()); if (!z) return;
      const p = document.createElement("p"); p.className = "fh-fc-vue"; p.append(bouton("View", c.matches(".cat") ? { quoi: "catalyst", x: z, nom: nom.textContent } : { quoi: "soulgem", ...z, pp: Number(c.querySelector(".gtag")?.textContent) || z.pp, essence: /Essence/.test(c.querySelector(".ck")?.textContent) })); plus.append(p); }));
    /* la voie choisie : son emblème, à côté du choix */
    const voie = () => { const s = document.getElementById("iPath"), v = s?.value; document.querySelectorAll(".fh-fc-voie").forEach((b) => b.dataset.voie !== v && b.remove()); if (!v || !S?.paths[v] || s.parentElement.querySelector(".fh-fc-voie")) return; const b = bouton("View", { quoi: "soulcore", voie: v }, { fam: "soulcore" }); b.classList.add("fh-fc-voie"); b.dataset.voie = v; b.title = `${v}: the path’s card`; s.after(b); };
    veille(document.getElementById("iPath")?.closest("section") || document.querySelector("main") || document.body, voie);
  },
};

AILLEURS[page]?.();
if (art) {
  (PAGES[page] || (dossier === "classes" ? classe : dossier === "arcana" ? arcane : dossier === "species" ? () => pose(art.querySelector("h1"), () => peuple(art), { fam: "species" }) : page in DE ? sousClasse : null))?.();
  cite(art); direct(); addEventListener("hashchange", direct);
}
