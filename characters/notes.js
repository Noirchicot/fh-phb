/* Les notes du personnage (Eric, 31/12) : son histoire, ses contacts et les factions, ses sidekicks et ses familiers en
   statblocks, ses notes libres. Les contacts et les notes se cherchent par thème : qui, où, quoi. Chaque note peut partir au
   journal de la table. Tout se garde avec l'état de jeu, sous `N`, à côté de S, D et G.

   Un sidekick ou un familier est un statblock (statblock.js) : la fiche le dessine et lance ses dés, et l'écrit dans le
   format d'Eric pour AboveVTT, ou en page HTML. Un sidekick a aussi un Gear et un Pack : ceux de la fiche, qu'on lui prête
   (coffre.js, `chez`). */
import { el, sg, rnd, show, open, close, card, btn, journal } from "./ui.js";
import { F } from "./etat.js";
import { avec } from "./menu.js";
import SRD from "./srd.js";
import IDS from "./sorts-ids.js";
import { AB, LIGNES, vide, sain, mod, caDe, pvDe, initDe, sauvegardes, competences, sectionsDe, morceaux, sansBalises, lire, htmlAbove, htmlPage, enTexte } from "./statblock.js";

/** tab : la partie ouverte ; bg : son histoire ; contacts, notes : { id, nom, who, where, what, x } (un contact dit aussi sa
    `sorte`, contact ou faction) ; side, fam : { id, sb, pv } (sb : le statblock ; pv : ses points de vie du moment ; un sidekick
    garde aussi `G`, ce qu'il porte). */
export const N = { tab: 0, bg: "", contacts: [], notes: [], side: [], fam: [], formes: { connues: [], objets: {}, perso: [] } };
const PARTIES = [["bg", "Background"], ["contacts", "Contacts"], ["side", "Sidekicks"], ["fam", "Familiars"], ["notes", "Notes"], ["formes", "Animal forms"]]; // la dernière : un rang gardé par une fiche d'avant reste le même
/* les formes animales (Eric, 02/01) : pour qui a Wild Shape, et lui seul */
const parties = () => PARTIES.filter(([k]) => k !== "formes" || F.traits.some(([, l]) => l.some(([n]) => n === "Wild Shape")));
const SORTE = { side: { un: "sidekick", une: "a sidekick", titre: "Sidekicks" }, fam: { un: "familiar", une: "a familiar", titre: "Familiars" } };
/* ce que la campagne garde tient dans 200 000 caractères, tout compris : les notes s'arrêtent bien avant */
const LONG = { bg: 12000, x: 6000, nom: 80, theme: 200, fiches: 300, compagnons: 12, formes: 24, tout: 110000 };
let outils = { page: () => {}, gear: null, porteur: () => null };
let ouvert = null; // le sidekick ou le familier dont on lit le statblock
const cherche = { contacts: { q: "", theme: "" }, notes: { q: "", theme: "" } };

/* ── garder ── */
const txt = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const neuf = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return a[0].toString(36) + a[1].toString(36); };
const fiche = (x, contact) => ({ id: txt(x?.id, 20) || neuf(), ...(contact ? { sorte: x?.sorte === "faction" ? "faction" : "contact" } : {}), nom: txt(x?.nom, LONG.nom), who: txt(x?.who, LONG.theme), where: txt(x?.where, LONG.theme), what: txt(x?.what, LONG.theme), x: txt(x?.x, LONG.x) });
const compagnon = (x, gear) => ({ id: txt(x?.id, 20) || neuf(), sb: sain(x?.sb), pv: Number.isFinite(x?.pv) ? Math.max(0, Math.round(x.pv)) : null, ...(gear && x?.G && typeof x.G === "object" ? { G: x.G } : {}) });
const sansDoublon = (l) => [...new Set((Array.isArray(l) ? l : []).filter((x) => typeof x === "string").map((x) => x.slice(0, 60)))].slice(0, 120);
/** Les formes : celles qu'il connaît, par leur nom ; ses objets qu'il compte ou non, s'il en a décidé ; les statblocks d'un autre livre. */
const formesDe = (x) => ({ connues: sansDoublon(x?.connues), objets: Object.fromEntries(Object.entries(x?.objets && typeof x.objets === "object" ? x.objets : {}).filter(([, v]) => typeof v === "boolean").slice(0, 60)), perso: liste(x?.perso, LONG.formes, (y) => ({ id: txt(y?.id, 20) || neuf(), sb: sain(y?.sb) })) });
const liste = (l, n, f) => (Array.isArray(l) ? l.slice(0, n).map(f) : []);
/** Les notes du personnage ouvert : ce que la campagne a gardé, remis en forme. @param o ce que la fiche prête : `page` la
    redessine, `gear(id)` ouvre le Gear d'un sidekick, `porteur()` dit celui dont le Gear est ouvert */
