/* ══ REJOUER LES NIVEAUX ════════════════════════════════════════════════════════
   Le journal (journal.js) dit ce qui a été choisi, monte.js sait ce que chaque choix fait : ici on les enchaîne. La fiche au
   départ (celle de la création, ou celle recopiée de Beyond) n'est jamais modifiée.
   `montee` sert les deux façons de monter qu'Eric a demandées le 27/12 (15:42 : « un mode Expert or Easy Level up ») : la petite
   interface (manage.js) et le builder (niveaux-pont.js). Elle rend une VUE, des données sans fonction ni nœud, et prend des gestes. */
import { avecJournal, choixDuJournal, lisJournal, niveauVide } from "./journal.js";
import { N, joue, sansHeroic } from "./regles-jeu.js";
import SRD from "./sorts-srd.js";
import { AB, NOMS, evolue, mod, vivant } from "./calcul.js";
import { APPRENTIS, classes, classesOuvertes, cible, cle, etapes, maitrise, monte, prochainDon, rangsPris, sortDe, MOTS, RANG } from "./monte.js";
import ARCANES from "./arcanes.js";
import { DES, potency, slots as nbDes } from "./destinee.js";

const sg = (n) => (n < 0 ? "−" : "+") + Math.abs(n), rnd = (f) => (crypto.getRandomValues(new Uint32Array(1))[0] % f) + 1;

/* ── les livres ouverts à ce personnage ──
   La page n'a que leurs noms ; une ligne entière ne vient qu'une fois choisie, et reste avec l'état de jeu (S.livres). Elle
   est redemandée quand le livre a changé de version : une ligne complétée depuis arrive ainsi chez qui l'avait déjà prise. */
const COTE = { feat: "dons", spell: "sorts", subclass: "sous" }, vides = () => ({ dons: {}, sorts: {}, sous: {} });
/** @param {{livres: {id:string,name:string}[], etagere: (chemin:string)=>Promise<{ok:boolean,body:object}>}} porte */
export function rayon({ livres, etagere }, garde) {
  const L = vides(), relit = (x) => (x.description ? Object.assign(x, { description: sansHeroic(x.description) }) : x); for (const q of Object.keys(L)) for (const [n, x] of Object.entries(garde?.[q] || {})) L[q][n] = relit({ ...x });
  const versionDe = (id) => livres.find((b) => b.id === id)?.version || null, vieille = (x) => x.lue && x.ligne && livres.some((b) => b.id === x.idLivre) && versionDe(x.idLivre) !== (x.version || null);
  const demande = (chemin) => etagere(chemin).then((r) => (r?.ok ? r.body : null), () => null); let ouvert = null;
  const ligne = (n) => [L.dons, L.sorts, L.sous].map((o) => o[n] || Object.entries(o).find(([x]) => cle(x) === cle(n))?.[1]).find(Boolean);
  return { L, perime: () => Object.values(L).some((o) => Object.values(o).some(vieille)),
    ouvre: () => (ouvert ||= Promise.all(livres.map(async (b) => { for (const x of (await demande(`/${encodeURIComponent(b.id)}`))?.lines || []) if (COTE[x.kind]) L[COTE[x.kind]][x.name] ||= { ...x, ligne: x.id, idLivre: b.id, livre: b.name.replace(/ \(\d+\)$/, "") }; }))),
    lis: (noms) => Promise.all([...new Set(noms)].map(ligne).filter((x) => x && (!x.lue || vieille(x)) && x.ligne).map(async (x) => { const r = await demande(`/${encodeURIComponent(x.idLivre)}/${encodeURIComponent(x.ligne)}`); if (r) relit(Object.assign(x, r.data, { livre: x.livre, version: versionDe(x.idLivre), lue: true })); })),
    lues: () => Object.fromEntries(Object.entries(L).map(([q, o]) => [q, Object.fromEntries(Object.entries(o).filter(([, x]) => x.lue))])) };
}
/* un nom pris dans un livre qu'on ne voit plus (refermé, serveur muet) reste acquis : il garde sa place, sans son texte */
const srd = new Set(Object.keys(SRD).map(cle));
function comble(j, L) {
  const l = { dons: { ...L.dons }, sorts: { ...L.sorts }, sous: { ...L.sous } }, a = (o, n) => Object.keys(o).some((x) => cle(x) === cle(n)), livre = "a book that is closed for now"; l.fermes = new Set();
  const ferme = (o, nom, x) => { o[nom] = { livre, ...x }; l.fermes.add(cle(nom)); };
  for (const n of Object.values(j.niveaux)) for (const [id, noms] of Object.entries(n.pris)) for (const nom of noms) {
    const q = id.split(":")[0];
    if (q === "sous") { if (!a(l.sous, nom) && !Object.values(N.classes).some((k) => k.sous.some(([x]) => cle(x) === cle(nom)))) ferme(l.sous, nom, { class_keys: [n.classe], features: [] }); }
    else if (["hausse", "lecon", "style"].includes(q)) { if (!a(l.dons, nom) && !a(N.dons, nom) && !/^(Druidic|Blessed) Warrior$/.test(nom)) ferme(l.dons, nom, { category: q === "style" ? "fighting-style" : q === "lecon" ? "origin" : "general", description: "Its text is in a book that is closed for now.", ...(q === "hausse" && n.pris.scores ? { ability_increase: { from: n.pris.scores } } : {}) }); }
    else if (["tours", "sorts", "ecole", "trouvailles", "arcane", "un"].includes(q) && !srd.has(cle(nom)) && !a(l.sorts, nom)) ferme(l.sorts, nom, { level: q === "tours" ? 0 : 1, class_keys: Object.keys(N.classes) });
  }
  return l;
}

