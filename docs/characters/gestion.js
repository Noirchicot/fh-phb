/* ══ LA GESTION DU PERSONNAGE, EN VUE GLOBALE ═══════════════════════════════════
   Eric, 28/12 au soir : « Pour modifier après coup on a pas de vue globale. Je préfère avoir une liste de tous les choix faits
   depuis la création. En cliquant on arrive dans des sous pages, qui proposent tous les choix sous forme de liste. On est plus en
   mode builder. » Puis, devant le prototype : « C'est ce que je veux pour manage character. Ça fait tout ! », « Quand tu cites les
   livres tj 3 lettres », « Fate's hand : FHD », « On doit pouvoir changer le nom le sexe et l'alignement aussi ».

   Une ligne par choix, une page par ligne. Les règles restent dans rejoue.js (le journal des niveaux, rejoué) : ici on dessine et
   on envoie ses gestes. Rien n'est écrit avant Save, sauf un dé de vie lancé : un jet se garde. L'espèce, l'héritage
   (boosts, don d'origine, langues) et ce qui vient avec eux se changent ici aussi (Eric, 29/12) : le builder, interrogé en coulisse
   (creation-pont.js), dit ce qui s'y choisit et recalcule. La première classe et les caractéristiques de départ se changent encore dans le builder. */
import { el } from "./ui.js";
import { montee } from "./rejoue.js";
import { MOTS, RANG, COUT } from "./monte.js";
import { sg } from "./ui.js";
import { FATE, sourceDuLivre, deLOrigine, mot as motDeSource } from "./sources.js";
import { G } from "./coffre.js";
import { createDieHost, mount } from "./dice3d.js";
import { S } from "./etat.js";
import { groupesDe } from "./calcul.js";
import { journal } from "./ui.js";
import { lisJournal, avecJournal, niveauVide } from "./journal.js";
import { ceQueDonne, choixDEspece, emprunt, mesures, questions } from "./espece.js";
import TRAITS from "./traits.js";
import { ouvrirCarte, carteOuverte } from "./carte.js";
import { modeleDe } from "./modeles.js";
import { AVEC as AVEC_NEUF, complete, demande as demandeNeuf, fini as finiDeNaitre } from "./naissance.js";

const R = document.documentElement, IDENT = ["name", "gender", "alignment"];
let P = null;        // ce que la fiche nous tend : { o, args, ecrire, deLancer, versLeBuilder, copie, mj, ferme }
/* Eric, 30/12 : « Sur tactile attention aux écrans instables, désactiver le zoom, ou les doubles scrolls ». Au toucher, la page
   ne défile plus : c'est le corps qui défile, dans une fenêtre qui ne bouge pas (gestion.css, `pointer:coarse`), comme la fiche.
   Ailleurs c'est la fenêtre. L'un des deux vaut toujours zéro : on lit la somme, on écrit aux deux. */
const hautVu = () => scrollY + document.body.scrollTop, vaEn = (y) => { scrollTo(0, y); document.body.scrollTop = y; };
let M = null;        // le journal rejoué : une vue, des gestes
let ident = null, depart = "", ui = { id: null, vu: undefined, yTout: 0 }, occupe = false, tm = 0;
const hote = () => document.getElementById("gestion"), toast = () => document.getElementById("gestion-mot");
const pluriel = (n, m) => `${n} ${m}${n === 1 ? "" : "s"}`;
let dit = "";   // le dernier mot dit : la carte ouverte par View le montre, elle couvre le bandeau
function dire(t) { dit = t; const m = toast(); m.textContent = t; m.hidden = false; clearTimeout(tm); tm = setTimeout(() => { m.hidden = true; }, 4600); }
/** D'où vient une option : son livre en trois lettres, FHD pour Fate's Hand, SRD sinon. */
const source = (o) => o.livre || (/^(FHD|Fate.s Hand)\b/.test(o.sous || "") ? FATE[0] : "SRD");
const sansSource = (o) => (o.sous || "").replace(/^(FHD|Fate.s Hand)(, |\. | · )?/, "");
/* Eric, 29/12 : « On doit pouvoir changer la species dans modify. » « Le builder n'est utile que pour la découverte au lvl 1. »
   Ce que le builder dit de la création (creation-pont.js) : `attend` tant qu'il se charge, `vue` ce qui s'y choisit, `refus` pourquoi
   ce personnage ne se change pas ici. L'espèce et ses choix vivent dans le document, à côté du journal des niveaux. */
let cree = null, pontLa = false;
const dEspece = () => (M.doc().build?.choices || []).filter((c) => !/^levels[.[]/.test(c.path)).sort((a, b) => a.path.localeCompare(b.path));
/* Eric, 1/1/2027 : « créer un perso avec l'expert (Modify) à partir du lvl 1 » (naissance.js). `P.neuf` : il n'est pas fini ; tout ce
   qui n'est pas choisi est à choisir, rien n'est une retouche, et Save le garde même incomplet. `manque` : ce que le builder dit absent. */
const manque = (q) => Boolean(P.neuf && cree?.vue?.inacheve?.includes(q)), incomplet = () => Boolean(P.neuf && cree?.vue?.inacheve?.some((q) => q !== "fond" && q !== "espece"));
const empreinte = () => JSON.stringify([M.choix(), ident, prets, dEspece()]);
const change = () => empreinte() !== depart;

/* ── les lignes : tout ce qui s'est choisi, dans l'ordre où Eric les a listées ── */
const DANS = (id) => { const q = id.split(":")[0]; return q === "pv" ? "pv" : ["points", "apprend", "skilled", "expert", "langues", "instrument"].includes(q) ? "skills" : ["tours", "sorts", "ecole", "maitre1", "maitre2", "signature", "apprend"].includes(q) && !id.includes(":") ? "spells" : ["hausse", "style", "lecon", "liste", "un"].includes(q) || (["tours", "meta"].includes(q) && id.includes(":")) ? "feats" : "class"; };
/* les points gardés d'un niveau plus bas ne sont pas de nouveaux points : « 2 free » au niveau 4, « 2 kept from before » aux suivants */
const ditPoints = (e) => { const gardes = Math.min(e.libre, (e.venus || []).find(([d]) => d === "kept from before")?.[1] || 0), neufs = e.libre - gardes; return [neufs || !gardes ? `${neufs} free` : "", gardes ? `${gardes} kept from before` : "", e.lie ? `${e.lie} bound` : ""].filter(Boolean).join(", "); };
const ditPris = (e) => (e.genre === "pv" ? (e.pris[0] === "die" ? `Rolled ${e.jet}` : e.pris[0] ? `Fixed, ${e.fixe}` : "") : e.genre === "points" ? ditPoints(e) : e.pris.join(", "));
const aFaire = (e, etat, libres = e.reste) => (etat === "attend" ? "" : e.genre === "points" ? (e.reste < 0 ? `${-e.reste} too many` : libres + e.resteLie > 0 && !e.facultatif ? `${libres + e.resteLie} to place` : "") : !e.bon ? (e.genre === "pv" ? "Fixed value or a roll" : e.genre === "scores" ? "Choose the ability scores" : e.pris.length ? `${e.n - e.pris.length} more to choose` : "To choose") : "");
function lignes() {
  const v = M.vue(), h = M.histoire(), hors = M.horsNiveau(), mg = M.magie(), S = { identity: [], species: [], class: [], feats: [], skills: [], gear: [], spells: [], abilities: [], pv: [], destiny: [], tweaks: [] };
  const l = (sec, r) => { S[sec].push(r); return r; };
  l("identity", { id: "identity", val: ident.name.trim() || "No name", sub: [ident.gender, ident.alignment].map((x) => x.trim()).filter(Boolean).join(" · "), todo: ident.name.trim() ? "" : "Give a name" });
  /* le builder ne se charge qu'à la première demande (75 fichiers) : d'ici là, la ligne dit la lignée que le document porte déjà */
  const lignee = !cree && creable() ? (M.doc().build?.choices || []).filter((c) => /^species\.lineage\[\d+\]$/.test(c.path)).map((c) => c.label).filter(Boolean) : [];
  /* un personnage recopié : la lignée que son espèce prise ici porte, et celle qu'elle remplace */
  const prise = P.copie ? M.especePrise() : null, deCopie = prise ? [...prise.choix.filter((c) => /^species\.lineage\[\d+\]$/.test(c.path)).map((c) => c.label).filter(Boolean), `In place of ${M.depart().esp}`].join(" · ") : "";
  if (manque("espece")) l("species", { id: "species", val: "Species", sub: "", todo: "To choose" });
  else l("species", { id: "species", val: v.espece, sub: P.copie ? (cree?.attend ? "Reading the builder’s rules…" : deCopie) : cree?.vue || (!cree && creable()) ? lignee.join(" · ") : cree?.attend ? "Reading the builder’s rules…" : "" });
  for (const c of cree?.vue?.lignes || []) if (c.racine === "species") l("species", ligneDeCreation(c));
  if (cree?.vue?.ailleurs.length) l("species", { id: "sp-ailleurs", val: "Elsewhere at creation", sub: "The builder has a word on another creation choice: it shows it when the character is opened there", sans: true });
  const ouvert = h.find((n) => n.etat === "ouvert");
  if (!manque("classe")) l("class", { id: "classes", haut: true, cases: [...v.classes.siennes.map((c) => [`${c.nom} ${c.n}`, c.sous || ""]), ...(ouvert ? [[`${ouvert.classe} ${ouvert.k || ""}`.trim(), "", true]] : [])], val: ouvert ? `${v.cls} → ${ouvert.classe} ${ouvert.k || ""}`.trim() : v.cls, sub: v.sub ? (Array.isArray(v.sub) ? v.sub.filter(Boolean).join(", ") : v.sub) : "", todo: ouvert?.ferme ? "This class is closed to this character" : "" });
  /* la première classe et ses choix de niveau 1, dits par le builder ; avant sa lecture, une ligne en tient la place */
  if (!P.copie && cree?.vue?.classe) { const c1 = cree.vue.classe; l("class", { id: "class1", lab: "Lvl 1", val: c1.prise ? nomCree(c1.prise) : "First class", sub: c1.prise ? "First class: touch to change" : "", todo: c1.prise ? "" : "To choose" }); for (const c of c1.lignes) l(P.neuf && familleCree(c.path) === "spell" ? "spells" : "class", { ...ligneDeCreation(c), lab: "Lvl 1" }); }
  else if (!P.copie && !cree && creable()) l("class", { id: "sp|class", lab: "Lvl 1", val: classeDeDepart() || "First class", sub: "First class and its level 1 choices: touch to change" });
  else if (!P.copie && cree?.attend && ui.secs?.has("Classes & Subclasses")) l("class", { id: "sp-lit-classe", lab: "Lvl 1", val: "Reading the builder’s rules…", sub: "The first class and its level 1 choices come here", sans: true });
  const libres = cree?.vue?.points, kit = P.neuf ? cree?.vue?.depart : null;
  if (libres) { const r = libres.reste, nes = libres.lignes.filter((x) => x.ecrit), mal = nes.filter((x) => x.mot);
    l("skills", { id: "libres", lab: "Lvl 1", val: nes.map((x) => `${nomCree(x)}${x.genre === "training" ? "" : ` ${motRang(x.rang)}`}`).join(", ") || "Free points", sub: `Free points: ${libres.pris} of ${libres.attendu} placed${r > 0 && cree.dus.has("points") ? " · Left open at creation" : ""}`, todo: r < 0 ? `${-r} too many` : mal.length ? `${nomCree(mal[0])} to give back` : r > 0 && !cree.dus.has("points") ? `${r} to place` : "", libres }); }
  else if (!P.copie && !cree && creable() && v.destin) l("skills", { id: "sp|points", lab: "Lvl 1", val: "Free points", sub: "The free points of level 1: touch to change" });
  for (const x of kit?.lignes || []) { const o = x.options.find((y) => y.id === x.pris);
    l("gear", x.unique || kit.touche ? { id: `dep|${x.racine}`, lab: ditRacine(x), val: o?.nom || x.options[0]?.nom || x.titre, sub: kit.touche ? kit.mot || "" : { background: "From the origin", class: "From the class" }[x.racine] || "", sans: true } : { id: `dep|${x.racine}`, lab: ditRacine(x), val: o ? o.nom : x.titre, sub: o ? o.sous || "" : x.source || "", todo: o ? "" : "To choose", kit: x }); }
  if (P.neuf && !kit?.lignes?.length) l("gear", { id: "dep", val: "Starting equipment", sub: "It comes with the first class: choose it first", sans: true });
  /* Les points libres non dépensés suivent le personnage de niveau en niveau (« kept from before ») : le même lot se lisait « 2 to place »
     sur chaque niveau ouvert, comme s'il y en avait six. Chaque ligne ne dit plus que SA part de ce qui reste vraiment, le reste du dernier niveau. */
  const lots = h.filter((n) => n.etat !== "attend").map((n) => n.etapes.find((e) => e.genre === "points")).filter(Boolean), vrai = lots.length ? Math.max(0, lots[lots.length - 1].reste) : 0; let dits = 0;
  const part = (e) => { const p = Math.max(0, Math.min(e.reste, vrai) - dits); dits += p; return p; };
  for (const n of h) {
    if (n.etat === "attend") { l("class", { id: `l${n.n}`, lab: `Lvl ${n.n}`, val: n.classe, sub: "Waits for the level before it", gris: true, n }); continue; }
    const etapes = n.etapes.filter((e) => e.genre !== "scores"), scores = n.etapes.find((e) => e.genre === "scores");
    for (const e of etapes) {
      const sec = e.id === "sous" || e.id === "groupe" ? "class" : DANS(e.id); if (sec === "spells" && mg && (e.id === "tours" || e.id === "sorts")) continue;   // ceux-là se lisent par rang, plus bas
      const todo = aFaire(e, n.etat, e.genre === "points" ? part(e) : undefined) || (e.id === "hausse" && scores && !scores.bon ? "Choose its ability scores" : "");
      l(sec, { id: `l${n.n}-${e.id}`, lab: `Lvl ${n.n}`, val: ditPris(e) || (e.facultatif ? `${e.titre}: none` : e.titre), sub: [e.pris.length || e.genre === "points" || e.genre === "pv" ? e.titre : "", `${n.classe} ${n.k}`, e.id === "hausse" && scores?.pris.length ? scores.pris.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}) : null].map((x) => (x && typeof x === "object" ? Object.entries(x).map(([k, q]) => `${k} +${q}`).join(" / ") : x)).filter(Boolean).join(" · "), todo, n, e, scores: e.id === "hausse" ? scores : null });
    }
  }
  /* avant la lecture, une ligne tient la place de l'origine : les boosts que le document porte déjà ; la toucher, ou développer la section, lit le builder */
  if (!cree && creable() && !P.copie) l("feats", { id: "sp|background", lab: "Origin", val: (M.doc().build?.choices || []).filter((c) => /^background\.boost\.\w+$/.test(c.path) && c.value > 0).sort((a, b) => b.value - a.value).map((c) => `${ABR[c.path.split(".").pop()] || c.path.split(".").pop()} +${c.value}`).join(", ") || "Chosen at creation", sub: "Ability boosts, origin feat, languages: touch to change" });
  if (cree?.attend && ui.secs?.has("Feats & Inheritance")) l("feats", { id: "sp-lit", val: "Reading the builder’s rules…", sub: "What was chosen at creation comes here", sans: true });
  if (cree?.vue?.fonds.length) l("feats", { id: "background", lab: "Origin", val: cree.vue.fond?.nom || "Background", sub: cree.vue.fond ? "Background: touch to change" : P.neuf ? "" : "Background: left open at creation", todo: cree.vue.fond || cree.dus.has("background") ? "" : "To choose" });
  const heritage = (cree?.vue?.lignes || []).filter((c) => c.racine === "background"), dOrigine = new Set((cree?.vue?.lignes || []).filter((c) => /originFeat\[\d+\]$/.test(c.path)).flatMap((c) => c.pris.map(nomCree)));
  for (const c of heritage) l("feats", { ...ligneDeCreation(c), lab: "Origin" });
  /* Eric, 31/12 : « Add a feat (en plus de ceux autorisés) -> cheat and tweaks. Idem pour le bonus carac. S'ils sont justifiés et validés
     par le DM, ils iront dans inheritance & evolutions » ; « Idem pour les éveils […] mais aussi dans Destiny » ; « je veux juste une
     trace ». Ce qui est ajouté hors des règles compte tout de suite ; sa ligne est dans Tweaks & Cheats tant que le DM ne l'a pas validée. */
  for (const d of v.dons) if ((d.base && !dOrigine.has(d.nom)) || d.k !== undefined) l(d.k !== undefined && !d.dm ? "tweaks" : "feats", { id: `don-${d.nom}`, lab: d.base ? "Sheet" : d.dm ? "Added" : "Feat", val: d.nom, sub: d.k !== undefined ? [d.sous || d.cause, d.dm ? ditValide(d) : d.on || "Added outside the levels"].filter(Boolean).join(" · ") : d.sous || "", don: d });
  for (const d of v.retires) l("feats", { id: `retire-${d.k}`, lab: "Removed", val: d.nom, sub: "Taken off the sheet here", retire: d });
  if (hors?.quoi === "don") l("feats", { id: "add-feat", lab: "New", val: hors.etapes[0]?.pris[0] || "A feat to choose", sub: hors.note, todo: hors.pret ? "" : "Still to choose", hors });
  else l("feats", { id: "add-feat", val: "Add a feat", sub: "Outside the levels: a gift, a boon, a reward", plus: true });
  if (!S.skills.length) l("skills", { id: "skills", val: "On the sheet", sub: P.neuf ? (v.destin ? "Free points come with the first class" : "The skills of the class are chosen with it") : v.vers ? "Skill points come with a level" : "", sans: true });
  const alias = {}, resume = mg && !(P.neuf && v.lvl < 2) ? lignesDeSorts(mg, h, (r) => l("spells", r), alias) : "";
  if (manque("caracs")) l("abilities", { id: "abilities", val: "The six scores", sub: "", todo: "To set" });
  else l("abilities", { id: "abilities", six: v.detail.map((d) => [d.clef, d.total]), val: v.detail.map((d) => `${d.clef} ${d.total}`).join(" · "), sub: "" });   // le total final, avec ce qu'il porte
  if (v.destin) l("destiny", { id: "destiny", val: v.destin.nom || "No card", sub: `${pluriel(v.destin.eveils, "Arcane Awakening")} · Destiny Score ${v.destin.ici.score}`, todo: P.neuf && !v.destin.nom ? "To choose" : "" });
  /* Eric, 31/12 : « Autorise le retirage de dés. Mais enregistre qu'il y a eu un cheat dans une section tweaks & cheats ». Ce qui a été
     refait hors des règles se relit ici : un dé repris, les scores de la création refaits, la première classe changée, un score changé. */
  const jour = (t) => String(t.on || "").slice(0, 10), six = (l) => (l || []).map((x, i) => `${Object.values(ABR)[i]} ${x ?? "–"}`).join(" ");
  M.retouches().forEach((t, i) => l("tweaks", { id: `tw-${i}`, sans: true, ...(t.k === "hp" ? { val: `Level ${t.n} Hit Points: ${t.by === "fixed" ? "the die left for the fixed value" : t.by === "hand" ? "the die replaced by a given value" : "the die rolled again"}`, sub: `d${t.d}: ${t.was}, then ${t.by === "fixed" ? "the fixed value" : t.now} · ${jour(t)}` }
    : t.k === "abil" ? { val: "Ability scores of creation set again", sub: [METHODES_CREE[t.how] || "", `${six(t.was)}, then ${six(t.now)}`, jour(t)].filter(Boolean).join(" · ") }
    : t.k === "class" ? { val: "First class changed", sub: `${t.was || "None"}, then ${t.now} · ${jour(t)}` }
    : t.k === "awak" ? { val: "Arcane Awakenings count changed", sub: `${t.was}, then ${t.now} · ${jour(t)}` } : { val: "Something was changed", sub: jour(t) }) }));
  for (const c of v.caracs) for (const x of c.evenements) l(x.dm ? "feats" : "tweaks", { id: `ev-${x.k}`, lab: x.dm ? "Bonus" : "Score", val: `${c.nom} ${sg(x.plus)}`, sub: [x.note, x.dm ? ditValide(x) : x.on || (x.n ? `At level ${x.n}` : "")].filter(Boolean).join(" · "), ev: { ...x, titre: `${c.nom} ${sg(x.plus)}` } });
  for (const a of v.destin?.ajoutes || []) { const ev = { ...a, titre: "Arcane Awakening" };
    l(a.dm ? "feats" : "tweaks", { id: `ev-${a.k}`, lab: "Destiny", val: "Arcane Awakening", sub: [a.note, a.dm ? ditValide(a) : a.on].filter(Boolean).join(" · "), ev });
    if (a.dm) l("destiny", { id: `evd-${a.k}`, lab: "Awakening", val: a.note || "Arcane Awakening", sub: ditValide(a), ev }); }
  if (v.destin?.autres) l("tweaks", { id: "tw-awak", sans: true, val: `Arcane Awakenings: ${sg(v.destin.autres)} on the count of the start`, sub: "Changed here before causes were kept" });
  const T = [["Identity", "identity"], ["Species", "species"], ["Classes & Subclasses", "class", `Level ${v.lvl}`], ["Feats & Inheritance", "feats"], ["Skills", "skills"], ["Spells", "spells"], ["Abilities", "abilities"], ["Hit Points", "pv"], ["Equipment", "gear"], ["Destiny", "destiny"], ["Tweaks & Cheats", "tweaks"]];
  if (resume) S.spells = [...S.spells.filter((r) => r.m || r.rt), ...S.spells.filter((r) => !r.m && !r.rt)];   // les choix d'un niveau qui ne sont ni tours ni sorts (une école, un arcane) viennent après
  const par = Object.fromEntries(Object.values(S).flat().map((r) => [r.id, r])); for (const [a, id] of Object.entries(alias)) par[a] ||= par[id];
  for (const nom of new Set(h.map((n) => n.classe).filter((n) => n && remplacable(n)))) par[`cls-${nom}`] = par.classes;   // la page « Change Bard » est de l'étape des classes
  return { v, h, hors, mg, secs: T.map(([titre, k, note]) => ({ titre, note, rows: S[k], resume: k === "spells" ? resume : k === "tweaks" ? `${pluriel(S.tweaks.length, "change")} noted` : "" })).filter((s) => s.rows.length), par };
}