export function initNotes(garde, o) {
  const g = garde && typeof garde === "object" ? garde : {};
  outils = o; ouvert = null; for (const c of Object.values(cherche)) c.q = c.theme = "";
  Object.assign(N, { tab: Math.max(0, Math.min(PARTIES.length - 1, Math.round(Number(g.tab)) || 0)), bg: txt(g.bg, LONG.bg), contacts: liste(g.contacts, LONG.fiches, (x) => fiche(x, true)), notes: liste(g.notes, LONG.fiches, (x) => fiche(x, false)),
    side: liste(g.side, LONG.compagnons, (x) => compagnon(x, true)), fam: liste(g.fam, LONG.compagnons, (x) => compagnon(x, false)), formes: formesDe(g.formes) });
}
/** Un changement se garde s'il tient dans la place des notes ; sinon il est défait, et on le dit. */
function garde(change, defaire) {
  change();
  if (JSON.stringify(N).length <= LONG.tout) { outils.page(); return true; }
  defaire(); outils.page();
  card({ title: "The notes are full", body: [el("p", {}, "This change does not fit: the campaign keeps a limited amount of notes for each character. Shorten or delete a note, then try again.")], acts: [btn("OK", "ok", close)] });
  return false;
}
/** Change les formes animales (formes-ecran.js) ; faux quand les notes sont pleines, et rien n'a changé. */
export function gardeLesFormes(change) { const avant = JSON.parse(JSON.stringify(N.formes)); return garde(() => { change(N.formes); N.formes = formesDe(N.formes); }, () => { N.formes = avant; }); }
/** Les sidekicks, pour le Gear : son nom, sa Force, ce qu'il porte, et où le reposer. */
export const sidekicks = () => N.side.map((c) => ({ id: c.id, nom: c.sb.nom || "Sidekick", str: c.sb.abil[0], G: c.G || null, depose: (g) => { c.G = g; }, soigne: (n) => { const m = pvDe(c.sb).max; if (m != null) c.pv = Math.min(m, pvDe_(c) + n); } }));

/* ── le journal de la table : un titre, huit faits au plus, six mille caractères ── */
const auJournal = (c) => journal.bouton({ ...c, title: c.title.slice(0, 80), sub: (c.sub || "").slice(0, 140), text: c.text.length > 5900 ? c.text.slice(0, 5900) + "…" : c.text });
const themes = (e) => [["Who", e.who], ["Where", e.where], ["What", e.what]].filter(([, v]) => v);
const pliDe = (e, quoi) => ({ title: e.nom || quoi, sub: quoi, facts: themes(e).map(([k, v]) => [k, v.slice(0, 160)]), text: e.x });
const pliDuStatblock = (sb) => { const t = enTexte(sb); return { title: sb.nom || "Statblock", sub: sb.meta, facts: t.faits, text: t.texte }; };

