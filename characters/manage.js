/* ══ MONTER D'UN NIVEAU ═════════════════════════════════════════════════════════
   Eric, 27/12, 15:38 : « Si quelque chose change ailleurs, mais ne nécessite pas d'intervention, une petite fiche de résumé de
   level up les listera. » 15:42 : « À la fin de ta fiche résumé justement, tu as un mode Expert or Easy Level up. »
   La fiche de résumé d'abord : ce que le niveau change tout seul, ce qu'il fera choisir. Puis Expert, le builder et toutes ses
   étapes, ou Easy, ici : une question par parchemin, et un seul bouton qui valide. Les règles sont dans rejoue.js. */
import { el, open, close, card, btn, prose, sg } from "./ui.js";
import { F } from "./etat.js";
import { montee } from "./rejoue.js";
import { MOTS, RANG } from "./monte.js";

let p = null;       // ce que la porte nous a tendu (campagne.js, monter)
let M = null;       // la montée en cours : une vue, des gestes
let regarde = null, ou = 0, filtre = "", onglet = 0, vue = null, touche = null, textes = {};

export async function ecranManage(porte) {
  p = porte; regarde = null; textes = {}; open(el("h3", {}, "Level up"), el("div", { cls: "st" }, "Opening the books of the campaign"));
  M = await montee(p); resume();
}

/* ── la fiche de résumé ── */
const ligne = ([q, x, y]) => el("div", { cls: "ln" }, el("span", {}, q), el("b", {}, x === "" ? y : [el("i", {}, `${x} → `), y])), OU = { class: "Class", background: "Evolution", skills: "Skills" };
/** Une capacité, un sort : son nom, et son texte à qui le touche. */
const detail = ({ nom, sous, x }) => (x ? el("details", { cls: "mg-det" }, el("summary", {}, el("b", {}, nom), sous && el("small", {}, sous)), prose(x)) : el("div", { cls: "ln" }, el("span", {}, el("b", {}, nom), sous && el("small", {}, sous))));
const paquet = (q, l) => l.length > 0 && el("p", {}, el("b", {}, `${q}. `), l.join(", "));
function resume(faute = "") {
  const v = M.vue(), { siennes, autres } = v.classes, ancien = v.fait <= v.base && p.base.avant, dernier = v.niveaux.at(-1), defait = (dernier || ancien) && btn(`Undo level ${v.lvl}`, "ko", () => defaire(v, dernier));
  if (!v.vers) return open(el("h3", {}, "Level up"), el("div", { cls: "st" }, `${F.nom}, level ${v.lvl}`), el("hr"), el("p", {}, "Level 20: there is nothing above."), el("div", { cls: "row" }, defait, btn("Back", "", p.retour)));
  regarde ||= v.classe?.nom || siennes.find((c) => !c.plein)?.nom || siennes[0].nom;
  const r = M.resume(regarde), l = M.apercu(regarde), voir = (c) => { regarde = c; resume(); }, chez = Object.entries(OU).map(([k, mot]) => [mot, l.filter((e) => e.ou === k).map((e) => e.dit)]).filter(([, x]) => x.length);
  const enCours = v.classe?.nom === regarde && v.etapes.some((e) => e.pris.length), choisir = (suite) => async () => { await M.geste({ quoi: "classe", classe: regarde }); suite(); };
  open(el("h3", {}, "Level up"), el("div", { cls: "st" }, `${F.nom}, level ${v.lvl} to ${v.vers}`),
    el("div", { cls: "voies" }, [...siennes.filter((c) => !c.plein).map((c) => [c.nom, `${c.nom} ${c.n + 1}`]), ...(siennes.some((c) => c.nom === regarde) ? [] : [[regarde, `${regarde} 1`]])].map(([nom, mot]) => el("button", { cls: "lc-o", "aria-pressed": String(nom === regarde), on: () => voir(nom) }, mot))),
    el("div", { cls: "long mg-res" }, el("h4", {}, "Changes by itself"), r.lignes.filter(([q]) => q !== "Hit Points").map(ligne), r.traits.filter((t) => !l.some((e) => e.titre === t.nom)).map(detail), paquet("Spells", r.sorts.map((s) => s.nom)), r.jour && el("p", {}, "From now on you choose the spells of the day on the Spells page."),
      el("h4", {}, "You choose"), chez.map(([mot, x]) => el("div", { cls: "ln" }, el("span", {}, mot), el("b", {}, x.join(", ")))),
      autres.length > 0 && el("details", { cls: "mg-plus" }, el("summary", {}, "Another class"), autres.map((c) => el("button", { cls: "opt", disabled: Boolean(c.non), on: () => voir(c.nom) }, el("b", {}, c.nom), el("span", {}, c.non || (c.donne ? `Gives: ${c.donne}` : "Gives its Hit Point Die and its level 1 features"))))),
      enCours && el("p", { cls: "note" }, "You started this level: your choices are still there.")),
    faute && el("p", { cls: "faute", role: "alert" }, faute),
    el("div", { cls: "mg-deux" }, voie("Expert", p.expert.non || "The builder, with all its steps", p.expert.va && (() => p.expert.va(regarde))), voie("Easy level up", p.facile || "One question at a time, here", !p.facile && choisir(() => { ou = 0; neufEcran(); peins(); }))),
    el("div", { cls: "row" }, defait, btn("Back", "", p.retour)));
}
const voie = (mot, sous, on) => el("button", { cls: "btn ok mg-voie", disabled: !on, on }, el("b", {}, mot), el("small", {}, sous));
const neufEcran = () => { filtre = ""; onglet = 0; vue = touche = null; };
/** Un geste, puis l'écran repeint ; un refus s'affiche où l'on est. */
async function fait(g) { await M.geste(g); peins(); }