/* ── un niveau ── */
const choixDe = (n) => { const jet = n.des[N.classes[n.classe]?.de]; return { classe: n.classe, pris: structuredClone(n.pris), points: { ...n.points }, pv: n.pv === "fixed" ? null : n.pv === "die" && jet ? jet : undefined }; };
/** Ce qu'un choix d'avant rend caduc s'efface : une étape qui n'existe plus, un nom qui n'y est plus offert. */
function propre(f, c, L) {
  if (!classeOk(f, c.classe)) return c;
  for (let tour = 0; tour < 5; tour++) {
    const l = etapes(f, c, L), ids = new Map(l.flatMap((e) => [[e.id, e.genre === "liste" ? e.pris : null], ...(e.oubli ? [[e.oubli.id, e.oubli.pris.filter((n) => e.oubli.liste.some((o) => o.nom === n))]] : [])])); let neuf = false;
    for (const [id, noms] of Object.entries(c.pris)) { if (!ids.has(id)) { delete c.pris[id]; neuf = true; } else if (ids.get(id) && ids.get(id).length !== noms.length) { c.pris[id] = ids.get(id); neuf = true; } }
    const p = l.find((e) => e.id === "points"), rang = new Map((p?.groupes || []).flatMap(([, x]) => x).map((o) => [o.nom, o.genre === "language" ? 1 : 3 - o.r]));
    for (const [n, r] of Object.entries(c.points)) { const max = p ? rang.get(n) ?? 0 : 0; if (r > max) { if (max) c.points[n] = max; else delete c.points[n]; neuf = true; } }
    if (!neuf) break;
  }
  return c;
}
const classeOk = (f, nom) => { if (!nom || !N.classes[nom]) return false; const { siennes, autres } = classesOuvertes(f); return siennes.some((c) => c.nom === nom && c.n < 20) || autres.some((c) => c.nom === nom && !c.non); };
/** Ce qui manque à un niveau pour être validé : les étapes sans réponse. */
const manque = (f, c, L) => (classeOk(f, c.classe) ? etapes(f, c, L).filter((e) => !e.bon).map((e) => e.id) : ["classe"]);
/** Les sorts d'un livre ouvert que sa classe prépare chaque jour (druide, clerc) : toute la liste, jusqu'à son rang. */
const duJour = (f, L) => { const sp = f.spells, jour = sp?.jour || (sp?.day ? ["Druid"] : []), rangs = f.mag?.slots.length || 0; return jour.length ? Object.entries(L.sorts).filter(([, s]) => s.level > 0 && s.level <= rangs && s.class_keys?.some((c) => jour.includes(c))).map(([n]) => n) : []; };
/** Eric, 27/12 : « certains événements exceptionnels peuvent augmenter les caracs […] objet mag, boon etc. » 30 est le plus haut qu'un score aille. */
const MAX_SCORE = 30;
const arrive = (f, l) => { if (!l.length) return f; const abil = f.abil.slice(); for (const e of l) { const i = AB.indexOf(e.ab); abil[i] = Math.max(abil[i], Math.min(MAX_SCORE, abil[i] + e.by)); } return evolue(f, { abil }); };
/** @returns {{fiche:object, prets:string[], hausses:{n:number, i:number, plus:number}[]}} la fiche au plus haut niveau validé qui tient encore
    debout, et ce que chaque niveau a ajouté aux caractéristiques. Un événement s'applique au niveau où il est arrivé. */