/* ── écrire dans une fenêtre ── */
const champ = (o, titre, k, attrs = {}, aide) => {
  const i = el(attrs.rows ? "textarea" : "input", { autocomplete: "off", autocapitalize: "sentences", ...attrs }); i.value = o[k] ?? "";
  i.addEventListener("input", () => { o[k] = i.value; }); return el("label", { cls: "champ" }, titre, i, aide && el("small", {}, aide));
};
const choix = (o, titre, k, l) => { const s = el("select", {}, l.map(([v, m]) => el("option", { value: v, selected: v === o[k] }, m))); s.addEventListener("change", () => { o[k] = s.value; }); return el("label", { cls: "champ" }, titre, s); };
const paire = (...k) => el("div", { cls: "paire" }, k);
function fenetre(titre, sous, champs, actes) {
  const f = el("form", { cls: "ecrit nt-f" }, el("div", { cls: "long" }, champs), el("div", { cls: "row" }, actes));
  f.addEventListener("submit", (e) => e.preventDefault());
  open(el("h3", {}, titre), sous && el("div", { cls: "st" }, sous), f);
}
export const supprimer = (quoi, nom, f) => card({ title: `Delete ${quoi}?`, sub: nom, body: [el("p", {}, "It is removed from this character's notes. This cannot be undone.")], acts: [btn("Delete", "ko", () => { close(); f(); }), btn("Keep", "", close)] });

/* ══ SON HISTOIRE ══════════════════════════════════════════════════════════ */
const paragraphes = (t) => t.split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => el("p", {}, p));
function ecrireLHistoire() {
  const d = { bg: N.bg }, avant = N.bg;
  fenetre("Character background", F.nom, [champ(d, "Where the character comes from, what drives them", "bg", { rows: 14, maxlength: LONG.bg })],
    [btn("Save", "ok", () => { close(); garde(() => { N.bg = d.bg.trim(); }, () => { N.bg = avant; }); }), btn("Cancel", "", close)]);
}
const histoire = () => [el("h2", {}, "Character background"),
  N.bg ? el("div", { cls: "nt-texte" }, paragraphes(N.bg)) : el("p", { cls: "note" }, "Nothing written yet: where the character comes from, what they left behind, what they want."),
  el("div", { cls: "nt-actes" }, btn(N.bg ? "Edit" : "Write the background", "ok", ecrireLHistoire), N.bg && auJournal({ title: "Background", sub: F.nom, text: N.bg }))];

