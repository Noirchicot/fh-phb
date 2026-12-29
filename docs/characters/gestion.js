/* ══ LA GESTION DU PERSONNAGE, EN VUE GLOBALE ═══════════════════════════════════
   Eric, 28/12 au soir : « Pour modifier après coup on a pas de vue globale. Je préfère avoir une liste de tous les choix faits
   depuis la création. En cliquant on arrive dans des sous pages, qui proposent tous les choix sous forme de liste. On est plus en
   mode builder. » Puis, devant le prototype : « C'est ce que je veux pour manage character. Ça fait tout ! », « Quand tu cites les
   livres tj 3 lettres », « Fate's hand : FHD », « On doit pouvoir changer le nom le sexe et l'alignement aussi ».

   Une ligne par choix, une page par ligne. Les règles restent dans rejoue.js (le journal des niveaux, rejoué) : ici on dessine et
   on envoie ses gestes. Rien n'est écrit avant Save, sauf un dé de vie lancé : un jet se garde. Ce qui s'est choisi à la création
   (espèce, héritage, première classe) se lit ici et se change encore dans le builder. */
import { el } from "./ui.js";
import { montee } from "./rejoue.js";
import { MOTS, RANG, COUT } from "./monte.js";
import { sg } from "./ui.js";
import { FATE } from "./sources.js";
import { G } from "./coffre.js";
import { S } from "./etat.js";
import { journal } from "./ui.js";
import { lisJournal, avecJournal, niveauVide } from "./journal.js";

const R = document.documentElement, large = matchMedia("(min-width:1040px)"), IDENT = ["name", "gender", "alignment"];
let P = null;        // ce que la fiche nous tend : { o, args, ecrire, deLancer, versLeBuilder, copie, mj, ferme }
let M = null;        // le journal rejoué : une vue, des gestes
let ident = null, depart = "", ui = { id: null, vu: undefined, q: "", yTout: 0 }, occupe = false, tm = 0;
const hote = () => document.getElementById("gestion"), toast = () => document.getElementById("gestion-mot");
const pluriel = (n, m) => `${n} ${m}${n === 1 ? "" : "s"}`;
function dire(t) { const m = toast(); m.textContent = t; m.hidden = false; clearTimeout(tm); tm = setTimeout(() => { m.hidden = true; }, 4600); }
/** D'où vient une option : son livre en trois lettres, FHD pour Fate's Hand, SRD sinon. */
const source = (o) => o.livre || (/^(FHD|Fate.s Hand)\b/.test(o.sous || "") ? FATE[0] : "SRD");
const sansSource = (o) => (o.sous || "").replace(/^(FHD|Fate.s Hand)(, |\. | · )?/, "");
const empreinte = () => JSON.stringify([M.choix(), ident]);
const change = () => empreinte() !== depart;