export function rejoue(base, j, livres) {
  joue(base.rules); const L = comble(j, livres), prets = [], hausses = []; let f = arrive(base, j.evenements.filter((e) => e.at <= base.lvl));
  while (f.lvl < Math.min(20, j.fait)) {
    const n = j.niveaux[f.lvl + 1]; if (!n || n.ouvert) break;
    const c = propre(f, choixDe(n), L); if (manque(f, c, L).length) break;
    const r = monte(f, c, L); prets.push(...r.prets); r.fiche.abil.forEach((s, i) => { if (s !== f.abil[i]) hausses.push({ n: r.fiche.lvl, i, plus: s - f.abil[i] }); });
    f = arrive(r.fiche, j.evenements.filter((e) => e.at === r.fiche.lvl));
  }
  f = arrive(f, j.evenements.filter((e) => e.at > f.lvl));
  if (f.lvl > base.lvl) for (const n of duJour(f, L)) if (L.sorts[n].description && !f.textes.sorts[n]?.de_) f.textes.sorts[n] = { ...sortDe(n, L), de_: L.sorts[n].class_keys };
  return { fiche: f, prets, hausses };
}
const nomsPris = (j) => Object.values(j.niveaux).flatMap((n) => Object.values(n.pris).flat()), nomsDe = (f) => (f.spells ? [...f.spells.cantrips, ...f.spells.known, ...(f.spells.only || []), ...(f.spells.livre || [])] : []);
const marqueDe = (doc, livres) => { let h = 5381; for (const c of JSON.stringify([livres.map((b) => [b.id, b.version || null]), choixDuJournal(lisJournal(doc))])) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h; };
/** La fiche d'un document et de ses niveaux gagnés. `garde` : les lignes de livre déjà venues (S.livres) ; rien n'est redemandé tant que
    ni le journal ni les livres ouverts ne changent. */
export async function ficheMontee(doc, base, porte, garde) {
  const j = lisJournal(doc); if (j.fait <= base.lvl && !j.evenements.length) return { fiche: base, prets: [], livres: garde };
  joue(base.rules); const marque = marqueDe(doc, porte.livres), r = rayon(porte, garde);
  if (garde?.marque !== marque || r.perime()) { await r.ouvre(); await r.lis([...nomsPris(j), ...classes(base).map((c) => c.sous).filter(Boolean)]); const { fiche } = rejoue(base, j, r.L); await r.lis([...nomsDe(fiche), ...duJour(fiche, r.L)]); }
  return { ...rejoue(base, j, r.L), livres: { marque, ...r.lues() } };
}