/* ══ LES CONTACTS, LES FACTIONS, LES NOTES LIBRES ═════════════════════════ */
const QUOI = { contacts: (e) => (e.sorte === "faction" ? "Faction" : "Contact"), notes: () => "Note" };
const THEMES = [["", "Everything"], ["who", "Who"], ["where", "Where"], ["what", "What"]];
const mots = (v) => v.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
function ecrireUneFiche(k, e) {
  const contact = k === "contacts", d = e ? { ...e } : fiche({}, contact), l = N[k], avant = [...l];
  const sauve = () => { const f = fiche(d, contact); if (!f.nom.trim() && !f.x.trim()) return close(); f.nom = f.nom.trim() || (contact ? "Unnamed" : "Note"); close(); garde(() => { const i = l.findIndex((x) => x.id === f.id); if (i < 0) l.unshift(f); else l[i] = f; }, () => { l.splice(0, l.length, ...avant); }); };
  fenetre(e ? QUOI[k](e) : contact ? "New contact or faction" : "New note", F.nom, [
    contact && choix(d, "Kind", "sorte", [["contact", "Contact"], ["faction", "Faction"]]),
    champ(d, contact ? "Name" : "Title", "nom", { maxlength: LONG.nom }),
    champ(d, "Who", "who", { maxlength: LONG.theme }, contact ? "The people tied to it: a patron, a rival, a member. Commas between several." : "The people it is about. Commas between several."),
    champ(d, "Where", "where", { maxlength: LONG.theme }, "A city, a district, a place."),
    champ(d, "What", "what", { maxlength: LONG.theme }, contact ? "What they do, what they want, what they owe." : "The subject: a quest, a rumor, a debt, an item."),
    champ(d, "Notes", "x", { rows: 7, maxlength: LONG.x })],
  [btn("Save", "ok", sauve), btn("Cancel", "", close)]);
}
function lireUneFiche(k, e) {
  const l = N[k], avant = [...l];
  card({ title: e.nom, sub: QUOI[k](e), facts: themes(e), body: e.x ? paragraphes(e.x) : [el("p", { cls: "note" }, "No text yet.")], log: pliDe(e, QUOI[k](e)),
    acts: [btn("Edit", "ok", () => ecrireUneFiche(k, e)), btn("Delete", "ko", () => supprimer(QUOI[k](e).toLowerCase(), e.nom, () => garde(() => { l.splice(l.indexOf(e), 1); }, () => { l.splice(0, l.length, ...avant); })))] });
}
function carnet(k) {
  const c = cherche[k], contact = k === "contacts", zone = el("div", { cls: "nt-liste" }), index = el("div", { cls: "nt-index" });
  const saisie = el("input", { type: "search", placeholder: contact ? "Search contacts and factions" : "Search the notes", "aria-label": "Search", autocomplete: "off", enterkeyhint: "search" }); saisie.value = c.q;
  const theme = el("select", { "aria-label": "Search in" }, THEMES.map(([v, m]) => el("option", { value: v, selected: v === c.theme }, m))); if (c.theme) theme.dataset.actif = "";
  const vers = (t, q) => { c.theme = t; c.q = q; theme.value = t; saisie.value = q; if (t) theme.dataset.actif = ""; else delete theme.dataset.actif; dessine(); };
  const pastille = (t, v) => el("button", { cls: "nt-p", "data-t": t, "aria-label": `${THEMES.find(([x]) => x === t)[1]}: ${v}, search it`, on: () => vers(t, v) }, v);
  function dessine() {
    const q = c.q.trim().toLowerCase(), vus = N[k].filter((e) => !q || (c.theme ? [e[c.theme]] : [e.nom, e.who, e.where, e.what, e.x]).some((v) => v.toLowerCase().includes(q)));
    /* un thème choisi, rien de tapé : ce que ce thème contient, à toucher */
    const dits = new Map(); if (c.theme && !q) for (const e of N[k]) for (const m of mots(e[c.theme])) dits.set(m.toLowerCase(), [m, (dits.get(m.toLowerCase())?.[1] || 0) + 1]);
    index.replaceChildren(...[...dits.values()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40).map(([m, n]) => el("button", { cls: "nt-p", "data-t": c.theme, on: () => vers(c.theme, m) }, m, n > 1 && el("small", {}, String(n))))); index.hidden = !dits.size;
    zone.replaceChildren(...(vus.length ? vus.map((e) => el("div", { cls: "nt-l" },
      el("button", { cls: "nw", on: () => lireUneFiche(k, e) }, e.nom, el("small", {}, [contact && QUOI[k](e), e.x.split("\n")[0].slice(0, 90)].filter(Boolean).join(" · "))),
      themes(e).length ? el("div", { cls: "nt-ps" }, [["who", e.who], ["where", e.where], ["what", e.what]].flatMap(([t, v]) => mots(v).slice(0, 4).map((m) => pastille(t, m)))) : null))
      : [el("p", { cls: "note" }, N[k].length ? "Nothing matches this search." : contact ? "No contact or faction yet. Add the people and the groups the character knows: who they are, where to find them, what ties them." : "No note yet. Add what the character learns along the way: who, where, what.")]));
  }
  saisie.addEventListener("input", () => { c.q = saisie.value; dessine(); });
  theme.addEventListener("change", () => vers(theme.value, c.q));
  const tete = el("div", { cls: "cherche nt-ch" }, saisie, theme, el("button", { cls: "bascule", "aria-label": contact ? "Add a contact or a faction" : "Add a note", on: () => ecrireUneFiche(k) }, "+ Add")); tete.dataset.tete = "1";
  dessine();
  return [tete, el("h2", {}, contact ? "Contacts & factions" : "Free notes"), index, zone];
}

/* ══ LES SIDEKICKS ET LES FAMILIERS ═══════════════════════════════════════ */
const pvDe_ = (c) => { const m = pvDe(c.sb).max; return m == null ? 0 : c.pv == null ? m : Math.min(c.pv, m); };
const resume = (c) => [c.sb.meta, caDe(c.sb) != null && `AC ${caDe(c.sb)}`, pvDe(c.sb).max != null && `HP ${pvDe_(c)} / ${pvDe(c.sb).max}`].filter(Boolean).join(" · ");