/* ── les lignes : tout ce qui s'est choisi, dans l'ordre où Eric les a listées ── */
const DANS = (id) => { const q = id.split(":")[0]; return q === "pv" ? "pv" : ["points", "apprend", "skilled", "expert", "langues"].includes(q) ? "skills" : ["tours", "sorts", "ecole", "maitre1", "maitre2", "signature", "apprend"].includes(q) && !id.includes(":") ? "spells" : ["hausse", "style", "lecon", "liste", "un"].includes(q) || (q === "tours" && id.includes(":")) ? "feats" : "class"; };
const ditPris = (e) => (e.genre === "pv" ? (e.pris[0] === "die" ? `Rolled ${e.jet}` : e.pris[0] ? `Fixed, ${e.fixe}` : "") : e.genre === "points" ? `${e.libre} free${e.lie ? `, ${e.lie} bound` : ""}` : e.pris.join(", "));
const aFaire = (e, etat) => (etat === "attend" ? "" : e.genre === "points" ? (e.reste < 0 ? `${-e.reste} too many` : e.reste + e.resteLie > 0 && !e.facultatif ? `${e.reste + e.resteLie} to place` : "") : !e.bon ? (e.genre === "pv" ? "Fixed value or a roll" : e.genre === "scores" ? "Choose the ability scores" : e.pris.length ? `${e.n - e.pris.length} more to choose` : "To choose") : "");
function lignes() {
  const v = M.vue(), h = M.histoire(), hors = M.horsNiveau(), S = { identity: [], species: [], class: [], feats: [], skills: [], spells: [], abilities: [], pv: [], destiny: [] };
  const l = (sec, r) => { S[sec].push(r); return r; };
  l("identity", { id: "identity", val: ident.name.trim() || "No name", sub: [ident.gender, ident.alignment].map((x) => x.trim()).filter(Boolean).join(" · "), todo: ident.name.trim() ? "" : "Give a name" });
  l("species", { id: "species", val: v.espece, sub: "Chosen at creation" });
  const ouvert = h.find((n) => n.etat === "ouvert");
  l("class", { id: "classes", val: ouvert ? `${v.cls} → ${ouvert.classe} ${ouvert.k || ""}`.trim() : v.cls, sub: v.sub ? (Array.isArray(v.sub) ? v.sub.filter(Boolean).join(", ") : v.sub) : "", todo: ouvert?.ferme ? "This class is closed to this character" : "" });
  for (const n of h) {
    if (n.etat === "attend") { l("class", { id: `l${n.n}`, lab: `Lvl ${n.n}`, val: n.classe, sub: "Waits for the level before it", gris: true, n }); continue; }
    const etapes = n.etapes.filter((e) => e.genre !== "scores"), scores = n.etapes.find((e) => e.genre === "scores");
    for (const e of etapes) {
      const sec = e.id === "sous" || e.id === "groupe" ? "class" : DANS(e.id), todo = aFaire(e, n.etat) || (e.id === "hausse" && scores && !scores.bon ? "Choose its ability scores" : "");
      l(sec, { id: `l${n.n}-${e.id}`, lab: `Lvl ${n.n}`, val: ditPris(e) || (e.facultatif ? `${e.titre}: none` : e.titre), sub: [e.pris.length || e.genre === "points" || e.genre === "pv" ? e.titre : "", `${n.classe} ${n.k}`, e.id === "hausse" && scores?.pris.length ? scores.pris.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}) : null].map((x) => (x && typeof x === "object" ? Object.entries(x).map(([k, q]) => `${k} +${q}`).join(" / ") : x)).filter(Boolean).join(" · "), todo, n, e, scores: e.id === "hausse" ? scores : null });
    }
  }
  for (const d of v.dons) if (d.base || d.k !== undefined) l("feats", { id: `don-${d.nom}`, lab: d.base ? "Sheet" : "Added", val: d.nom, sub: d.sous || "", don: d });
  for (const d of v.retires) l("feats", { id: `retire-${d.k}`, lab: "Removed", val: d.nom, sub: "Taken off the sheet here", retire: d });
  if (hors?.quoi === "don") l("feats", { id: "add-feat", lab: "New", val: hors.etapes[0]?.pris[0] || "A feat to choose", sub: hors.note, todo: hors.pret ? "" : "Still to choose", hors });
  else l("feats", { id: "add-feat", val: "Add a feat", sub: "Outside the levels: a gift, a boon, a reward", plus: true });
  if (!S.skills.length) l("skills", { id: "skills", val: "On the sheet", sub: v.vers ? "Skill points come with a level" : "", sans: true });
  for (const x of v.echanges) l("spells", { id: `swap-${x.k}`, lab: "Swap", val: `${x.part.join(", ")} → ${x.vient.join(", ")}`, sub: x.classe, echange: x });
  if (hors?.quoi === "sorts") l("spells", { id: "swap", lab: "Swap", val: `${hors.classe}: in progress`, todo: hors.pret ? "" : "Choose what leaves and what comes", hors });
  else if (v.echangeables.length) l("spells", { id: "swap", val: "Swap a spell", sub: v.echangeables.map((x) => x.classe).join(", "), plus: true });
  l("abilities", { id: "abilities", val: v.caracs.map((c) => `${c.clef} ${c.score}`).join(" · "), sub: "" });
  if (v.destin) l("destiny", { id: "destiny", val: v.destin.nom || "No card", sub: `${pluriel(v.destin.eveils, "Arcane Awakening")} · Destiny Score ${v.destin.ici.score}`, todo: "" });
  const T = [["Identity", "identity"], ["Species", "species"], ["Classes & Subclasses", "class", `Level ${v.lvl}`], ["Feats & Inheritance", "feats"], ["Skills", "skills"], ["Spells", "spells"], ["Abilities", "abilities"], ["Hit Points", "pv"], ["Destiny", "destiny"]];
  return { v, h, hors, secs: T.map(([titre, k, note]) => ({ titre, note, rows: S[k] })).filter((s) => s.rows.length), par: Object.fromEntries(Object.values(S).flat().map((r) => [r.id, r])) };
}

/* ── les gestes : sur un niveau déjà gagné, on le rouvre, on change, et il se referme dès qu'il ne lui manque rien ── */
async function geste(g, n = null) {
  if (occupe) return; occupe = true;
  try {
    if (n && n.etat === "tenu") { const m = await M.geste({ quoi: "rouvre", n: n.n }); if (m) return void dire(m); }
    const m = await M.geste(g); if (m) dire(m);
    await tiens();
  } finally { occupe = false; rendre(); }
}
/** Tant que ce qui est ouvert est complet, il se valide : un niveau rouvert, puis ceux qui l'attendaient. */
async function tiens() { for (let i = 0; i < 24; i++) { const v = M.vue(); if (!v.cours || v.hors || !v.pret || (!v.rouvert && !auto)) return; if (await M.geste({ quoi: "confirme" })) return; } }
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
const titre = (t, sous) => el("h3", { cls: "vg-h" }, t, sous && el("small", {}, sous));
const groupe = (t, sous, lis) => el("div", { cls: "vg-g" }, t && titre(t, sous), el("ul", { cls: "p vg-ol" }, lis));