/* ── ce qui change ── */
const slots = (m) => (m?.slots || []).join(" / ") || "none", sorts = (f, q) => f.spells?.[q] || [];
/** a, b : la fiche avant et après, avec ce qu'il porte. @returns {{lignes:[string,string,string][], traits:{nom,sous,x}[], sorts:string[], partis:string[], jour:boolean}} */
function change(a, b, choix, prets) {
  const gagnes = rangsPris(choix), MOT = b.rules === "srd" ? { ...MOTS, "1": "Proficient", "2": "Expertise" } : MOTS, lignes = [], dit = (q, x, y) => JSON.stringify(x) !== JSON.stringify(y) && lignes.push([q, String(x), String(y)]);
  const neufs = (q) => sorts(b, q).filter((n) => !sorts(a, q).includes(n)), rang = (f, n) => f.sk[n]?.[1] || f.tools.find((t) => t[0] === n)?.[3] || "";
  dit("Hit Points", a.max, b.max); dit("Armor Class", a.ac, b.ac); dit("Proficiency Bonus", sg(a.pb), sg(b.pb)); dit("Destiny Score", a.score, b.score); dit("Initiative", sg(a.init), sg(b.init)); dit("Speed", `${a.speed} ft.`, `${b.speed} ft.`);
  NOMS.forEach((n, i) => { dit(n, a.abil[i], b.abil[i]); dit(`${n} save`, sg(a.save[i]), sg(b.save[i])); });
  if (b.mag) { dit("Spell save DC", a.mag?.dc ?? "", b.mag.dc); dit("Spell slots", a.mag ? slots(a.mag) : "", slots(b.mag)); dit(b.mag.pactLong ? "Rigged slots" : "Pact slots", a.mag?.pact ? `${a.mag.pact}, level ${a.mag.pactNiv || 1}` : "", b.mag.pact ? `${b.mag.pact}, level ${b.mag.pactNiv}` : ""); dit("Prepared each day", a.spells?.day ?? "", b.spells.day ?? ""); }
  for (const r of b.res) dit(r.n, a.res.find((x) => x.k === r.k)?.max ?? "", r.max); if (b.rage) dit("Rage damage", `+${a.rage || 2}`, `+${b.rage}`);
  const outils = b.tools.filter((t) => a.tools.some((u) => u[0] === t[0]) && rang(a, t[0]) !== rang(b, t[0]) && !gagnes[t[0]]).map(([n]) => n);
  for (const n of [...Object.keys(gagnes), ...outils]) if (gagnes[n] || outils.includes(n)) N.langues.includes(n) ? dit("Language", "", n) : dit(n, MOT[rang(a, n)], MOT[rang(b, n)]);
  ["Armor", "Weapons", "Tools", "Languages"].forEach((q, i) => { const l = b.train[i].split(", ").filter((x) => !a.train[i].split(", ").includes(x) && !gagnes[x]); if (l.length) dit(q, "", l.join(", ")); });
  const avant = new Set(a.traits.flatMap(([, l]) => l.map(([n]) => n)));
  return { lignes, traits: b.traits.flatMap(([, l]) => l).filter(([n]) => !avant.has(n)).map(([nom, sous, o]) => ({ nom, sous, x: b.textes?.traits?.[o?.x || nom]?.x || "" })),
    sorts: [...new Set([...neufs("cantrips"), ...neufs("known"), ...neufs("only"), ...neufs("livre").filter((n) => !sorts(a, "known").includes(n))])], partis: ["cantrips", "known"].flatMap((q) => sorts(a, q).filter((n) => !sorts(b, q).includes(n) && !prets.includes(n))), jour: Boolean(b.spells?.day && !a.spells?.day) };
}
/** Où, dans la ceinture du builder, une étape se choisit. Le SRD n'y a pas de crans Skills : ses compétences viennent de la classe.
    Eric, 27/12 : « Pour les augmentations de caracs et feats c'est dans inheritance, là ça devient Évolution » : le cran `background`. */
function chapitre(id, pris, rules) {
  const i = id.indexOf(":"), q = i < 0 ? id : id.slice(0, i), don = i < 0 ? null : id.slice(i + 1);
  if (["points", "apprend", "skilled", "expert", "langues"].includes(q)) return rules === "srd" ? "class" : "skills";
  return ["hausse", "scores"].includes(q) || (don && ["liste", "tours", "un"].includes(q) && don === pris.hausse?.[0]) ? "background" : "class";
}
/** Un don, ou les caractéristiques montées à sa place, en une ligne. */
const ditDon = ({ hausse, scores }) => { const d = hausse?.[0]; if (!d) return ""; const s = (scores || []).map((k) => NOMS[AB.indexOf(k)]).reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {}), l = Object.entries(s).map(([n, x]) => `${n} +${x}`).join(", "); return d === "Ability Score Improvement" ? l || d : l ? `${d}, ${l}` : d; };
/** Eric, 27/12 : « arcana, une fiche R rappelle les choix du perso et son évolution dans les arcanes. Le PB s'il augmente a une incidence,
    donc notifier le rappel et demander une validation est bien ». Le Score suit le bonus de maîtrise, et rien d'autre après la création. */
