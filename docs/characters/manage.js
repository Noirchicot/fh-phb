/* ══ MANAGE : MONTER D'UN NIVEAU ════════════════════════════════════════════════
   Une question par parchemin, dans l'ordre des règles ; à la fin, ce qui change, puis un seul bouton qui écrit.
   Tant qu'il n'est pas touché, rien n'est écrit. Le calcul est dans monte.js ; les lignes des livres arrivent du
   serveur une à une, quand on les choisit : la page n'a jamais que leurs noms. */
import { el, open, close, card, btn, prose, rnd, sg, journal } from "./ui.js";
import { F, S } from "./etat.js";
import { NOMS, AB, vivant } from "./calcul.js";
import { classes, classesOuvertes, cible, cle, etapes, monte, sortDe, MOTS, RANG } from "./monte.js";
import { G } from "./coffre.js";
import N from "./niveaux.js";

let p = null;       // ce que la porte nous a tendu : { fiche, builder, livres, etagere, ecrire }
let L = null;       // les livres de la campagne : { dons, sorts, sous }, par nom
let choix = null, ou = 0, filtre = "", onglet = 0, vue = null, touche = null, ferme = false; // la montée en cours

/** Les noms des livres ouverts à la campagne ; une ligne entière ne vient qu'une fois choisie. */
async function etagere() {
  const l = { dons: {}, sorts: {}, sous: {} }, ou = { feat: "dons", spell: "sorts", subclass: "sous" };
  for (const b of p.livres) { const r = await p.etagere(`/${encodeURIComponent(b.id)}`).catch(() => null); for (const x of r?.ok ? r.body.lines : []) if (ou[x.kind]) l[ou[x.kind]][x.name] ||= { ...x, ligne: x.id, idLivre: b.id, livre: b.name.replace(/ \(\d+\)$/, "") }; }
  return l;
}
async function lis(nom) {
  const x = L.dons[nom] || L.sorts[nom] || L.sous[nom]; if (!x || x.lue) return;
  const r = await p.etagere(`/${encodeURIComponent(x.idLivre)}/${encodeURIComponent(x.ligne)}`).catch(() => null);
  if (r?.ok) Object.assign(x, r.body.data, { livre: x.livre, lue: true });
}

/* ── le départ ── */
export async function ecranManage(porte) {
  p = porte; choix = null; const { siennes, autres } = classesOuvertes(p.fiche), n = p.fiche.lvl + 1, avant = p.fiche.avant;
  const rang = (c) => el("div", { cls: "ln" }, el("span", {}, el("b", {}, `${c.nom} ${c.n}`), c.sous && el("small", {}, c.sous)), btn(`To ${c.nom} ${c.n + 1}`, "ok", () => commence(c.nom), n > 20 || c.n >= 20));
  open(el("h3", {}, "Manage"), el("div", { cls: "st" }, `${F.nom}, level ${p.fiche.lvl}`), el("hr"),
    el("div", { cls: "long mg-cl" }, el("p", {}, n > 20 ? "Level 20: there is nothing above." : `Choose the class that reaches level ${n} with you. Nothing is written before the last screen.`), siennes.map(rang),
      n <= 20 && el("details", { cls: "mg-plus" }, el("summary", {}, "Another class"), autres.map((c) => el("button", { cls: "opt", disabled: Boolean(c.non), on: () => commence(c.nom) }, el("b", {}, c.nom), el("span", {}, c.non || (N.classes[c.nom].multi ? `Gives: ${N.classes[c.nom].multi}` : "Gives its Hit Point Die and its level 1 features")))))),
    el("div", { cls: "row" }, avant && btn(`Undo level ${p.fiche.lvl}`, "ko", defaire), p.builder && btn("Open in the builder", "", p.builder), btn("Close", "", close)));
}
async function commence(classe) {
  choix = { classe, pris: {}, points: {}, pv: undefined }; choix.pv = S.des[lance()]; ou = 0; ferme = Boolean(choix.pv); neufEcran();
  if (!L) { open(el("h3", {}, classe), el("div", { cls: "st" }, "Opening the books of the campaign")); L = await etagere(); await Promise.all(classes(p.fiche).filter((c) => c.sous).map((c) => lis(Object.keys(L.sous).find((n) => cle(n) === cle(c.sous))))); }
  peins();
}
/* un dé de vie lancé reste lancé : fermer, revenir ou défaire le niveau ne le relance pas */
const lance = () => { const { c } = cible(p.fiche, choix); return `${c.nom} ${c.n}`; };
const neufEcran = () => { filtre = ""; onglet = 0; vue = touche = null; };