/* ── les pages ── */
function pageListe(r, e = r.e, n = r.n, id = e.id) {
  const pose = (noms) => geste({ quoi: "pose", id, noms }, n), plein = e.n > 1 && e.pris.length >= e.n, rangs = [...new Set(e.options.map((o) => o.rang).filter((x) => x !== undefined))].sort((a, b) => a - b);
  const une = (o) => { const on = e.pris.includes(o.nom); return el("li", { "data-nom": o.nom.toLowerCase() }, option({ k: `o|${id}|${o.nom}`, nom: o.nom, src: source(o), lignes: [sansSource(o), on || !o.x ? o.x : null], non: o.non || (!on && plein ? "" : ""), pris: on, ferme: Boolean(o.non) || (!on && plein), dire: o.non || `${pluriel(e.n, "choice")} at most: take one back first.`,
    on: () => pose(on ? (e.n === 1 ? (e.facultatif ? [] : e.pris) : e.pris.filter((x) => x !== o.nom)) : e.n === 1 ? [o.nom] : [...e.pris, o.nom]) })); };
  const corps = [e.options.length > 12 && el("label", { cls: "vg-q" }, el("span", {}, "Find"), el("input", { type: "search", "data-k": "q", value: ui.q, placeholder: "A name", autocomplete: "off", spellcheck: "false" }))];
  if (rangs.length > 1) for (const x of rangs) corps.push(groupe(x ? `Level ${x}` : "Cantrips", `${e.pris.filter((p) => e.options.find((o) => o.nom === p)?.rang === x).length} chosen`, e.options.filter((o) => o.rang === x).map(une)));
  else corps.push(groupe("", "", e.options.map(une)));
  corps.push(el("p", { cls: "vg-note vg-rien", hidden: true }, "No such name here."));
  if (e.oubli) corps.push(groupe(e.oubli.titre, e.oubli.pris.length ? `${e.oubli.pris.join(", ")} leaves` : "Optional: one leaves, one more is yours to choose", e.oubli.options.map((o) => { const on = e.oubli.pris.includes(o.nom); return el("li", {}, option({ k: `o|${e.oubli.id}|${o.nom}`, nom: o.nom, lignes: [o.sous], pris: on, on: () => geste({ quoi: "pose", id: e.oubli.id, noms: on ? [] : [o.nom] }, n) })); })));
  if (r.scores) corps.push(pageScores(r.scores, n));
  return { titre: e.titre, dit: n ? `${n.classe} ${n.k}, level ${n.n}` : "", intro: [e.mot, e.n > 1 ? `${e.pris.length} of ${e.n} chosen.` : ""].filter(Boolean).join(" "), corps };
}
function pageScores(e, n) {
  const plus = (k) => e.pris.filter((x) => x === k).length, reste = e.n - e.pris.length;
  return groupe("Ability scores", `${reste} of ${e.n} left to place`, e.noms.map((nom, i) => { const k = e.clefs[i]; return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, nom), el("small", {}, plus(k) ? `${e.abil[i]} + ${plus(k)}` : "")),
    pas(`sc|${k}`, String(e.abil[i] + plus(k)), plus(k) ? () => { const l = e.pris.slice(); l.splice(l.indexOf(k), 1); geste({ quoi: "pose", id: e.id, noms: l }, n); } : null, reste && e.abil[i] + plus(k) < e.max ? () => geste({ quoi: "pose", id: e.id, noms: [...e.pris, k] }, n) : null, nom))); }));
}
const ICO = [0, 1, 2, 3];
function pagePoints(r) {
  const e = r.e, n = r.n, prix = (t) => COUT[RANG[t]];
  const rang = (o) => {
    if (o.genre === "language") return el("li", {}, option({ k: `pt|${o.nom}`, nom: o.nom, lignes: ["Language, 1 point"], pris: Boolean(o.plus), ferme: !o.plus && !o.monte, dire: o.non || "No free point left: take one back first.", on: () => geste({ quoi: "points", nom: o.nom, rangs: o.plus ? 0 : 1 }, n) }));
    const ici = o.r + o.plus, bourse = e.reste + (e.parmi.includes(o.nom) ? e.resteLie : 0);
    return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, o.nom), el("small", {}, [o.ab, o.r && o.plus ? `was ${MOTS[RANG[o.r]]}` : "", e.parmi.includes(o.nom) ? "bound points go here" : ""].filter(Boolean).join(" · "))),
      el("span", { cls: "vg-t", role: "group", "aria-label": `${o.nom}: ${MOTS[RANG[ici]]}` }, ICO.map((nom, t) => { const non = t < o.r ? `${o.nom} was ${MOTS[RANG[o.r]]} before this level: it cannot go lower here.` : t > (o.haut ?? 2) ? o.non || "Expert is not open to this character yet." : t > ici && prix(t) - prix(ici) > bourse ? `${MOTS[RANG[t]]} costs ${pluriel(prix(t) - prix(ici), "point")} more: ${bourse} left.` : "";
        return bouton("vg-tb ic", `pt|${o.nom}|${t}`, () => (t === ici ? null : non ? dire(non) : geste({ quoi: "points", nom: o.nom, rangs: t - o.r }, n)), { "aria-pressed": String(t === ici && t > 0), "aria-current": t === ici ? "true" : null, "aria-disabled": non && t !== ici ? "true" : null, "aria-label": MOTS[RANG[t]], title: MOTS[RANG[t]] }, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" })); }))));
  };
  return { titre: "Skill points", dit: `${n.classe} ${n.k}, level ${n.n}`, intro: `${e.reste < 0 ? `${-e.reste} too many` : `${e.reste} free`}${e.lie ? `, ${e.resteLie} bound` : ""} left to place. Novice costs 1 point, Adept 2, Expert 4.${e.lie ? ` Bound points go to ${e.parmi.join(", ")} first.` : ""}`,
    corps: [el("p", { cls: "vg-leg" }, ICO.map((nom, t) => el("span", {}, el("i", { cls: `vg-rg r${t}`, "aria-hidden": "true" }), MOTS[RANG[t]]))), ...e.groupes.map(([t, l]) => groupe(t, "", l.map(rang)))] };
}
function pagePv(r) {
  const e = r.e, n = r.n, total = (x) => `${sg(e.con)} from Constitution: ${Math.max(1, x + e.con)} Hit Points`, lance = e.jet !== null;
  const jette = async () => { if (occupe) return; occupe = true; try { if (n.etat === "tenu") await M.geste({ quoi: "rouvre", n: n.n }); await M.geste({ quoi: "pv", pv: "die" }); await tiens(); const m = await gardeLesDes(); if (m) dire(m); } finally { occupe = false; rendre(); } };
  return { titre: "Hit Points", dit: `${n.classe} ${n.k}, level ${n.n}`, intro: "The fixed value, or one roll of the die. A roll is kept for good, and it goes to the game log.",
    corps: [groupe("", "", [el("li", {}, option({ k: "pv|fixed", nom: `Take ${e.fixe}`, lignes: [total(e.fixe)], pris: e.pris[0] === "fixed", ferme: lance, dire: "The die was rolled: its result is kept.", on: () => geste({ quoi: "pv", pv: "fixed" }, n) })),
      el("li", {}, option({ k: "pv|die", nom: lance ? `The die says ${e.jet}` : `Roll the d${e.de}`, lignes: [lance ? total(e.jet) : "One roll, and you keep it."], pris: lance, ferme: lance, dire: "The die was rolled: its result is kept.", on: jette }))])] };
}
function pageClasses(L) {
  const { v, h } = L, ouvert = h.find((n) => n.etat === "ouvert"), neuf = ouvert?.neuf ? ouvert : null, attendent = h.some((n) => n.etat === "attend");
  const monte = (classe) => { if (v.cours && !v.rouvert && !neuf) return dire("Finish what is open first."); if (ouvert && !neuf) return dire(`Level ${ouvert.n} is open: finish its choices first.`); geste({ quoi: "classe", classe }); };
  const baisse = (c) => { if (neuf?.classe === c.nom) return geste({ quoi: "defait", n: neuf.n }); if (ouvert) return dire(`Level ${ouvert.n} is open: finish its choices first.`); geste({ quoi: "retire", classe: c.nom }); };
  const sous = h.flatMap((n) => (n.etapes || []).filter((e) => e.id === "sous" || e.id === "groupe").map((e) => ({ n, e })));
  return { titre: "Classes & Subclasses", dit: `Level ${v.lvl}`, intro: "Plus gains a level in a class, minus takes back the last one gained here. Each level then lists its own choices on the left.",
    corps: [groupe("Your classes", "", v.classes.siennes.map((c) => { const k = c.n + (neuf?.classe === c.nom ? 1 : 0), moins = neuf?.classe === c.nom || c.moins; return el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, c.nom), el("small", {}, [c.sous, c.groupe].filter(Boolean).join(", ") || (moins ? "" : "Its levels came with the sheet"))),
      pas(`lvl|${c.nom}`, String(k), moins ? () => baisse(c) : null, v.vers && !c.plein && !neuf && !attendent ? () => monte(c.nom) : null, c.nom))); }).concat(neuf && !v.classes.siennes.some((c) => c.nom === neuf.classe) ? [el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, neuf.classe), el("small", {}, "New class")), pas(`lvl|${neuf.classe}`, "1", () => geste({ quoi: "defait", n: neuf.n }), null, neuf.classe)))] : [])),
      ...sous.map(({ n, e }) => groupe(e.titre, `${n.classe} ${n.k}, level ${n.n}`, e.options.map((o) => el("li", {}, option({ k: `o|${n.n}|${e.id}|${o.nom}`, nom: o.nom, src: source(o), lignes: [sansSource(o), e.pris.includes(o.nom) ? o.x : null], non: o.non, pris: e.pris.includes(o.nom), ferme: Boolean(o.non), on: () => geste({ quoi: "pose", id: e.id, noms: [o.nom] }, n) }))))),
      v.vers && v.classes.autres.length > 0 && groupe("Add a class", "", v.classes.autres.map((c) => el("li", {}, option({ k: `add|${c.nom}`, nom: c.nom, lignes: [c.donne ? `Gives: ${c.donne}` : "Gives its Hit Point Die and its level 1 features"], non: c.non, ferme: Boolean(c.non) || Boolean(neuf) || attendent, dire: c.non || "Finish the level you started first.", plus: true, on: () => monte(c.nom) })))),
      P.versLeBuilder && note("The first class and its level 1 choices were made at creation. ", el("button", { cls: "vg-lien", type: "button", on: () => quitter(P.versLeBuilder) }, "Change them in the builder"))] };
}
function pageDon(r) {
  const d = r.don;
  return { titre: d.nom, dit: d.sous || "", intro: d.base ? "This feat came with the sheet. Removing it takes its benefits off; you can put it back from this list." : "This feat was added here, outside the levels.",
    corps: [groupe("", "", [el("li", {}, option({ k: "don|ote", nom: d.base ? "Remove this feat" : "Take it back", lignes: [d.base ? "It leaves the sheet" : "As if it had never been added"], on: () => { aller(null); geste(d.base ? { quoi: "lache", nom: d.nom } : { quoi: "efface", k: d.k }); } }))])] };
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
  return { titre: "Abilities", dit: v.caracs.map((c) => `${c.clef} ${c.score}`).join(" · "), intro: "Scores come from creation and from the feats of your levels. Something else can change one: say what it is.",
    corps: [groupe("", "", v.caracs.map((c) => el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, c.nom), el("small", {}, [`${c.depart} at the start`, ...c.niveaux.map((x) => `${sg(x.plus)} at level ${x.n}${x.don ? ` (${x.don})` : ""}`), ...c.evenements.map((x) => `${sg(x.plus)} ${x.note}`), c.porte !== c.score ? `${c.porte} with what is worn` : ""].filter(Boolean).join(" · "))), el("span", { cls: "vg-fin" }, el("b", {}, String(c.score)), el("small", {}, sg(c.mod))))))),
      v.caracs.some((c) => c.evenements.length) && groupe("What changed a score", "", v.caracs.flatMap((c) => c.evenements.map((x) => el("li", {}, option({ k: `ev|${x.k}`, nom: `${c.nom} ${sg(x.plus)}`, lignes: [x.note, "Touch to take it back"], on: () => geste({ quoi: "efface", k: x.k }) }))))),
      titre("Change a score", "A magic item, a boon, a curse"), el("ul", { cls: "p vg-ol" }, el("li", {}, el("div", { cls: "vg-ch vg-ev" }, el("label", {}, el("span", {}, "Score"), qui), el("label", {}, el("span", {}, "By"), combien), el("label", { cls: "long" }, el("span", {}, "What changed it"), dou)))),
      el("p", { cls: "vg-act" }, bouton("btn ok", "ev|va", () => geste({ quoi: "evenement", ab: qui.value, plus: Number(combien.value), note: dou.value }), {}, "Add this change"))] };
}
function pageDestin(L) {
  const d = L.v.destin;
  return { titre: "Destiny", dit: d.nom || "No card", intro: `Destiny Score ${d.ici.score}, Potency ${d.ici.puissance}. Changing the card changes its ability and its Vibrations.`,
    corps: [groupe("Arcane Awakenings", "", [el("li", {}, el("div", { cls: "vg-r" }, el("span", {}, el("b", {}, "Awakenings"), el("small", {}, `Each one adds 1 to the Destiny Score · ${d.depart.eveils} at the start`)), pas("eveil", String(d.eveils), d.eveils > 0 ? () => geste({ quoi: "eveils", n: d.eveils - 1 }) : null, d.eveils < 20 ? () => geste({ quoi: "eveils", n: d.eveils + 1 }) : null, "Arcane Awakenings")))]),
      groupe("Arcana", "", d.cartes.map((c) => el("li", {}, option({ k: `arc|${c.clef}`, nom: c.nom, src: FATE[0], lignes: [[c.clef, c.carac].filter(Boolean).join(" · ")], pris: c.clef === d.clef, on: () => geste({ quoi: "arcane", arc: c.clef }) }))))] };
}
function pageIdentite() {
  const champ = (q, lab, aide) => el("li", {}, el("label", { cls: "vg-ch" }, el("span", {}, lab), el("input", { type: "text", value: ident[q], maxlength: 200, autocomplete: "off", spellcheck: "false", "data-k": `id|${q}`, "data-id": q, placeholder: aide })));
  return { titre: "Identity", dit: "", intro: "Name, gender and alignment are yours to change at any time.", corps: [el("ul", { cls: "p vg-ol" }, champ("name", "Name", ""), champ("gender", "Gender", "As you wish"), champ("alignment", "Alignment", "Neutral Good, Chaotic Neutral…"))] };
}
function pageEspece(L) {
  return { titre: "Species", dit: L.v.espece, intro: P.copie ? `This sheet was copied at level ${L.v.base}: what was chosen at its creation is not written in it, so it does not change here.` : "Species, lineage, background and Inheritance were chosen at creation.",
    corps: [P.versLeBuilder && el("p", { cls: "vg-act" }, bouton("btn", "builder", () => quitter(P.versLeBuilder), {}, "Change them in the builder"))] };
}
function page(L, id) {
  const r = L.par[id];
  if (id === "identity") return pageIdentite();
  if (id === "species") return pageEspece(L);
  if (id === "classes") return pageClasses(L);
  if (id === "abilities") return pageCaracs(L);
  if (id === "destiny") return pageDestin(L);
  if (id === "add-feat") return pageHors(r, L, "don");
  if (id === "swap") return pageHors(r, L, "sorts");
  if (r.don) return pageDon(r);
  if (r.retire) return pageRetire(r);
  if (r.echange) return { titre: "Spell swap", dit: r.echange.classe, intro: `${r.echange.part.join(", ")} left, ${r.echange.vient.join(", ")} came.`, corps: [groupe("", "", [el("li", {}, option({ k: "swap|ote", nom: "Undo this swap", lignes: ["The spells go back to what they were"], on: () => { aller(null); geste({ quoi: "efface", k: r.echange.k }); } }))])] };
  if (r.gris) return { titre: `Level ${r.n.n}`, dit: r.n.classe, intro: "This level waits: the one before it has a choice left to make. Its own choices are kept and come back as soon as that one is complete.", corps: [] };
  if (r.sans) return { titre: "Skills", dit: "", intro: "Skill tiers came with the sheet. Skill points come with each level gained here, and are placed on that level's line.", corps: [] };
  if (r.e.genre === "points") return pagePoints(r);
  if (r.e.genre === "pv") return pagePv(r);
  return pageListe(r);
}