/* ── les gestes : sur un niveau déjà gagné, on le rouvre, on change, et il se referme dès qu'il ne lui manque rien ── */
async function geste(g, n = null) {
  if (occupe) return; occupe = true; patiente_();
  try {
    if (n && n.etat === "tenu") { const m = await M.geste({ quoi: "rouvre", n: n.n }); if (m) return void dire(m); }
    const m = await M.geste(g); if (m) dire(m);
    await tiens();
  } finally { occupe = false; rendre(); }
}
/* Eric, 31/12 : « le temps de validation d'un choix ». Le bouton touché le montre tout de suite (`aria-busy`), avant même que le
   journal soit rejoué ou qu'une ligne de livre soit lue ; la page se redessine à la fin et l'efface. */
let touche = null;
const patiente_ = () => { if (touche?.isConnected) touche.setAttribute("aria-busy", "true"); };
/** Tant que ce qui est ouvert est complet, il se valide : un niveau rouvert, puis ceux qui l'attendaient. */
/* Eric, 31/12 : « Plus facile de gérer tous les skill puis tous les pv puis tous les sorts. » Un niveau tient désormais même s'il y
   reste à choisir (`trous`) : ceux d'après s'ouvrent tout de suite, et leurs choix se rangent par genre dans la liste. Save attend que
   plus rien ne manque. */
async function tiens() { for (let i = 0; i < 24; i++) { const v = M.vue(); if (!v.cours || v.hors) return; if (await M.geste({ quoi: "confirme", trous: true })) return; } }
let auto = true;     // un niveau neuf tient aussi dès qu'il est complet : on ne « valide » pas dans une liste

/* ── de quoi dessiner ── */
const bouton = (cls, k, on, attrs, ...kids) => el("button", { cls, type: "button", "data-k": k, on, ...attrs }, ...kids);
function option({ k, nom, src, lignes: ls = [], non, pris, ferme, dire: mot, on, plus }) {
  return bouton(`vg-o${plus ? " plus" : ""}`, k, () => (ferme ? dire(mot || non) : on()), { "aria-pressed": pris == null ? null : String(Boolean(pris)), "aria-disabled": ferme ? "true" : null },
    el("b", {}, nom), src && el("span", { cls: "src" }, src), ls.filter(Boolean).map((t) => el("span", { cls: "d" }, t)), non && el("span", { cls: "non" }, non));
}
const pas = (k, texte, moins, plus, nom) => el("span", { cls: "pas-a-pas", role: "group", "aria-label": nom },
  bouton("tch", `${k}|-1`, moins, { disabled: !moins, "aria-label": "Less" }, "−"), el("b", {}, texte), bouton("tch", `${k}|1`, plus, { disabled: !plus, "aria-label": "More" }, "+"));
const note = (...t) => el("p", { cls: "vg-note" }, ...t);
/* Eric, 31/12 : ajouté hors des règles, cela compte tout de suite et se relit dans Tweaks & Cheats ; validé par le DM, cela passe dans l'Inheritance */
const ditValide = (x) => `Validated by the DM${x.dm ? ` · ${x.dm}` : ""}`;
const attendLeDm = (x) => (x.dm ? `${ditValide(x)}: it is part of the character.` : P.mj ? "Added outside the rules: it counts already. Validate it once it is justified, and it moves to Feats & Inheritance." : "Added outside the rules: it counts already, and it stays noted under Tweaks & Cheats until the DM validates it.");
const optionDm = (x) => (P.mj ? el("li", {}, option({ k: "dm|va", nom: x.dm ? "Take the validation back" : "Validate as the DM", lignes: [x.dm ? "It goes back under Tweaks & Cheats" : "It moves to Feats & Inheritance"], on: () => geste({ quoi: "valide", k: x.k, oui: !x.dm }) })) : null);
const titre = (t, sous) => el("h3", { cls: "vg-h" }, t, sous && el("small", {}, sous));
/* un groupe titré porte lui-même le cadre (`p vg-ca`) : son titre est dedans, en tête, plus posé sur l'image de fond (Eric, 30/12) */
const groupe = (t, sous, lis) => el("div", { cls: t ? "vg-g p vg-ca vg-cg" : "vg-g" }, t && titre(t, sous), el("ul", { cls: "p vg-ol" }, lis));

/* ── Eric, 29/12, 13:00 UTC : « dans modif perso, il faut avoir une logique idem aux sorts, select et info. et outil de tri. » ──
   Toute option d'une liste est une ligne comme celle d'un sort : son nom, son résumé et sa source, un bouton « i » qui ouvre son
   texte dessous, un bouton Select qui la prend ou la rend (toucher la ligne ne choisit plus). Chaque ligne s'inscrit dans
   `ui.choix` : quand la page en compte assez, l'outil des sorts vient en tête (la loupe, la recherche, ce qu'on presse, les menus
   qui disent leur compte), avec l'ordre de la liste en plus. */
const SEUIL = 6;   // jusque-là une liste se lit d'un regard : pas d'outil
const TR0 = () => ({ texte: "", genre: "", source: "", ordre: "", ouvert: false, pris: false, conc: false, rit: false, cat: "" });
const MARQUES = [["ouvert", "Open", "Only what this character can take", (o) => !o.ferme], ["pris", "Chosen", "Only what is chosen", (o) => o.pris], ["conc", "Con", "Concentration spells only", (o) => o.conc], ["rit", "Ritual", "Ritual spells only", (o) => o.rit]];
const ORDRES = [["", "As listed"], ["nom", "A to Z"], ["source", "By source"], ["pris", "Chosen first"]];
const CATS = { general: "General", origin: "Origin", "epic-boon": "Epic boon", "fighting-style": "Fighting style", dragonmark: "Dragonmark" };
const ECOLES = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"];
const vaAvec = (o, t) => (!t.genre || o.genre === t.genre) && (!t.source || o.src === t.source) && MARQUES.every(([k, , , f]) => !t[k] || f(o))
  && t.texte.toLowerCase().split(/\s+/).filter(Boolean).every((mot) => o.nom.toLowerCase().includes(mot) || o.mots.some((y) => y.startsWith(mot)));
/** Le résumé d'une option, sans sa source : la source se dit à part, en trois lettres. */
const resume = (o) => { const x = sansSource(o); return o.livre && x.startsWith(o.livre) ? x.slice(o.livre.length).replace(/^(, | · |\. )/, "") : x; };
/** Une option, dessinée comme un sort de la liste d'une classe.
    `x` son texte, ou `lis` de quoi aller le chercher ; `non` pourquoi elle est fermée ; `hors` : elle ne s'inscrit pas à l'outil. */
function choix({ k, cle = k, nom, src = "", sous = "", note = "", non = "", x = "", lis = null, sort = "", pris = false, ferme = Boolean(non), dire: mot, on, mots: [prends, tenu] = ["Select", "Selected"], genre = "", conc = false, rit = false, hors = false, fam = "", ligne = null, faits = null, plus = null, entier = false }) {
  if (!hors) ui.choix.set(cle, { cle, nom, src, genre, conc, rit, pris: Boolean(pris), ferme: Boolean(non), i: ui.choix.size, mots: [sous, src, genre].join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean) });
  const presse = () => (ferme ? dire(mot || non) : on());
  return el("li", { "data-ch": hors ? null : cle, "data-lis": fam && !lis && !x ? sort || nom : null },
    el("div", { cls: `vg-r vg-sp${non && !pris ? " clos" : ""}${entier ? " entier" : ""}` }, el("span", {}, el("b", {}, nom), (sous || src) && el("small", {}, [src, sous].filter(Boolean).join(" · ")), (non || note) && el("small", { cls: `pa${non ? " non" : ""}` }, non || note)),
      fam && boutonVoir(cle, nom, () => voir({ cle, fam, nom, src, sous, x, lis, ligne, faits, sort, plus, select: { pris: Boolean(pris), non: ferme ? mot || non || "" : "", mots: [prends, tenu], on: presse } })),
      bouton("vg-se", k, presse, { "aria-pressed": String(Boolean(pris)), "aria-disabled": ferme ? "true" : null }, pris ? tenu : prends)));
}
const lePli = () => { try { return localStorage.getItem("fh-sorts-pli") === "1"; } catch { return false; } };
/** La loupe : elle plie et déplie la recherche et les menus, et s'en souvient (la même que sur la liste des sorts). */
const laLoupe = (pli) => bouton("loupe", "loupe", () => { const o = document.getElementById("vg-outils"), plie = !o.hidden; o.hidden = plie; try { localStorage.setItem("fh-sorts-pli", plie ? "1" : "0"); } catch { /* le temps de la page */ } hote().querySelector(".loupe").setAttribute("aria-expanded", String(!plie)); }, { "aria-expanded": String(!pli), "aria-controls": "vg-outils", "aria-label": "Search and filters" });
/** L'outil en tête d'une liste de choix : All et ce qui se presse (Open, Chosen ; Con, Ritual pour des sorts), la loupe ; dessous la
    recherche et les menus, qui ne paraissent que s'ils trient quelque chose. */
function outilDeChoix(motGenre = "Any kind") {
  const tous = [...ui.choix.values()], t = ui.tr, pli = lePli(), unique = (f) => [...new Set(tous.map(f).filter((x) => x !== undefined && x !== ""))];
  const marques = MARQUES.filter(([, , , f]) => tous.some(f) && !tous.every(f));
  const menu = (q, mot0, l) => el("select", { "data-k": `cm|${q}`, "aria-label": mot0, "data-actif": t[q] ? "" : null }, [["", mot0], ...l].map(([v, mot]) => el("option", { value: v, selected: v === t[q], "data-mot": mot }, mot)));
  const genres = unique((o) => o.genre).sort(), sources = unique((o) => o.src).sort();
  const fil = [bouton("", "cb|tous", () => { for (const [k] of MARQUES) t[k] = false; filtrerChoix(); }, { "aria-pressed": String(!MARQUES.some(([k]) => t[k])), "aria-label": "Everything in the list" }, "All"),
    ...marques.map(([k, mot, dit]) => bouton("", `cb|${k}`, () => { t[k] = !t[k]; filtrerChoix(); }, { "aria-pressed": String(t[k]), "aria-label": dit }, mot))];
  return el("div", { cls: "tri-sorts" }, el("div", { cls: "rang-tete" }, el("div", { cls: "fil rgs vg-fm", role: "group", "aria-label": "What to show" }, fil), laLoupe(pli)),
    el("div", { cls: "outils vg-oc", id: "vg-outils", role: "search", hidden: pli }, el("div", { cls: "cherche" }, el("input", { type: "search", "data-k": "q", value: t.texte, placeholder: "Search", "aria-label": "Search this list", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "search" })),
      el("div", { cls: "cherche" }, genres.length > 1 && menu("genre", motGenre, genres.map((g) => [g, g])), sources.length > 1 && menu("source", "Any source", sources.map((g) => [g, g])), menu("ordre", "As listed", ORDRES.slice(1)))));
}
/** La recherche, les bascules et les menus cachent des lignes sans redessiner ; l'ordre les range dans leur groupe. */
function filtrerChoix() {
  const h = hote(), t = ui.tr; if (!h?.querySelector(".vg-oc")) return; let total = 0;
  const tous = [...ui.choix.values()], devant = { nom: (a, b) => a.nom.localeCompare(b.nom), source: (a, b) => a.src.localeCompare(b.src) || a.nom.localeCompare(b.nom), pris: (a, b) => Number(b.pris) - Number(a.pris) }[t.ordre];
  h.querySelectorAll(".vg-page .vg-g").forEach((g) => {
    const lis = [...g.querySelectorAll("li[data-ch]")]; if (!lis.length) return; let n = 0;
    for (const li of lis) { const ok = vaAvec(ui.choix.get(li.dataset.ch), t); li.hidden = !ok; if (ok) n++; }
    g.hidden = !n; total += n;
    const o = (li) => ui.choix.get(li.dataset.ch), veut = lis.slice().sort((a, b) => (devant ? devant(o(a), o(b)) : 0) || o(a).i - o(b).i);
    if (veut.some((li, i) => li !== lis[i])) for (const li of veut) li.parentNode.append(li);
  });
  h.querySelectorAll('[data-k^="cb|"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === "cb|tous" ? !MARQUES.some(([k]) => t[k]) : Boolean(t[b.dataset.k.slice(3)]))));
  h.querySelectorAll('select[data-k^="cm|"]').forEach((c) => { const q = c.dataset.k.slice(3); c.toggleAttribute("data-actif", Boolean(t[q])); if (q !== "ordre") for (const o of c.options) o.textContent = `${o.dataset.mot} (${tous.filter((x) => vaAvec(x, { ...t, [q]: o.value })).length})`; });
  h.querySelector(".loupe")?.toggleAttribute("data-actif", Boolean(t.texte.trim() || t.genre || t.source || t.ordre));
  const rien = h.querySelector(".vg-page .vg-rien"); if (rien) rien.hidden = total > 0;
}

/* ── les pages ── */
function pageListe(r, e = r.e, n = r.n, id = e.id) {
  const pose = (noms) => geste({ quoi: "pose", id, noms }, n), plein = e.n > 1 && e.pris.length >= e.n, rangs = [...new Set(e.options.map((o) => o.rang).filter((x) => x !== undefined))].sort((a, b) => a - b);
  const une = (o) => { const on = e.pris.includes(o.nom), sort = o.rang !== undefined, f = sort ? ui.faits.get(o.nom) : null, r = resume(o);
    return choix({ k: `o|${id}|${o.nom}`, nom: o.nom, src: source(o), sous: f ? [f.ecole, f.temps, f.conc && "Con", f.rit && "Ritual", f.comp].filter(Boolean).join(" · ") : sort ? r.replace(/, /g, " · ").replace("Concentration", "Con") : r, non: o.non || "", x: o.x || "", lis: !o.x && (sort || o.livre) ? () => M.texte({ id, nom: o.nom }).then((t) => t?.x) : null, sort: sort ? o.nom : "", fam: familleDe(id, o), plus: { id, o, niveau: n?.n, classe: n?.classe },
      pris: on, ferme: Boolean(o.non) || (!on && plein), dire: o.non || `${pluriel(e.n, "choice")} at most: take one back first.`, genre: sort ? f?.ecole || ECOLES.find((x) => r.startsWith(x)) || "" : CATS[o.cat] || "", conc: sort && (f ? Boolean(f.conc) : /Concentration/.test(r)), rit: sort && (f ? Boolean(f.rit) : /Ritual/.test(r)),
      on: () => (on && e.n === 1 && !e.facultatif ? dire("It is the one you have: select another to change it.") : pose(on ? (e.n === 1 ? [] : e.pris.filter((x) => x !== o.nom)) : e.n === 1 ? [o.nom] : [...e.pris, o.nom])) }); };
  const corps = [], reste = e.bon || e.facultatif ? 0 : Math.max(0, e.n - e.pris.length);
  if (rangs.length > 1) for (const x of rangs) corps.push(groupe(x ? `Level ${x}` : "Cantrips", `${e.pris.filter((p) => e.options.find((o) => o.nom === p)?.rang === x).length} chosen`, e.options.filter((o) => o.rang === x).map(une)));
  else corps.push(...listeRangee(e.options, une));
  if (e.oubli) corps.push(groupe(e.oubli.titre, e.oubli.pris.length ? `${e.oubli.pris.join(", ")} leaves` : "Optional: one leaves, one more is yours to choose", e.oubli.options.map((o) => { const on = e.oubli.pris.includes(o.nom);
    return choix({ k: `o|${e.oubli.id}|${o.nom}`, nom: o.nom, sous: o.sous || "", lis: () => M.texte({ id: e.oubli.id, nom: o.nom }).then((t) => t?.x), sort: o.nom, fam: "spell", plus: { id: e.oubli.id, o, niveau: n?.n, classe: n?.classe }, pris: on, hors: true, on: () => geste({ quoi: "pose", id: e.oubli.id, noms: on ? [] : [o.nom] }, n) }); })));
  if (r.scores) corps.push(pageScores(r.scores, n));
  return { titre: e.titre, dit: n ? `${n.classe} ${n.k}, level ${n.n}` : "", intro: e.mot || "", corps, genre: rangs.length ? "Any school" : "Any kind",
    compte: e.n > 1 ? [[`${e.pris.length} of ${e.n} chosen`], reste ? [`${reste} to choose`, true] : ["Complete"]] : [e.pris.length ? [`Chosen: ${e.pris[0]}`] : e.facultatif ? ["Optional"] : ["1 to choose", true]] };
}
function pageScores(e, n) {
  const plus = (k) => e.pris.filter((x) => x === k).length, reste = e.n - e.pris.length;
  return groupe("Ability scores", `${reste} of ${e.n} left to place`, e.noms.map((nom, i) => { const k = e.clefs[i]; return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, nom), el("small", {}, plus(k) ? `${e.abil[i]} + ${plus(k)}` : "")),
    pas(`sc|${k}`, String(e.abil[i] + plus(k)), plus(k) ? () => { const l = e.pris.slice(); l.splice(l.indexOf(k), 1); geste({ quoi: "pose", id: e.id, noms: l }, n); } : null, reste && e.abil[i] + plus(k) < e.max ? () => geste({ quoi: "pose", id: e.id, noms: [...e.pris, k] }, n) : null, nom))); }));
}
const ICO = [0, 1, 2, 3];
/* ── Eric, 1/1/2027 : « modify : skills et tools classés par catégories » ──
   Les compétences suivent les groupes de la fiche. Les règles ne rangent pas les outils (« there is no such thing as an artisan
   tool ») : ces familles ne servent qu'à les trouver, elles ne comptent dans aucun calcul. */