function arcanes(f, vers) {
  if (f.rules === "srd" || !f.score) return null; const A = ARCANES[f.arc] || null, fixe = f.score - f.pb;
  const a = (pb) => { const score = fixe + pb, p = potency(score); return { pb, score, puissance: p, des: DES.slice(0, nbDes(score)), vibs: (A?.vib || []).filter((v) => v.vp <= p).map((v) => v.name) }; };
  return { nom: A?.name || "", carac: A?.ability || "", impact: A ? A.impact : null, autre: fixe - (A?.impact || 0), pouvoir: A ? { titre: `Power of ${A.name}`, sous: A.power.kind, x: A.power.text } : null, theme: A?.theme || "",
    vibs: (A?.vib || []).map((v) => ({ nom: v.name, vp: v.vp, x: v.effect })), ici: a(f.pb), vers: vers && maitrise(vers) > f.pb ? a(maitrise(vers)) : null, paliers: [1, 5, 9, 13, 17].map((n) => ({ n, ...a(maitrise(n)) })) };
}

/** Eric, 27/12 : « Species idem, à certains niveaux certaines species ont des choses, il faut le notifier et demander validation ».
    a, b : la fiche avant et après ce niveau. @returns {{nom:string, x:string}[]} vide quand l'espèce ne donne rien ici */
const COMPTE_D_ESPECE = /^(stone|hs|raven|giant-ancestry|stonecunning|breath-weapon|adrenaline-rush|gnomish-lineage:.*)$/;
function espece(a, b) {
  const l = [], res = (f, k) => f.res.find((r) => r.k === k), dit = (nom, x) => l.push({ nom, x }), neuve = res(b, `ligne${b.lvl}`);
  for (const r of b.res) { const v = res(a, r.k); if (v && v.max !== r.max && COMPTE_D_ESPECE.test(r.k)) dit(r.n, `${v.max} → ${r.max} uses`); }
  if (neuve && !res(a, neuve.k)) dit(neuve.n.replace(/, no slot$/, ""), "Always prepared, and once per Long Rest without a slot");
  for (const k of ["large", "wings"]) if (res(b, k) && !res(a, k)) dit(res(b, k).n, "New: a Bonus Action, once per Long Rest");
  if (res(b, "breath-weapon") && [5, 11, 17].includes(b.lvl)) dit("Breath Weapon damage", { 5: "1d10 → 2d10", 11: "2d10 → 3d10", 17: "3d10 → 4d10" }[b.lvl]);
  if (res(b, "adrenaline-rush") && a.pb !== b.pb) dit("Adrenaline Rush", `${a.pb} → ${b.pb} Temporary Hit Points`);
  if (b.rules !== "srd" && APPRENTIS.test(b.esp) && (b.lvl === 3 || b.lvl === 6)) dit("Fast Learner", "2 skill points, to place on the Skills step");
  return l;
}

/* ══ MONTER ═════════════════════════════════════════════════════════════════════ */
/** @param {{doc:object, base:object, livres:object[], etagere:Function, garde:object|null, boites:object, jet?:Function}} p
    base : la fiche avant tout niveau du journal ; garde : S.livres ; jet : le journal de la table entend le dé de vie */