/* ── ses dés : les siens, pas ceux du personnage (ni son épuisement, ni ses options) ── */
function d20(qui, quoi, m, pente = 0) {
  const a = rnd(20), b = pente ? rnd(20) : null, d = b == null ? a : pente > 0 ? Math.max(a, b) : Math.min(a, b), etat = d === 20 ? "crit" : d === 1 ? "fumble" : "", mat = (x) => (x === 20 ? "crit" : x === 1 ? "fumble" : "ivory");
  show(`${qui}: ${quoi}`, `d20 ${m ? sg(m).replace(/(.)/, "$1 ") : ""}${pente > 0 ? ", Advantage" : pente < 0 ? ", Disadvantage" : ""}${d === 20 ? ", natural 20" : d === 1 ? ", natural 1" : ""}`.replace("d20 ,", "d20,"), d + m,
    b == null ? [{ sides: 20, result: a, material: mat(a) }] : [{ sides: 20, result: a, material: mat(a), perdu: a !== d }, { sides: 20, result: b, material: mat(b), perdu: b !== d || a === b }], etat);
}
function des(qui, quoi, [n, f, m], sorte, crit = false) {
  const r = Array.from({ length: crit ? n * 2 : n }, () => rnd(f));
  show(`${qui}: ${quoi}`, `${crit ? n * 2 : n}d${f}${m ? " " + sg(m).replace(/(.)/, "$1 ") : ""} ${sorte || "roll"}${crit ? ", critical" : ""}`, Math.max(0, r.reduce((a, x) => a + x, 0) + m), r.map((x) => ({ sides: f, result: x })));
}
const options = (titre, sous, l) => card({ title: titre, sub: sous, acts: l.map(([mot, f]) => btn(mot, "ok", () => { close(); f(); })) });
const jeton = (qui, quoi, m, mot) => avec(el("button", { cls: "sb-r", "aria-label": `Roll ${quoi}, ${m < 0 ? "minus" : "plus"} ${Math.abs(m)}`, on: () => d20(qui, quoi, m) }, mot ?? sg(m)),
  () => options(quoi, `${qui}, d20 ${sg(m)}`, [["Advantage", () => d20(qui, quoi, m, 1)], ["Disadvantage", () => d20(qui, quoi, m, -1)], ["Roll", () => d20(qui, quoi, m)]]));
const jetDes = (qui, quoi, d, sorte, mot) => avec(el("button", { cls: "sb-r", "aria-label": `Roll ${mot}${sorte ? " " + sorte : ""}`, on: () => des(qui, quoi, d, sorte) }, mot),
  () => options(quoi, `${qui}, ${mot}${sorte ? " " + sorte : ""}`, [["Critical, dice doubled", () => des(qui, quoi, d, sorte, true)], ["Roll", () => des(qui, quoi, d, sorte)]]));
const etat = (nom) => { const t = SRD.conditions?.[nom]; return t ? el("button", { cls: "sb-e", on: () => card({ title: nom, sub: "Condition", body: paragraphes(t), log: { title: nom, sub: "Condition", text: t } }) }, nom) : nom; };
/* une phrase du statblock : son texte, et ce qui s'y lance */
const SIENS = { jeton, des: jetDes };
const phrase = (t, qui, quoi, J = SIENS) => morceaux(t).map((x) => {
  const n = x.d20 != null ? J.jeton(qui, quoi, x.d20, x.t) : x.des ? J.des(qui, quoi, x.des, x.sorte, x.t) : x.sort ? el("i", { cls: "sb-so" }, x.t) : x.etat ? etat(x.etat) : x.t;
  return x.g ? el("b", {}, n) : x.i && !x.sort ? el("i", {}, n) : n;
});

/* ── ses points de vie ── */
function pointsDeVie(c) {
  const max = pvDe(c.sb).max, d = { n: "" }, nom = c.sb.nom, pose = (v) => { c.pv = Math.max(0, Math.min(max, v)); close(); outils.page(); }, n = () => Math.max(0, Math.round(Number(d.n)) || 0);
  const saisie = champ(d, "How many", "n", { type: "number", inputmode: "numeric", min: 0, max: 999 });
  open(el("h3", {}, "Hit points"), el("div", { cls: "st" }, `${nom}, ${pvDe_(c)} of ${max}`), el("form", { cls: "ecrit nt-f" }, saisie,
    el("div", { cls: "row" }, btn("Damage", "ko", () => pose(pvDe_(c) - n())), btn("Heal", "ok", () => pose(pvDe_(c) + n())), btn("Back to full", "", () => pose(max)))));
  saisie.querySelector("input").focus({ preventScroll: true });
}