const FAMILLES_OUTILS = [["Crafts", /\b(supplies|tools|utensils)$|^soulforging$|^\w+[’']s?$/i], ["Kits & Field Tools", /\bkit$|^(thieves|navigator|poisoner)\b/i], ["Instruments & Games", /instrument|\b(gaming|card|dice|dragonchess|chess) set\b|\bante\b|^(bagpipes|drum|dulcimer|flute|horn|lute|lyre|pan flute|shawm|viol)$/i], ["Mounts & Vehicles", /^(mount|vehicle)s?\b/i]];
const familleOutil = (n) => [1, 2, 3, 0].map((i) => FAMILLES_OUTILS[i]).find(([, re]) => re.test(n))?.[0] || "";
/** Des lignes rangées : [catégorie, titre, petit titre, lignes]. Les quatre groupes de compétences, les familles d'outils, le reste. */
function parCategorie(l, nom = (o) => o.nom) {
  const g = groupesDe(M.depart().rules).filter(([, x]) => x), de = (o) => g.find(([, x]) => x.some(([n]) => n === nom(o)))?.[0], reste = l.filter((o) => !de(o)), autres = reste.filter((o) => !familleOutil(nom(o)));
  return [...g.map(([t]) => [t, t, "", l.filter((o) => de(o) === t)]), ...FAMILLES_OUTILS.map(([t]) => ["Tools", t, "Tools", reste.filter((o) => familleOutil(nom(o)) === t)]), ["Other", "Other", "", autres]].filter(([, , , x]) => x.length);
}
/** Les groupes d'une page, et ses boutons de catégorie dès qu'il y en a trois et que la page est longue : en presser un ne laisse que son groupe. */
function rangees(l, ligne) {
  const cats = [...new Set(l.map(([c]) => c))], fil = cats.length > 2 && l.flatMap(([, , , x]) => x).length > 2 * SEUIL; if (!cats.includes(ui.tr.cat)) ui.tr.cat = "";
  return { ...(fil ? { cats } : {}), groupes: l.map(([c, t, sous, x]) => { const g = groupe(t, sous, x.map(ligne)); g.dataset.cat = c; g.hidden = fil && Boolean(ui.tr.cat) && ui.tr.cat !== c; return g; }) };
}
/** Une liste d'options : en groupes si ce sont des compétences ou des outils, d'un seul tenant sinon. */
function listeRangee(options, une, nom = (o) => o.nom) {
  const l = parCategorie(options, nom);
  return l.length > 1 && !l.some(([c]) => c === "Other") ? l.map(([, t, sous, x]) => groupe(t, sous, x.map(une))) : [groupe("", "", options.map(une))];
}
const filDesCategories = (cats) => el("div", { cls: "fil rgs vg-fm vg-ct", role: "group", "aria-label": "Categories" }, ["", ...cats].map((c) => bouton("", `ct|${c || "All"}`, () => montreCategorie(c), { "aria-pressed": String(ui.tr.cat === c) }, c || "All")));
/** Un filtre qu'on vient de toucher se lit depuis le début de sa liste. */
const enHaut = () => { const d = hote().querySelector(".vg-page .vg-defile"); if (d) d.scrollTop = 0; };
function montreCategorie(c) {
  const h = hote(), pg = h.querySelector(".vg-page"); ui.tr.cat = c;
  pg.querySelectorAll(".vg-g[data-cat]").forEach((g) => { g.hidden = Boolean(c) && g.dataset.cat !== c; });
  pg.querySelectorAll('[data-k^="ct|"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === `ct|${c || "All"}`)));
  const haut = pg.querySelector(".vg-tete"), g = pg.querySelector(".vg-g[data-cat]:not([hidden])"); if (g && g.getBoundingClientRect().top < haut.getBoundingClientRect().bottom) pg.scrollIntoView({ block: "start" }); enHaut();
}
function pagePoints(r) {
  const e = r.e, n = r.n, prix = (t) => COUT[RANG[t]];
  const rang = (o) => {
    if (o.genre === "language") return choix({ k: `pt|${o.nom}`, nom: o.nom, sous: "Language, 1 point", pris: Boolean(o.plus), ferme: !o.plus && !o.monte, dire: o.non || "No free point left: take one back first.", hors: true, on: () => geste({ quoi: "points", nom: o.nom, rangs: o.plus ? 0 : 1 }, n) });
    const ici = o.r + o.plus, bourse = e.reste + (e.parmi.includes(o.nom) ? e.resteLie : 0);
    return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, o.nom), el("small", {}, [o.ab, o.r && o.plus ? `was ${MOTS[RANG[o.r]]}` : "", e.parmi.includes(o.nom) ? "bound points go here" : ""].filter(Boolean).join(" · "))),
      el("span", { cls: "vg-t", role: "group", "aria-label": `${o.nom}: ${MOTS[RANG[ici]]}` }, ICO.map((nom, t) => { const non = t < o.r ? `${o.nom} was ${MOTS[RANG[o.r]]} before this level: it cannot go lower here.` : t > (o.haut ?? 2) ? o.non || "Expert is not open to this character yet." : t > ici && prix(t) - prix(ici) > bourse ? `${MOTS[RANG[t]]} costs ${pluriel(prix(t) - prix(ici), "point")} more: ${bourse} left.` : "";
        return bouton("vg-tb ic", `pt|${o.nom}|${t}`, () => (t === ici ? null : non ? dire(non) : geste({ quoi: "points", nom: o.nom, rangs: t - o.r }, n)), { "aria-pressed": String(t === ici && t > 0), "aria-current": t === ici ? "true" : null, "aria-disabled": non && t !== ici ? "true" : null, "aria-label": MOTS[RANG[t]], title: MOTS[RANG[t]] }, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" })); }))));
  };
  const lie = e.lie ? e.groupes[0] : null, langues = e.groupes.find(([t]) => t === "Languages"), range = rangees([...(lie ? [["Bound", lie[0], "", lie[1]]] : []), ...parCategorie(e.groupes.filter((x) => x !== lie && x !== langues).flatMap(([, l]) => l)), ...(langues ? [["Languages", "Languages", "", langues[1]]] : [])], rang);
  return { titre: "Skill points", cats: range.cats, dit: `${n.classe} ${n.k}, level ${n.n}`, compte: [[e.reste < 0 ? `${-e.reste} too many` : `${e.reste} free`, e.reste !== 0], ...(e.lie ? [[`${e.resteLie} bound`, e.resteLie > 0]] : [])], intro: `Novice costs 1 point, Adept 2, Expert 4.${e.lie ? ` Bound points go to ${e.parmi.join(", ")} first.` : ""}`,
    corps: [el("p", { cls: "vg-leg" }, ICO.map((nom, t) => el("span", {}, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" }), MOTS[RANG[t]]))), ...range.groupes] };
}
function pagePv(r) {
  const e = r.e, n = r.n, total = (x) => `${sg(e.con)} from Constitution: ${Math.max(1, x + e.con)} Hit Points`, dit = ui.dits?.has(n.n), pose = e.jet !== null, lance = pose && !dit;
  /* Eric, 31/12 : « Serait bien de pouvoir retirer les dés si besoin ». Le dé d'un niveau se relance, et la valeur fixe se reprend. */
  const jette = async (encore = false) => { if (occupe) return; occupe = true; try { if (n.etat === "tenu") await M.geste({ quoi: "rouvre", n: n.n }); await M.geste({ quoi: "pv", pv: "die", encore }); await tiens(); ui.dits?.delete(n.n); ui.lance = { n: n.n, t: Date.now() }; const m = await gardeLesDes(); if (m) dire(m); } finally { occupe = false; rendre(); } };
  /* le dé en 3D, comme sur la fiche : il roule quand on vient de le lancer, il est posé sinon */
  const de3d = pose && el("div", { cls: "vg-de", "aria-hidden": "true" }, createDieHost({ sides: e.de, result: e.jet, sizePx: 72, settleSizePx: 72, animate: ui.lance?.n === n.n && Date.now() - ui.lance.t < 900 }));
  return { titre: "Hit Points", dit: `${n.classe} ${n.k}, level ${n.n}`, intro: "The fixed value, a roll of the die here, or the value you rolled at the table. Every roll made here goes to the game log, and a roll taken back is noted under Tweaks & Cheats.",
    corps: [groupe("", "", [el("li", {}, option({ k: "pv|fixed", nom: `Take ${e.fixe}`, lignes: [total(e.fixe)], pris: e.pris[0] === "fixed", on: () => { ui.dits?.delete(n.n); geste({ quoi: "pv", pv: "fixed", rends: dit, trace: lance }, n); } })),
      el("li", {}, option({ k: "pv|die", nom: pose ? `The die says ${e.jet}` : `Roll the d${e.de}`, lignes: [pose ? total(e.jet) : "Its result goes to the game log."], pris: pose && e.pris[0] === "die", on: () => jette() })),
      lance && el("li", {}, option({ k: "pv|again", nom: `Roll the d${e.de} again`, lignes: ["A new roll replaces this one."], on: () => jette(true) }))]), de3d,
      groupe("Or choose the value", "The die you rolled at the table", [el("li", {}, el("div", { cls: "vg-r" }, el("span", { cls: "vg-t vg-vals", role: "group", "aria-label": "Value of the die" }, Array.from({ length: e.de }, (_, i) => bouton("vg-tb", `pv|v|${i + 1}`, () => { const trace = lance; (ui.dits ||= new Set()).add(n.n); geste({ quoi: "pv", valeur: i + 1, trace }, n); }, { "aria-pressed": String(e.jet === i + 1 && e.pris[0] === "die") }, String(i + 1))))))])] };
}
function pageClasses(L) {
  const { v, h } = L, ouvert = h.find((n) => n.etat === "ouvert"), neuf = ouvert?.neuf ? ouvert : null, attendent = h.some((n) => n.etat === "attend");
  /* Eric, 29/12 : plusieurs niveaux d'un coup. Le premier s'ouvre, les suivants attendent au-dessus ; on les résout l'un après l'autre. */
  const enAttente = h.filter((n) => n.etat === "attend"), haut = enAttente.at(-1), neufs = (nom) => (neuf?.classe === nom ? 1 : 0) + enAttente.filter((n) => n.classe === nom).length, total = v.lvl + (neuf ? 1 : 0) + enAttente.length;
  const monte = (classe) => { if (incomplet()) return dire("Set the six ability scores first: levels and other classes come after."); if (ouvert && !neuf) return dire(`Level ${ouvert.n} is open: finish its choices first.`); if (total >= 20) return dire("Level 20 is the last one."); geste(neuf ? { quoi: "empile", classe } : { quoi: "classe", classe }); };
  const baisse = (c) => { if (haut) return haut.classe === c.nom ? geste({ quoi: "depile" }) : dire(`Level ${haut.n} was added after it, in ${haut.classe}: take that one back first.`); if (neuf?.classe === c.nom) return geste({ quoi: "defait", n: neuf.n }); if (ouvert) return dire(`Level ${ouvert.n} is open: finish its choices first.`); geste({ quoi: "retire", classe: c.nom }); };
  const venues = [...new Set([neuf?.classe, ...enAttente.map((n) => n.classe)].filter((nom) => nom && !v.classes.siennes.some((c) => c.nom === nom)))];
  /* Eric, 1/1/2027 : « pouvoir remettre en question les premiers niveaux de la classe choisie. Si j'ai pris Fighter, je peux annuler et
     mettre Rogue. » Le − de la première classe était grisé (« Its levels came with the sheet ») et le changement, un lien au pied de la
     page. Chaque classe a son bouton « Change », et le − du tout premier niveau y mène aussi : on ne le retire qu'en choisissant l'autre. */
  const premiere = P.copie ? null : classeDeDepart(), versLaPremiere = !P.copie && (cree?.vue?.classe || (!cree && creable())) ? () => aller(cree?.vue?.classe ? "class1" : "sp|class") : null;
  const changer = (nom, k, on) => on && bouton("vg-se vg-chg", k, on, { "aria-label": `Change ${nom} for another class` }, "Change");
  const sous = h.flatMap((n) => (n.etapes || []).filter((e) => e.id === "sous" || e.id === "groupe").map((e) => ({ n, e })));
  return { titre: "Classes & Subclasses", dit: `Level ${v.lvl}`, intro: "Plus gains a level in a class, minus takes one back, Change puts another class in its place. Add several at once if you wish: their choices line up on the left by kind, to take in the order you like.",
    corps: [groupe("Your classes", "", v.classes.siennes.map((c) => { const k = c.n + neufs(c.nom), moins = neufs(c.nom) > 0 || c.moins, un = c.nom === premiere, autre = un ? versLaPremiere : remplacable(c.nom) ? () => aller(`cls-${c.nom}`) : null;
      return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, c.nom), el("small", {}, [un && "First class", c.sous, c.groupe, neufs(c.nom) ? `${pluriel(neufs(c.nom), "new level")}: their choices are on the left` : ""].filter(Boolean).join(" · ") || (moins ? "" : "Its levels came with the sheet"))),
        changer(c.nom, un ? "cl1" : `chg|${c.nom}`, autre), pas(`lvl|${c.nom}`, String(k), moins ? () => baisse(c) : un ? versLaPremiere : null, v.vers && k < 20 && total < 20 ? () => monte(c.nom) : null, c.nom))); }).concat(venues.map((nom) => el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, nom), el("small", {}, "New class")), changer(nom, `chg|${nom}`, () => aller(`cls-${nom}`)), pas(`lvl|${nom}`, String(neufs(nom)), () => baisse({ nom }), total < 20 ? () => monte(nom) : null, nom)))))),
      ...sous.map(({ n, e }) => groupe(e.titre, `${n.classe} ${n.k}, level ${n.n}`, e.options.map((o) => { const on = e.pris.includes(o.nom);
        return choix({ k: `o|${n.n}|${e.id}|${o.nom}`, nom: o.nom, src: source(o), sous: resume(o), non: o.non || "", x: o.x || "", lis: !o.x && o.livre ? () => M.texte({ id: e.id, nom: o.nom }).then((t) => t?.x) : null, fam: familleDe(e.id, o), plus: { id: e.id, o, niveau: n.n, classe: n.classe }, pris: on, on: () => (on ? dire("It is the one you have: select another to change it.") : geste({ quoi: "pose", id: e.id, noms: [o.nom] }, n)) }); }))),
      v.vers && v.classes.autres.length > 0 && groupe("Add a class", "", v.classes.autres.map((c) => choix({ k: `add|${c.nom}`, nom: c.nom, src: c.livre || "SRD", sous: c.donne ? `Gives: ${c.donne}` : "Gives its Hit Point Die and its level 1 features", non: c.non || "", mots: ["Add", "Add"], fam: "class", plus: { o: c }, on: () => monte(c.nom) }))),
      !versLaPremiere && P.versLeBuilder && note("The first class and its level 1 choices were made at creation. ", el("button", { cls: "vg-lien", type: "button", on: () => quitter(P.versLeBuilder) }, "Change them in the builder"))] };
}
/** Une classe prise plus tard que la première : ses niveaux sont tous dans le journal, ils peuvent passer à une autre. */
const remplacable = (nom) => !String(M.depart()?.cls || "").split(", ").some((x) => x.replace(/ \d+$/, "") === nom);
function pageRemplace(L, nom) {
  const { v, h } = L, lvls = h.filter((n) => n.classe === nom).map((n) => n.n), miennes = v.classes.siennes.filter((c) => c.nom !== nom);
  const une = ({ nom: n, livre, non = "", sous, o }) => choix({ k: `cls|${n}`, nom: n, src: livre || "SRD", sous, non, fam: "class", plus: { o }, pris: n === nom, on: () => (n === nom ? dire("It is the class you have: select another to change it.") : remplaceLaClasse(nom, n)) });
  return { titre: `Change ${nom}`, dit: lvls.length ? `Level${lvls.length > 1 ? "s" : ""} ${lvls.join(", ")}` : "", intro: `Choose the class that takes the place of ${nom}. Its levels pass to the new class: what is no longer offered there is given back and asked again, in red on the left. Nothing is written before Save.`,
    corps: [groupe("", "", [{ nom, sous: "The class you have", o: { nom } }, ...miennes.map((c) => ({ nom: c.nom, sous: `You have it: its levels add up, ${c.n + lvls.length} in all`, o: c })), ...v.classes.autres.filter((c) => c.nom !== nom).map((c) => ({ nom: c.nom, livre: c.livre, non: c.non, sous: c.donne ? `Gives: ${c.donne}` : "Gives its Hit Point Die and its level 1 features", o: c }))].sort((a, b) => a.nom.localeCompare(b.nom)).map(une))], compte: [[`Chosen: ${nom}`]] };
}
async function remplaceLaClasse(nom, par) { await sansSesSorts(() => geste({ quoi: "remplace", classe: nom, par })); aller("classes"); }
function pageDon(r) {
  const d = r.don, cle = `don|${d.nom}`;
  /* son texte, sous son nom : la page d'un don dit ce qu'il fait avant qu'on le retire */
  if (ui.textes[cle] === undefined) { ui.textes[cle] = null; const moi = M; M.texte({ id: "", nom: d.nom }).then((t) => { if (M !== moi) return; ui.textes[cle] = t?.x || ""; if (ui.textes[cle]) rendre(); }).catch(() => { ui.textes[cle] = ""; }); }
  return { titre: d.nom, dit: d.sous || "", intro: d.base ? "This feat came with the sheet. Removing it takes its benefits off; you can put it back from this list." : d.k !== undefined ? `This feat was added here, outside the levels${d.cause ? ` (${d.cause})` : ""}. ${attendLeDm(d)}` : "This feat was added here, outside the levels.",
    corps: [ui.textes[cle] && el("div", { cls: "vg-x vg-xd" }, ui.textes[cle].split(/\n\n+/).map((q) => el("p", {}, q))),
      groupe("", "", [el("li", {}, option({ k: "don|ote", nom: d.base ? "Remove this feat" : "Take it back", lignes: [d.base ? "It leaves the sheet" : "As if it had never been added"], on: () => { aller(null); geste(d.base ? { quoi: "lache", nom: d.nom } : { quoi: "efface", k: d.k }); } })), d.k !== undefined && optionDm(d)].filter(Boolean))] };
}
/** Un score changé ou un éveil ajouté hors des règles : sa cause, son jour, le reprendre ; le DM le valide ici. */
function pageEvenement(r) {
  const x = r.ev;
  return { titre: x.titre, dit: [x.note, x.on].filter(Boolean).join(" · "), intro: attendLeDm(x),
    corps: [groupe("", "", [el("li", {}, option({ k: "ev|ote", nom: "Take it back", lignes: ["As if it had never been added"], on: () => { aller(null); geste({ quoi: "efface", k: x.k }); } })), optionDm(x)].filter(Boolean))] };
}
const pageRetire = (r) => ({ titre: r.retire.nom, dit: "Removed", intro: "This feat was on the sheet and was taken off here.", corps: [groupe("", "", [el("li", {}, option({ k: "don|rend", nom: "Put it back", lignes: ["The sheet gets it again, as it was"], on: () => { aller(null); geste({ quoi: "efface", k: r.retire.k }); } }))])] });
function pageHors(r, L, quoi) {
  const hors = r.hors;
  if (!hors) {
    if (L.v.cours) return { titre: quoi === "don" ? "Add a feat" : "Swap a spell", dit: "", intro: "A level is open: finish its choices first.", corps: [] };
    if (quoi === "sorts") return { titre: "Swap a spell", dit: "Outside the levels", intro: "One you know leaves, one more is yours to choose.", corps: [groupe("", "", L.v.echangeables.map((x) => el("li", {}, option({ k: `swap|${x.classe}`, nom: x.classe, lignes: [x.quoi.join(", ")], plus: true, on: () => geste({ quoi: "sorts", classe: x.classe }) }))))] };
    const champ = el("input", { type: "text", maxlength: 200, "data-k": "don-note", placeholder: "A gift of the fey court, a boon, a reward…", autocomplete: "off" });
    return { titre: "Add a feat", dit: "Outside the levels", intro: "Say where it comes from, then choose it in the list.", corps: [el("ul", { cls: "p vg-ol" }, el("li", {}, el("label", { cls: "vg-ch" }, el("span", {}, "Where it comes from"), champ))), el("p", { cls: "vg-act" }, bouton("btn ok", "don|va", () => geste({ quoi: "don", note: champ.value }), {}, "Choose the feat"))] };
  }
  const corps = hors.etapes.flatMap((e) => (e.genre === "scores" ? [pageScores(e, null)] : e.options ? [titre(e.titre, e.n > 1 ? `${e.pris.length} of ${e.n}` : ""), ...pageListe({ e, n: null }).corps] : []));
  corps.push(el("p", { cls: "vg-act" }, bouton("btn", "hors|non", () => { aller(null); geste({ quoi: "defait", n: 0 }); }, {}, "Drop it"), bouton("btn ok", "hors|oui", () => { aller(null); geste({ quoi: "confirme" }); }, { disabled: !hors.pret }, quoi === "don" ? "Add it" : "Swap")));
  return { titre: quoi === "don" ? "Add a feat" : `Swap a spell, ${hors.classe}`, dit: hors.note || "Outside the levels", intro: hors.pret ? "Ready: add it, or drop it." : "Choose in the lists below.", corps };
}
function pageCaracs(L) {
  const { v } = L, qui = el("select", { "data-k": "ev-ab", "aria-label": "Which score" }, v.caracs.map((c) => el("option", { value: c.clef }, c.nom))), combien = el("input", { type: "number", "data-k": "ev-n", value: "1", min: "-10", max: "10", step: "1", "aria-label": "By how much" }), dou = el("input", { type: "text", "data-k": "ev-note", maxlength: 200, placeholder: "A magic tome, a boon, a curse…", autocomplete: "off" });
  /* Eric, 31/12 : les six scores de la création se refont à l'écran des dés du builder, montré par-dessus Manage */
  const cr = !P.copie && cree?.vue?.caracs, METHODE = METHODES_CREE;
  const depart = cr ? groupe("At creation", [METHODE[cr.methode] || "", cr.tardif ? "Late Bloomer" : ""].filter(Boolean).join(" · "), [el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, cr.scores.map((x) => `${ABR[x.id] || x.nom} ${x.base ?? "–"}`).join(" · ")), el("small", {}, manque("caracs") ? "Rolled, standard or free" : "Before the boosts of the species and the origin")),
    bouton("btn", "caracs|des", refaisLesScores, { disabled: occupe }, manque("caracs") ? "Roll or set them" : "Roll or set them again")))])
    : !P.copie && cree?.attend ? note("Reading the builder’s rules…") : null;
  /* Eric, 31/12 : « Dans les caracs je veux voir : les rolls = base, les inheritance bonus, les + associés aux feats, les + associés aux
     évènements exceptionnels ou objets magiques, et bien sûr le total final ». Le calcul de chaque score, colonne par colonne, puis d'où vient chaque bonus. */
  const D = v.detail, plus = (n) => (n ? sg(n) : "–"), tot = (l) => l.reduce((t, x) => t + x.n, 0), copie = D.every((d) => d.base.mot !== "Rolls");
  const tableau = el("div", { cls: "vg-g p vg-ca vg-cg" }, titre("How each score is made", copie ? "This sheet was copied: its creation is one number" : ""), el("table", { cls: "vg-cd", "data-k": "detail" },
    el("thead", {}, el("tr", {}, el("th", { scope: "col" }, el("span", { cls: "vg-sr-only" }, "Ability")), [copie ? "Start" : "Rolls", "Inheritance", "Feats", "Events & items", "Total"].map((t) => el("th", { scope: "col" }, t)))),
    el("tbody", {}, D.map((d) => el("tr", { "data-ab": d.clef }, el("th", { scope: "row" }, el("abbr", { title: d.nom }, d.clef)), el("td", {}, String(d.base.n)), el("td", {}, plus(d.heritage)), el("td", {}, plus(tot(d.dons))), el("td", {}, plus(tot(d.autres))),
      el("td", { cls: "t" }, el("b", {}, String(d.total)), " ", el("small", {}, sg(d.mod))))))));
  const causes = D.flatMap((d) => [...d.dons.map((x) => el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, `${d.nom} ${sg(x.n)}`), el("small", {}, [x.mot, x.sous].filter(Boolean).join(" · ")))))),
    ...d.autres.map((x) => { const e = !x.objet && v.caracs.find((c) => c.clef === d.clef).evenements.find((y) => y.note === x.mot && y.plus === x.n);
      return el("li", {}, e ? option({ k: `ev|${e.k}`, nom: `${d.nom} ${sg(x.n)}`, lignes: [x.mot, e.dm ? ditValide(e) : "Noted under Tweaks & Cheats"], plus: true, on: () => aller(`ev-${e.k}`) }) : el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, `${d.nom} ${sg(x.n)}`), el("small", {}, [x.mot, x.sous].filter(Boolean).join(" · "))))); })]);
  if (manque("caracs")) return { titre: "Abilities", dit: "", intro: "Roll or set the six scores with the builder’s own screen: it opens over this page, and the scores come back here.", corps: [depart], compte: [["6 scores to set", true]] };
  return { titre: "Abilities", dit: D.map((d) => `${d.clef} ${d.total}`).join(" · "), intro: "Each score is its rolls, its Inheritance, its feats, and what else changed it: an event, a magic item. To change one, say what changes it.",
    corps: [depart, tableau,
      causes.length > 0 && groupe("Where each bonus comes from", "", causes),
      el("div", { cls: "vg-g p vg-ca vg-cg" }, titre("Change a score", "A magic item, a boon, a curse"), el("ul", { cls: "p vg-ol" }, el("li", {}, el("div", { cls: "vg-ch vg-ev" }, el("label", {}, el("span", {}, "Score"), qui), el("label", {}, el("span", {}, "By"), combien), el("label", { cls: "long" }, el("span", {}, "What changed it"), dou))))),
      el("p", { cls: "vg-act" }, bouton("btn ok", "ev|va", () => geste({ quoi: "evenement", ab: qui.value, plus: Number(combien.value), note: dou.value }), {}, "Add this change"))] };
}
function pageDestin(L) {
  const d = L.v.destin, cause = el("input", { type: "text", "data-k": "awak-note", maxlength: 200, placeholder: "A vision, a trial, a gift of fate…", autocomplete: "off" });
  /* le « − » reprend d'abord le dernier éveil ajouté ici (celui que le DM n'a pas validé, s'il y en a un) ; en dessous, c'est le compte du départ qui change, et cela se note */
  const dernier = [...d.ajoutes].reverse().find((a) => !a.dm) || d.ajoutes[d.ajoutes.length - 1], duDepart = (n) => { M.retouche({ k: "awak", was: d.eveils, now: n }); return geste({ quoi: "eveils", n }); };
  return { titre: "Destiny", dit: d.nom || "No card", intro: `Destiny Score ${d.ici.score}, Potency ${d.ici.puissance}. Changing the card changes its ability and its Vibrations.`,
    corps: [groupe("Arcane Awakenings", "", [el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, "Awakenings"), el("small", {}, `Each one adds 1 to the Destiny Score · ${d.depart.eveils} at the start`)), pas("eveil", String(d.eveils), d.eveils > 0 ? () => (dernier ? geste({ quoi: "efface", k: dernier.k }) : duDepart(d.eveils - 1)) : null, d.eveils < 20 ? () => (d.autres < 0 ? duDepart(d.eveils + 1) : geste({ quoi: "eveil", note: cause.value })) : null, "Arcane Awakenings"))),
        el("li", {}, el("label", { cls: "vg-ch" }, el("span", {}, "What awakens the next one"), cause)),
        ...d.ajoutes.map((a) => el("li", {}, option({ k: `awak|${a.k}`, nom: "Arcane Awakening", lignes: [a.note || "No cause given", a.dm ? ditValide(a) : "Noted under Tweaks & Cheats"], plus: true, on: () => aller(`ev-${a.k}`) })))]),
      groupe("Arcana", "", d.cartes.map((c) => { const on = c.clef === d.clef;
        return choix({ k: `arc|${c.clef}`, nom: c.nom, src: FATE[0], sous: [c.clef, c.carac].filter(Boolean).join(" · "), x: [c.theme, c.pouvoir].filter(Boolean).join("\n\n"), genre: c.carac || "", fam: "arcana", plus: { o: c }, pris: on, on: () => (on ? dire("It is the card you have: select another to change it.") : geste({ quoi: "arcane", arc: c.clef })) }); }))],
    genre: "Any ability", compte: [[d.nom ? `Chosen: ${d.nom}` : "No card"]] };
}
function pageIdentite() {
  const champ = (q, lab, aide) => el("li", {}, el("label", { cls: "vg-ch" }, el("span", {}, lab), el("input", { type: "text", value: ident[q], maxlength: 200, autocomplete: "off", spellcheck: "false", "data-k": `id|${q}`, "data-id": q, placeholder: aide })));
  return { titre: "Identity", dit: "", intro: "Name, gender and alignment are yours to change at any time.", corps: [el("ul", { cls: "p vg-ol" }, champ("name", "Name", ""), champ("gender", "Gender", "As you wish"), champ("alignment", "Alignment", "Neutral Good, Chaotic Neutral…"))] };
}
/* ── l'espèce et ce qui vient avec elle : le builder dit ce qui se choisit et recalcule, ici on liste et on rejoue les niveaux dessus ── */
const METHODES_CREE = { fh3d6: "FH 3D6", "4d6": "4D6", standard: "Standard array", free: "Free scores" };
async function refaisLesScores() {
  if (occupe || !P.creation?.des) return; occupe = true; rendre(); let g = null;
  try { const r = await P.creation.des(P.neuf ? await complete(P.creation, M.doc(), cree?.vue?.inacheve || []) || M.doc() : M.doc()); if (r.raison) dire(r.raison); g = r.geste || null; } catch (e) { dire(e.message); } finally { occupe = false; }
  if (!g) return void rendre();
  /* Eric, 31/12 : « Retirer les dés de création est enregistré dans cheats & tweak » */
  const avant = cree?.vue, bases = (v) => (v?.caracs?.scores || []).map((x) => x.base); await creer([g]);
  if (!P.neuf && cree?.vue && cree.vue !== avant && cree.vue.caracs) { M.retouche({ k: "abil", how: cree.vue.caracs.methode || "", was: bases(avant), now: bases(cree.vue) }); rendre(); }
}
const RANG_CREE = ["", "novice", "adept", "expert"], motRang = (r) => MOTS[RANG[RANG_CREE.indexOf(r)]] || r;
/* un nom de règle maison porte « (fh) » dans les couches du builder : ici la source se cite à part, en trois lettres */
const duLivre = (id) => { const x = sourceDuLivre(id); return x.code === "?" ? "Book" : motDeSource(x); };
/* d'où vient un choix de création : l'origine qu'une ligne du livre de campagne nomme elle-même, sinon le livre ouvert par le MJ, sinon la maison ou le SRD */
const nomCree = (o) => o.nom.replace(/ \(fh\)$/, ""), srcCree = (o) => (o.origine?.code ? motDeSource(deLOrigine(o.origine)) : o.livre ? duLivre(o.livre) : o.maison || /^fh:/.test(o.id) ? FATE[0] : /^srd:/.test(o.id) ? "SRD" : "");
const ABR = { str: "Str", dex: "Dex", con: "Con", int: "Int", wis: "Wis", cha: "Cha" };
/** Ce qui n'a jamais été choisi à la création (un personnage sauvé avant d'être fini) se dit, sans fermer Save : ce n'est pas un
 *  changement d'ici. Dès qu'on y touche, ou qu'on change ce dont il dépend, il compte comme les autres. */