export async function montee(p) {
  joue(p.base.rules); let doc = p.doc, base = p.base; const j = lisJournal(doc), r = rayon(p, p.garde);
  await r.ouvre(); await r.lis([...nomsPris(j), ...classes(base).map((c) => c.sous).filter(Boolean)]);
  let f = null, L = null, hausses = [];
  const refais = () => { L = comble(j, r.L); ({ fiche: f, hausses } = rejoue(base, j, L)); };
  const brouillon = () => (f.lvl < 20 ? j.niveaux[f.lvl + 1] || null : null), mets = (plus) => { const n = f.lvl + 1; j.niveaux[n] = { ...(j.niveaux[n] || niveauVide()), ...plus }; };
  refais();
  /* Eric, 27/12 : « Souviens-toi du done qui remplit le point vert ». Une étape n'est réglée qu'une fois signée ; en changer le choix la
     rouvre. Un niveau qui avait déjà été validé l'est tout entier, jusqu'à ce qu'on y touche. */
  const deja = (n) => f.lvl < j.fait && !n.vus.includes("open"), signee = (n, id) => deja(n) || n.vus.includes(id);
  const IDS = (n) => (n?.classe && classeOk(f, n.classe) ? [...etapes(f, propre(f, choixDe(n), L), L).map((e) => e.id), "destin", "espece"] : []);
  const touche = (...ids) => { const n = brouillon(); mets({ vus: (deja(n) ? ["open", ...IDS(n)] : n.vus).filter((x) => !ids.includes(x)) }); };
  /** Le dernier niveau gagné dans cette classe, parmi ceux du journal : celui qu'on peut rendre. */
  const dernierDe = (classe) => { for (let n = f.lvl; n > base.lvl; n--) if (j.niveaux[n]?.classe === classe) return n; return null; };

  const dit = (e, c, n) => ({ id: e.id, ou: chapitre(e.id, c.pris, f.rules), titre: e.titre, mot: e.mot, genre: e.genre, n: e.n, bon: e.bon, attend: !e.bon || !signee(n, e.id), pris: e.pris || [],
    ...(e.liste ? { options: e.liste.map(({ x, ...o }) => o) } : {}), ...(e.oubli ? { oubli: { id: e.oubli.id, titre: e.oubli.titre, pris: e.oubli.pris, options: e.oubli.liste.map(({ x, ...o }) => o) } } : {}),
    ...(e.genre === "scores" ? { abil: e.abil, max: e.max, noms: NOMS, clefs: AB } : {}), ...(e.genre === "points" ? { venus: e.venus || [], libre: e.libre, lie: e.lie, rendu: e.rendu, reste: e.reste, resteLie: e.resteLie, parmi: e.parmi, groupes: e.groupes } : {}),
    ...(e.genre === "pv" ? { ...pv(c), pris: c.pv === undefined ? [] : [c.pv === null ? "fixed" : "die"] } : {}) });
  const pv = (c) => { const de = N.classes[c.classe].de, con = mod(f.abil[2] + (c.pris.scores || []).filter((x) => x === "CON").length); return { de, con, fixe: de / 2 + 1, jet: brouillon()?.des[de] ?? null }; };
  /** Ce qu'un niveau apporte. Sans classe commencée, un aperçu : `classe` est celle qu'on regarde. */
  function resume(classe) {
    const n = brouillon(), c = classe ? { classe, pris: {}, points: {}, pv: null } : propre(f, choixDe(n), L); if (!classeOk(f, c.classe)) return null;
    const m = monte(f, c, L), choisis = new Set(Object.values(c.pris).flat()), x = change(vivant(f, p.boites), vivant(m.fiche, p.boites), c, m.prets), { c: k } = cible(f, c);
    return { ...x, traits: x.traits.map((t) => ({ ...t, choisi: choisis.has(t.nom) })), sorts: x.sorts.map((nom) => ({ nom, choisi: choisis.has(nom) })), lvl: m.fiche.lvl, cls: `${k.nom} ${k.n}`, sous: k.sous || "" };
  }
  /** Ce que ce niveau fera choisir, avant d'y toucher : { ou, dit }, « 2 spells », « Druid subclass ». */
  function apercu(classe) {
    const c = { classe, pris: {}, points: {}, pv: null }; if (!classeOk(f, classe)) return [];
    return etapes(f, c, L).map((e) => ({ ou: chapitre(e.id, c.pris, f.rules), titre: e.titre, dit: e.genre === "pv" ? `Hit Points (d${e.de})` : e.genre === "points" ? `${e.libre + e.lie} skill point${e.libre + e.lie > 1 ? "s" : ""}` : e.n > 1 && e.genre === "liste" ? `${e.titre} (${e.n})` : e.titre }));
  }
  function vue() {
    const n = brouillon(), vers = f.lvl < 20 ? f.lvl + 1 : null, c = n?.classe ? propre(f, choixDe(n), L) : null, ok = c && classeOk(f, c.classe), trous = c ? manque(f, c, L) : ["classe"], { siennes, autres } = classesOuvertes(f);
    const l = ok ? etapes(f, c, L).map((e) => dit(e, c, n)) : [], k = ok && cible(f, c).c, destin = arcanes(f, ok ? vers : null);
    if (destin?.vers) l.push({ id: "destin", ou: "destiny", titre: "Destiny Score", genre: "destin", bon: true, attend: !signee(n, "destin"), pris: [`${destin.ici.score} → ${destin.vers.score}`] });
    const donne = ok ? espece(f, monte(f, { classe: c.classe, pris: {}, points: {}, pv: null }, L).fiche) : [];
    if (donne.length) l.push({ id: "espece", ou: "species", titre: f.esp, genre: "espece", bon: true, attend: !signee(n, "espece"), pris: donne.map((x) => x.nom), lignes: donne });
    return { nom: doc.name, lvl: f.lvl, cls: f.cls, sub: f.sub, rules: f.rules || "fh", vers, cours: Boolean(n?.classe), classe: ok ? { nom: k.nom, n: k.n, sous: k.sous || "" } : null,
      classes: { siennes: siennes.map((c) => ({ ...c, plein: c.n >= 20, moins: dernierDe(c.nom) })), autres: autres.map((c) => ({ ...c, donne: N.classes[c.nom].multi || "" })) },
      etapes: l, attend: ok ? [...new Set(l.filter((e) => e.attend).map((e) => e.ou))] : n?.classe ? ["class"] : [], pret: Boolean(ok) && !trous.length,
      resume: ok && !trous.length ? resume() : null, base: base.lvl, avant: Boolean(base.avant) && j.fait <= base.lvl, fait: j.fait,
      niveaux: Object.entries(j.niveaux).filter(([n, x]) => Number(n) <= j.fait && Number(n) <= f.lvl && x.classe).map(([n, x]) => ({ n: Number(n), classe: x.classe, sous: x.pris.sous?.[0] || "", don: ditDon(x.pris) })),
      caracs: NOMS.map((nom, i) => ({ nom, clef: AB[i], score: f.abil[i], mod: mod(f.abil[i]), porte: vivant(f, p.boites).abil[i], depart: base.abil[i], niveaux: hausses.filter((h) => h.i === i).map(({ n, plus }) => ({ n, plus })),
        evenements: j.evenements.map((e, k) => ({ k, plus: e.by, n: e.at, note: e.note || "" })).filter((e) => j.evenements[e.k].ab === AB[i]) })), espece: f.esp,
      destin, prochains: siennes.map((c) => ({ classe: c.nom, n: prochainDon(ok && k.nom === c.nom ? k : c) })).filter((x) => x.n), suite: Object.keys(j.niveaux).some((n) => Number(n) > f.lvl + 1 && Number(n) <= j.fait) };
  }
  const GESTES = {
    /** changer de classe repart de zéro ; un dé de vie lancé, lui, reste lancé */
    classe: ({ classe }) => { const n = brouillon(); if (n?.classe === classe) return; j.niveaux[f.lvl + 1] = { ...niveauVide(n?.des), classe, ouvert: Boolean(n?.ouvert) }; const de = N.classes[classe]?.de; if (n?.des[de]) mets({ pv: "die" }); },
    async pose({ id, noms }) { touche(id, id.replace(/^oubli:/, ""), ...(id === "hausse" ? ["scores"] : [])); const n = brouillon(); mets({ pris: { ...n.pris, [id]: noms } }); if (id === "hausse") { const { scores, ...reste } = brouillon().pris; mets({ pris: reste }); } await r.lis(noms); refais(); const x = brouillon(); if (x?.classe) mets({ pris: propre(f, choixDe(x), L).pris }); },
    points({ nom, rangs }) { touche("points"); const { [nom]: _, ...reste } = brouillon().points; mets({ points: rangs ? { ...reste, [nom]: rangs } : reste }); },
    signe({ id }) { touche(); const n = brouillon(); mets({ vus: [...new Set([...n.vus, id])] }); },
    pv({ pv }) {
      touche("pv"); const n = brouillon(), de = N.classes[n.classe].de; if (n.des[de]) return void mets({ pv: "die" }); if (pv === "fixed") return void mets({ pv });
      const jet = rnd(de); mets({ pv: "die", des: { ...n.des, [de]: jet } }); p.jet?.({ label: `Hit Points, level ${f.lvl + 1}`, formula: `d${de}`, total: jet });
    },
    async confirme() {
      const n = brouillon(), c = propre(f, choixDe(n), L); if (manque(f, c, L).length) return "Something is still to choose.";
      await r.lis([...nomsDe(monte(f, c, L).fiche)]); mets({ pris: c.pris, points: c.points, ouvert: false, vus: [] }); j.fait = Math.max(j.fait, f.lvl + 1); refais();
    },
    /** rouvrir un niveau gagné pour en changer les choix ; ceux d'après restent écrits, et reviennent quand il est validé */
    rouvre({ n }) { if (j.niveaux[n]) { j.niveaux[n].ouvert = true; refais(); } },
    /** une caractéristique montée hors des niveaux, et ce qui l'a donnée */
    evenement({ ab, plus, note }) {
      const i = AB.indexOf(ab), mot = String(note || "").trim().slice(0, 200); if (i < 0) return "Which score?"; if (!mot) return "Say what gave it: a magic item, a boon, a gift."; if (!(plus > 0) || f.abil[i] + plus > MAX_SCORE) return `${NOMS[i]} cannot go above ${MAX_SCORE}.`;
      j.evenements.push({ ab, by: Math.round(plus), at: f.lvl, note: mot }); refais();
    },
    efface({ k }) { j.evenements.splice(k, 1); refais(); },
    /** défaire : ce niveau et ceux d'après disparaissent, sauf les dés déjà lancés */
    defait({ n }) { for (const k of Object.keys(j.niveaux)) if (Number(k) >= n) { if (Object.keys(j.niveaux[k].des).length) j.niveaux[k] = niveauVide(j.niveaux[k].des); else delete j.niveaux[k]; } j.fait = Math.min(j.fait, n - 1); if (j.fait <= base.lvl) j.fait = 0; refais(); },
    /** Eric, 27/12 : « Monter et descendre de niveau doit pouvoir être commandé dans class. » Descendre d'un niveau dans UNE classe :
        son dernier s'en va, ceux d'après glissent d'un cran avec leurs choix ; le dé qu'il avait lancé attend le prochain niveau. */
    retire({ classe }) {
      if (brouillon()?.classe) return "Finish or drop the level you started first."; const n = dernierDe(classe); if (!n) return "This level came with the sheet.";
      const des = j.niveaux[n].des, haut = f.lvl; for (let k = n; k < haut; k++) j.niveaux[k] = j.niveaux[k + 1];
      if (Object.keys(des).length) j.niveaux[haut] = niveauVide(des); else delete j.niveaux[haut];
      j.fait = j.fait - 1 <= base.lvl ? 0 : j.fait - 1; refais();
    },
  };
  return { vue, resume, apercu,
    /** @returns {Promise<string|undefined>} un mot quand le geste est refusé */
    geste: async (g) => { if (g.quoi !== "classe" && ["pose", "points", "signe", "pv", "confirme"].includes(g.quoi) && !brouillon()?.classe) return "Choose a class first."; return GESTES[g.quoi]?.(g); },
    /** Le texte d'une option, dans nos mots ou ceux du SRD. */
    async texte({ id, nom }) {
      await r.lis([nom]); const e = brouillon()?.classe && etapes(f, propre(f, choixDe(brouillon()), L), L).flatMap((e) => (e.oubli ? [e, { id: e.oubli.id, liste: e.oubli.liste }] : [e])).find((e) => e.id === id), o = e?.liste?.find((o) => o.nom === nom), b = r.L.sorts[nom] || r.L.dons[nom] || r.L.sous[nom];
      return { titre: nom, sous: o?.sous || "", x: b?.description || (b?.features?.length ? b.features.filter((x) => x.level === 3).map((x) => `${x.name}. ${x.text}`).join("\n\n") : b?.lue ? `Its features are not on the shelf yet: read them in the ${b.livre}, page ${b.page}.` : "") || o?.x || SRD[nom]?.x || "" };
    },
    /** La création a changé sous les niveaux : on les rejoue. */
    change(d, b) { doc = d; base = b; refais(); }, choix: () => choixDuJournal(j), doc: () => avecJournal(doc, j), livres: () => r.lues() };
}