/* ── Easy : une étape par parchemin ── */
function peins() {
  const v = M.vue(), l = v.etapes, e = l[Math.min(ou, l.length - 1)], haut = document.querySelector("#pop .long")?.scrollTop || 0, corps = { liste, scores, points, pv, destin: lu, espece: lu }[e.genre](e);
  const suite = async () => { neufEcran(); if (e.attend) await M.geste({ quoi: "signe", id: e.id }); if (ou + 1 < M.vue().etapes.length) { ou++; peins(); } else bilan(); };
  open(el("h3", {}, e.titre), el("div", { cls: "st" }, `${v.classe.nom} ${v.classe.n}, step ${ou + 1} of ${l.length}`), e.mot && e.genre !== "points" && el("p", { cls: "mg-mot" }, e.mot), corps,
    el("div", { cls: "row" }, btn("Back", "", () => { neufEcran(); if (ou) { ou--; peins(); } else resume(); }), btn(ou + 1 < l.length ? "Next" : "See what changes", "ok", suite, !e.bon)));
  const n = document.querySelector("#pop .long"); if (n && vue === e.id) n.scrollTop = haut; vue = e.id;
}
/* rien à choisir : ce que le niveau change dans la Destinée ou l'espèce. « Demander une validation est bien » (Eric, 27/12) : Next la signe */
function lu(e) {
  const d = M.vue().destin, neuf = d?.vers && [d.vers.puissance > d.ici.puissance && `Potency ${d.vers.puissance}`, ...d.vers.des.filter((x) => !d.ici.des.includes(x)).map((x) => `the d${x}`), ...d.vers.vibs.filter((x) => !d.ici.vibs.includes(x))].filter(Boolean);
  return el("div", { cls: "long mg-res" }, e.genre === "espece" ? e.lignes.map((x) => el("p", {}, el("b", {}, `${x.nom}. `), x.x))
    : [ligne(["Proficiency Bonus", sg(d.ici.pb), sg(d.vers.pb)]), ligne(["Destiny Score", d.ici.score, d.vers.score]), neuf.length > 0 && ligne(["Opens", "", neuf.join(", ")])]);
}
const mot = (n, m) => `${n} ${m}${n > 1 ? "s" : ""}`;
/* choisir des noms : toucher prend et montre le texte, retoucher rend */
function liste(e) {
  const long = e.options.length > 12, rangs = [...new Set(e.options.map((o) => o.rang).filter((r) => r !== undefined))], parRang = rangs.length > 1, r = rangs[Math.min(onglet, rangs.length - 1)];
  const boite = el("div", { cls: "long" }), combien = el("b", {}, `${e.pris.length} of ${Math.min(e.n, e.options.filter((o) => !o.non).length)}`);
  const remplis = () => { const f = filtre.trim().toLowerCase(), l = e.options.filter((o) => (f ? o.nom.toLowerCase().includes(f) : !parRang || o.rang === r)); boite.replaceChildren(...(l.length ? l.map((o) => option(e, o)) : [el("p", { cls: "note" }, "No such name here.")])); };
  remplis();
  const cherche = long && el("input", { cls: "mg-f", type: "search", placeholder: "Find a name", "aria-label": "Find a name", value: filtre, autocomplete: "off", spellcheck: "false" }); if (cherche) cherche.addEventListener("input", () => { filtre = cherche.value; remplis(); });
  const echange = e.oubli && el("button", { cls: "ln pk mg-ou", on: () => echanger(e) }, el("b", {}, e.oubli.titre), el("span", {}, e.oubli.pris.length ? `${e.oubli.pris[0]} leaves` : "Optional, one per level"));
  return [(e.n > 1 || long) && el("div", { cls: "mg-t" }, el("span", {}, combien, " chosen"), cherche), parRang && el("div", { cls: "voies" }, rangs.map((x, i) => el("button", { cls: "lc-o", "aria-pressed": String(x === r && !filtre), on: () => { onglet = i; filtre = ""; vue = null; peins(); } }, x ? `Level ${x}` : "Cantrips", el("small", {}, `${e.pris.filter((n) => e.options.find((o) => o.nom === n)?.rang === x).length} chosen`)))), boite, echange];
}
function option(e, o) {
  const on = e.pris.includes(o.nom), plein = !on && e.pris.length >= e.n && e.n > 1, x = on && touche === o.nom && textes[o.nom];
  const prend = async () => { const l = on ? e.pris.filter((n) => n !== o.nom) : e.n === 1 ? [o.nom] : [...e.pris, o.nom]; touche = o.nom; vue = e.id; textes[o.nom] ||= (await M.texte({ id: e.id, nom: o.nom })).x; await fait({ quoi: "pose", id: e.id, noms: l }); };
  return el("div", { cls: "mg-o" }, el("button", { cls: "opt" + (on ? " pris" : ""), "aria-pressed": String(on), disabled: Boolean(o.non) || plein, on: prend }, el("b", {}, o.nom), el("span", {}, o.non || o.sous), el("i", {}, on ? "Chosen" : "")), x && el("div", { cls: "mg-x" }, prose(x)));
}
/* rendre un sort pour en prendre un autre */
function echanger(e) {
  const o = e.oubli, fin = (l) => { vue = null; fait({ quoi: "pose", id: o.id, noms: l }); };
  open(el("h3", {}, o.titre), el("div", { cls: "st" }, "It leaves the sheet, and one more is yours to choose"), el("hr"), el("div", { cls: "long" }, o.options.map((x) => el("button", { cls: "opt" + (o.pris.includes(x.nom) ? " pris" : ""), on: () => fin([x.nom]) }, el("b", {}, x.nom), el("span", {}, x.sous || "")))), el("div", { cls: "row" }, btn("Keep them all", "", () => fin([]))));
}
/* deux points dans les caractéristiques */
function scores(e) {
  const plus = (k) => e.pris.filter((x) => x === k).length, reste = e.n - e.pris.length;
  return [el("div", { cls: "mg-t" }, el("span", {}, el("b", {}, `${reste} of ${e.n}`), " left to place")), el("div", { cls: "long" }, e.noms.map((n, i) => { const k = e.clefs[i]; return el("div", { cls: "ln" }, el("span", {}, n), el("span", { cls: "pas-a-pas" }, el("button", { cls: "tch", "aria-label": `One less in ${n}`, disabled: !plus(k), on: () => { const l = e.pris.slice(); l.splice(l.indexOf(k), 1); fait({ quoi: "pose", id: e.id, noms: l }); } }, "−"), el("b", { cls: plus(k) ? "mg-on" : null }, String(e.abil[i] + plus(k))), el("button", { cls: "tch", "aria-label": `One more in ${n}`, disabled: !reste || e.abil[i] + plus(k) >= e.max, on: () => fait({ quoi: "pose", id: e.id, noms: [...e.pris, k] }) }, "+"))); }))];
}
/* les points de Fate's Hand : un rang coûte 1, 1, puis 2 */
function points(e) {
  const bouge = (o, n) => { vue = e.id; fait({ quoi: "points", nom: o.nom, rangs: o.plus + n }); }, [, l] = e.groupes[onglet] || e.groupes[0];
  const rang = (o) => el("div", { cls: "ln" }, el("span", {}, el("b", {}, o.nom), el("small", {}, o.genre === "language" ? "1 point" : `${o.ab}, ${MOTS[RANG[o.r]]}${o.plus ? ` to ${MOTS[RANG[o.r + o.plus]]}` : ""}${o.non && !o.monte ? `. ${o.non}` : ""}`)), el("span", { cls: "pas-a-pas" }, el("button", { cls: "tch", "aria-label": `One rank less in ${o.nom}`, disabled: !o.plus, on: () => bouge(o, -1) }, "−"), el("b", { cls: o.plus ? "mg-on" : null }, o.genre === "language" ? (o.plus ? "Yes" : "No") : RANG[o.r + o.plus] || "0"), el("button", { cls: "tch", "aria-label": `One rank more in ${o.nom}`, disabled: !o.monte, on: () => bouge(o, 1) }, "+")));
  return [el("p", { cls: "mg-mot" }, "Novice costs 1 point, Adept 1 more, Expert 2 more.", e.lie ? [` ${e.mot} is bound to `, el("b", {}, e.parmi.join(", ")), ": spend it there first. What cannot buy a rank there turns free."] : " Points you do not spend are kept for the next level."),
    el("div", { cls: "mg-t" }, el("span", {}, e.lie ? [el("b", {}, String(e.resteLie)), " bound, "] : null, el("b", {}, String(Math.max(0, e.reste))), " free", e.rendu ? el("small", {}, `, ${e.rendu} of ${e.lie} bound turned free`) : null, e.reste < 0 ? el("small", {}, `, ${-e.reste} too many`) : null)),
    e.groupes.length > 1 && el("div", { cls: "voies" }, e.groupes.map(([t, l], i) => { const n = l.filter((o) => o.plus).length; return el("button", { cls: "lc-o", "aria-pressed": String(i === onglet), on: () => { onglet = i; vue = null; peins(); } }, t, n ? el("small", {}, `${n} raised`) : null); })), el("div", { cls: "long" }, l.map(rang))];
}
/* le dé se lance une fois : après, il est gardé, et rangé tout de suite */
function pv(e) {
  const total = (n) => `${sg(e.con)} from Constitution: ${Math.max(1, n + e.con)} Hit Points`, ferme = e.jet !== null, jette = async () => { await M.geste({ quoi: "pv", pv: "die" }); peins(); p.note(M.doc()); };
  return el("div", { cls: "long" }, el("button", { cls: "opt" + (e.pris[0] === "fixed" ? " pris" : ""), "aria-pressed": String(e.pris[0] === "fixed"), disabled: ferme, on: () => fait({ quoi: "pv", pv: "fixed" }) }, el("b", {}, `Take ${e.fixe}`), el("span", {}, `The fixed value, ${total(e.fixe)}`), el("i", {}, e.pris[0] === "fixed" ? "Chosen" : "")),
    el("button", { cls: "opt" + (ferme ? " pris" : ""), "aria-pressed": String(ferme), disabled: ferme, on: jette }, el("b", {}, ferme ? `The die says ${e.jet}` : `Roll the d${e.de}`), el("span", {}, ferme ? total(e.jet) : "One roll, and you keep it. It goes to the game log."), el("i", {}, ferme ? "Rolled" : "")),
    el("p", { cls: "note" }, "Feats and features that add Hit Points at each level are counted on the next screen."));
}