/* ── la fiche, à droite. Eric, 29/12 : « Rajoute une sheet view, qui se met à droite. On peut l'allumer l'éteindre » ──
   Ce que le journal rejoué donne en ce moment, enregistré ou non : les nombres sont ceux de la fiche, pas un calcul d'ici. */
const AVEC = "fh-gestion-fiche";
let avec = (() => { try { return localStorage.getItem(AVEC) === "1"; } catch { return false; } })();
function bascule() { avec = !avec; try { localStorage.setItem(AVEC, avec ? "1" : "0"); } catch { /* sans stockage, le temps de la visite */ } rendre(); }
function fiche(L) {
  const f = M.ficheEnCours(), v = L.v, bloc = (t, ...x) => el("div", { cls: "vg-fb" }, el("h3", {}, t), ...x), tenus = (o) => Object.entries(o || {}).filter(([, x]) => x[1]), outils = (f.tools || []).filter((x) => x[3]).map(([nom, , bonus, r]) => [nom, [bonus, r]]);
  const rang = ([nom, x]) => el("li", {}, el("i", { cls: `vg-rg r${RANG.indexOf(x[1])}`, "aria-hidden": "true" }), el("span", {}, nom), el("b", {}, sg(x[0])));
  const comp = tenus(f.sk);
  return el("aside", { cls: "vg-fiche", "aria-label": "Sheet view" }, el("div", { cls: "p" },
    el("div", { cls: "vg-ft" }, el("div", {}, el("h2", {}, ident.name.trim() || v.nom), el("p", {}, [v.espece, ident.gender, ident.alignment].map((x) => x.trim()).filter(Boolean).join(" · ")), el("p", {}, f.cls)), bouton("tch vg-fx", "sheetview-x", bascule, { "aria-label": "Hide the sheet view" }, "×")),
    el("div", { cls: "vg-f3" }, [["Level", f.lvl], ["Prof.", sg(f.pb)], ["Hit Points", f.max]].map(([q, x]) => el("span", {}, el("small", {}, q), el("b", {}, String(x))))),
    el("div", { cls: "vg-f6" }, v.caracs.map((c, i) => el("span", {}, el("small", {}, c.clef), el("b", {}, sg(Math.floor((f.abil[i] - 10) / 2))), el("i", {}, String(f.abil[i]))))),
    el("div", { cls: "vg-f3" }, [["Armor", f.ac], ["Initiative", sg(f.init)], v.destin ? ["Destiny", v.destin.ici.score] : ["Speed", f.speed]].map(([q, x]) => el("span", {}, el("small", {}, q), el("b", {}, String(x))))),
    bloc("Skills", comp.length ? el("ul", { cls: "vg-fl" }, comp.map(rang)) : el("p", {}, "None yet")), outils.length > 0 && bloc("Tools", el("ul", { cls: "vg-fl" }, outils.map(rang))),
    bloc("Feats", el("p", {}, v.dons.map((d) => d.nom).join(", ") || "None")), f.train?.[3] && bloc("Languages", el("p", {}, f.train[3])),
    v.destin && bloc("Destiny", el("p", {}, v.destin.nom ? `${v.destin.nom} · ${v.destin.carac}` : "No card"), el("p", {}, pluriel(v.destin.eveils, "Arcane Awakening"))),
    el("p", { cls: "vg-fn" }, "It follows your choices as you make them, saved or not.")));
}