const pasDIci = (r, c) => (r.todo && cree?.dus?.has(c.path) ? { ...r, todo: "", sub: [r.sub, "Left open at creation"].filter(Boolean).join(" · ") } : r);
const ligneDeCreation = (c) => pasDIci( (c.genre === "hausses"
  ? { id: `sp|${c.path}`, val: c.caracs.filter((x) => x.valeur).sort((a, b) => b.valeur - a.valeur).map((x) => `${ABR[x.id] || x.nom} +${x.valeur}`).join(", ") || c.titre, sub: `${c.titre}: ${c.pris} of ${c.attendu} placed`, todo: c.etat === "locked" ? "Too many points placed" : c.reste > 0 ? `${c.reste} to place` : "", cree: c }
  : c.genre === "bourse"
  ? { id: `sp|${c.path}`, val: c.competences.filter((x) => x.rang).map((x) => `${x.nom} ${motRang(x.rang)}`).join(", ") || c.titre, sub: `${c.titre}: ${c.pris} of ${c.attendu} placed`, todo: c.etat === "locked" ? "Too many points placed" : c.reste > 0 ? `${c.reste} to place` : "", cree: c }
  : { id: `sp|${c.path}`, val: c.pris.map(nomCree).join(", ") || c.titre, sub: c.pris.length ? c.titre : "", todo: c.etat === "answered" ? "" : c.mot || "To choose", cree: c }), c);
/* la création ne se change ici que si la page du builder est en ligne (`pontLa`, su d'une demande d'en-tête à l'ouverture) */
/* Eric, 29/12 au soir : « les races accessibles ici ». Un personnage recopié n'a pas de création, mais son espèce se choisit ici aussi,
   avec un personnage d'emprunt que le builder dérive (espece.js) ; au SRD, une fiche recopiée garde la sienne. */
const creable = () => Boolean(P.creation && pontLa && (!P.copie || M.fiche().rules !== "srd"));
/** Faut-il lire la création ? Dès qu'on la regarde : la page Species, une ligne d'origine, la section Feats & Inheritance développée. */
const regardeLaCreation = () => /^(species$|background$|sp\|)/.test(String(ui.id)) || Boolean(!P.copie && (ui.id === "abilities" || ui.secs?.has("Feats & Inheritance")));
/* Eric, 31/12 : « Pouvoir changer la classe du lvl 1 serait bien aussi » ; « Serait bien de pouvoir retirer les dés si besoin : interface
   builder parfaite pour le refaire ». Le builder dit en plus la première classe, ses choix de niveau 1 et les six caractéristiques de
   la création (fhpc, lot 425) ; un builder plus ancien ne les dit pas, et ces lignes n'apparaissent pas. */
/* et, depuis le lot 438, les points libres du niveau 1 (fhpc) : ils ne se changeaient nulle part ici */
const EN_PLUS = { avec: ["classe", "caracs", "points"] }, demandeCree = (doc, gestes) => (P.neuf ? demandeNeuf(P.creation, doc, gestes) : P.creation.demande(doc, gestes, EN_PLUS)), lignesCree = (vue) => [...(vue?.lignes || []), ...(vue?.classe?.lignes || [])];
const classeDeDepart = () => String(M.depart()?.cls || "").split(", ")[0].replace(/ \d+$/, "");
/* ce que le pont dit du personnage d'emprunt, réduit à ce qui compte pour une fiche recopiée : la liste des espèces toujours, celle
   qui est prise et ses questions seulement quand il en a pris une ici */
/* Une espèce d'un livre ouvert n'a que son nom tant que sa ligne n'est pas lue. Il y en a peu : on les lit à l'ouverture, pour
   citer leur livre d'origine en trois lettres et dire leurs traits comme pour les autres (Eric, 28/12 : « tj 3 lettres »). */
const lues = new Map(), clefLue = (e) => `${e.livre}|${e.id}`;
const avecLesLues = (vue) => ({ ...vue, especes: vue.especes.map((e) => { const d = e.livre && !e.origine && lues.get(clefLue(e));
  return d ? { ...e, ...(typeof d.origin?.code === "string" ? { origine: d.origin } : {}), sous: e.sous || (Array.isArray(d.traits) ? d.traits.map((t) => t?.name).filter(Boolean).join(", ") : ""), ...(e.x ? {} : { x: P.creation?.texteDe?.(d) || undefined }) } : e; }) });
async function lisLesEspeces(vue) {
  if (P.creation?.ligne) await Promise.all(vue.especes.filter((e) => e.livre && !e.origine && !lues.has(clefLue(e))).map(async (e) => { lues.set(clefLue(e), await P.creation.ligne(e).catch(() => null)); }));
  return avecLesLues(vue);
}
const vueDeCopie = (vue, prise) => ({ ...vue, espece: prise ? vue.espece : null, lignes: prise ? questions(vue.lignes) : [], fonds: [], fond: null, ailleurs: [] });
const memeNom = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
/** La vitesse et la part de Destiny de l'espèce que la fiche recopiée portait, quand la liste la connaît : le builder les dit, au personnage d'emprunt. */
let mesurees = new Map();
async function mesuresDe(vue, nom) {
  const e = vue.especes.find((x) => memeNom(nomCree(x), nom)); if (!e) return null;
  return mesuresDeLEspece(e);
}
async function mesuresDeLEspece(e) {
  if (!P.creation) return null;
  if (!mesurees.has(e.id)) { const r = await P.creation.demande(emprunt(), [{ quoi: "espece", id: e.id }], { tous: true }); mesurees.set(e.id, r.doc ? mesures(r.doc, r.vue?.lignes) : null); }
  return mesurees.get(e.id);
}
async function lisLaCreation() {
  if (!creable() || cree) return;
  const moi = M; cree = { attend: true };
  try {
    if (P.copie) { const prise = M.especePrise(), r = await P.creation.demande(emprunt(prise?.choix), [], { tous: true }); if (M !== moi) return; if (r.vue) r.vue = await lisLesEspeces(r.vue); if (M !== moi) return; cree = r.vue ? { vue: vueDeCopie(r.vue, prise), dus: new Set() } : { refus: r.refus || r.mot || "The builder did not answer." }; return void rendre(); }
    const r = await demandeCree(M.doc(), []); if (M !== moi) return; if (r.vue) r.vue = await lisLesEspeces(r.vue); if (M !== moi) return;
    cree = r.vue ? { vue: r.vue, dus: new Set([...lignesCree(r.vue).filter((l) => l.etat !== "answered").map((l) => l.path), ...(r.vue.fonds.length && !r.vue.fond ? ["background"] : []), ...(r.vue.points?.reste > 0 ? ["points"] : [])]) } : { refus: r.refus || r.mot || "The builder did not answer." };
  } catch (e) { if (M !== moi) return; cree = e.absent ? { absent: true } : { refus: e.message }; }
  /* la ligne d'attente de la première classe a été touchée : sa page s'ouvre dès que le builder a répondu.
     Un vrai toucher passe par `aller`, qui écrit l'adresse : son `hashchange` arrive après coup et repose `sp|class` dans `ui.id`,
     gardé tant qu'on attend. Ce nom-là n'est donc pas une autre page ouverte entre-temps : c'est la ligne d'attente elle-même.
     (Sans quoi rien ne s'ouvrait : la section se dépliait, et il fallait toucher la ligne une seconde fois. Eric, 31/12.) */
  if (ui.apres) { const vers = ui.apres; ui.apres = null; if (!ui.id || ui.id === "sp|class" || ui.id === "sp|points") return void aller(vers === "libres" ? (cree.vue?.points ? vers : null) : cree.vue?.classe ? vers : "classes"); }
  rendre();
}
/** Un geste sur la création : le builder l'applique et recalcule, la fiche de départ se redessine, les niveaux se rejouent dessus. */
async function creer(gestes) {
  if (occupe || !P.creation) return; occupe = true; rendre(); let suite = null;
  try {
    if (P.copie) { suite = await creerSurCopie(gestes); return; }
    const r = await demandeCree(M.doc(), gestes);
    if (r.mot) dire(r.mot);
    if (r.refus) { cree = { refus: r.refus }; return; }
    if (!r.doc || !r.vue) return;
    const pose = P.neuf ? await complete(P.creation, r.doc, r.vue.inacheve || []) : r.doc, base = pose && await P.dessine(pose); if (!base) return void dire("The builder’s answer could not be drawn as a sheet: nothing was changed.");
    /* ce qu'on vient de toucher, ou ce qui vivait sous une racine qu'on change, n'est plus « dû depuis la création » */
    const dus = new Set([...(cree?.dus || [])].filter((d) => !gestes.some((g) => (g.quoi === "espece" ? /^species/.test(d) : g.quoi === "fond" ? /^background/.test(d) : g.quoi === "classe" ? /^(class|points$)/.test(d) : g.quoi === "point" ? d === "points" : g.path === d || String(g.path).startsWith(`${d}.`)))));
    M.change(r.doc, base); cree = { vue: avecLesLues(r.vue), dus }; await tiens();
    /* ce que la nouvelle espèce demande s'ouvre à la suite, une question après l'autre : sur un téléphone, la liste est derrière la page */
    const ici = lignesCree(cree.vue).find((l) => `sp|${l.path}` === ui.id), racine = ui.id === "species" || ui.id === "background" ? ui.id : ui.id === "class1" ? "class" : ici?.racine || (/^sp\|(\w+)/.exec(String(ui.id)) || [])[1];
    const reste = lignesCree(cree.vue).find((l) => l.racine === racine && l.etat !== "answered" && !dus.has(l.path) && !(P.neuf && ui.id === "class1" && familleCree(l.path) === "spell"));   // les sorts d'un personnage neuf sont dans leur étape : on ne quitte pas celle des classes
    if (reste && (ui.id === racine || ui.id === "class1" || (ici ? ici.etat === "answered" : String(ui.id).startsWith("sp|")))) suite = `sp|${reste.path}`;
  } catch (e) { dire(e.message); } finally { occupe = false; if (suite) aller(suite); else rendre(); }
}
/** Le même geste pour un personnage recopié : le builder le fait au personnage d'emprunt, et ce que l'espèce donne se pose sur la fiche
    de départ à la place de l'espèce recopiée (espece.js, monte.js). `{ quoi: "copie" }` : revenir à celle-là. @returns la page à ouvrir ensuite */