/* ── le statblock, lu sur la fiche ── */
/** Ses lignes : les quatre tuiles, les six scores, les compétences, puis le texte. `pv` : sa tuile des points de vie ; `J` : qui lance (d'office, le compagnon). */
export function dessin(s, qui, { pv: tuilePV, J = SIENS } = {}) {
  const pv = pvDe(s), sv = sauvegardes(s), init = initDe(s), sk = competences(s), jeton = J.jeton;
  const tuile = (mot, ...v) => el("div", { cls: "sb-t" }, el("span", {}, mot), ...v);
  const lignes = LIGNES.filter(([x]) => x !== "saves" && x !== "skills" && s[x]).map(([x, mot]) => el("p", {}, el("b", {}, mot.replace(/^Damage /, "")), " ", phrase(s[x], qui, mot, J)));
  const defi = s.cr || s.pb ? el("p", {}, s.cr && [el("b", {}, /^level\b/i.test(s.cr) ? "Level" : "Challenge"), " ", s.cr.replace(/^level\s*/i, "")], s.cr && s.pb && " · ", s.pb && [el("b", {}, "Proficiency Bonus"), " ", s.pb]) : null;
  return [
    el("div", { cls: "sb-v" }, tuile("Armor Class", el("b", {}, s.ac ? String(caDe(s) ?? s.ac) : "10"), s.ac && /\D/.test(s.ac.replace(/^\s*\d+\s*/, "")) ? el("small", {}, s.ac.replace(/^\s*\d+\s*/, "").replace(/^\((.*)\)$/, "$1")) : null),
      tuilePV || tuile("Hit Points", el("b", {}, s.hp || "—")),
      tuile("Initiative", jeton(qui, "Initiative", init)), tuile("Speed", el("b", { cls: "sb-vi" }, s.speed || "30 ft."))),
    el("div", { cls: "sb-ab" }, AB.map((a, i) => el("div", {}, el("span", {}, a), el("b", {}, String(s.abil[i])), jeton(qui, `${a} check`, mod(s.abil[i])), jeton(qui, `${a} save`, sv[i], `Save ${sg(sv[i])}`)))),
    sk.length ? el("p", { cls: "sb-sk" }, el("b", {}, "Skills"), " ", sk.map(([n, m], i) => [i ? ", " : "", n, " ", jeton(qui, n, m)])) : s.skills ? el("p", {}, el("b", {}, "Skills"), " ", s.skills) : null,
    lignes, defi,
    sectionsDe(s.corps).map(([titre, paras]) => [el("h2", {}, titre), paras.map((p) => el("p", { cls: p.liste ? "sb-li" : null }, p.liste ? el("b", {}, p.liste + ":") : p.nom ? el("b", {}, p.nom + (p.point ? "." : "")) : null, p.liste || p.nom ? " " : null, phrase(p.t, qui, p.nom || titre, J)))])];
}
function statblock(k, c) {
  const s = c.sb, qui = s.nom || SORTE[k].un, pv = pvDe(s);
  const tuilePV = pv.max != null && el("button", { cls: "sb-t sb-pv", "aria-label": `Hit points, ${pvDe_(c)} of ${pv.max}. Change them`, on: () => pointsDeVie(c) }, el("span", {}, "Hit Points"), el("b", {}, String(pvDe_(c)), el("i", {}, ` / ${pv.max}`)), pv.des && el("small", {}, `${pv.des[0]}d${pv.des[1]}${pv.des[2] ? " " + sg(pv.des[2]).replace(/(.)/, "$1 ") : ""}`));
  const retour = el("button", { cls: "sb-x", "aria-label": `Back to the ${SORTE[k].titre.toLowerCase()}`, on: () => { ouvert = null; outils.page(); } }, "‹ ", SORTE[k].titre);
  const tete = el("div", { cls: "sb-h" }, retour, el("div", {}, el("h2", {}, qui), s.meta && el("em", {}, s.meta))); tete.dataset.tete = "1";
  const gear = k === "side" && outils.gear ? btn("Gear & Pack", "ok", () => outils.gear(c.id)) : null;
  return [tete, el("div", { cls: "sb" },
    dessin(s, qui, { pv: tuilePV }),
    el("div", { cls: "nt-actes" }, gear, btn("Edit", gear ? "" : "ok", () => ecrireUnStatblock(k, c)), btn("Export", "", () => exporter(c.sb)), auJournal(pliDuStatblock(s)),
      btn("Delete", "ko", () => supprimer(`this ${SORTE[k].un}`, qui, () => { const l = N[k], avant = [...l]; garde(() => { if (outils.porteur()?.id === c.id) outils.gear(null); l.splice(l.indexOf(c), 1); ouvert = null; }, () => { l.splice(0, l.length, ...avant); }); }))))];
}