/* ── une étape ── */
const pas = () => etapes(p.fiche, choix, L);
function peins() {
  const l = pas(), e = l[Math.min(ou, l.length - 1)], { c } = cible(p.fiche, choix), haut = document.querySelector("#pop .long")?.scrollTop || 0, corps = { liste, scores, points, pv }[e.genre](e);
  const suite = () => { neufEcran(); if (ou + 1 < pas().length) { ou++; peins(); } else bilan(); };
  open(el("h3", {}, e.titre), el("div", { cls: "st" }, `${c.nom} ${c.n}, step ${ou + 1} of ${l.length}`), e.mot && e.genre !== "points" && el("p", { cls: "mg-mot" }, e.mot), corps,
    el("div", { cls: "row" }, btn("Back", "", () => { neufEcran(); if (ou) { ou--; peins(); } else ecranManage(p); }), btn(ou + 1 < l.length ? "Next" : "See what changes", "ok", suite, !e.bon)));
  const n = document.querySelector("#pop .long"); if (n && vue === e.id) n.scrollTop = haut; vue = e.id;
}
/** Une réponse change parfois les étapes d'après : celles qui n'ont plus de sens s'effacent d'elles-mêmes. */
function pose(id, noms) {
  choix.pris[id] = noms;
  if (id === "hausse") { delete choix.pris.scores; for (const k of Object.keys(choix.pris)) if (/^(liste|tours|un):/.test(k)) delete choix.pris[k]; }
  if (id === "sous") for (const k of ["groupe", "ecole", "trouvailles", "tours", "sorts"]) delete choix.pris[k];
}
const mot = (n, m) => `${n} ${m}${n > 1 ? "s" : ""}`;
/* choisir des noms : toucher prend et montre le texte, retoucher rend */
function liste(e, oubli) {
  const long = e.liste.length > 12, rangs = [...new Set(e.liste.map((o) => o.rang).filter((r) => r !== undefined))], parRang = rangs.length > 1, r = rangs[Math.min(onglet, rangs.length - 1)];
  const boite = el("div", { cls: "long" }), combien = el("b", {}, `${e.pris.length} of ${Math.min(e.n, e.liste.filter((o) => !o.non).length)}`);
  const remplis = () => { const f = filtre.trim().toLowerCase(), l = e.liste.filter((o) => (f ? o.nom.toLowerCase().includes(f) : !parRang || o.rang === r)); boite.replaceChildren(...(l.length ? l.map((o) => option(e, o, oubli)) : [el("p", { cls: "note" }, "No such name here.")])); };
  remplis();
  const cherche = long && el("input", { cls: "mg-f", type: "search", placeholder: "Find a name", "aria-label": "Find a name", value: filtre, autocomplete: "off", spellcheck: "false" }); if (cherche) cherche.addEventListener("input", () => { filtre = cherche.value; remplis(); });
  const echange = e.oubli && !oubli && el("button", { cls: "ln pk mg-ou", on: () => echanger(e) }, el("b", {}, e.oubli.titre), el("span", {}, e.oubli.pris.length ? `${e.oubli.pris[0]} leaves` : "Optional, one per level"));
  return [(e.n > 1 || long) && el("div", { cls: "mg-t" }, el("span", {}, combien, " chosen"), cherche), parRang && el("div", { cls: "voies" }, rangs.map((x, i) => el("button", { cls: "lc-o", "aria-pressed": String(x === r && !filtre), on: () => { onglet = i; filtre = ""; vue = null; peins(); } }, x ? `Level ${x}` : "Cantrips", el("small", {}, mot(e.pris.filter((n) => e.liste.find((o) => o.nom === n)?.rang === x).length, "chosen").replace("chosens", "chosen"))))), boite, echange];
}
function option(e, o) {
  const on = e.pris.includes(o.nom), plein = !on && e.pris.length >= e.n && e.n > 1, ouvert = on && touche === o.nom, x = L.sorts[o.nom]?.description || L.dons[o.nom]?.description || o.x || (L.sous[o.nom]?.lue && !L.sous[o.nom].features?.length ? `Its features are not on the shelf yet: the sheet will say to read them in the ${o.livre}, page ${L.sous[o.nom].page}.` : null);
  const prend = async () => { const l = on ? e.pris.filter((n) => n !== o.nom) : e.n === 1 ? [o.nom] : [...e.pris, o.nom]; pose(e.id, l); vue = e.id; touche = o.nom; peins(); if (!on && o.livre) { await lis(o.nom); if (choix.pris[e.id]?.includes(o.nom)) peins(); } };
  return el("div", { cls: "mg-o" }, el("button", { cls: "opt" + (on ? " pris" : ""), "aria-pressed": String(on), disabled: Boolean(o.non) || plein, on: prend }, el("b", {}, o.nom), el("span", {}, o.non || o.sous), el("i", {}, on ? "Chosen" : "")), on && ouvert && x && el("div", { cls: "mg-x" }, prose(x)));
}
/* rendre un sort pour en prendre un autre */
function echanger(e) {
  const o = e.oubli, fin = (l) => { pose(o.id, l); vue = null; peins(); };
  open(el("h3", {}, o.titre), el("div", { cls: "st" }, "It leaves the sheet, and one more is yours to choose"), el("hr"), el("div", { cls: "long" }, o.liste.map((x) => el("button", { cls: "opt" + (o.pris.includes(x.nom) ? " pris" : ""), on: () => fin([x.nom]) }, el("b", {}, x.nom), el("span", {}, x.sous || "")))), el("div", { cls: "row" }, btn("Keep them all", "", () => fin([]))));
}
/* deux points dans les caractéristiques */
function scores(e) {
  const plus = (i) => e.pris.filter((x) => x === AB[i]).length, reste = e.n - e.pris.length;
  return [el("div", { cls: "mg-t" }, el("span", {}, el("b", {}, `${reste} of ${e.n}`), " left to place")), el("div", { cls: "long" }, NOMS.map((n, i) => el("div", { cls: "ln" }, el("span", {}, n), el("span", { cls: "pas-a-pas" }, el("button", { cls: "tch", "aria-label": `One less in ${n}`, disabled: !plus(i), on: () => { const l = e.pris.slice(); l.splice(l.indexOf(AB[i]), 1); pose(e.id, l); peins(); } }, "−"), el("b", { cls: plus(i) ? "mg-on" : null }, String(e.abil[i] + plus(i))), el("button", { cls: "tch", "aria-label": `One more in ${n}`, disabled: !reste || e.abil[i] + plus(i) >= e.max, on: () => { pose(e.id, [...e.pris, AB[i]]); peins(); } }, "+")))))];
}
/* les points de Fate's Hand : un rang coûte 1, 1, puis 2 */
function points(e) {
  const bouge = (o, n) => { choix.points = { ...choix.points, [o.nom]: o.plus + n }; vue = e.id; peins(); }, [, l] = e.groupes[onglet] || e.groupes[0];
  const rang = (o) => el("div", { cls: "ln" }, el("span", {}, el("b", {}, o.nom), el("small", {}, o.genre === "language" ? "1 point" : `${o.ab}, ${MOTS[RANG[o.r]]}${o.plus ? ` to ${MOTS[RANG[o.r + o.plus]]}` : ""}${o.non && !o.monte ? `. ${o.non}` : ""}`)), el("span", { cls: "pas-a-pas" }, el("button", { cls: "tch", "aria-label": `One rank less in ${o.nom}`, disabled: !o.plus, on: () => bouge(o, -1) }, "−"), el("b", { cls: o.plus ? "mg-on" : null }, o.genre === "language" ? (o.plus ? "Yes" : "No") : RANG[o.r + o.plus] || "0"), el("button", { cls: "tch", "aria-label": `One rank more in ${o.nom}`, disabled: !o.monte, on: () => bouge(o, 1) }, "+")));
  return [el("p", { cls: "mg-mot" }, "Novice costs 1 point, Adept 1 more, Expert 2 more.", e.lie ? [` ${e.mot} is bound to `, el("b", {}, e.parmi.join(", ")), ": spend it there first. What cannot buy a rank there turns free."] : " Points you do not spend are kept for the next level."),
    el("div", { cls: "mg-t" }, el("span", {}, e.lie ? [el("b", {}, String(e.resteLie)), " bound, "] : null, el("b", {}, String(Math.max(0, e.reste))), " free", e.rendu ? el("small", {}, `, ${e.rendu} of ${e.lie} bound turned free`) : null, e.reste < 0 ? el("small", {}, `, ${-e.reste} too many`) : null)),
    e.groupes.length > 1 && el("div", { cls: "voies" }, e.groupes.map(([t, l], i) => { const n = l.filter((o) => o.plus).length; return el("button", { cls: "lc-o", "aria-pressed": String(i === onglet), on: () => { onglet = i; vue = null; peins(); } }, t, n ? el("small", {}, `${n} raised`) : null); })), el("div", { cls: "long" }, l.map(rang))];
}
/* le dé se lance une fois : après, il est gardé */
function pv(e) {
  const con = Math.floor(((p.fiche.abil[2] + (choix.pris.scores || []).filter((x) => x === "CON").length) - 10) / 2), moyen = e.de / 2 + 1, prend = (n) => { choix.pv = n; peins(); };
  const jette = () => { ferme = true; const n = S.des[lance()] = rnd(e.de); journal.jet?.({ label: `Hit Points, level ${p.fiche.lvl + 1}`, formula: `d${e.de}`, total: n }); prend(n); };
  return el("div", { cls: "long" }, el("button", { cls: "opt" + (choix.pv === null ? " pris" : ""), "aria-pressed": String(choix.pv === null), disabled: ferme, on: () => prend(null) }, el("b", {}, `Take ${moyen}`), el("span", {}, `The fixed value, ${sg(con)} from Constitution: ${Math.max(1, moyen + con)} Hit Points`), el("i", {}, choix.pv === null ? "Chosen" : "")),
    el("button", { cls: "opt" + (choix.pv ? " pris" : ""), "aria-pressed": String(Boolean(choix.pv)), disabled: ferme, on: jette }, el("b", {}, choix.pv ? `The die says ${choix.pv}` : `Roll the d${e.de}`), el("span", {}, choix.pv ? `${sg(con)} from Constitution: ${Math.max(1, choix.pv + con)} Hit Points` : "One roll, and you keep it. It goes to the game log."), el("i", {}, choix.pv ? "Rolled" : "")),
    el("p", { cls: "note" }, "Feats and features that add Hit Points at each level are counted on the next screen."));
}