/* ── dessiner ── */
function ligne(r, id) {
  return el("a", { cls: `vg-l${r.lab ? " et" : ""}${r.gris ? " gris" : ""}${r.plus ? " plus" : ""}`, href: `#manage/${encodeURIComponent(r.id)}`, "aria-current": r.id === id ? "true" : null, "data-k": `l|${r.id}` },
    r.lab && el("span", { cls: "e" }, r.lab), el("span", {}, el("b", {}, r.val), r.sub && el("small", {}, r.sub), r.todo && el("small", { cls: "td" }, r.todo)), el("i", { "aria-hidden": "true" }, "›"));
}
function filtrer() {
  const q = ui.q.trim().toLowerCase(); let vus = 0; const gs = hote().querySelectorAll(".vg-page .vg-g"); if (!hote().querySelector(".vg-q")) return;
  gs.forEach((g) => { let n = 0; g.querySelectorAll("li[data-nom]").forEach((li) => { const ok = !q || li.dataset.nom.includes(q); li.hidden = !ok; if (ok) n++; }); if (g.querySelector("li[data-nom]")) { g.hidden = !n; vus += n; } });
  const rien = hote().querySelector(".vg-rien"); if (rien) rien.hidden = vus > 0;
}
function rendre() {
  const h = hote(); if (!h || !M) return;
  const L = lignes(); if (ui.id && !L.par[ui.id]) ui.id = null;
  const id = ui.id, nouvelle = id !== ui.vu, avant = ui.vu, foyer = document.activeElement?.getAttribute?.("data-k"), y = scrollY, yt = h.querySelector(".vg-tout")?.scrollTop || 0;
  if (nouvelle) ui.q = "";
  const todos = Object.values(L.par).filter((r) => r.todo).length, ch = change(), p = id && page(L, id);
  h.className = `accueil vg${id ? " vg-ouvert" : ""}${ch ? " vg-modifie" : ""}${avec ? " vg-avec" : ""}`;
  h.replaceChildren(
    el("header", { cls: "ink" }, el("div", {}, el("div", { cls: "chemin" }, el("span", { cls: "marque" }, "Sowlreach")), el("h1", {}, P.mj ? "Manage this character" : "Manage my character"), el("p", {}, `${ident.name.trim() || L.v.nom}, level ${L.v.lvl}`)),
      el("div", { cls: "droite" }, bouton("btn vg-vf", "sheetview", bascule, { "aria-pressed": String(avec), title: "Show or hide the sheet beside your choices" }, el("span", { cls: "vg-lg" }, "Sheet view"), el("span", { cls: "vg-et" }, "View")), bouton("btn", "fiche", () => quitter(), {}, el("span", { cls: "vg-lg" }, "Back to the sheet"), el("span", { cls: "vg-et" }, "Sheet")), bouton("astre", "lum", () => document.getElementById("astre")?.click(), { "aria-label": "Switch between day and night" }, el("span")))),
    el("div", { cls: `vg-deux${id ? " vg-ouvert" : ""}` },
      el("section", { cls: "vg-tout", "aria-label": "Every choice made since creation" }, el("p", { cls: `libre${todos ? " td" : ""}` }, todos ? `${pluriel(todos, "choice")} left to make: ${todos === 1 ? "it is" : "they are"} written in red.` : "Every choice made since creation. Touch a line to change it."),
        L.secs.map((g) => el("div", { cls: "groupe" }, el("h2", {}, g.titre, g.note && el("small", {}, g.note)), el("ul", { cls: "p vg-ll" }, g.rows.map((r) => el("li", {}, r.sans ? el("span", { cls: "vg-l sans" }, el("span", {}, el("b", {}, r.val), r.sub && el("small", {}, r.sub))) : ligne(r, id)))))),
        P.autres?.length > 0 && el("div", { cls: "groupe vg-autres" }, el("h2", {}, "More"), el("ul", { cls: "p vg-ll" }, P.autres.map(([mot, sous, on], i) => el("li", {}, bouton("vg-l", `autre|${i}`, () => quitter(on), {}, el("span", {}, el("b", {}, mot), el("small", {}, sous)), el("i", { "aria-hidden": "true" }, "›"))))))),
      p ? el("section", { cls: "vg-page", "aria-labelledby": "vg-titre" }, el("div", { cls: "vg-tete" }, el("a", { cls: "btn vg-ret", href: "#manage", "data-k": "ret" }, "‹ All choices"), el("div", {}, el("h2", { id: "vg-titre", tabindex: "-1" }, p.titre), p.dit && el("p", {}, p.dit))), p.intro && el("p", { cls: "libre" }, p.intro), p.corps)
        : el("section", { cls: "vg-page vg-vide" }, el("div", { cls: "p" }, el("h2", {}, ident.name.trim() || L.v.nom), el("p", {}, `Level ${L.v.lvl} · ${L.v.espece} · ${L.v.cls}`), el("p", { cls: "so" }, "Every choice made since creation is listed on the left. Touch a line: its page opens here, with all its options as a list."))),
      avec && fiche(L)),
    ch && el("div", { cls: "vg-barre ink" }, el("div", {}, el("span", {}, el("b", {}, "Changes"), el("small", { cls: todos ? "td" : null }, todos ? `${pluriel(todos, "choice")} left before saving` : "Not saved yet")),
      el("span", { cls: "vg-bb" }, bouton("btn", "undo", defaire, {}, "Undo all"), bouton("btn ok", "save", sauver, { disabled: Boolean(todos) || occupe }, "Save")))));
  filtrer(); ui.vu = id;
  const tout = h.querySelector(".vg-tout");
  if (!nouvelle) { scrollTo(0, y); if (tout) tout.scrollTop = yt; const b = foyer && h.querySelector(`[data-k="${CSS.escape(foyer)}"]`); if (b && !b.disabled) b.focus({ preventScroll: true }); return; }
  if (large.matches) { scrollTo(0, Math.min(y, Math.max(0, h.querySelector(".vg-deux").getBoundingClientRect().top + scrollY - 12))); if (tout) tout.scrollTop = yt; }
  else if (id) { if (!avant) ui.yTout = y; scrollTo(0, 0); } else scrollTo(0, avant ? ui.yTout : 0);
  if (avant === undefined) return;
  (id ? document.getElementById("vg-titre") : h.querySelector(`[data-k="${CSS.escape(`l|${avant}`)}"]`))?.focus({ preventScroll: true });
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
  return vu ? P.ecrisSeul(avecJournal(P.o.doc, j)) : null;
}
async function ouvrir() { M = await montee({ ...P.args, doc: structuredClone(P.o.doc), boites: G.boites, jet: (x) => S.auto && journal.jet?.(x) }); ident = Object.fromEntries(IDENT.map((q) => [q, P.o.doc[q] || ""])); depart = empreinte(); }
async function defaire() { if (occupe) return; occupe = true; try { await ouvrir(); dire("Back to what was saved."); } finally { occupe = false; rendre(); } }
async function sauver() {
  if (occupe) return; occupe = true; rendre();
  const doc = { ...M.doc() }; for (const q of IDENT) { const x = ident[q].trim().slice(0, 200); if (x || q !== "name") doc[q] = x; }
  const m = await P.ecrire(doc, M.livres()); occupe = false;
  if (m) { dire(m); return void rendre(); }
  M = null; history.replaceState(null, "", location.pathname + location.search); location.reload();
}
function quitter(suite) {
  const va = () => { fermer(); suite?.(); };
  if (!change()) return va();
  P.demande({ title: "Leave without saving?", sub: ident.name.trim(), mot: "Your changes are not saved yet. Leaving now loses them; a hit die already rolled stays rolled.", oui: ["Leave", va], non: ["Stay", () => {}] });
}
function fermer() {
  if (!M) return; M = null; R.classList.remove("seuil", "gere"); removeEventListener("hashchange", surAdresse); removeEventListener("beforeunload", avantDePartir);
  hote().replaceChildren(); toast().hidden = true; if (lire() !== undefined) history.replaceState(null, "", location.pathname + location.search); scrollTo(0, 0); P.ferme?.();
}
const avantDePartir = (ev) => { if (M && change()) { ev.preventDefault(); ev.returnValue = ""; } };