/* ── l'écrire, le coller ── */
export function coller(suite) {
  const d = { t: "" }, dit = el("p", { cls: "note", role: "status" });
  fenetre("Paste a statblock", "Text copied from a book or a page, or the HTML you paste in AboveVTT", [champ(d, "The statblock", "t", { rows: 12, autocapitalize: "off", spellcheck: "false" }), dit],
    [btn("Read it", "ok", () => { const s = lire(d.t); if (!s) { dit.textContent = "Nothing to read yet: paste the statblock above."; return; } suite(s); }), btn("Cancel", "", close)]);
}
function ecrireUnStatblock(k, c, depart) {
  const l = N[k], d = { ...(depart || c?.sb || vide()) }, ab = [...d.abil];
  const sauve = () => {
    const sb = sain({ ...d, abil: ab }), avant = [...l], ancien = c && { sb: c.sb, pv: c.pv }; if (!sb.nom.trim()) sb.nom = c?.sb.nom || `New ${SORTE[k].un}`;
    close(); garde(() => { if (c) { c.sb = sb; const m = pvDe(sb).max; if (c.pv != null && m != null) c.pv = Math.min(c.pv, m); } else { const n = compagnon({ sb }, k === "side"); l.push(n); ouvert = n.id; } },
      () => { if (c) Object.assign(c, ancien); else { l.splice(0, l.length, ...avant); ouvert = null; } });
  };
  const scores = el("div", { cls: "nt-sc" }, AB.map((a, i) => { const s = el("input", { type: "number", inputmode: "numeric", min: 1, max: 30, "aria-label": a }); s.value = ab[i]; s.addEventListener("input", () => { ab[i] = s.value; }); return el("label", {}, a, s); }));
  fenetre(c ? "Edit the statblock" : `New ${SORTE[k].un}`, c ? c.sb.nom : "Fill it in, or paste one", [
    champ(d, "Name", "nom", { maxlength: 60 }), champ(d, "Size, type, alignment", "meta", { maxlength: 120, placeholder: "Medium Humanoid, Neutral" }),
    paire(champ(d, "Armor Class", "ac", { placeholder: "14 (leather armor)" }), champ(d, "Initiative", "init", { placeholder: "from Dexterity" }), champ(d, "Hit Points", "hp", { placeholder: "22 (4d8 + 4)" }), champ(d, "Speed", "speed", { placeholder: "30 ft." })),
    el("div", { cls: "champ" }, "Ability scores", scores),
    champ(d, "Saving Throws", "saves", { placeholder: "Dex +5, Wis +4" }, "Only the ones that differ from the modifier."), champ(d, "Skills", "skills", { placeholder: "Perception +4, Stealth +5" }), champ(d, "Tools", "tools"),
    paire(champ(d, "Vulnerabilities", "vuln"), champ(d, "Resistances", "res"), champ(d, "Damage Immunities", "imm"), champ(d, "Condition Immunities", "cimm")),
    champ(d, "Gear, as the statblock says it", "gear"), champ(d, "Senses", "senses", { placeholder: "Darkvision 60 ft., passive Perception 14" }), champ(d, "Languages", "langs"),
    paire(champ(d, "Challenge, or Level", "cr", { placeholder: "1/4 (50 XP), or Level 3" }), champ(d, "Proficiency Bonus", "pb", { placeholder: "+2" })),
    choix(d, "Layout written for AboveVTT", "mep", [["", "2014: Armor Class, Hit Points, Challenge"], ["2024", "2024: AC, Initiative, HP, CR"]]),
    champ(d, "Traits and actions", "corps", { rows: 12, autocapitalize: "off" }, "One paragraph per line, “Name. Text”. A section title alone on its line: Traits, Actions, Bonus Actions, Reactions, Equipment. Dice and attack bonuses roll from the sheet. Tags pass as typed: [spell]…[/spell], [condition]…[/condition], *italic*, **bold**.")],
  [btn("Save", "ok", sauve), btn("Paste a statblock…", "", () => coller((s) => ecrireUnStatblock(k, c, s))), btn("Cancel", "", close)]);
}