/* ── ce qui change, avant de valider ── */
function bilan(mot_ = "") {
  const v = M.vue(), r = v.resume, choisis = [...r.traits, ...r.sorts].filter((x) => x.choisi).map((x) => x.nom), seuls = r.traits.filter((t) => !t.choisi), faute = el("p", { cls: "faute", role: "alert" }, mot_);
  const ok = btn(`Confirm level ${r.lvl}`, "ok", async () => { ok.disabled = true; ok.textContent = "Saving…"; await M.geste({ quoi: "confirme" }); const m = await p.ecrire(M.doc(), M.livres()); if (m) { await M.geste({ quoi: "rouvre", n: r.lvl }); bilan(m); } });
  open(el("h3", {}, `Level ${r.lvl}`), el("div", { cls: "st" }, `${F.nom}, ${r.cls}${r.sous ? `, ${r.sous}` : ""}`), el("hr"),
    el("div", { cls: "long mg-res" }, paquet("You chose", choisis), seuls.map(detail), paquet("Spells", r.sorts.filter((s) => !s.choisi).map((s) => s.nom)), paquet("Leaves", r.partis), r.jour ? el("p", {}, "From now on you choose the spells of the day on the Spells page.") : null, r.lignes.map(ligne)), faute,
    el("div", { cls: "row" }, btn("Back", "", () => { ou = M.vue().etapes.length - 1; peins(); }), ok));
}

/* ── revenir au niveau d'avant ── */
function defaire(v, dernier) {
  const faute = el("p", { cls: "faute", role: "alert" }), avant = dernier ? v.classes.siennes.map((c) => (c.nom === dernier.classe ? { ...c, n: c.n - 1 } : c)).filter((c) => c.n).map((c) => `${c.nom} ${c.n}`).join(", ") : p.base.avant.fiche.cls;
  card({ title: `Undo level ${v.lvl}?`, sub: F.nom, body: [el("p", {}, `The sheet goes back to ${avant}. Gear, coin and Destiny stay as they are now, and a die already rolled stays rolled. To change this level instead of losing it, open it with Expert.`), faute],
    acts: [btn("Undo it", "ko", async () => { let m; if (dernier) { await M.geste({ quoi: "defait", n: v.lvl }); m = await p.ecrire(M.doc(), M.livres()); } else m = await p.ancien(); if (m) faute.textContent = m; }), btn("Keep it", "", () => resume())] });
}