/** Ouvre la gestion sur le personnage de la fiche.
    @param {{ o: object, args: object, ecrire: Function, deLancer: Function, demande: Function, versLeBuilder?: Function, copie: boolean, mj: boolean, ferme?: Function }} porte */
export async function gestion(porte) {
  P = porte; ui = { id: null, vu: undefined, q: "", yTout: 0 }; await ouvrir();
  R.classList.add("seuil", "gere"); ui.id = lire() || null; if (lire() === undefined) history.pushState(null, "", "#manage");
  addEventListener("hashchange", surAdresse); addEventListener("beforeunload", avantDePartir); scrollTo(0, 0); rendre();
}
/* les champs : l'identité suit à chaque lettre, la recherche filtre sans redessiner */
addEventListener("input", (ev) => {
  const c = ev.target; if (!M || !hote()?.contains(c)) return;
  if (c.dataset.k === "q") { ui.q = c.value; return void filtrer(); }
  const q = c.dataset.id; if (!q) return; ident[q] = c.value; if (ev.isComposing) return;
  const a = c.selectionStart, b = c.selectionEnd; rendre(); const n = hote().querySelector(`[data-k="id|${q}"]`); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(a, b); } catch { /* sans sélection */ } }
});
addEventListener("click", (ev) => { const a = M && ev.target.closest?.("#gestion a[href^='#manage']"); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); const id = a.getAttribute("href").slice(8); aller(id ? decodeURIComponent(id) : null); });
addEventListener("keydown", (ev) => { if (!M || ev.key !== "Escape" || large.matches || !document.getElementById("veil")?.hidden) return; if (avec) bascule(); else if (ui.id) aller(null); });