async function creerSurCopie(gestes) {
  const prise = M.especePrise(), base = M.depart(), change = gestes.some((g) => g.quoi === "espece");
  if (gestes.some((g) => g.quoi === "copie")) { M.espece(null); if (cree?.vue) cree = { vue: { ...cree.vue, espece: null, lignes: [] }, dus: new Set() }; await tiens(); return null; }
  const r = await P.creation.demande(emprunt(change ? null : prise?.choix), gestes, { tous: true });
  if (r.mot) dire(r.mot);
  if (r.refus) return void dire(r.refus);
  if (!r.doc || !r.vue?.espece) return null;
  const e = r.vue.especes.find((x) => x.id === r.vue.espece.id) || {}, ligne = e.livre && P.creation.ligne ? await P.creation.ligne({ id: e.id, livre: e.livre }) : null;
  const g = ceQueDonne(r.doc, { ligne, avant: await mesuresDe(r.vue, base.esp), own: Boolean(e.livre) });
  if (!g) return void dire("The builder’s answer could not be read as a species: nothing was changed.");
  M.espece({ nom: nomCree(r.vue.espece), id: r.vue.espece.id, choix: choixDEspece(r.doc), g }); cree = { vue: vueDeCopie(avecLesLues(r.vue), true), dus: new Set() }; await tiens();
  /* ce que la nouvelle espèce demande s'ouvre à la suite, une question après l'autre */
  const ici = cree.vue.lignes.find((l) => `sp|${l.path}` === ui.id), reste = cree.vue.lignes.find((l) => l.etat !== "answered");
  return reste && (ui.id === "species" || !ici || ici.etat === "answered") ? `sp|${reste.path}` : null;
}
/** Une option d'un livre ouvert, pas encore prise : le builder n'en a que le nom, sa ligne se lit au serveur quand on la demande. */
const ligneCree = (o) => (o.livre && P.creation?.ligne ? () => lues.get(clefLue(o)) || P.creation.ligne(o) : () => null);
const familleCree = (chemin) => (/^class\./.test(chemin) ? (/\.(cantrips|prepared)\[/.test(chemin) ? "spell" : /\.invocations\[/.test(chemin) ? "invocation" : /\.skills\[/.test(chemin) ? "skill" : "") : /originFeat|\.feat\b/i.test(chemin) ? "feat" : /lineage|ancestry|legacy/i.test(chemin) ? "trait" : /skill/i.test(chemin) ? "skill" : "");
const lisCree = (o) => (o.livre && !texteCree(o) && P.creation?.texte ? () => P.creation.texte(o) : null);
/** Le texte d'une option de création : celui que le builder donne en entier, sinon ce qu'il en dit en court. */
const texteCree = (o) => o.x || [o.texte, o.texte && o.sous ? `Traits: ${o.sous}.` : ""].filter(Boolean).join("\n\n") || ((o.sous || "").length > 90 ? o.sous : "");
function pageEspece(L) {
  const auBuilder = (mot) => P.versLeBuilder && el("p", { cls: "vg-act" }, bouton("btn", "builder", () => quitter(P.versLeBuilder), {}, mot));
  if (P.copie) return pageEspeceDeCopie(L);
  if (!cree?.vue) return { titre: "Species", dit: L.v.espece, intro: cree?.attend ? "Reading the builder’s rules…" : cree?.refus || "The species was chosen at creation. From this page it changes in the builder.", corps: [!cree?.attend && auBuilder("Change it in the builder")] };
  /* une espèce d'un livre ouvert par le MJ : sa ligne se lit au serveur quand on la prend (creation-pont.js) */
  const v = cree.vue, une = (e) => { const on = e.id === v.espece?.id;
    return choix({ k: `esp|${e.id}`, nom: e.nom, src: srcCree(e) || "SRD", sous: e.sous || (e.livre ? "From a book your DM opened" : ""), x: texteCree(e), lis: lisCree(e), fam: "species", ligne: ligneCree(e), faits: () => mesuresDeLEspece(e), plus: { o: e }, pris: on, on: () => (on ? dire("It is the species you have: select another to change it.") : creer([{ quoi: "espece", id: e.id }])) }); };
  return { titre: "Species", dit: manque("espece") ? "" : L.v.espece, intro: manque("espece") ? "Choose one. What it offers is asked next, in red on the left." : "Changing species gives back what came with the old one and asks for what the new one offers: those lines turn red on the left. The levels gained since are replayed on it. Nothing is written before Save.",
    corps: [groupe("", "", v.especes.map(une))], compte: [v.espece || !P.neuf ? [`Chosen: ${v.espece?.nom || L.v.espece}`] : ["1 to choose", true]] };
}
/* Eric, 29/12 au soir, une flèche vers cette page sur la capture de son druide : « PROBLÈME POURQUOI TU DOIS ALLER FOUILLER DANS LE
   BUILDER ? » La fiche recopiée choisit son espèce ici, dans la même liste qu'un personnage né au builder. Celle qu'elle portait reste
   en tête : y revenir rend la fiche telle qu'elle a été recopiée. */
function pageEspeceDeCopie(L) {
  const base = M.depart(), prise = M.especePrise(), retour = () => creer([{ quoi: "copie" }]);
  const siens = (base.traits.find(([t]) => memeNom(t, base.esp))?.[1] || []).map(([n, , o]) => { const x = base.textes?.traits?.[o?.x || n]?.x ?? TRAITS[o?.x || n]?.x; return x ? `${n}. ${x}` : n; });
  const copiee = (plus = {}) => choix({ k: "esp|copie", nom: base.esp, sous: `As copied on this sheet at level ${L.v.base}`, x: siens.join("\n\n"), fam: "species", ligne: () => null, plus: { copie: true }, pris: !prise, on: () => (prise ? retour() : dire("It is the species you have: select another to change it.")), ...plus });
  if (!cree?.vue) return { titre: "Species", dit: L.v.espece, intro: cree?.attend ? "Reading the builder’s rules…" : cree?.refus || (base.rules === "srd" ? "This sheet was copied: its species stays the one it was copied with." : "The list of species is read from the builder’s rules, which this page cannot reach just now."), corps: [!cree?.attend && prise && groupe("", "", [copiee()])] };
  const v = cree.vue, connue = v.especes.some((e) => memeNom(nomCree(e), base.esp));
  const une = (e) => { const laSienne = memeNom(nomCree(e), base.esp), on = prise ? e.id === prise.id : laSienne;
    return choix({ k: `esp|${e.id}`, nom: e.nom, src: srcCree(e) || "SRD", sous: [laSienne && !prise && "As copied on this sheet", e.sous || (e.livre ? "From a book your DM opened" : "")].filter(Boolean).join(" · "), x: texteCree(e), lis: lisCree(e), fam: "species", ligne: ligneCree(e), faits: () => mesuresDeLEspece(e), plus: { o: e }, pris: on,
      on: () => (on ? dire("It is the species you have: select another to change it.") : laSienne ? retour() : creer([{ quoi: "espece", id: e.id }])) }); };
  return { titre: "Species", dit: L.v.espece, intro: `This sheet was copied at level ${L.v.base}. Another species brings its name, its traits and their uses, its speed, its resistances and its spells, in place of the copied ones. Skills, languages, feats and ability scores stay as they are: they change in their own sections. Nothing is written before Save.`,
    corps: [groupe("", "", [!connue && copiee(), ...v.especes.map(une)])], compte: [[`Chosen: ${L.v.espece}`]] };
}
/** L'arrière-plan, là où il se choisit (au SRD) : à Fate's Hand l'Inheritance est donnée, et cette page n'existe pas. */
function pageFond() {
  const v = cree.vue, une = (e) => { const on = e.id === v.fond?.id;
    return choix({ k: `fond|${e.id}`, nom: e.nom, src: srcCree(e) || "SRD", sous: e.sous || (e.livre ? "From a book your DM opened" : ""), x: texteCree(e), lis: lisCree(e), fam: "background", ligne: ligneCree(e), plus: { o: e }, pris: on, on: () => (on ? dire("It is the background you have: select another to change it.") : creer([{ quoi: "fond", id: e.id }])) }); };
  return { titre: "Background", dit: v.fond?.nom || "", intro: "Changing background gives back its ability boosts and languages and asks for them again: those lines turn red on the left. Nothing is written before Save.",
    corps: [groupe("", "", v.fonds.map(une))], compte: v.fond ? [[`Chosen: ${v.fond.nom}`]] : [["1 to choose", true]] };
}
/** @param {() => Promise<void>} change le geste qui change une classe */
async function sansSesSorts(change) {
  /* ce que l'ancienne classe tenait préparé (sa liste du jour, ses sorts sus) et que plus aucune classe n'offre s'en va avec elle : sinon
     « 8 of 6 prepared » fermerait Save sans rien montrer à décocher. Ce qui venait d'ailleurs (un don, l'espèce, un objet) reste. */
  const duJour = (mg) => new Set(mg ? [...(mg.jour?.bassin || []).map((o) => o.nom), ...mg.classes.flatMap((m) => m.sorts.map((x) => x.nom))] : []), tenus = duJour(M.magie());
  await change(); const restent = duJour(M.magie()); prets = prets.filter((x) => !tenus.has(x) || restent.has(x));
}
async function changeLaClasse(e) {
  const avant = cree?.vue?.classe?.prise; await sansSesSorts(() => creer([{ quoi: "classe", id: e.id }])); const apres = cree?.vue?.classe?.prise;
  if (!P.neuf && apres && apres.id !== avant?.id) { M.retouche({ k: "class", was: avant ? nomCree(avant) : "", now: nomCree(apres) }); rendre(); }
}
function pageClasse1() {
  const v = cree.vue.classe, une = (e) => { const on = e.id === v.prise?.id;
    return choix({ k: `cl1|${e.id}`, nom: nomCree(e), src: srcCree(e) || "SRD", sous: e.sous || "", x: texteCree(e), lis: lisCree(e), fam: "class", ligne: ligneCree(e), plus: { o: e }, pris: on, on: () => (on ? dire("It is the class you have: select another to change it.") : changeLaClasse(e)) }); };
  return { titre: "First class", dit: v.prise ? nomCree(v.prise) : "", intro: !v.prise ? "Choose one. What it offers at level 1 is asked next, in red on the left." : `${v.prise ? `Choose the class that takes the place of ${nomCree(v.prise)}.` : "Choose the first class."} Its level 1 choices are given back and the new ones asked for, in red on the left. The levels gained in the old class follow into the new one, and what they no longer offer is asked again. Nothing is written before Save.`,
    corps: [groupe("", "", v.classes.map(une))], compte: v.prise ? [[`Chosen: ${nomCree(v.prise)}`]] : [["1 to choose", true]] };
}
/* ── ce que le niveau 1 donne sans dire à quoi : les points libres, et l'équipement de départ ── */
const ditRacine = (x) => ({ class: "Class", background: "Origin", "class-tool": "Tool" }[x.racine] || "");
function pageLibres(q) {
  const range0 = [RANG_CREE[0], ...RANG_CREE.slice(1)], lunes = q.lignes.filter((o) => o.genre !== "training"), entr = q.lignes.filter((o) => o.genre === "training");
  const rend = (o) => o.mot && o.ecrit && bouton("vg-se", `lbx|${o.id}`, () => creer([{ quoi: "point", id: o.id, rang: null }]), {}, "Give back");
  const rang = (o) => { const ici = Math.max(0, range0.indexOf(o.rang || "")), bas = Math.max(0, range0.indexOf(o.droit || ""));
    return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, nomCree(o)), el("small", { cls: o.mot && o.ecrit ? "pa non" : null }, [o.mot && o.ecrit ? o.mot : "", bas ? `${MOTS[RANG[bas]]} already: from the species, the class or the origin` : ""].filter(Boolean).join(" · "))), rend(o),
      el("span", { cls: "vg-t", role: "group", "aria-label": `${nomCree(o)}: ${MOTS[RANG[ici]]}` }, ICO.map((nom, t) => { const r = o.rangs.find((x) => x.id === RANG_CREE[t]), non = t === ici ? "" : t < bas ? `${nomCree(o)} is ${MOTS[RANG[bas]]} without these points: change what gives it first.` : t > ici && !r?.ouvert ? r?.mot || `${MOTS[RANG[t]]} is not open here.` : "";
        return bouton("vg-tb ic", `lb|${o.id}|${t}`, () => (t === ici ? null : non ? dire(non) : creer([{ quoi: "point", id: o.id, rang: t <= bas ? null : RANG_CREE[t] }])), { "aria-pressed": String(t === ici && t > 0), "aria-current": t === ici ? "true" : null, "aria-disabled": non ? "true" : null, "aria-label": MOTS[RANG[t]], title: MOTS[RANG[t]] }, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" })); })))); };
  const appris = (o) => { const r = o.rangs[0], on = Boolean(o.ecrit); if (!on && o.droit) return null;
    return choix({ k: `lb|${o.id}`, nom: nomCree(o), sous: "Training", non: on ? o.mot || "" : r?.ouvert ? "" : r?.mot || "Not open here", pris: on, ferme: !on && !r?.ouvert, hors: true, mots: ["Select", "Selected"], on: () => creer([{ quoi: "point", id: o.id, rang: on ? null : "trained" }]) }); };
  /* au niveau 1 aucun entraînement ne s'achète encore : on le dit une fois plutôt que sur chaque ligne */
  const ouverts = entr.filter((o) => o.ecrit || o.rangs[0]?.ouvert), range = rangees(parCategorie(lunes, nomCree), rang);
  return { titre: "Free points", cats: range.cats, dit: "Level 1", compte: [[q.reste < 0 ? `${-q.reste} too many` : `${q.reste} free`, q.reste !== 0 && !cree.dus.has("points")]], intro: "Novice costs 1 point, Adept 2, Expert 4. They go to any skill or tool, on top of what the species, the class and the origin give.",
    corps: [el("p", { cls: "vg-leg" }, ICO.map((nom, t) => el("span", {}, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" }), MOTS[RANG[t]]))), ...range.groupes, ouverts.length > 0 && groupe("Trainings", "", ouverts.map(appris)), entr.length > 0 && !ouverts.length && note("Trainings cost free points too, from level 4.")] };
}
function pageDepart(x) {
  const pris = x.options.find((o) => o.id === x.pris);
  return { titre: x.titre, dit: x.source || "", intro: "Choose one. It is in the pack when the sheet opens, and the gold in the purse. You can change your mind until the character is finished.",
    corps: [groupe("", "", x.options.map((o) => { const on = o === pris; return choix({ k: `dep|${o.id}`, nom: o.nom, sous: o.x || o.sous || "", entier: true, hors: true, pris: on, on: () => (on ? dire("It is the one you have: select the other to change it.") : creer([{ quoi: "depart", racine: x.racine, id: o.id }])) }); }))],
    compte: [pris ? [`Chosen: ${pris.nom}`] : ["1 to choose", true]] };
}
/* Eric, 31/12, sur la lignée du Dragonborn : « Refaire une fiche de species juste pour un trait d'une species illogique ! Juste affiche
   dans la case c'est suffisamment court non ? » Le trait d'une espèce (une lignée, sa caractéristique) n'a ni View ni carte : ce que le
   builder en dit se lit en entier dans sa ligne. Celui d'un livre, dont le texte se lit au serveur, garde sa carte. */
function pageCreation(c, L) {
  const dit = c.racine === "background" ? cree.vue.fond?.nom || "Inheritance" : c.racine === "class" ? (cree.vue.classe?.prise ? `${nomCree(cree.vue.classe.prise)}, level 1` : "First class") : L.v.espece;
  if (c.genre === "hausses") {
    const une = (o) => { const v = o.valeur, chemin = `${c.path}.${o.id}`;
      return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, o.nom)),
        pas(`ha|${o.id}`, v ? `+${v}` : "0", v > 0 ? () => creer([v === 1 ? { quoi: "ote", path: chemin } : { quoi: "pose", path: chemin, id: v - 1 }]) : null, o.ouverts.includes(v + 1) ? () => creer([{ quoi: "pose", path: chemin, id: v + 1 }]) : null, o.nom))); };
    return { titre: c.titre, dit, intro: `${c.pris} of ${c.attendu} points placed.${c.etat === "locked" ? " That is more than these points allow: take some back." : ""}`, corps: [groupe("", "", c.caracs.map(une))] };
  }
  if (c.genre === "bourse") {
    const rang = (o) => { const ici = RANG_CREE.indexOf(o.rang || "");
      return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, o.nom), el("small", {}, o.rang ? motRang(o.rang) : "")),
        el("span", { cls: "vg-t", role: "group", "aria-label": `${o.nom}: ${MOTS[RANG[ici]]}` }, ICO.map((nom, t) => { const non = t > 0 && !o.rangs[t - 1]?.ouvert ? `${MOTS[RANG[t]]} does not fit in these points.` : "";
          return bouton("vg-tb ic", `cr|${o.id}|${t}`, () => (t === ici ? null : non ? dire(non) : creer([t ? { quoi: "pose", path: `${c.path}.${o.id}`, id: RANG_CREE[t] } : { quoi: "ote", path: `${c.path}.${o.id}` }])), { "aria-pressed": String(t === ici && t > 0), "aria-current": t === ici ? "true" : null, "aria-disabled": non && t !== ici ? "true" : null, "aria-label": MOTS[RANG[t]], title: MOTS[RANG[t]] }, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" })); }))));
    };
    const range = rangees(parCategorie(c.competences), rang);
    return { titre: c.titre, cats: range.cats, dit, intro: `${c.pris} of ${c.attendu} placed. These points come with the ${c.racine === "class" ? "class" : "species"} and go to the skills below only.`,
      corps: [el("p", { cls: "vg-leg" }, ICO.map((nom, t) => el("span", {}, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" }), MOTS[RANG[t]]))), ...range.groupes] };
  }
  const tenu = new Set(c.pris.map((o) => o.id)), perdu = c.pris.filter((o) => !c.options.some((x) => x.id === o.id));
  return { titre: c.titre, dit, intro: c.mot || (c.etat === "answered" ? "" : "One to choose."),
    corps: [perdu.length > 0 && groupe("", "", perdu.map((o) => choix({ k: `cr|${o.id}`, nom: nomCree(o), note: "No longer offered", pris: true, mots: ["Remove", "Remove"], hors: true, on: () => creer([{ quoi: "ote", path: c.path }]) }))),
      ...listeRangee(c.options, (o) => { const fam = familleCree(c.path), court = fam === "trait" && !lisCree(o);
          return choix({ k: `cr|${o.id}`, nom: nomCree(o), src: srcCree(o), sous: court ? (o.x || o.sous || "").replace(/\s*\n+\s*/g, " ") : o.sous || "", x: texteCree(o), lis: lisCree(o), fam: court ? "" : fam, entier: court, ligne: ligneCree(o), plus: { o, chemin: c.path }, pris: tenu.has(o.id), on: () => (tenu.has(o.id) ? dire("It is the one you have: select another to change it.") : creer([{ quoi: "pose", path: c.path, id: o.id }])) }); }, nomCree)],
    compte: [c.pris.length ? [`Chosen: ${c.pris.map(nomCree).join(", ")}`] : ["1 to choose", !cree.dus?.has(c.path)]] };
}
/* Eric, 31/12 : « Pas toujours clair dans les menus de droite de savoir ce qu'on doit encore choisir, un compteur flottant serait bien. »
   Le 1/1/2027, une flèche vers la phrase d'aide : « Guide avec compteurs si besoin, résumé de tout ce qu'il y a à faire ici ». Le
   compteur et la phrase ne font donc plus qu'un, sous la tête de la page, là où rien ne défile : ce qui reste sur CETTE page, les
   compteurs, ce qui reste dans l'étape (chaque mot y mène), la phrase, et le choix suivant — celui du même genre d'abord, pour faire
   tous les PV, puis tous les skills, puis tous les sorts. */
const cleDe = (x) => String(x).replace(/^(sp-.+)-(tours|sorts)$/, "$1");   // les places libres d'une classe s'ouvrent sur sa liste
function guide(L, id, g, { compte = [], mot = "", bref = "" } = {}) {
  const toutes = L.secs.flatMap((s) => s.rows.map((r) => ({ r, g: s }))), rouges = toutes.filter((x) => x.r.todo), la = rouges.filter((x) => id && cleDe(x.r.id) === cleDe(id)), etape = rouges.filter((x) => x.g === g && !la.includes(x)), ailleurs = rouges.length - la.length - etape.length;
  const moi = toutes.findIndex((x) => x.r.id === id), rang = (x) => { const i = toutes.indexOf(x); return (x.g === g ? 0 : 1000) + (i > moi ? i - moi : 500 + i); }, suite = rouges.filter((x) => x.r.id !== id).sort((a, b) => rang(a) - rang(b))[0];
  const nomDe = ({ r, g: s }) => [r.e?.titre || r.cree?.titre || s.titre, r.lab || (r.plus ? r.val : "")].filter(Boolean).join(", "), nom = g?.titre || "";
  /* un seul compteur, et il dit ce qui manque : c'est lui le titre */
  if (la.length && compte.length === 1 && compte[0][1]) { bref = compte[0][0]; compte = []; }
  /* ce qui reste dans l'étape, par genre : « Skill points: Lvl 2 (2 to place), Lvl 4 (2 to place) » */
  const genres = [...etape.reduce((m, x) => { const t = x.r.e?.titre || x.r.cree?.titre || ""; return m.set(t, [...(m.get(t) || []), x]); }, new Map())];
  const tete = la.length ? bref || [...new Set(la.map((x) => x.r.todo))].join(" · ") : etape.length ? (id ? "Nothing left on this page" : `${pluriel(etape.length, "choice")} to make in ${nom}`) : rouges.length ? `Nothing left ${id ? "on this page" : `in ${nom}`}` : change() ? "Everything is chosen" : "Nothing left to choose here";
  const sous = ailleurs ? `${pluriel(ailleurs, "choice")} left elsewhere` : la.length && !etape.length ? "The last thing to choose" : change() && !rouges.length ? (P.neuf ? "Done, then Finish opens its sheet" : "Done, then Save keeps it") : "";
  return el("div", { cls: `vg-guide libre${rouges.length || change() ? " vg-fl" : ""}` },
    el("div", { cls: "vg-gh" }, el("span", { cls: `vg-fi${la.length || (!id && etape.length) ? " td" : ""}`, role: "status" }, el("b", {}, tete), sous && el("small", {}, sous)),
      compte.length > 0 && el("p", { cls: "vg-cp" }, compte.map(([m, rouge]) => el("span", { cls: `vg-pu${rouge ? " td" : ""}` }, m))),
      suite && el("a", { cls: "btn vg-fn", href: `#manage/${encodeURIComponent(suite.r.id)}`, "data-k": "next", "aria-label": `Next choice: ${nomDe(suite)}` }, el("small", {}, nomDe(suite)), el("span", {}, "Next ›"))),
    etape.length > 0 && el("p", { cls: "vg-gl" }, id ? `Also in ${nom}: ` : "To do: ", genres.map(([t, l], i) => [i ? " · " : "", t && t !== nom && t !== resteDit(l[0].r)[0] && `${t}, `, l.map((x, j) => [j ? ", " : "", el("a", { href: `#manage/${encodeURIComponent(x.r.id)}`, "data-k": `gd|${x.r.id}` }, resteDit(x.r)[0] || x.r.val || nom), /\d/.test(x.r.todo) && ` (${x.r.todo})`])])),
    mot && el("p", { cls: "vg-gm" }, mot));
}
/* Eric, 1/1/2027, sur sa capture de la liste globale : le cadre du haut à gauche barré ; « dans la liste globale, choix généraux ici »,
   sous le nom du perso ; « éléments spécifiques ici », dans la marge, sous le nom de chaque étape. À droite donc, tout ce qui reste à
   choisir, étape par étape ; sous chaque titre, ce qui reste à cette étape-là. */
const resteDit = (r) => { const m = /^(\d+) free (cantrip|spell) slots?$/.exec(r.val || ""); return m ? [pluriel(Number(m[1]), m[2]), ""] : r.cree ? [r.cree.titre, /\d/.test(r.todo) ? r.todo : "to choose"] : [r.lab || "", /\d/.test(r.todo) || !r.lab ? r.todo : r.e?.genre === "pv" ? "" : "to choose"]; };
function restes(g) {
  const l = g.rows.filter((r) => r.todo).map(resteDit); if (!l.length) return null;
  const combien = l.reduce((m, x) => m.set(x.join("|"), (m.get(x.join("|")) || 0) + 1), new Map());   // trois Cantrip à choisir : une ligne, pas trois
  const dits = l.every(([, x]) => !x) ? [l.map(([x]) => x).join(", ")] : [...new Map(l.map((x) => [x.join("|"), x]))].map(([c, [a, b]]) => [combien.get(c) > 1 ? `${combien.get(c)} × ${a || b}` : a, a || combien.get(c) < 2 ? b : ""].filter(Boolean).join(": "));
  return el("small", { cls: "vg-af" }, dits.slice(0, 4).map((x) => el("span", {}, x)), dits.length > 4 && el("span", {}, `and ${dits.length - 4} more`));
}
function general(L) {
  const par = L.secs.map((g) => ({ g, l: g.rows.filter((r) => r.todo) })).filter((x) => x.l.length), n = par.reduce((t, x) => t + x.l.length, 0), suite = par[0]?.l[0], ch = change();
  return el("div", { cls: "vg-guide vg-general" },
    el("div", { cls: "vg-gh" }, el("span", { cls: `vg-fi${n ? " td" : ""}`, role: "status" }, el("b", {}, n ? `${pluriel(n, "choice")} left to make` : ch ? "Everything is chosen" : "Nothing left to choose"), el("small", {}, n ? (P.neuf ? "Save it whenever you like, finish it later" : "Save opens once they are made") : P.neuf ? "Finish opens its sheet" : ch ? "Save keeps your changes" : "Everything is saved")),
      suite && el("a", { cls: "btn vg-fn", href: `#manage/${encodeURIComponent(suite.id)}`, "data-k": "next" }, el("small", {}, par[0].g.titre), el("span", {}, "Start ›"))),
    n > 0 && el("ul", { cls: "vg-gt" }, par.map(({ g, l }) => el("li", {}, el("b", {}, g.titre), el("span", {}, l.map((r, i) => { const [a, x] = resteDit(r), t = x === "to choose" ? r.e?.titre || "" : "", b = t || (r.cree && x === "to choose") ? "" : x; return [i ? ", " : "", el("a", { href: `#manage/${encodeURIComponent(r.id)}`, "data-k": `gd|${r.id}` }, t ? `${t}, ${a}` : a || b), a && b && ` (${b})`]; }))))),
    el("p", { cls: "vg-gm" }, "Touch a line to open that step alone. Done or Cancel brings the whole list back."));
}
function page(L, id) {
  if (ui.trDe !== id) { ui.tr = TR0(); ui.trDe = id; }
  ui.choix = new Map(); ui.faits = new Map(L.mg ? [...L.mg.classes.flatMap((x) => x.offre), ...(L.mg.jour?.bassin || [])].map((o) => [o.nom, o]) : []);
  const p = pageDe(L, id); if (id.startsWith("sp-")) return p;   // la liste d'une classe a son outil à elle
  const long = !p.cats && ui.choix.size > SEUIL, tete = [p.cats ? filDesCategories(p.cats) : long && outilDeChoix(p.genre)].filter(Boolean);
  if (tete.length) p.tete = tete;
  if (long) p.corps = [...p.corps, el("p", { cls: "vg-note vg-rien", hidden: true }, "Nothing matches. ", bouton("vg-lien", "cq|x", () => { ui.tr = TR0(); rendre(); }, {}, "Clear the search and filters"))];
  return p;
}
function pageDe(L, id) {
  const r = L.par[id];
  if (id === "identity") return pageIdentite();
  if (id === "species") return pageEspece(L);
  if (id === "background" && cree?.vue) return pageFond();
  if (id === "class1" && cree?.vue?.classe) return pageClasse1();
  if (r?.cree) return pageCreation(r.cree, L);
  if (r?.libres) return pageLibres(r.libres);
  if (r?.kit) return pageDepart(r.kit);
  if (id === "classes") return pageClasses(L);
  if (id.startsWith("cls-")) return pageRemplace(L, id.slice(4));
  if (id === "abilities") return pageCaracs(L);
  if (id === "destiny") return pageDestin(L);
  if (id === "add-feat") return pageHors(r, L, "don");
  if (id.startsWith("sp-")) return pageSorts(L, id);
  if (r.ev) return pageEvenement(r);
  if (r.don) return pageDon(r);
  if (r.retire) return pageRetire(r);
  if (r.gris) return { titre: `Level ${r.n.n}`, dit: r.n.classe, intro: "This level waits: the one before it has a choice left to make. Its own choices are kept and come back as soon as that one is complete.", corps: [] };
  if (r.sans) return { titre: "Skills", dit: "", intro: "Skill tiers came with the sheet. Skill points come with each level gained here, and are placed on that level's line.", corps: [] };
  if (r.e.genre === "points") return pagePoints(r);
  if (r.e.genre === "pv") return pagePv(r);
  return pageListe(r);
}

/* ── les sorts ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
   Eric, 29/12 : « Spell plus intéressant d'avoir les sorts connus classés par lvl. Outil de recherche idem à la fiche de perso. Des
   slots, cocher décocher des sorts, dans la liste des connus. Et avec un + je vais chercher un spell pour remplir le slot. Ceux-là
   sont dans le menu de droite. Effectivement préciser à quel lvl il a été pris (mais secondaire). » ; « Le descriptif du sort un
   bouton, un bouton select pour le choisir ou déchoisir. Toujours visible le nombre de slots de libres. Process différent pour le mago,
   le clerc ou le sorcier. Certains doivent constituer un spellbook, d'autres doivent choisir leur pool de sorts. » ; « spell known,
   spells prepared, spell list pour le sorcier barde etc… » ; « Regarde peut-être la logique beyond ».
   À gauche, par classe : ce qu'elle tient, rang par rang, une case par sort. La case d'un sort SU le fait partir : sa place attend
   un autre (rien n'est écrit tant qu'elle n'est pas remplie) ; celle d'un sort PRÉPARÉ le prépare ou non. À droite, la liste de la
   classe avec la recherche de la fiche : un bouton pour lire le sort, un bouton Select pour le prendre ou le rendre. */
let prets = [];   // ce qui est préparé pour le jour : l'état de jeu, écrit avec Save
const GENRE = { connus: "Spells known", jour: "Spells prepared", livre: "Spellbook" };
const TRI0 = () => ({ rang: null, texte: "", action: "", ecole: "", source: "", conc: false, rit: false, aire: false, touche: false, loin: false });
const ACTIONS = [["Action", (o) => /^Action/.test(o.temps)], ["Bonus Action", (o) => /^Bonus/.test(o.temps)], ["Reaction", (o) => /^Reaction/.test(o.temps)], ["Longer", (o) => !/^(Action|Bonus|Reaction)/.test(o.temps)]];
/* les mêmes bascules que la page Spells de la fiche : Touch et Range s'ajoutent, les autres se croisent */
const BASC = [["conc", "Con", "Concentration spells only", (o) => o.conc], ["rit", "Ritual", "Ritual spells only", (o) => o.rit], ["aire", "Area", "Spells with an area only", (o) => o.aire], ["touche", "Touch", "Touch spells", (o) => /^Touch/.test(o.portee), 1], ["loin", "Range", "Spells cast at a distance", (o) => !/^(Self|Touch)/.test(o.portee), 1]];
const repond = (o, mot) => o.nom.toLowerCase().includes(mot) || [o.ecole, o.temps, o.portee, o.src, o.conc && "concentration", o.rit && "ritual", o.aire && "area"].filter(Boolean).some((x) => x.toLowerCase().split(/[^a-z0-9]+/).some((y) => y.startsWith(mot)));
const convient = (o, t) => (t.rang === null || o.rang === t.rang) && (!t.action || ACTIONS.find(([k]) => k === t.action)[1](o)) && (!t.ecole || o.ecole === t.ecole) && (!t.source || o.src === t.source) && BASC.every(([k, , , f, fam]) => fam || !t[k] || f(o))
  && (!BASC.some(([k, , , , fam]) => fam && t[k]) || BASC.some(([k, , , f, fam]) => fam && t[k] && f(o))) && t.texte.toLowerCase().split(/\s+/).filter(Boolean).every((mot) => repond(o, mot));
const cleP = (classe, nom) => `${classe}|${nom}`, part = (m, s) => ui.part.has(cleP(m.classe, s.nom)), partis = (m, g) => [...ui.part.values()].filter((p) => p.classe === m.classe && p.genre === g);
const rangDit = (x) => (x === "x" ? "Also prepared" : x ? `Level ${x}` : "Cantrips");
/** Ce que la classe a de pris et de libre : ses tours, ses sorts (su ou dans le grimoire), ce qui se prépare. */
function compte(m, mg) {
  const libres = (g) => m.libres.filter((e) => e.id === g).reduce((t, e) => t + e.libres, 0) + partis(m, g).length, jour = m.genre !== "connus" && mg.jour;
  const c = { tours: m.tours.filter((s) => !s.fixe && !part(m, s)).length, lt: libres("tours"), sorts: m.genre === "jour" ? 0 : m.sorts.filter((s) => !s.fixe && !part(m, s)).length, ls: m.genre === "jour" ? 0 : libres("sorts"), prets: jour ? prets.length : 0, max: jour ? mg.jour.max : 0 };
  return { ...c, lj: Math.max(0, c.max - c.prets), libres: c.lt + c.ls + Math.max(0, c.max - c.prets) };
}
const ditCompte = (m, c) => [c.tours + c.lt > 0 && `${pluriel(c.tours, "cantrip")}${c.lt ? ` of ${c.tours + c.lt}` : ""}`, m.genre !== "jour" && `${c.sorts}${c.ls ? ` of ${c.sorts + c.ls}` : ""} ${m.genre === "livre" ? "in the spellbook" : c.sorts === 1 && !c.ls ? "spell" : "spells"}`, c.max > 0 && `${c.prets} of ${c.max} prepared`].filter(Boolean).join(" · ");
/** D'où vient un sort, en deux mots : le niveau où il a été pris, l'échange, la fiche. */
const douVient = (s) => s.fixe || (s.n !== undefined ? `Taken at level ${s.n}` : s.k !== undefined ? `Swapped in${s.pour ? ` for ${s.pour}` : ""}` : "From the sheet");
/** Les lignes de la section Spells ; rend son résumé d'une ligne. */
function lignesDeSorts(mg, h, l, alias) {
  /* une case décochée dont le sort n'est plus là n'attend plus rien */
  for (const [k, p] of ui.part) if (!mg.classes.some((m) => m.classe === p.classe && [...m.tours, ...m.sorts].some((s) => s.nom === p.nom && !s.fixe))) ui.part.delete(k);
  /* un niveau gagné ici : ce qu'il rend préparé d'office l'est, comme la fiche le fera en se rouvrant ; on peut le décocher */
  if (mg.jour && mg.lvl > ui.lvl0) for (const x of mg.jour.venus) if (!ui.venus.has(x)) { ui.venus.add(x); if (!prets.includes(x)) prets = [...prets, x]; }
  if (!mg.jour) { prets = ui.prets0.slice(); ui.venus.clear(); }
  for (const m of mg.classes) {
    const c = compte(m, mg), id = `sp-${m.classe}`, attend = (g) => { const es = m.libres.filter((x) => x.id === g && x.libres), p = partis(m, g).map((x) => x.nom); return [es.map((e) => `${pluriel(e.libres, g === "tours" ? "cantrip" : "spell")} to choose for level ${e.n}`).join(", "), p.length ? `${p.join(", ")} ${p.length > 1 ? "leave" : "leaves"}: choose ${p.length > 1 ? "others" : "another"}, or check ${p.length > 1 ? "them" : "it"} again` : ""].filter(Boolean).join(". "); };
    for (const g of ["tours", "sorts"]) alias[`${id}-${g}`] = id;
    l({ id, m, val: `${m.classe} ${m.n}`, sub: `${GENRE[m.genre]} · ${ditCompte(m, c)}`, tete: true, todo: c.max && c.prets > c.max && m === mg.classes.find((x) => x.genre !== "connus") ? `${c.prets - c.max} too many prepared: uncheck ${c.prets - c.max === 1 ? "one" : "some"}` : "" });
    const rangee = (x, lignes) => { if (lignes.length) { l({ id: `rt|${m.classe}|${x}`, rt: true, m, val: rangDit(x), sub: String(lignes.length) }); lignes.forEach(l); } };
    /* qui prépare chaque jour ne « sait » pas de sorts : ceux que sa fiche tient quand même sont là d'office */
    const su = (s0) => { const s = m.genre === "jour" && s0.rang && !s0.fixe ? { ...s0, fixe: "Always on the sheet" } : s0; return suDe(s); }, suDe = (s) => ({ id: `so|${m.classe}|${s.nom}`, m, s, coche: !part(m, s), part: part(m, s), note: part(m, s) ? "Leaves: its slot waits for another" : douVient(s), on: () => quitte(m, s) });
    const pret = (o, s) => ({ id: `so|${m.classe}|${o.nom}`, m, s: s || { nom: o.nom, rang: o.rang }, coche: prets.includes(o.nom), note: prets.includes(o.nom) ? (s ? douVient(s) : "Prepared") : s ? `Not prepared · ${douVient(s).toLowerCase()}` : "Not prepared", on: () => prepare(o.nom, mg) });
    rangee(0, m.tours.map(su)); if (c.lt) l({ id: `${id}-tours`, m, val: pluriel(c.lt, "free cantrip slot"), sub: "Choose in the list", todo: attend("tours"), plus: true });
    /* ce qui se prépare : ce qui l'est, et ce qu'on vient de décocher (pour le recocher sans le chercher) ; le grimoire entier */
    const duJour = m.genre === "jour" ? mg.jour.bassin.filter((o) => o.classe === m.classe && (prets.includes(o.nom) || ui.vus.has(o.nom))) : [], rangs = [...new Set([...m.sorts, ...duJour].map((s) => s.rang))].sort((a, b) => a - b);
    for (const x of rangs) rangee(x, [...m.sorts.filter((s) => s.rang === x).map((s) => (m.genre === "livre" && s.livre && !s.fixe && mg.jour ? pret(s, s) : su(s))), ...duJour.filter((o) => o.rang === x).map((o) => pret(o))].sort((a, b) => a.s.nom.localeCompare(b.s.nom)));
    if (c.ls) l({ id: `${id}-sorts`, m, val: pluriel(c.ls, "free spell slot"), sub: "Choose in the list", todo: attend("sorts"), plus: true });
    else if (m.genre === "jour" && c.lj) l({ id: `${id}-sorts`, m, val: `${c.lj} more to prepare`, sub: "Choose in the list", plus: true });
    /* préparés sur la fiche, mais hors de ce qu'on sait lister ici (une liste de sous-classe, un livre refermé) : ils restent, et se décochent */
    if (m === mg.classes.find((x) => x.genre !== "connus")) { const hors = prets.filter((x) => !mg.jour?.bassin.some((o) => o.nom === x) && !mg.classes.some((k) => k.sorts.some((s) => s.nom === x))); rangee("x", hors.map((x) => ({ id: `so|${m.classe}|${x}`, m, s: { nom: x }, coche: true, note: "Prepared on the sheet", on: () => prepare(x, mg) }))); }
  }
  if (mg.autres.length) { l({ id: "rt||autres", rt: true, m: {}, val: "Other spells on the sheet", sub: String(mg.autres.length) }); for (const s of mg.autres) l({ id: `so||${s.nom}`, m: {}, s: { ...s, fixe: s.fixe || "Not in a class list here" }, coche: true, note: s.fixe || "Not in a class list here", on: () => dire(`${s.nom} is not a class choice here: it comes with a feat, the species, an item, or a book this campaign has not opened.`) }); }
  return mg.classes.map((m) => `${m.classe}: ${ditCompte(m, compte(m, mg))}`).join(" · ");
}
/** Préparer ou non : la liste du jour, écrite avec Save. */
/** Pourquoi un sort ne se prend plus quand la place manque : les mêmes mots sous Select dans la liste et sur la carte du sort. */
const pleinDit = (m, g, mg) => (g === "sorts" && m.genre === "jour" ? `${pluriel(mg.jour.max, "spell")} prepared at most: uncheck one first.`
  : g === "tours" ? "No free cantrip slot: uncheck a cantrip first." : m.genre === "livre" ? "No free place in the spellbook: unselect a spell first. Two more come with each Wizard level." : "No free slot: uncheck a spell first.");
function prepare(nom, mg = M.magie()) {
  if (prets.includes(nom)) { prets = prets.filter((x) => x !== nom); ui.vus.add(nom); }
  else if (prets.length >= mg.jour.max) return void dire(pleinDit({ genre: "jour" }, "sorts", mg));
  else prets = [...prets, nom];
  rendre();
}
/** Décocher un sort su : sa place attend un autre. Recocher : il reste. */
function quitte(m, s) {
  if (ui.part.delete(cleP(m.classe, s.nom))) return void rendre();
  if (s.fixe) return void dire(`${s.nom}: ${s.fixe.toLowerCase()}. It is not a choice.`);
  const g = s.rang ? "sorts" : "tours", ouvert = M.histoire().find((n) => n.etat === "ouvert");
  /* celui du niveau qu'on est en train de choisir se rend tout de suite : sa place est celle du niveau */
  if (ouvert && s.n === ouvert.n && s.id === g) { const e = ouvert.etapes.find((x) => x.id === g); return void geste({ quoi: "pose", id: g, noms: e.pris.filter((x) => x !== s.nom) }); }
  if (ouvert) return void dire(`Level ${ouvert.n} has a choice left: make it first.`);
  if (s.n !== undefined && s.id !== g) return void dire(`${s.nom} was chosen at level ${s.n}, on its own line: change it there.`);
  if (s.n === undefined && !s.change) return void dire(m.genre === "connus" ? `${s.nom} cannot be swapped: it came with something else than a ${m.classe} choice.` : `A ${m.classe} swaps only cantrips outside the levels: ${s.nom} stays.`);
  ui.part.set(cleP(m.classe, s.nom), { classe: m.classe, genre: g, nom: s.nom }); rendre();
}
/** Select dans la liste : prendre ou rendre. Un sort neuf va dans la place libre : celle du niveau en cours, sinon celle d'un sort décoché. */
async function prend(m, o, mg) {
  const g = o.rang ? "sorts" : "tours", su = [...m.tours, ...m.sorts].find((s) => s.nom === o.nom);
  if (g === "sorts" && m.genre === "jour") return su ? void dire(`${o.nom}: ${(su.fixe || "always there").toLowerCase()}.`) : prepare(o.nom, mg);
  if (su) return quitte(m, su);
  /* la place à remplir : la plus basse qui offre ce sort (plusieurs niveaux peuvent en attendre, Eric, 31/12) */
  const es = m.libres.filter((x) => x.id === g && x.libres > 0), e = es.find((x) => x.offre.includes(o.nom)) || es[0];
  if (e) return e.offre.includes(o.nom) ? geste({ quoi: "pose", id: g, noms: [...e.pris, o.nom] }, M.histoire().find((x) => x.n === e.n) || null) : void dire(`${o.nom} is not open at level ${e.n}.`);
  const p = partis(m, g)[0], s = p && [...m.tours, ...m.sorts].find((x) => x.nom === p.nom);
  if (!s) return void dire(pleinDit(m, g, mg));
  const fin = () => ui.part.delete(cleP(m.classe, s.nom));
  /* pris à un niveau, et le nouveau s'y choisissait aussi : il change dans ce niveau ; sinon c'est un échange hors des niveaux */
  if (s.n !== undefined && s.id === g) { const n = M.histoire().find((x) => x.n === s.n), et = n?.etapes?.find((x) => x.id === g); if (et?.options.some((x) => x.nom === o.nom && !x.non)) { fin(); return geste({ quoi: "pose", id: g, noms: et.pris.map((x) => (x === s.nom ? o.nom : x)) }, n); } }
  if (occupe) return; occupe = true; patiente_();
  try {
    const troque = (de, vers) => M.geste({ quoi: "troque", classe: m.classe, genre: g, part: de, vient: vers });
    /* il était lui-même venu par un échange : on défait celui-là, et l'ancien part pour le nouveau */
    if (s.k !== undefined && s.seul) { await M.geste({ quoi: "efface", k: s.k }); const mot = o.nom === s.pour ? "" : await troque(s.pour, o.nom); if (mot) { await troque(s.pour, s.nom); return void dire(mot); } return void fin(); }
    const mot = await troque(s.nom, o.nom); if (mot) return void dire(mot); fin();
  } finally { occupe = false; rendre(); }
}
/** Le bouton qui ouvre le texte d'un sort, sous sa ligne. */
/* ── View : la carte standard de l'option (carte.js et modeles.js, tenus par le fil des cartes ; Eric, 30/12 : « Toujours un bouton
   sélectionner, un bouton View »). On lit d'abord ce qui manque : le texte, puis la ligne du livre quand l'option en vient. ── */
const boutonVoir = (cle, nom, on) => bouton("vg-v", `v|${cle}`, on, { "aria-label": `View ${nom}`, "aria-haspopup": "dialog" }, "View");
/** La famille de carte d'une option de niveau : un sort a un rang ; sinon c'est la liste d'où elle vient qui le dit. */
const familleDe = (id, o) => { const q = String(id).split(":")[0];
  return o.rang !== undefined ? "spell" : q === "sous" ? "subclass" : q === "invoc" ? "invocation" : q === "meta" ? "metamagic" : ["apprend", "skilled", "expert"].includes(q) ? "skill" : ["langues", "instrument"].includes(q) ? "" : o.cat || ["hausse", "style", "option"].includes(q) ? "feat" : "feature"; };
async function voir({ cle, fam, nom, src = "", sous = "", x = "", lis = null, ligne = null, faits = null, sort = "", plus = null, select = null }) {
  /* Eric, 31/12 : « On attend trop avant de voir une carte ». Elle s'ouvre au toucher, avec ce qu'on sait déjà ; ce qui se lit au
     serveur ou au builder (le texte d'une ligne de livre, les mesures d'une espèce) s'y écrit en arrivant, sans la refermer. */
  const moi = M, tour = (ui.tourVoir = (ui.tourVoir || 0) + 1), su = { texte: x || ui.textes[cle] || "", l: null, f: (!faits && sort && ui.faits?.get(sort)) || null };
  /* Select sur la carte : le geste de la ligne ; s'il dit un mot (un refus), la carte le montre et reste ouverte */
  const sel = select && { ...select, on: async () => { dit = ""; await select.on(); return dit || undefined; } };
  let main = null, close = false;
  const dessine = (fini) => { const y = main?.place || 0, la = { clos: false }; main = null;
    const h = ouvrirCarte(modeleDe(fam, { nom, src, sous, x: su.texte, ligne: su.l || null, faits: su.f || null, regles: M.fiche().rules === "srd" ? "srd" : "", ...(plus || {}) }),
      { select: sel, hote: hote(), apres: fini ? undefined : [el("p", { cls: "vg-lit", role: "status" }, "Reading…")], surFermeture: () => { if (main === h) close = true; } });
    main = h; if (y) h.place = y; };
  const lit = (async () => {
    /* le texte, puis la ligne du livre quand l'option en vient (l'un après l'autre : c'est la même ligne, lue une fois) ; à côté, les faits
       de la grille : ceux d'un sort sont déjà là, ceux d'une espèce se mesurent au builder (taille, vitesse, vision, Destiny) */
    const mesure = faits ? Promise.resolve().then(faits).catch(() => null) : null;
    if (!su.texte) su.texte = (await Promise.resolve().then(() => (lis ? lis() : moi.texte({ id: "", nom: sort || nom }).then((r) => r?.x))).catch(() => "")) || "";
    su.l = await Promise.resolve().then(() => (ligne ? ligne() : moi.ligne({ nom: sort || nom }))).catch(() => null);
    if (mesure) { su.f = await mesure; if (su.f && !su.f.base) su.f = { ...su.f, base: null }; }   // une ligne de livre sans Destiny Base : la fiche garde la sienne (espece.js), la carte montre un tiret, pas « Base 0 »
    return true;
  })();
  /* tout était déjà là (rien à lire au loin) : une seule carte, complète ; sinon elle s'ouvre maintenant et se complète à l'arrivée */
  const fini = await Promise.race([lit, new Promise((f) => setTimeout(f, 0))]);
  if (M !== moi || ui.tourVoir !== tour) return;
  if (su.texte) ui.textes[cle] = su.texte;
  dessine(Boolean(fini)); if (fini) return;
  await lit; if (M !== moi) return; if (su.texte) ui.textes[cle] = su.texte;
  if (ui.tourVoir !== tour || close || !carteOuverte()) return;
  dessine(true);
}
function ligneSort(r) {
  const { s, coche } = r;
  return el("div", { cls: `vg-so${coche ? "" : " non"}${r.part ? " part" : ""}${s.fixe ? " tenu" : ""}` }, bouton("vg-co", `co|${r.m.classe || ""}|${s.nom}`, r.on, { role: "checkbox", "aria-checked": String(coche), "aria-disabled": s.fixe ? "true" : null, "aria-label": s.nom }, el("i", { "aria-hidden": "true" })),
    el("span", { cls: "t" }, el("b", {}, s.nom), el("small", {}, r.note)), boutonVoir(s.nom, s.nom, () => voir({ cle: s.nom, fam: "spell", nom: s.nom, src: ui.faits?.get(s.nom)?.src || "", sort: s.nom, plus: { classe: r.m.classe || "" } })));
}
/** La liste d'une classe, à droite : ses compteurs toujours en vue, la recherche de la fiche, puis les sorts rang par rang. */
function pageSorts(L, id) {
  const [, classe, quoi] = id.split("-"), mg = L.mg, m = mg.classes.find((x) => x.classe === classe), c = compte(m, mg), t = ui.tri;
  const offre = m.genre === "jour" ? [...m.offre.filter((o) => !o.rang), ...mg.jour.bassin.filter((o) => o.classe === m.classe)] : m.offre, siens = [...m.tours, ...m.sorts], ailleurs = new Map([...mg.classes.filter((x) => x !== m).flatMap((x) => [...x.tours, ...x.sorts].map((s) => [s.nom, x.classe])), ...mg.autres.map((s) => [s.nom, "elsewhere"])]);
  if (ui.triDe !== id) { ui.tri = Object.assign(t, TRI0(), { rang: quoi === "tours" ? 0 : null }); ui.triDe = id; }
  ui.offre = new Map(offre.map((o) => [o.nom, o])); ui.faits = new Map([...mg.classes.flatMap((x) => x.offre), ...(mg.jour?.bassin || [])].map((o) => [o.nom, o]));
  const rangs = [...new Set(offre.map((o) => o.rang))].sort((a, b) => a - b), libre = (g) => (g === "tours" ? c.lt : m.genre === "jour" ? c.lj : c.ls) > 0;
  const etat = (o) => { const s = siens.find((x) => x.nom === o.nom), g = o.rang ? "sorts" : "tours", jour = g === "sorts" && m.genre === "jour";
    if (s?.fixe) return { fixe: s.fixe }; if (!s && !jour && ailleurs.has(o.nom)) return { fixe: ailleurs.get(o.nom) === "elsewhere" ? "Already on the sheet" : `Already a ${ailleurs.get(o.nom)} spell` };
    if (jour) return { pris: prets.includes(o.nom), ferme: !prets.includes(o.nom) && !libre(g), note: prets.includes(o.nom) ? "Prepared" : "" };
    if (s) return { pris: !part(m, s), note: part(m, s) ? "Leaves: its slot waits for another" : douVient(s) + (m.genre === "livre" && o.rang ? (prets.includes(o.nom) ? " · prepared" : " · not prepared") : "") };
    return { pris: false, ferme: !libre(g) }; };
  const une = (o) => { const e = etat(o), appuie = () => (e.fixe ? dire(`${e.fixe}: it is not chosen here.`) : prend(m, o, mg)); return el("li", { "data-so": o.nom }, el("div", { cls: "vg-r vg-sp" }, el("span", {}, el("b", {}, o.nom), el("small", {}, [o.ecole, o.temps, o.conc && "Con", o.rit && "Ritual", o.comp, o.src].filter(Boolean).join(" · ")), (e.fixe || e.note) && el("small", { cls: "pa" }, e.fixe || e.note)),
    boutonVoir(o.nom, o.nom, () => voir({ cle: o.nom, fam: "spell", nom: o.nom, src: o.src || "", sort: o.nom, plus: { classe: m.classe }, select: { pris: Boolean(e.pris || e.fixe), non: e.fixe || (e.ferme ? pleinDit(m, o.rang ? "sorts" : "tours", mg) : ""), mots: ["Select", "Selected"], on: appuie } })),
    bouton("vg-se", `se|${o.nom}`, appuie, { "aria-pressed": String(Boolean(e.pris || e.fixe)), "aria-disabled": e.ferme || e.fixe ? "true" : null }, e.pris || e.fixe ? "Selected" : "Select"))); };
  /* la tête : les compteurs, les niveaux, la loupe ; dessous, repliable, ce qu'on tape, ce qu'on presse et les trois menus */
  const pli = lePli();
  const menu = (q, tous, l) => el("select", { "data-k": `mn|${q}`, "aria-label": tous, "data-actif": t[q] ? "" : null }, [["", tous], ...l.map((k) => [k, k])].map(([v, mot]) => el("option", { value: v, selected: v === t[q], "data-mot": mot }, mot)));
  const outils = el("div", { cls: "outils", id: "vg-outils", role: "search", hidden: pli }, el("div", { cls: "cherche" }, el("input", { type: "search", "data-k": "sq", value: t.texte, placeholder: "Search", "aria-label": "Search this list", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "search" }),
    BASC.filter(([, , , f]) => offre.some(f)).map(([k, mot, dit]) => bouton("bascule", `bs|${k}`, () => { t[k] = !t[k]; filtrerSorts(); }, { "aria-pressed": String(t[k]), "aria-label": dit }, mot))),
    el("div", { cls: "cherche" }, menu("action", "Any action", ACTIONS.filter(([, f]) => offre.some(f)).map(([k]) => k)), menu("ecole", "Any school", [...new Set(offre.map((o) => o.ecole).filter(Boolean))].sort()), menu("source", "Any source", [...new Set(offre.map((o) => o.src))].sort())));
  const combien = [c.tours + c.lt > 0 && [`Cantrips ${c.tours} of ${c.tours + c.lt}`, c.lt > 0], m.genre !== "jour" && [`${m.genre === "livre" ? "Spellbook" : "Spells"} ${c.sorts} of ${c.sorts + c.ls}`, c.ls > 0], c.max > 0 && [`Prepared ${c.prets} of ${c.max}`, c.prets > c.max], !(c.lt + c.ls) && ["No free slot"]].filter(Boolean);
  const tete = [
    el("div", { cls: "tri-sorts" }, el("div", { cls: "rang-tete" }, el("div", { cls: "fil rgs", role: "group", "aria-label": "Spell levels" }, [["All", null, "All spells"], ...rangs.map((x) => [String(x), x, x ? `Level ${x} spells` : "Cantrips"])].map(([mot, k, dit]) => bouton("", `rg|${k}`, () => { t.rang = k; filtrerSorts(); enHaut(); }, { "aria-pressed": String(k === t.rang), "aria-label": dit }, mot))),
      laLoupe(pli)), outils)];
  const mots = { connus: "Select puts a spell in a free slot; unselect one you know to free its slot.", jour: "Cantrips are known; the other spells are prepared for the day, and change as often as you like.", livre: "Select copies a spell into a free place of the spellbook. Check the ones you prepare in the list of your spells." };
  return { titre: `${m.classe} spell list`, dit: `${GENRE[m.genre]} · ${m.classe} ${m.n}${m.rang ? `, up to level ${m.rang}` : ""}`, tete, compte: combien, bref: c.lt + c.ls > 0 ? `${pluriel(c.lt + c.ls, "free slot")}: ${[c.lt > 0 && pluriel(c.lt, "cantrip"), c.ls > 0 && pluriel(c.ls, "spell")].filter(Boolean).join(", ")}` : "", intro: mots[m.genre],
    corps: [el("div", { cls: "vg-sorts" }, rangs.map((x) => groupe(rangDit(x), "", offre.filter((o) => o.rang === x).map(une)))), el("p", { cls: "vg-note vg-rien", hidden: true }, "No spell matches. ", bouton("vg-lien", "sq|x", () => { Object.assign(t, TRI0(), { rang: t.rang }); rendre(); }, {}, "Clear the search and filters"))] };
}
/** La recherche et les filtres cachent des lignes sans redessiner : le champ garde son curseur. Chaque choix d'un menu dit son compte. */
function filtrerSorts() {
  const h = hote(), t = ui.tri; if (!h?.querySelector(".vg-sorts")) return; let total = 0;
  h.querySelectorAll(".vg-sorts .vg-g").forEach((g) => { let n = 0; g.querySelectorAll("li[data-so]").forEach((li) => { const ok = convient(ui.offre.get(li.dataset.so), t); li.hidden = !ok; if (ok) n++; }); g.hidden = !n; total += n; });
  h.querySelectorAll('[data-k^="rg|"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === `rg|${t.rang}`)));
  h.querySelectorAll('[data-k^="bs|"]').forEach((b) => b.setAttribute("aria-pressed", String(Boolean(t[b.dataset.k.slice(3)]))));
  h.querySelectorAll('select[data-k^="mn|"]').forEach((c) => { const q = c.dataset.k.slice(3); c.toggleAttribute("data-actif", Boolean(t[q])); for (const o of c.options) o.textContent = `${o.dataset.mot} (${[...ui.offre.values()].filter((x) => convient(x, { ...t, [q]: o.value })).length})`; });
  h.querySelector(".loupe")?.toggleAttribute("data-actif", Boolean(t.texte.trim() || t.action || t.ecole || t.source || BASC.some(([k]) => t[k])));
  const rien = h.querySelector(".vg-sorts ~ .vg-rien"); if (rien) rien.hidden = total > 0;
}

/* ── la fiche, à côté. Eric, 28/12 : « Rajoute une sheet view, qui se met à droite. On peut l'allumer l'éteindre ». Le 29/12 au
   soir, une image à l'appui : « Le sheet Peek devrait ressembler à ça », Manage à gauche dans sa colonne, la VRAIE fiche à droite
   avec son aspect de toujours. C'est donc la page de la fiche elle-même, dans un cadre (#peek, campagne.js) : elle se dessine de
   ce que les choix donnent en ce moment, enregistrés ou non, n'écrit rien et ne joue rien. À chaque choix, un cadre neuf se
   dessine derrière l'ancien et ne prend sa place qu'une fois prêt : rien ne clignote. ── */
const AVEC = "fh-gestion-fiche", UN = [560, 836];   // UN : la fiche à un écran (sheet.js, layout)
let voulue = (() => { try { return localStorage.getItem(AVEC) === "1"; } catch { return false; } })();   // allumée la dernière fois
let avec = false, lieu = { cote: false, fw: 0, gd: false, mg: false, tel: true };
/** Où tient la fiche. À côté dès que les deux colonnes ont leur place : la sienne prend la largeur que la hauteur de la fenêtre lui
    laisse remplir, 58 % au plus (la proportion de l'image d'Eric), et Manage garde 340 px au moins. Sinon, en volet sur tout
    l'écran (un téléphone). Ce qui reste à Manage décide de sa forme : deux volets, les titres dans la marge, ou étroite. */
function place(oui = avec) {
  const w = R.clientWidth, fw = Math.round(Math.min(w * 0.58, (innerHeight - 16) * UN[0] / UN[1] + 8, w - 340)), cote = oui && fw >= 380, reste = w - (cote ? fw : 0);
  return { cote, fw: cote ? fw : 0, gd: reste >= 1040, mg: reste >= 520, tel: reste <= 700 };
}
/** La place de chacun, posée sur la page : au dessin, et quand la fenêtre change de taille. */
function range() {
  const h = hote(); lieu = place();
  for (const [c, x] of [["vg-cote", lieu.cote], ["vg-gd", lieu.gd], ["vg-mg", lieu.mg], ["vg-tel", lieu.tel]]) h.classList.toggle(c, x);
  R.style.setProperty("--vg-fw", `${lieu.fw}px`);
  const v = volet(); v.hidden = !avec; v.classList.toggle("cote", lieu.cote);
}
/** Le volet de la fiche : posé une fois dans la page, hors de ce que `rendre` redessine. */
function volet() {
  let v = document.getElementById("gestion-fiche");
  if (!v) { v = el("aside", { id: "gestion-fiche", cls: "vg-cadre", "aria-label": "Sheet peek", hidden: true }, el("p", { cls: "vg-cn" }), el("div", { cls: "vg-cf" }), el("div", { cls: "vg-cb ink" }, el("button", { cls: "btn", type: "button", on: bascule }, "‹ My choices"), el("small", {}, "Your sheet as your choices make it, saved or not. It plays again once you leave Manage."))); document.body.append(v); }
  return v;
}
const loge = () => volet().querySelector(".vg-cf"), cadres = () => [...loge().children];
/* tant qu'aucun cadre n'est dessiné, le volet le dit ; là où la page ne peut pas s'ouvrir dans un cadre, il le dit aussi au lieu de rester vide */
let tn = 0;
function patiente() { const n = volet().querySelector(".vg-cn"); n.textContent = "Drawing your sheet…"; clearTimeout(tn); tn = setTimeout(() => { if (!cadres().some((c) => c.classList.contains("la"))) n.textContent = "Your sheet cannot be shown beside your choices here."; }, 9000); }
function bascule() { avec = !avec; voulue = avec; try { localStorage.setItem(AVEC, avec ? "1" : "0"); } catch { /* sans stockage, le temps de la visite */ } rendre(); }
let montre = null, tendu = null, tp = 0, ou = null;   // ce que la fiche à côté montre déjà ; ce qu'on tend au cadre qui se dessine ; où elle en est (son onglet)
/** La fiche suit les choix : dès que ce qu'ils donnent change, un cadre neuf se dessine. */
function suis() {
  range();
  if (!avec) { clearTimeout(tp); clearTimeout(tn); montre = null; loge().replaceChildren(); return; }
  const f = M.ficheEnCours(), t = JSON.stringify([ident, prets, f]);
  if (t === montre) return;
  const premier = montre === null; montre = t; clearTimeout(tp); if (premier) patiente(); tp = setTimeout(() => tends(f, t), premier ? 0 : 200);
}
async function tends(f, t) {
  const doc = { ...M.doc(), fiche: f }; for (const q of IDENT) { const x = ident[q].trim().slice(0, 200); if (x || q !== "name") doc[q] = x; }
  let la = null; try { la = JSON.parse(ou?.() || "null"); } catch { /* un cadre déjà parti : la fiche reprend à l'onglet d'ici */ }
  const texte = await P.apercu(doc, M.magie()?.jour ? { noms: prets, lvl: f.lvl } : null, la);
  if (t !== montre || !avec || !M) return;
  tendu = texte; loge().append(el("iframe", { src: `${location.pathname}${location.search}#peek`, title: "Your sheet, as your choices make it", name: "fh-peek" }));
}
/* ce que le cadre lit en s'ouvrant, et ce qu'il dit une fois dessiné (campagne.js, apercu). En texte : aucun objet ne passe d'une fenêtre à l'autre. */
window.fhGestion = {
  apercu: () => (M && avec ? tendu : null),
  pret(w, etat) { const l = cadres(), i = l.findIndex((c) => c.contentWindow === w); if (i < 0) return; l[i].classList.add("la"); for (const c of l.slice(0, i)) c.remove(); ou = etat; },
};
/** Le jour et la nuit se choisissent d'ici : la fiche à côté suit. */
const accorde = () => { for (const c of cadres()) try { c.contentWindow.fhLum.set(window.fhLum.get()); } catch { /* pas encore dessinée : elle le lira en s'ouvrant */ } };
addEventListener("resize", () => { if (!M || !hote()?.firstChild) return; range(); if (ui.gd !== lieu.gd) rendre(); });   // Cancel et Done changent de place avec la mise en page

/* ── dessiner ── */
function ligne(r, id) {
  return el("a", { cls: `vg-l${r.lab ? " et" : ""}${r.gris ? " gris" : ""}${r.plus ? " plus" : ""}${r.tete ? " tete" : ""}`, href: `#manage/${encodeURIComponent(r.id)}`, "aria-current": r.id === id ? "true" : null, "data-k": `l|${r.id}` },
    r.lab && el("span", { cls: "e" }, r.lab),
    /* Eric, 30/12, sur sa capture : « Druid 6 | Fighter 2 | Bard 1 » dans un seul cadre, la sous-classe dessous ; les six
       caractéristiques en colonnes, le nom au-dessus de la valeur */
    r.cases ? el("span", { cls: "vg-cl" }, r.cases.map(([nom, sous, neuf]) => el("span", { cls: neuf ? "neuf" : null }, el("b", {}, neuf ? `→ ${nom}` : nom), sous && el("small", {}, sous))), r.todo && el("small", { cls: "td" }, r.todo))
      : r.six ? el("span", { cls: "vg-c6" }, r.six.map(([q, x]) => el("span", {}, el("small", {}, q), el("b", {}, String(x)))))
      : el("span", {}, el("b", {}, r.val), r.sub && el("small", {}, r.sub), r.todo && el("small", { cls: "td" }, r.todo)), el("i", { "aria-hidden": "true" }, "›"));
}
/* Eric, 29/12 : « Chacun des items class, species etc. devraient avoir juste un court résumé en dessous, cliquer dessus développe. En
   dehors referme. » Une section d'une seule ligne est cette ligne ; les autres se replient sous leur résumé. Reste développée celle
   qu'on a touchée, celle de la page ouverte, et celles où un choix manque : ce qui est en rouge ne se cache pas. */
/* Eric, 1/1/2027, sur sa capture de Spells : « Une fois 1 sélectionné masque toutes les autres étapes » ; « même logique pour les autres
   étapes » ; « les listes de spells peuvent scroller mais pas les menus d'en-têtes ». L'étape ouverte (`seule`) est seule à l'écran : son nom,
   Cancel et Done dans la marge, sa ligne de titre allumée et fixe, ses lignes qui défilent dans leur cadre. Les autres sont cachées. */
function section(g, id, enCours) {
  const seule = g === enCours, cache = enCours && !seule ? " vg-cache" : "";
  /* Eric, 30/12, sur sa capture : le titre de chaque section dans la marge de gauche (gestion.css, .vg-mg), « je veux un titre »
     pour Feats & Inheritance et Spells, et le même cadre pour toutes. Une ligne `haut` (les classes) reste en vue au-dessus du pli. */
  const li = (r) => (r.rt ? el("li", { cls: "vg-rt" }, r.val, r.sub && el("small", {}, r.sub)) : el("li", {}, r.s ? ligneSort(r) : r.sans ? el("span", { cls: "vg-l sans" }, el("span", {}, el("b", {}, r.val), r.sub && el("small", {}, r.sub))) : ligne(r, id)));
  const titre = el("h2", {}, el("span", {}, g.titre), g.note && el("small", {}, g.note), restes(g)), haut = g.rows.filter((r) => r.haut), bas = g.rows.filter((r) => !r.haut);
  /* Eric, 30/12 : « les noms de catégories qui flottent dans le vide même s'ils sont bien localisés, pas joli ». Le cadre est
     celui de la section entière (`p vg-ca`) : son nom est dedans, à sa place, plus posé sur l'image de fond. */
  if (bas.length < 2) return el("div", { cls: `groupe vg-g p vg-ca${cache}${seule ? " vg-etape" : ""}` }, seule ? marge(titre, id) : titre, el("ul", { cls: "p vg-ll" }, g.rows.map(li)));
  const todos = bas.filter((r) => r.todo).length, ouverte = Boolean(ui.secs?.has(g.titre)) || todos > 0 || g.rows.some((r) => r.id === id) || Boolean(g.resume && String(id).startsWith("sp-")), dits = bas.filter((r) => !r.plus && !r.gris).map((r) => r.val).filter(Boolean);
  const tete = el("li", {}, bouton(`vg-st${seule ? " sel" : ""}`, `sec|${g.titre}`, () => { if (seule) return fini(); ui.sel = g.titre; ui.secs = new Set([g.titre]); const une = g.resume && lieu.gd ? g.rows.filter((r) => r.tete) : []; if (une.length === 1) aller(une[0].id); else rendre(); }, { "aria-expanded": String(ouverte), title: seule ? "Back to every step" : "Open this step alone" },
    el("span", { cls: "vg-sr" }, g.resume || [...new Set(dits)].join(", ") || "Nothing yet"), todos > 0 && el("small", { cls: "td" }, `${pluriel(todos, "choice")} to make`), el("i", { "aria-hidden": "true" }, ouverte ? "–" : "+")));
  const cadre = (...x) => el("div", { cls: `groupe vg-g p vg-ca vg-sec${ouverte ? " ouverte" : ""}${cache}${seule ? " vg-etape" : ""}`, "data-sec": g.titre }, ...x);
  return seule ? cadre(marge(titre, id), el("div", { cls: "vg-colo" }, el("ul", { cls: "p vg-ll" }, haut.map(li), tete), el("ul", { cls: "p vg-ll vg-defile" }, bas.map(li))))
    : cadre(titre, el("ul", { cls: "p vg-ll" }, haut.map(li), tete, ouverte && bas.map(li)));
}
/* Eric, 31/12 : « Identity en blanc quand sélectionné. Quand je tape sur species, identity reste en blanc, et ça ouvre quand même species
   qui ne s'affiche pas en blanc. […] taper ailleurs, voire même sur species, devrait deselect identity. » Une seule chose est allumée : la
   ligne de la page ouverte, sinon l'en-tête de la section qu'on vient de développer ; en développer une replie les autres et referme la
   page. « Peut-être un validate cancel en bas du menu développé ? » : « Done » replie et éteint, « Undo » ne reprend que ce qui a été changé
   depuis qu'on y est entré (`ui.cours`, la photo prise à l'entrée). Save reste le seul à écrire. */
const pliable = (g) => g.rows.filter((r) => !r.haut).length >= 2;
const sectionDe = (L, id) => L.secs.find((g) => g.rows.includes(L.par[id])) || (String(id).startsWith("sp-") ? L.secs.find((g) => g.resume) : null) || null;
function entame(titre) {
  if ((ui.cours?.titre || null) === (titre || null)) return;
  ui.cours = titre ? { titre, m: M.photo(), ident: { ...ident }, prets: prets.slice(), part: new Map(ui.part), vus: new Set(ui.vus), venus: new Set(ui.venus), cree, e: empreinte() } : null;
}
/* Eric, 1/1/2027 : Cancel et Done dessinés dans la marge, sous le nom de l'étape, et une flèche qui ramène à la liste des étapes. Cancel
   rend l'étape comme on l'a trouvée, Done garde ; les deux ramènent à toutes les étapes. Là où la page prend tout l'écran (un
   téléphone), une étape d'une seule ligne n'a pas d'autre endroit que le pied de sa page. */
const pied = () => (ui.cours ? el("p", { cls: "vg-du" }, bouton("btn", "du|undo", annule, { disabled: occupe }, "Cancel"), bouton("btn ok", "du|done", fini, {}, "Done")) : null);
const marge = (titre, id) => el("div", { cls: "vg-marge" }, titre, lieu.gd || !id ? pied() : null);
function fini() { ui.sel = null; ui.secs = new Set(); ui.cours = null; if (ui.id) aller(null); else rendre(); }
async function annule() { if (occupe) return; const c = ui.cours; if (c && (empreinte() !== c.e || [...ui.part.keys()].join() !== [...c.part.keys()].join())) await reprends(); fini(); }   // un sort décoché dont la place attend n'est pas encore un choix : Cancel le recoche aussi
async function reprends() {
  const c = ui.cours; if (!c || occupe) return; occupe = true;
  try { M.reviens(c.m); ident = { ...c.ident }; prets = c.prets.slice(); ui.part = new Map(c.part); ui.vus = new Set(c.vus); ui.venus = new Set(c.venus); cree = c.cree; await tiens(); dire(`${c.titre}: back to what it was when you opened it.`); }
  finally { occupe = false; }
}
/** La ligne de la page ouverte, dans la liste qui défile : « Next › » peut mener à une ligne qu'on ne voyait pas. */
function enVue(d, l) { if (!d || !l || d.scrollHeight <= d.clientHeight) return; const a = d.getBoundingClientRect(), b = l.getBoundingClientRect(); if (b.top < a.top) d.scrollTop -= a.top - b.top + 8; else if (b.bottom > a.bottom) d.scrollTop += b.bottom - a.bottom + 8; }
function rendre() {
  const h = hote(); if (!h || !M) return;
  if (creable() && !cree && regardeLaCreation()) {
    /* la ligne d'attente de l'origine n'a pas de page : la toucher développe sa section, où ses vraies lignes arrivent */
    if (ui.id === "sp|background") { ui.secs = new Set(["Feats & Inheritance"]); ui.sel = "Feats & Inheritance"; ui.id = null; }
    if (ui.id === "sp|class") { ui.secs = new Set(["Classes & Subclasses"]); ui.sel = "Classes & Subclasses"; ui.id = null; ui.apres = "class1"; }
    if (ui.id === "sp|points") { ui.secs = new Set(["Skills"]); ui.sel = "Skills"; ui.id = null; ui.apres = "libres"; }
    lisLaCreation();   // pose `cree.attend` tout de suite, puis redessine à la réponse
  }
  if (avec && incomplet()) avec = false;   // pas de fiche à montrer tant que la classe ou les scores manquent
  const L = lignes(); if (ui.id && !L.par[ui.id] && !(cree?.attend && /^(background$|sp\|)/.test(String(ui.id)))) ui.id = null;
  const id = ui.id && L.par[ui.id] ? ui.id : null, nouvelle = id !== ui.vu, avant = ui.vu, foyer = document.activeElement?.getAttribute?.("data-k"), y = hautVu(), ou = (q) => h.querySelector(q)?.scrollTop || 0, yt = ou(".vg-tout"), yl = ou(".vg-etape .vg-defile"), yp = ou(".vg-page .vg-defile"), etapeVue = ui.etape || null;
  /* la section en cours : celle de la page ouverte, sinon celle qu'on a développée ; y entrer en prend la photo, pour son « Undo » */
  const enCours = id ? sectionDe(L, id) : L.secs.find((g) => g.titre === ui.sel) || null;
  if (id && enCours && ui.sel !== enCours.titre) { ui.sel = enCours.titre; ui.secs = new Set([enCours.titre]); }
  const etape = enCours && (id || pliable(enCours)) ? enCours : null; if (!etape) ui.sel = null;
  entame(ui.sel); ui.etape = etape?.titre || null; const seule = Boolean(id && etape && !pliable(etape));
  if (etape && !etapeVue) { ui.yTout = y; ui.ytTout = yt; }   // d'où l'on part : Cancel et Done y ramènent
  const todos = [...new Set(Object.values(L.par))].filter((r) => r.todo).length, ch = change() || Boolean(P.neuf && !todos), p = id && page(L, id);
  h.className = `accueil vg${id ? " vg-ouvert" : ""}${ch ? " vg-modifie" : ""}${etape ? " vg-seul" : ""}`; range(); ui.gd = lieu.gd;
  h.replaceChildren(...[
    el("header", { cls: "ink" }, el("div", {}, el("div", { cls: "chemin" }, el("span", { cls: "marque" }, "Sowlreach")), el("h1", {}, P.neuf ? "New character" : P.mj ? "Manage this character" : "Manage my character"), el("p", {}, `${ident.name.trim() || L.v.nom}, level ${L.v.lvl}`)),
      el("div", { cls: "droite" }, !incomplet() && bouton("btn vg-vf", "sheetview", bascule, { "aria-pressed": String(avec), title: "Show or hide your sheet beside your choices: it follows them, saved or not" }, el("span", { cls: "vg-lg" }, "Sheet peek"), el("span", { cls: "vg-et" }, "Peek")), bouton("btn", "fiche", () => quitter(), {}, el("span", { cls: "vg-lg" }, P.neuf ? (P.mj ? "Back to the table" : "My characters") : "Back to the sheet"), el("span", { cls: "vg-et" }, P.neuf ? "Back" : "Sheet")), bouton("astre", "lum", () => { document.getElementById("astre")?.click(); accorde(); }, { "aria-label": "Switch between day and night" }, el("span")))),
    el("div", { cls: `vg-deux${id ? " vg-ouvert" : ""}` },
      el("section", { cls: "vg-tout", "aria-label": "Every choice made since creation" }, !etape && !lieu.gd && todos > 0 && el("div", { cls: "libre" }, general(L)),
        L.secs.map((g) => section(g, id, etape)),
        P.autres?.length > 0 && el("div", { cls: "groupe vg-g p vg-ca vg-autres" }, el("h2", {}, el("span", {}, "More")), el("ul", { cls: "p vg-ll" }, P.autres.map(([mot, sous, on], i) => el("li", {}, bouton("vg-l", `autre|${i}`, () => quitter(on), {}, el("span", {}, el("b", {}, mot), el("small", {}, sous)), el("i", { "aria-hidden": "true" }, "›"))))))),
      p ? el("section", { cls: "vg-page", "aria-labelledby": "vg-titre" }, el("div", { cls: "vg-tete" }, el("a", { cls: "btn vg-ret", href: "#manage", "data-k": "ret" }, etape && !seule ? `‹ ${etape.titre.split(" & ")[0]}` : "‹ All choices"), el("div", {}, el("h2", { id: "vg-titre", tabindex: "-1" }, p.titre), p.dit && el("p", {}, p.dit)), p.tete && el("div", { cls: "vg-th" }, p.tete)), guide(L, id, enCours, { compte: p.compte, mot: p.intro, bref: p.bref }), el("div", { cls: "p vg-cadrep" }, el("div", { cls: "vg-defile" }, p.corps)), seule && !lieu.gd && pied())
        : el("section", { cls: "vg-page vg-vide" }, etape && guide(L, null, etape, { mot: `Touch a line on the left: its page opens here. Done keeps your changes, Cancel takes them back.` }), !etape && el("div", { cls: "p" }, el("h2", {}, ident.name.trim() || L.v.nom), el("p", {}, [`Level ${L.v.lvl}`, !manque("espece") && L.v.espece, !manque("classe") && L.v.cls].filter(Boolean).join(" · ")), general(L)))),
    ch && el("div", { cls: "vg-barre ink" }, el("div", {}, el("span", {}, el("b", {}, P.neuf ? (todos ? "Not finished" : "Ready") : "Changes"), el("small", { cls: todos ? "td" : null }, P.neuf ? (todos ? `${pluriel(todos, "choice")} left: save now, finish later` : "Everything is chosen: its sheet can open") : todos ? `${pluriel(todos, "choice")} left before saving` : "Not saved yet")),
      el("span", { cls: "vg-bb" }, bouton("btn", "undo", defaire, { disabled: !change() }, "Undo all"), bouton("btn ok", "save", () => sauver(todos), { disabled: Boolean(todos && !P.neuf) || occupe }, P.neuf ? (todos ? "Save for later" : "Finish") : "Save"))))].filter(Boolean));   // replaceChildren écrirait « false »
  filtrerChoix(); filtrerSorts(); suis(); ui.vu = id; const d3 = h.querySelector(".vg-de"); if (d3) mount(d3); davance(h);
  /* chacun reste où il était : la liste de l'étape, la page ; et la liste de toutes les étapes, quand on y revient */
  const pose = (q, x) => { const e = h.querySelector(q); if (e) e.scrollTop = x; }, meme = ui.etape === etapeVue;
  if (etape) { pose(".vg-etape .vg-defile", meme ? yl : 0); pose(".vg-page .vg-defile", nouvelle ? 0 : yp); vaEn(nouvelle || !meme ? 0 : y); if (id && nouvelle) enVue(h.querySelector(".vg-etape .vg-defile"), h.querySelector(".vg-etape .vg-l[aria-current=true]")); }
  else { pose(".vg-tout", etapeVue ? ui.ytTout || 0 : yt); vaEn(etapeVue ? ui.yTout : y); }
  if (!nouvelle) { const b = foyer && h.querySelector(`[data-k="${CSS.escape(foyer)}"]`); if (b && !b.disabled) b.focus({ preventScroll: true }); return; }
  if (avant === undefined) return;
  (id ? document.getElementById("vg-titre") : h.querySelector(`[data-k="${CSS.escape(`l|${avant}`)}"]`))?.focus({ preventScroll: true });
}

/* ── Eric, 31/12 : « L'interface du modifier est toujours très lente. On attend trop avant de voir une carte, ou le temps de validation
   d'un choix. » Mesuré : ce qui vient d'un livre attend le serveur, une ligne à la fois, au moment du toucher. On lit donc d'avance,
   en coulisse : les lignes des options qui sont à l'écran depuis un instant (pas celles qu'un défilement traverse), une seule fois
   chacune ; à l'ouverture, celles que le personnage porte déjà, et la page du builder. Rien ne s'affiche, rien n'est gardé. ── */
let veilleur = null, tl = 0; const aLire = new Set();
function davance(h) {
  veilleur?.disconnect(); aLire.clear(); clearTimeout(tl);
  if (!M?.lis || typeof IntersectionObserver !== "function") return;
  const moi = M, lus = (ui.davance ||= new Set());
  veilleur = new IntersectionObserver((vus) => {
    for (const v of vus) { const n = v.target.dataset.so || v.target.dataset.lis; if (v.isIntersecting && !lus.has(n)) aLire.add(n); else aLire.delete(n); }
    clearTimeout(tl); if (aLire.size) tl = setTimeout(() => { const noms = [...aLire]; aLire.clear(); if (M !== moi) return; noms.forEach((n) => lus.add(n)); M.lis(noms); }, 160);
  }, { root: null, rootMargin: "120px 0px" });
  for (const li of h.querySelectorAll(".vg-page li[data-so], .vg-page li[data-lis]")) veilleur.observe(li);
}
let tc = 0;
function chauffe() {
  const moi = M; M.lis?.();
  clearTimeout(tc); tc = setTimeout(() => { if (M === moi && creable() && !cree) P.creation.chauffe?.(P.copie ? emprunt(M.especePrise()?.choix) : null); }, 700);
}

/* ── où l'on est : #manage, #manage/<ligne> ── */
const lire = () => { const m = /^#manage(?:\/(.*))?$/.exec(location.hash); try { return m ? decodeURIComponent(m[1] || "") || null : undefined; } catch { return null; } };
function aller(id) { ui.id = id; const h = id ? `#manage/${encodeURIComponent(id)}` : "#manage"; if (location.hash !== h) location.hash = h; rendre(); }
function surAdresse() { if (!M) return; const id = lire(); if (id === undefined) return void fermer(); if (id !== ui.id) { ui.id = id; rendre(); } }

/* ── garder, défaire, partir ── */
/** Un dé de vie lancé se garde tout de suite, seul, dans le document enregistré : quitter sans Save ne le rend pas. */
async function gardeLesDes() {
  const neuf = lisJournal(M.doc()), j = lisJournal(P.o.doc); let vu = false;
  for (const [n, x] of Object.entries(neuf.niveaux)) for (const [de, jet] of Object.entries(x.des || {})) { j.niveaux[n] ||= niveauVide(); if (j.niveaux[n].des[de] !== jet) { j.niveaux[n].des = { ...j.niveaux[n].des, [de]: jet }; vu = true; } }
  /* la trace d'un dé relancé part avec lui (Eric, 31/12 : « enregistre qu'il y a eu un cheat ») */
  for (const t of neuf.retouches) if (t.k === "hp" && t.by === "roll" && !j.retouches.some((x) => x.on === t.on && x.k === t.k)) { j.retouches.push(t); vu = true; }
  return vu ? P.ecrisSeul(avecJournal(P.o.doc, j)) : null;
}
async function ouvrir() { M = await montee({ ...P.args, doc: structuredClone(P.o.doc), boites: G.boites, jet: (x) => S.auto && journal.jet?.(x) }); M.libre(true); await tiens(); ident = Object.fromEntries(IDENT.map((q) => [q, P.o.doc[q] || ""])); prets = (P.prets?.() || []).slice(); Object.assign(ui, { davance: new Set(), part: new Map(), vus: new Set(), venus: new Set(), prets0: prets.slice(), lvl0: M.fiche().lvl, cours: null }); cree = null; if (P.neuf) { pontLa = true; cree = { vue: await lisLesEspeces(P.neuf.vue), dus: new Set() }; } depart = empreinte(); mesurees = new Map(); if (P.creation && !pontLa) { const moi = P; P.creation.existe().then((oui) => { if (P === moi && M && oui) { pontLa = true; rendre(); chauffe(); } }); } else chauffe(); }
async function defaire() { if (occupe) return; occupe = true; try { await ouvrir(); dire("Back to what was saved."); } finally { occupe = false; rendre(); } }
async function sauver(reste = 0) {
  if (occupe) return; if (M.vue().troues?.length) return void dire(P.neuf ? "A level above the first still has something to choose, in red: choose it, or take that level back, then save." : "Something is still to choose: it is written in red.");
  occupe = true; rendre();
  const doc = P.neuf && !reste ? finiDeNaitre(M.doc()) : { ...M.doc() }; for (const q of IDENT) { const x = ident[q].trim().slice(0, 200); if (x || q !== "name") doc[q] = x; }
  const m = await P.ecrire(doc, M.livres(), M.magie()?.jour ? { noms: prets, lvl: M.fiche().lvl } : null); occupe = false;
  if (m) { dire(m); return void rendre(); }
  /* pas fini : il est gardé tel quel, et on continue d'ici */
  if (P.neuf && reste) { P.o.doc = doc; P.args = { ...P.args, base: M.depart() }; P.neuf = { vue: cree.vue }; depart = empreinte(); ui.prets0 = prets.slice(); dire("Saved. It waits for you among your characters until it is finished."); return void rendre(); }
  M = null; history.replaceState(null, "", location.pathname + location.search); location.reload();
}
function quitter(suite) {
  const va = () => { fermer(); suite?.(); };
  if (!change()) return va();
  P.demande({ title: "Leave without saving?", sub: ident.name.trim(), mot: "Your changes are not saved yet. Leaving now loses them; a hit die already rolled stays rolled.", oui: ["Leave", va], non: ["Stay", () => {}] });
}
function fermer() {
  if (!M) return; M = null; cree = null; pontLa = false; veilleur?.disconnect(); clearTimeout(tl); clearTimeout(tc); P.creation?.fermeLesDes?.(); P.creation?.ferme(); R.classList.remove("seuil", "gere"); teinte(false); R.style.removeProperty("--vg-h"); removeEventListener("hashchange", surAdresse); removeEventListener("beforeunload", avantDePartir);
  hote().replaceChildren(); toast().hidden = true; avec = false; clearTimeout(tp); montre = tendu = ou = null; clearTimeout(tn); volet().hidden = true; loge().replaceChildren(); R.style.removeProperty("--vg-fw"); if (lire() !== undefined) history.replaceState(null, "", location.pathname + location.search); vaEn(0); P.ferme?.();
}
const avantDePartir = (ev) => { if (M && change()) { ev.preventDefault(); ev.returnValue = ""; } };

/** La couleur que le navigateur donne à ce qui entoure la page (la barre du haut d'un iPad) : celle du bandeau, le temps de Manage. */
function teinte(oui) {
  let m = document.querySelector('meta[name="theme-color"]'); if (!oui) return void m?.remove();
  if (!m) { m = el("meta", { name: "theme-color" }); document.head.append(m); } m.setAttribute("content", getComputedStyle(R).getPropertyValue("--noir").trim() || "#12171b");
}
/* Eric, 1/1/2027, deux captures de son iPad (Chrome) : une bande claire au-dessus du bandeau, puis le bandeau coupé en haut et la bande en bas.
   La fenêtre du navigateur a changé de taille (sa barre se replie) ou le clavier a poussé la page, et elle n'est pas revenue. Au toucher, la
   page de Manage ne défile jamais (c'est le corps qui défile) : tout décalage de la fenêtre est donc un accident, qu'on rattrape, sauf
   pendant qu'on écrit, où c'est le clavier qui le demande. La hauteur suit celle que la fenêtre dit avoir. */
let tcale = 0;
function cale() {
  clearTimeout(tcale); tcale = setTimeout(() => {
    if (!M || !matchMedia("(pointer:coarse)").matches || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || "")) return;
    R.style.setProperty("--vg-h", `${Math.max(innerHeight, R.clientHeight)}px`); if (scrollY || window.visualViewport?.offsetTop > 0) scrollTo(0, 0);
  }, 90);
}
for (const t of ["resize", "scroll", "orientationchange", "pageshow", "focusout"]) addEventListener(t, cale, { passive: true });
for (const t of ["resize", "scroll"]) window.visualViewport?.addEventListener(t, cale, { passive: true });
/** Ouvre la gestion sur le personnage de la fiche.
    @param {{ o: object, args: object, ecrire: Function, deLancer: Function, demande: Function, versLeBuilder?: Function, copie: boolean, mj: boolean, ferme?: Function }} porte */
export async function gestion(porte) {
  P = porte; ui = { id: null, vu: undefined, yTout: 0, tri: TRI0(), tr: TR0(), trDe: null, choix: new Map(), faits: new Map(), lus: new Set(), textes: {}, offre: new Map(), secs: new Set(porte.section ? [porte.section] : []), sel: porte.section || null, cours: null }; await ouvrir();
  R.classList.add("seuil", "gere"); teinte(true); cale(); avec = voulue && place(true).cote; ui.id = lire() || null; if (lire() === undefined) history.pushState(null, "", "#manage");
  addEventListener("hashchange", surAdresse); addEventListener("beforeunload", avantDePartir); vaEn(0); rendre();
}
/* les champs : l'identité suit à chaque lettre, la recherche filtre sans redessiner */
addEventListener("input", (ev) => {
  const c = ev.target; if (!M || !hote()?.contains(c)) return;
  if (c.dataset.k === "q") { ui.tr.texte = c.value; filtrerChoix(); return void enHaut(); }
  if (c.dataset.k === "sq") { ui.tri.texte = c.value; filtrerSorts(); return void enHaut(); }
  const q = c.dataset.id; if (!q) return; ident[q] = c.value; if (ev.isComposing) return;
  const a = c.selectionStart, b = c.selectionEnd; rendre(); const n = hote().querySelector(`[data-k="id|${q}"]`); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(a, b); } catch { /* sans sélection */ } }
});
addEventListener("change", (ev) => { const c = ev.target, k = c.dataset?.k || ""; if (!M || !hote()?.contains(c)) return; if (k.startsWith("mn|")) { ui.tri[k.slice(3)] = c.value; filtrerSorts(); } else if (k.startsWith("cm|")) { ui.tr[k.slice(3)] = c.value; filtrerChoix(); } });
addEventListener("pointerdown", (ev) => { touche = M ? ev.target.closest?.("#gestion button") || null : null; }, true);
addEventListener("keydown", (ev) => { if (M && (ev.key === "Enter" || ev.key === " ")) touche = ev.target.closest?.("#gestion button") || null; }, true);
let avale = false;   // le toucher qui éteint la fiche ne doit rien ouvrir dessous
addEventListener("click", (ev) => { if (avale) { avale = false; ev.preventDefault(); ev.stopPropagation(); } }, true);
addEventListener("click", (ev) => { const a = M && ev.target.closest?.("#gestion a[href^='#manage']"); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); const id = a.getAttribute("href").slice(8); aller(id ? decodeURIComponent(id) : null); });
/* Eric, 29/12 : « Les fenêtres de droite ne se réduisent pas quand tap en dehors ». Un toucher hors de la fiche allumée l'éteint ; hors
   de la page ouverte, de la liste, de la tête et de la barre, il referme la page. */
addEventListener("pointerdown", (ev) => {
  /* une carte ouverte par View est par-dessus tout : un toucher sur elle ou sur son voile ne regarde qu'elle */
  aReplier = false;
  if (!M || document.getElementById("veil")?.hidden === false || ev.target.closest?.("#gestion-mot") || carteOuverte() || ev.target.closest?.("[data-fc]")) return;
  const dans = (s) => ev.target.closest?.(s);
  if (dans("header") || dans(".vg-barre") || dans("#gestion-fiche")) return;
  /* hors de l'étape et de sa page : comme Done, on garde et on revient à toutes les étapes */
  if (ui.etape ? !dans(".vg-page") && !dans(".vg-tout .groupe") : ui.secs?.size && !dans(".vg-sec")) aReplier = true;   // au clic qui suit : redessiner maintenant perdrait ce toucher
});
let aReplier = false;
addEventListener("click", () => { if (!aReplier) return; aReplier = false; if (M && (ui.etape || ui.secs?.size)) fini(); });
addEventListener("keydown", (ev) => { if (!M || ev.key !== "Escape" || !document.getElementById("veil")?.hidden || carteOuverte()) return; if (avec && !lieu.cote) bascule(); else if (ui.id && !lieu.gd) aller(null); });