/* ── l'envoyer ailleurs : le format d'Eric pour AboveVTT, ou une page HTML ── */
async function copier(t, b, zone) {
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch { zone.focus(); zone.select(); try { ok = document.execCommand("copy"); } catch { ok = false; } }
  b.textContent = ok ? "Copied" : "Select the text and copy it"; setTimeout(() => { b.textContent = "Copy for AboveVTT"; }, 2400);
}
function telecharger(nom, t) {
  const a = el("a", { href: URL.createObjectURL(new Blob([t], { type: "text/html" })), download: `${nom.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "statblock"}.html` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function exporter(sb) {
  const code = htmlAbove(sb, IDS), zone = el("textarea", { rows: 9, readonly: true, spellcheck: "false", "aria-label": "The statblock, written for AboveVTT" }); zone.value = code;
  const b = btn("Copy for AboveVTT", "ok", () => copier(code, b, zone));
  open(el("h3", {}, "Export"), el("div", { cls: "st" }, sb.nom), el("form", { cls: "ecrit nt-f" }, el("label", { cls: "champ" }, "For AboveVTT: paste it in a token's statblock or in a journal note", zone),
    el("p", { cls: "note" }, "Spells of the SRD carry their 2024 code. A spell from another book keeps its plain name, or the tag you typed."),
    el("div", { cls: "row" }, b, btn("Download as HTML", "", () => telecharger(sb.nom, htmlPage(sb, IDS))))));
}

function compagnons(k) {
  const c = N[k].find((x) => x.id === ouvert); if (c) return statblock(k, c);
  const m = SORTE[k], plein = N[k].length >= LONG.compagnons;
  return [el("h2", {}, m.titre), N[k].length ? el("div", { cls: "slots trs nt-co" }, N[k].map((x) => el("div", {}, el("button", { cls: "nw", on: () => { ouvert = x.id; outils.page(); } }, x.sb.nom || m.un, el("small", {}, resume(x))))))
    : el("p", { cls: "note" }, k === "side" ? "No sidekick yet. A sidekick is a statblock the sheet reads and rolls, with a Gear and a Pack of its own." : "No familiar yet. A familiar is a statblock the sheet reads and rolls."),
  el("div", { cls: "nt-actes" }, btn("Paste a statblock", "ok", () => coller((s) => ecrireUnStatblock(k, null, s)), plein), btn("Write one", "", () => ecrireUnStatblock(k, null), plein)),
  plein && el("p", { cls: "note" }, `${LONG.compagnons} at most: delete one to add another.`)];
}

/** La page Notes : ses cinq parties, et celle qui est ouverte. */
export function pageNotes() {
  const P = parties(), [k] = P[N.tab] || P[0];
  const tete = el("div", { cls: "fil nt-on", role: "group", "aria-label": "Notes" }, P.map(([, mot], i) => el("button", { "aria-pressed": String(i === N.tab), on: () => { N.tab = i; ouvert = null; outils.formes?.ferme(); outils.page(); } }, mot))); tete.dataset.tete = "1";
  return [tete, ...(k === "bg" ? histoire() : k === "contacts" || k === "notes" ? carnet(k) : k === "formes" ? outils.formes.page(outils.page) : compagnons(k))];
}