/* ── ce qui change, avant d'écrire ── */
async function bilan() {
  open(el("h3", {}, "What changes"), el("div", { cls: "st" }, "Counting"));
  /* les lignes des livres que ce niveau apporte sans qu'on les choisisse : sorts de sous-classe, sorts d'un nouveau rang de druide ou de clerc */
  const essai = monte(p.fiche, choix, L), sp = essai.fiche.spells, jour = sp?.jour || (sp?.day ? ["Druid"] : []), rangs = essai.fiche.mag?.slots.length || 0;
  const dejaRangs = new Set(Object.entries(essai.fiche.textes.sorts).filter(([, e]) => e.de_).map(([n]) => n)), liste = Object.entries(L.sorts).filter(([n, s]) => jour.length && s.level > 0 && s.level <= rangs && (s.level > (p.fiche.mag?.slots.length || 0) || jour.some((c) => c !== "Druid")) && !dejaRangs.has(n) && s.class_keys?.some((c) => jour.includes(c))).map(([n]) => n);
  await Promise.all([...new Set([...(sp ? [...sp.cantrips, ...sp.known, ...sp.only, ...(sp.livre || [])] : []), ...Object.values(choix.pris).flat(), ...liste])].filter((n) => L.sorts[n] || L.dons[n] || L.sous[n]).map(lis));
  const { fiche, prets } = monte(p.fiche, choix, L); for (const n of liste) fiche.textes.sorts[n] = { ...sortDe(n, L), de_: L.sorts[n].class_keys };
  const a = vivant(p.fiche, G.boites), b = vivant(fiche, G.boites), l = [], dit = (q, x, y) => JSON.stringify(x) !== JSON.stringify(y) && l.push(el("div", { cls: "ln" }, el("span", {}, q), el("b", {}, x === "" ? y : [el("i", {}, `${x} → `), String(y)])));
  const slots = (m) => (m?.slots || []).join(" / ") || "none", noms = (f, q) => f.spells?.[q] || [], neufs = (q) => noms(b, q).filter((n) => !noms(a, q).includes(n)), partis = ["cantrips", "known"].flatMap((q) => noms(a, q).filter((n) => !noms(b, q).includes(n) && !prets.includes(n)));
  dit("Hit Points", a.max, b.max); dit("Armor Class", a.ac, b.ac); dit("Proficiency Bonus", sg(a.pb), sg(b.pb)); dit("Destiny Score", a.score, b.score); dit("Initiative", sg(a.init), sg(b.init)); dit("Speed", `${a.speed} ft.`, `${b.speed} ft.`);
  NOMS.forEach((n, i) => { dit(n, a.abil[i], b.abil[i]); dit(`${n} save`, sg(a.save[i]), sg(b.save[i])); });
  if (b.mag) { dit("Spell save DC", a.mag?.dc ?? "", b.mag.dc); dit("Spell slots", a.mag ? slots(a.mag) : "", slots(b.mag)); dit(b.mag.pactLong ? "Rigged slots" : "Pact slots", a.mag?.pact ? `${a.mag.pact}, level ${a.mag.pactNiv || 1}` : "", b.mag.pact ? `${b.mag.pact}, level ${b.mag.pactNiv}` : ""); dit("Prepared each day", a.spells?.day ?? "", b.spells.day ?? ""); }
  for (const r of b.res) dit(r.n, a.res.find((x) => x.k === r.k)?.max ?? "", r.max); if (b.rage) dit("Rage damage", `+${a.rage || 2}`, `+${b.rage}`);
  const rangs2 = (f, n) => f.sk[n]?.[1] || f.tools.find((t) => t[0] === n)?.[3] || ""; const outils = b.tools.filter((t) => a.tools.some((u) => u[0] === t[0]) && rangs2(a, t[0]) !== rangs2(b, t[0]) && !choix.points[t[0]]).map(([n]) => n);
  for (const n of [...Object.keys(choix.points), ...outils]) if (choix.points[n] || outils.includes(n)) N.langues.includes(n) ? dit("Language", "", n) : dit(n, MOTS[rangs2(a, n)], MOTS[rangs2(b, n)]);
  ["Armor", "Weapons", "Tools", "Languages"].forEach((q, i) => { const neufs = b.train[i].split(", ").filter((x) => !a.train[i].split(", ").includes(x) && !choix.points[x]); if (neufs.length) dit(q, "", neufs.join(", ")); });
  const tr = new Set(a.traits.flatMap(([, l]) => l.map(([n]) => n))), traits = b.traits.flatMap(([, l]) => l.map(([n]) => n)).filter((n) => !tr.has(n)), dits = [...new Set([...neufs("cantrips"), ...neufs("known"), ...neufs("only"), ...neufs("livre").filter((n) => !noms(a, "known").includes(n))])];
  const paquet = (q, l) => l.length > 0 && el("p", {}, el("b", {}, `${q}. `), l.join(", "));
  const { c } = cible(p.fiche, choix), faute = el("p", { cls: "faute", role: "alert" });
  const ok = btn(`Confirm level ${fiche.lvl}`, "ok", async () => { ok.disabled = true; ok.textContent = "Saving…"; const m = await p.ecrire({ ...fiche, avant: { fiche: { ...p.fiche, avant: undefined, textes: undefined }, builder: Boolean(p.builder) } }, jeu(a, b, prets)); if (m) { faute.textContent = m; ok.disabled = false; ok.textContent = `Confirm level ${fiche.lvl}`; } });
  open(el("h3", {}, `Level ${fiche.lvl}`), el("div", { cls: "st" }, `${F.nom}, ${fiche.cls}${c.sous ? `, ${c.sous}` : ""}`), el("hr"),
    el("div", { cls: "long" }, paquet("New", traits), paquet("Spells", dits), paquet("Leaves", partis), b.spells?.day && !a.spells?.day ? el("p", {}, "From now on you choose the spells of the day on the Spells page.") : null, l), faute,
    el("div", { cls: "row" }, btn("Back", "", () => { ou = pas().length - 1; peins(); }), ok));
}
/** L'état de jeu qui va avec : les points de vie gagnés sont pleins, un dé de vie de plus, le reste ne bouge pas. */
const jeu = (a, b, prets) => (S) => { S.hp += b.max - a.max; S.hd = b.hd.map(([f, n]) => { const i = a.hd.findIndex(([g]) => g === f); return i < 0 ? n : S.hd[i] + n - a.hd[i][1]; }); S.prep = [...new Set([...S.prep, ...prets])]; };

/* ── revenir au niveau d'avant ── */
function defaire() {
  const { fiche, builder } = p.fiche.avant, neuve = { ...fiche, textes: p.fiche.textes }, faute = el("p", { cls: "faute", role: "alert" });
  const defait = (S) => { S.hp = Math.max(1, S.hp - (p.fiche.max - fiche.max)); S.hd = fiche.hd.map(([f, n]) => Math.max(0, Math.min(n, S.hd[p.fiche.hd.findIndex(([g]) => g === f)]))); };
  card({ title: `Undo level ${p.fiche.lvl}?`, sub: F.nom, body: [el("p", {}, `The sheet goes back to ${fiche.cls}, as it was. Gear, coin and Destiny stay as they are now. Only the last level can be undone.`), faute], acts: [btn("Undo it", "ko", async () => { const m = await p.ecrire(neuve, defait, builder); if (m) faute.textContent = m; }), btn("Keep it", "", () => ecranManage(p))] });
}
