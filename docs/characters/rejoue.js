/* ══ REJOUER LES NIVEAUX ════════════════════════════════════════════════════════
   Le journal (journal.js) dit ce qui a été choisi, monte.js sait ce que chaque choix fait : ici on les enchaîne. La fiche au
   départ (celle de la création, ou celle recopiée de Beyond) n'est jamais modifiée.
   `montee` sert les deux façons de monter qu'Eric a demandées le 27/12 (15:42 : « un mode Expert or Easy Level up ») : la petite
   interface (manage.js) et le builder (niveaux-pont.js). Elle rend une VUE, des données sans fonction ni nœud, et prend des gestes. */
import { avecJournal, choixDuJournal, destinChange, lisJournal, niveauVide } from "./journal.js";
import { N, joue, jourDe, sansHeroic } from "./regles-jeu.js";
import SRD from "./listes.js"; // le SRD, et les sorts que Fate's Hand ajoute
import { AB, NOMS, evolue, mod, vivant } from "./calcul.js";
import { detailDesCaracs } from "./caracs-detail.js";
import { APPRENTIS, classes, classesOuvertes, cible, cle, etapes, lesSorts, magieDe, maitrise, monte, prochainDon, rangsPris, sortDe, MOTS, RANG } from "./monte.js";
import { avecSesClasses, entre } from "./classe-livre.js";
import ARCANES from "./arcanes.js";
import { FATE, deLOrigine, mot, sourceDuLivre } from "./sources.js";
import { DES, potency, slots as nbDes } from "./destinee.js";

const sg = (n) => (n < 0 ? "−" : "+") + Math.abs(n), rnd = (f) => (crypto.getRandomValues(new Uint32Array(1))[0] % f) + 1;

/* ── les livres ouverts à ce personnage ──
   La page n'a que leurs noms ; une ligne entière ne vient qu'une fois choisie, et reste avec l'état de jeu (S.livres). Elle
   est redemandée quand le livre a changé de version : une ligne complétée depuis arrive ainsi chez qui l'avait déjà prise. */
const COTE = { feat: "dons", spell: "sorts", subclass: "sous", class: "classes" }, vides = () => ({ dons: {}, sorts: {}, sous: {}, classes: {} });
/* Le livre de la campagne n'est l'origine de rien : il dit d'où vient chacune de ses lignes. */
const cite = (src) => ({ livre: src.code === "?" ? src.nom : mot(src), src });
const deQuelLivre = (x, b) => cite(x.origin ? deLOrigine(x.origin) : sourceDuLivre(b.id, b.name));
/** @param {{livres: {id:string,name:string}[], etagere: (chemin:string)=>Promise<{ok:boolean,body:object}>}} porte */
export function rayon({ livres, etagere }, garde) {
  const L = vides(), relit = (x) => (x.description ? Object.assign(x, { description: sansHeroic(x.description) }) : x); for (const q of Object.keys(L)) for (const [n, x] of Object.entries(garde?.[q] || {})) L[q][n] = relit({ ...x, ...(x.idLivre ? cite(x.src || sourceDuLivre(x.idLivre, x.livre)) : {}) });
  const versionDe = (id) => livres.find((b) => b.id === id)?.version || null, vieille = (x) => x.lue && x.ligne && livres.some((b) => b.id === x.idLivre) && versionDe(x.idLivre) !== (x.version || null);
  /* prise dans un livre refermé depuis : si un livre ouvert porte le même nom (son adaptation), c'est lui qui parle */
  const refermee = (x) => x.idLivre && !livres.some((b) => b.id === x.idLivre);
  /* une ligne déjà demandée ne se redemande pas tant que sa réponse est en route (Manage lit d'avance ce qui est à l'écran) */
  const enVol = new Map(), demande = (chemin) => enVol.get(chemin) || (enVol.set(chemin, etagere(chemin).then((r) => (r?.ok ? r.body : null), () => null).finally(() => enVol.delete(chemin))), enVol.get(chemin)), offertes = new Set(); let ouvert = null;
  const ligne = (n) => [L.dons, L.sorts, L.sous, L.classes].map((o) => o[n] || Object.entries(o).find(([x]) => cle(x) === cle(n))?.[1]).find(Boolean);
  return { L, offertes, perime: () => Object.values(L).some((o) => Object.values(o).some(vieille)),
    ouvre: () => (ouvert ||= Promise.all(livres.map(async (b) => { for (const x of (await demande(`/${encodeURIComponent(b.id)}`))?.lines || []) if (COTE[x.kind]) { if (x.kind === "class") offertes.add(x.name); const o = L[COTE[x.kind]]; if (!o[x.name] || refermee(o[x.name])) o[x.name] = { ...x, ligne: x.id, idLivre: b.id, ...deQuelLivre(x, b) }; } }))),
    /* `pour` "voir" : le bouton « i » lit une ligne sans la prendre. Elle sert tant que la page est ouverte, mais ne reste pas avec l'état de jeu,
       que le serveur borne (120 dons et autant de sorts se lisent maintenant ainsi) ; la prendre ensuite la garde. */
    lis: (noms, pour) => Promise.all([...new Set(noms)].map(ligne).filter((x) => { if (x && pour !== "voir") delete x.vue; return x && (!x.lue || vieille(x)) && x.ligne; }).map(async (x) => { if (pour === "voir" && !x.lue) x.vue = true; const r = await demande(`/${encodeURIComponent(x.idLivre)}/${encodeURIComponent(x.ligne)}`); if (r) relit(Object.assign(x, r.data, { livre: x.livre, src: x.src, version: versionDe(x.idLivre), lue: true })); })),
    lues: () => Object.fromEntries(Object.entries(L).map(([q, o]) => [q, Object.fromEntries(Object.entries(o).filter(([, x]) => x.lue && !x.vue))])) };
}
/* Une classe du livre de la campagne (l'Artificier, quand Eberron est ouvert) se lit avant tout le reste : sans sa table, ni ses niveaux
   ni ses sorts ne se comptent. `tout` : celles qu'on peut encore choisir aussi (Manage) ; sinon, celles que le personnage a. */
const classesNommees = (f, j) => [...(f?.cls || "").split(", ").map((c) => c.replace(/ \d+$/, "")), ...Object.values(j?.niveaux || {}).map((n) => n.classe)].filter(Boolean);
async function lisLesClasses(r, f, j, tout) {
  await r.lis(classesNommees(f, j).filter((n) => r.L.classes[n])); if (tout) await r.lis(Object.keys(r.L.classes), "voir");
  entre(r.L.classes, (x) => r.offertes.has(x.name)); // une classe dont le livre s'est refermé reste à qui l'a prise, sans plus se proposer
}
const inconnue = (f, j, L) => classesNommees(f, j).some((n) => !N.classes[n] && !L.classes[n]?.lue);
/** Avant de dessiner une fiche née au builder : sa classe, si elle vient d'un livre. @returns {Promise<object|null>} `garde`, avec elle ; rien quand il n'y a rien à garder */
export async function classesDuPersonnage(f, doc, porte, garde) {
  joue(f?.rules); const j = lisJournal(doc); if (classesNommees(f, j).every((n) => N.classes[n])) return null;
  const r = rayon(porte, garde); if (inconnue(f, j, r.L) || r.perime()) await r.ouvre(); await lisLesClasses(r, f, j); return Object.keys(r.lues().classes).length ? { ...garde, classes: r.lues().classes } : null;
}
/* un nom pris dans un livre qu'on ne voit plus (refermé, serveur muet) reste acquis : il garde sa place, sans son texte */
const srd = new Set(Object.keys(SRD).map(cle));
function comble(j, L) {
  const l = { dons: { ...L.dons }, sorts: { ...L.sorts }, sous: { ...L.sous }, classes: L.classes }, a = (o, n) => Object.keys(o).some((x) => cle(x) === cle(n)), livre = "a book that is closed for now"; l.fermes = new Set();
  const ferme = (o, nom, x) => { o[nom] = { livre, ...x }; l.fermes.add(cle(nom)); };
  for (const n of [...Object.values(j.niveaux), ...j.evenements.filter((e) => e.feat || e.spells)]) for (const [id, noms] of Object.entries(n.pris)) for (const nom of noms) {
    const q = id.split(":")[0];
    if (q === "sous") { if (!a(l.sous, nom) && !Object.values(N.classes).some((k) => k.sous.some(([x]) => cle(x) === cle(nom)))) ferme(l.sous, nom, { class_keys: [n.classe], features: [] }); }
    else if (["hausse", "lecon", "style"].includes(q)) { if (!a(l.dons, nom) && !a(N.dons, nom) && !/^(Druidic|Blessed) Warrior$/.test(nom)) ferme(l.dons, nom, { category: q === "style" ? "fighting-style" : q === "lecon" ? "origin" : "general", description: "Its text is in a book that is closed for now.", ...(q === "hausse" && n.pris.scores ? { ability_increase: { from: n.pris.scores } } : {}) }); }
    else if (["tours", "sorts", "ecole", "trouvailles", "arcane", "un"].includes(q) && !srd.has(cle(nom)) && !a(l.sorts, nom)) ferme(l.sorts, nom, { level: q === "tours" ? 0 : 1, class_keys: Object.keys(N.classes) });
  }
  for (const [n, s] of Object.entries(l.sorts)) { const c = avecSesClasses(n, s.class_keys); if (c.length !== (s.class_keys || []).length) l.sorts[n] = { ...s, class_keys: c }; }
  return l;
}

/* ── un niveau ── */
const choixBrut = (n) => { const jet = n.des[N.classes[n.classe]?.de]; return { classe: n.classe, pris: structuredClone(n.pris), points: { ...n.points }, pv: n.pv === "fixed" ? null : n.pv === "die" && jet ? jet : undefined, ...(n.hors ? { hors: true, note: n.note || "", ...(n.quoi ? { quoi: n.quoi } : {}) } : {}) }; };
/* Manage, `libre` : la sous-classe (sa terre, sa lune) qu'un niveau plus bas attend encore ne se redemande pas aux niveaux d'après
   (monte.js, `choix.dessous`) : elle se choisit une fois, à son niveau. */
const RATTRAPE = ["sous", "groupe"], dessousDe = (l) => l.flatMap((x) => (x.trous || []).filter((id) => RATTRAPE.includes(id)).map((id) => `${id}:${x.c.classe}`));
const choixSous = (n, l) => { const c = choixBrut(n), bas = n?.hors ? [] : dessousDe(l); return bas.length ? { ...c, dessous: bas } : c; };
/** Ce qu'un choix d'avant rend caduc s'efface : une étape qui n'existe plus, un nom qui n'y est plus offert. */
function propre(f, c, L) {
  if (!classeOk(f, c.classe, c.hors)) return c;
  for (let tour = 0; tour < 5; tour++) {
    const l = etapes(f, c, L), ids = new Map(l.flatMap((e) => [[e.id, e.genre === "liste" ? e.pris : null], ...(e.oubli ? [[e.oubli.id, e.oubli.pris.filter((n) => e.oubli.liste.some((o) => o.nom === n))]] : [])])); let neuf = false;
    for (const [id, noms] of Object.entries(c.pris)) { if (!ids.has(id)) { delete c.pris[id]; neuf = true; } else if (ids.get(id) && ids.get(id).length !== noms.length) { c.pris[id] = ids.get(id); neuf = true; } }
    const p = l.find((e) => e.id === "points"), rang = new Map((p?.groupes || []).flatMap(([, x]) => x).map((o) => [o.nom, o.genre === "language" ? 1 : 3 - o.r]));
    const bas = new Map((p?.groupes || []).flatMap(([, x]) => x).map((o) => [o.nom, o.genre === "language" ? 0 : Math.min(0, 1 - o.r)]));
    for (const [n, r] of Object.entries(c.points)) { const max = p ? rang.get(n) ?? 0 : 0, min = p ? bas.get(n) ?? 0 : 0; if (r > max) { if (max) c.points[n] = max; else delete c.points[n]; neuf = true; } else if (r < min) { if (min) c.points[n] = min; else delete c.points[n]; neuf = true; } }
    if (!neuf) break;
  }
  return c;
}
const classeOk = (f, nom, hors) => { if (!nom || !N.classes[nom]) return false; if (hors) return classes(f).some((c) => c.nom === nom); const { siennes, autres } = classesOuvertes(f); return siennes.some((c) => c.nom === nom && c.n < 20) || autres.some((c) => c.nom === nom && !c.non); };
/** Ce qui manque à un niveau pour être validé : les étapes sans réponse. */
const manque = (f, c, L) => (classeOk(f, c.classe, c.hors) ? etapes(f, c, L).filter((e) => !e.bon).map((e) => e.id) : ["classe"]);
/** Les sorts d'un livre ouvert que sa classe prépare chaque jour (druide, clerc) : toute la liste, jusqu'à son rang. */
const duJour = (f, L) => { const sp = f.spells, jour = jourDe(sp), rangs = f.mag?.slots.length || 0; return jour.length ? Object.entries(L.sorts).filter(([, s]) => s.level > 0 && s.level <= rangs && s.class_keys?.some((c) => jour.includes(c))).map(([n]) => n) : []; };
/** Eric, 27/12 : « certains événements exceptionnels peuvent augmenter les caracs […] objet mag, boon etc. » 30 est le plus haut qu'un score aille. */
const MAX_SCORE = 30;
const hausse = (f, e) => { const abil = f.abil.slice(), i = AB.indexOf(e.ab); abil[i] = e.by < 0 ? Math.max(1, abil[i] + e.by) : Math.max(abil[i], Math.min(MAX_SCORE, abil[i] + e.by)); return evolue(f, { abil }); };
/* Eric, 28/12, Modify my character : « Ajouter enlever des feats ». Un don pris hors des niveaux se rejoue comme celui d'un niveau
   (monte.js, choix.hors) ; s'il ne tient plus (un prérequis perdu, un livre refermé sans son choix), il attend sans rien casser. */
const donHors = (f, e) => ({ classe: classes(f)[0].nom, hors: true, note: e.note || "", pris: structuredClone(e.pris), points: { ...e.points } });
const prend = (f, e, L) => { const c = propre(f, donHors(f, e), L); return manque(f, c, L).length ? f : monte(f, c, L).fiche; };
/** Un don que la fiche de départ portait s'en va : sa ligne, son texte et son compteur. Ce qu'il avait ajouté aux scores y reste. */
const DONS = /^feats?$/i;
function retire(f0, e) {
  const f = structuredClone(f0), g = f.traits.find(([t, l]) => DONS.test(t) && l.some(([n]) => cle(n) === cle(e.drop))) || f.traits.find(([, l]) => l.some(([n]) => cle(n) === cle(e.drop))); if (!g) return f0;
  const t = g[1].find(([n]) => cle(n) === cle(e.drop)), res = t[2]?.res; g[1] = g[1].filter((x) => x !== t); f.traits = f.traits.filter(([, l]) => l.length);
  if (res && !f.traits.some(([, l]) => l.some((x) => x[2]?.res === res))) f.res = f.res.filter((r) => r.k !== res);
  return f;
}
/* Eric, 28/12 : « je ne vois pas de "manage spells" ». Un tour ou un sort changé hors des niveaux se rejoue de même (monte.js,
   choix.quoi === "sorts") ; si celui qui devait partir n'est plus là, ou si la classe n'y est plus, rien ne bouge. */
const sortsHors = (e) => ({ classe: e.spells, hors: true, quoi: "sorts", note: e.note || "", pris: structuredClone(e.pris || {}), points: {} });
const aChange = (c) => Boolean(c.pris["oubli:tours"]?.length || c.pris["oubli:sorts"]?.length);
const echange = (f, e, L) => { if (!classeOk(f, e.spells, true)) return f; const c = propre(f, sortsHors(e), L); return !aChange(c) || manque(f, c, L).length ? f : monte(f, c, L).fiche; };
/* Eric, 29/12 au soir : « les races accessibles ici ». L'espèce qu'un personnage recopié a prise dans Manage se pose sur sa fiche de
   départ, avant tout le reste (monte.js, `changeDEspece`) ; une fiche née au builder change la sienne dans sa création. Les éveils qu'une
   fiche recopiée ne sait pas se déduisent de son Score : on les note avant que l'espèce ne le change, pour qu'ils ne bougent pas avec lui. */
const autreEspece = (f, e, L) => (e?.g && e.nom ? monte(aUnDestin(f) && !Number.isInteger(f.eveils) ? { ...f, eveils: eveilsDe(f) } : f, { classe: classes(f)[0].nom, hors: true, quoi: "espece", espece: { ...e.g, nom: e.nom }, pris: {}, points: {} }, L).fiche : f);
const arrive = (f, l, L) => l.reduce((x, e) => (e.awak ? x : e.feat ? prend(x, e, L) : e.spells ? echange(x, e, L) : e.drop ? retire(x, e) : hausse(x, e)), f);
/** Les dons de la fiche, pour Evolution. */
export const donsDe = (f) => f.traits.filter(([t]) => DONS.test(t)).flatMap(([, l]) => l.map(([nom, sous]) => ({ nom, sous: sous || "" })));
/* Eric, 28/12, Modify my character : « Changer mon arcane, changer mon nombre d'awakenings (+1 à mon score) ». Le Score est fait du
   bonus de maîtrise, de 2, de l'Impact de la carte et du reste : changer de carte y échange un Impact contre l'autre, un éveil y pèse 1.
   Ce qui dépasse 2 et l'Impact sur la fiche de départ est compté comme ses éveils. */
const pese = (k) => ARCANES[k]?.impact || 0, aUnDestin = (f) => Boolean(f.score) && f.rules !== "srd";
/* ⭐ une fiche née dans le builder SAIT ses éveils (`eveils`, zéro à sa création) : ce que son Score a d'autre vient de son espèce,
   de ses dons, et n'en est pas. Une fiche recopiée ne le sait pas : on les déduit. */
export const eveilsDe = (f) => (!aUnDestin(f) ? 0 : Number.isInteger(f.eveils) ? f.eveils : Math.max(0, f.score - f.pb - 2 - pese(f.arc)));
const destine = (f, d) => { if (!aUnDestin(f) || !destinChange({ destin: d })) return f; const arc = d.arc === undefined ? f.arc : d.arc === "none" ? null : d.arc; return { ...f, arc, score: Math.max(1, f.score + pese(arc) - pese(f.arc) + (d.eveils || 0)), ...(Number.isInteger(f.eveils) ? { eveils: Math.max(0, f.eveils + (d.eveils || 0)) } : {}) }; };
/* Eric, 31/12 : « Idem pour les éveils. Cheats and tweaks puis validé et va dans évolution, mais aussi dans Destiny. » Un éveil ajouté
   ici est un événement du journal (`awak`), avec sa cause : il pèse tout de suite 1 dans le Score, comme ceux d'avant (`destin.eveils`). */
const eveilsAjoutes = (j) => j.evenements.filter((e) => e.awak).length;
const destinDe = (j) => { const n = eveilsAjoutes(j); return n ? { ...j.destin, eveils: (j.destin.eveils || 0) + n } : j.destin; };
const CARTES = Object.entries(ARCANES).map(([clef, A]) => ({ clef, n: A.n, nom: A.name, carac: A.ability, impact: A.impact, theme: A.theme, pouvoir: A.power.text }));
/** @returns {{fiche:object, prets:string[], hausses:{n:number, i:number, plus:number}[]}} la fiche au plus haut niveau validé qui tient encore
    debout, et ce que chaque niveau a ajouté aux caractéristiques. Un événement s'applique au niveau où il est arrivé.
    `suivi`, quand on le tend, reçoit chaque niveau rejoué : { n, avant: la fiche juste avant lui, c: ses choix } (la vue globale, `histoire`). */
export function rejoue(base, j, livres, suivi = null) {
  joue(base.rules); const L = comble(j, livres), prets = [], hausses = [], passes = [];
  const passe = (x, l) => l.reduce((y, e) => { const z = arrive(y, [e], L); if (e.feat) z.abil.forEach((s, i) => { if (s !== y.abil[i]) hausses.push({ n: e.at, i, plus: s - y.abil[i], don: e.feat }); }); return z; }, x);
  let f = passe(destine(autreEspece(base, j.espece, L), destinDe(j)), j.evenements.filter((e) => e.at <= base.lvl));
  while (f.lvl < Math.min(20, j.fait)) {
    const n = j.niveaux[f.lvl + 1]; if (!n || n.ouvert) break;
    /* Eric, 31/12 : « Très chiant de devoir remplir ABC lvl2, devoir faire ABC LVL 3 etc. Plus facile de gérer tous les skill puis tous
       les pv puis tous les sorts. » Dans Manage (`j.libre`, jamais écrit), un niveau où il reste à choisir ne retient plus ceux d'après :
       ils se rejouent sur ce qui est déjà choisi, et leurs choix se font dans l'ordre qu'on veut. Rien ne s'enregistre tant qu'il en manque. */
    const c = propre(f, choixSous(n, passes), L), trous = manque(f, c, L); if (trous.length && !(j.libre && !trous.includes("classe"))) break;
    passes.push({ n: f.lvl + 1, avant: f, c, ...(trous.length ? { trous } : {}) }); suivi?.push(passes[passes.length - 1]);
    const r = monte(f, c, L); prets.push(...r.prets); r.fiche.abil.forEach((s, i) => { if (s !== f.abil[i]) hausses.push({ n: r.fiche.lvl, i, plus: s - f.abil[i] }); });
    f = passe(r.fiche, j.evenements.filter((e) => e.at === r.fiche.lvl));
  }
  f = passe(f, j.evenements.filter((e) => e.at > f.lvl));
  if (f.lvl > base.lvl) for (const n of duJour(f, L)) if (L.sorts[n].description && !f.textes.sorts[n]?.de_) f.textes.sorts[n] = { ...sortDe(n, L), de_: L.sorts[n].class_keys };
  return { fiche: f, prets, hausses };
}
const nomsPris = (j) => [...Object.values(j.niveaux), ...j.evenements.filter((e) => e.feat || e.spells)].flatMap((n) => Object.values(n.pris).flat()), nomsDe = (f) => (f.spells ? [...f.spells.cantrips, ...f.spells.known, ...(f.spells.only || []), ...(f.spells.livre || [])] : []);
const marqueDe = (doc, livres) => { let h = 5381; for (const c of JSON.stringify([livres.map((b) => [b.id, b.version || null]), choixDuJournal(lisJournal(doc))])) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h; };
/** La fiche d'un document et de ses niveaux gagnés. `garde` : les lignes de livre déjà venues (S.livres) ; rien n'est redemandé tant que
    ni le journal ni les livres ouverts ne changent. */
export async function ficheMontee(doc, base, porte, garde) {
  const j = lisJournal(doc); if (j.fait <= base.lvl && !j.evenements.length && !destinChange(j) && !j.espece) return { fiche: base, prets: [], livres: garde };
  joue(base.rules); const marque = marqueDe(doc, porte.livres), r = rayon(porte, garde);
  if (garde?.marque !== marque || r.perime() || inconnue(base, j, r.L)) { await r.ouvre(); await lisLesClasses(r, base, j); await r.lis([...nomsPris(j), ...classes(base).map((c) => c.sous).filter(Boolean)]); const { fiche } = rejoue(base, j, r.L); await r.lis([...nomsDe(fiche), ...duJour(fiche, comble(j, r.L))]); } else await lisLesClasses(r, base, j);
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
  if (["points", "apprend", "skilled", "expert", "langues", "instrument"].includes(q)) return rules === "srd" ? "class" : "skills";
  return ["hausse", "scores"].includes(q) || (don && ["liste", "tours", "un"].includes(q) && don === pris.hausse?.[0]) ? "background" : "class";
}
/** Un don, ou les caractéristiques montées à sa place, en une ligne. */
const ditDon = ({ hausse, scores }) => { const d = hausse?.[0]; if (!d) return ""; const s = (scores || []).map((k) => NOMS[AB.indexOf(k)]).reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {}), l = Object.entries(s).map(([n, x]) => `${n} +${x}`).join(", "); return d === "Ability Score Improvement" ? l || d : l ? `${d}, ${l}` : d; };
/** Eric, 27/12 : « arcana, une fiche R rappelle les choix du perso et son évolution dans les arcanes. Le PB s'il augmente a une incidence,
    donc notifier le rappel et demander une validation est bien ». Le Score suit le bonus de maîtrise, et rien d'autre après la création. */
function arcanes(f, vers) {
  if (f.rules === "srd" || !f.score) return null; const A = ARCANES[f.arc] || null, fixe = f.score - f.pb;
  const a = (pb) => { const score = fixe + pb, p = potency(score); return { pb, score, puissance: p, des: DES.slice(0, nbDes(score)), vibs: (A?.vib || []).filter((v) => v.vp <= p).map((v) => v.name) }; };
  return { nom: A?.name || "", clef: A ? f.arc : null, carac: A?.ability || "", impact: A ? A.impact : null, autre: fixe - (A?.impact || 0), eveils: eveilsDe(f), pouvoir: A ? { titre: `Power of ${A.name}`, sous: A.power.kind, x: A.power.text } : null, theme: A?.theme || "",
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
  await r.ouvre(); await lisLesClasses(r, base, j, true); await r.lis([...nomsPris(j), ...classes(base).map((c) => c.sous).filter(Boolean)]);
  let f = null, L = null, hausses = [], suivi = [], avantDeRouvrir = null;
  /* Eric, 28/12, Modify my character : « Ajouter enlever des feats ». Un don hors des niveaux se choisit par les mêmes gestes qu'un
     niveau (pose, points, signe, confirme), sur un brouillon qui n'est écrit nulle part avant `confirme`. */
  let don = null;
  let venus = [];   // ce que les niveaux ont fait passer de « su » à « préparé » (le grimoire du magicien, la liste du clerc)
  const refais = () => { L = comble(j, r.L); suivi = []; ({ fiche: f, hausses, prets: venus } = rejoue(base, j, L, suivi)); };
  const choixDe = (n) => choixSous(n, suivi);
  const brouillon = () => don || (f.lvl < 20 ? j.niveaux[f.lvl + 1] || null : null), mets = (plus) => { if (don) { don = { ...don, ...plus }; return; } const n = f.lvl + 1; j.niveaux[n] = { ...(j.niveaux[n] || niveauVide()), ...plus }; };
  refais();
  /* une classe changée donne moins de points que l'ancienne (ceux du barde, liés ou non) : un niveau qui en a posé plus qu'il n'en a les
     rend tous, à poser de nouveau. Sans quoi il fallait deviner lesquels reprendre (« 5 too many »). */
  const rendsLesPoints = () => { for (const { n } of suivi.slice()) { const x = suivi.find((q) => q.n === n), e = x && etapes(x.avant, x.c, L).find((q) => q.id === "points"); if (e && e.reste < 0 && j.niveaux[n]) { j.niveaux[n].points = {}; refais(); } } };
  /* Eric, 27/12 : « Souviens-toi du done qui remplit le point vert ». Une étape n'est réglée qu'une fois signée ; en changer le choix la
     rouvre. Un niveau qui avait déjà été validé l'est tout entier, jusqu'à ce qu'on y touche. */
  const deja = (n) => !n.hors && f.lvl < j.fait && !n.vus.includes("open"), signee = (n, id) => deja(n) || n.vus.includes(id);
  const IDS = (n) => (n?.classe && classeOk(f, n.classe, n.hors) ? [...etapes(f, propre(f, choixDe(n), L), L).map((e) => e.id), "destin", "espece", "vu"] : []);
  const touche = (...ids) => { const n = brouillon(); mets({ vus: (deja(n) ? ["open", ...IDS(n)] : n.vus).filter((x) => !ids.includes(x)) }); };
  /** Le dernier niveau gagné dans cette classe, parmi ceux du journal : celui qu'on peut rendre. */
  const dernierDe = (classe) => { for (let n = f.lvl; n > base.lvl; n--) if (j.niveaux[n]?.classe === classe) return n; return null; };

  /* `alors` : la fiche d'avant un niveau déjà gagné, quand on raconte celui-là (histoire) ; sans elle, le niveau en cours */
  const sansTexte = ({ x, ...o }) => o;
  const dit = (e, c, n, alors = null, textes = false) => ({ id: e.id, ou: chapitre(e.id, c.pris, f.rules), titre: e.titre, mot: e.mot, genre: e.genre, n: e.n, bon: e.bon, attend: !e.bon || (!alors && !e.facultatif && !signee(n, e.id)), ...(e.facultatif ? { facultatif: true } : {}), pris: e.pris || [],
    ...(e.liste ? { options: textes ? e.liste : e.liste.map(sansTexte) } : {}), ...(e.oubli ? { oubli: { id: e.oubli.id, titre: e.oubli.titre, pris: e.oubli.pris, options: textes ? e.oubli.liste : e.oubli.liste.map(sansTexte) } } : {}),
    ...(e.genre === "scores" ? { abil: e.abil, max: e.max, noms: NOMS, clefs: AB } : {}), ...(e.genre === "points" ? { venus: e.venus || [], libre: e.libre, lie: e.lie, rendu: e.rendu, repris: e.repris, retrait: e.retrait, reste: e.reste, resteLie: e.resteLie, parmi: e.parmi, groupes: e.groupes } : {}),
    ...(e.genre === "pv" ? { ...pv(c, alors || f, n), pris: c.pv === undefined ? [] : [c.pv === null ? "fixed" : "die"] } : {}) });
  const pv = (c, fiche = f, n = brouillon()) => { const de = N.classes[c.classe].de, con = mod(fiche.abil[2] + (c.pris.scores || []).filter((x) => x === "CON").length); return { de, con, fixe: de / 2 + 1, jet: n?.des[de] ?? null }; };
  /** Ce qu'un niveau apporte. Sans classe commencée, un aperçu : `classe` est celle qu'on regarde. */
  function resume(classe) {
    const n = brouillon(), c = classe ? { classe, pris: {}, points: {}, pv: null } : propre(f, choixDe(n), L); if (!classeOk(f, c.classe, c.hors)) return null;
    const m = monte(f, c, L), choisis = new Set(Object.values(c.pris).flat()), x = change(vivant(f, p.boites), vivant(m.fiche, p.boites), c, m.prets), { c: k } = cible(f, c);
    return { ...x, traits: x.traits.map((t) => ({ ...t, choisi: choisis.has(t.nom) })), sorts: x.sorts.map((nom) => { const d = sortDe(nom, L); return { nom, choisi: choisis.has(nom), rang: d.l ?? 0, sous: [d.k, d.t].filter(Boolean).join(", "), x: d.x || "" }; }), lvl: m.fiche.lvl, cls: `${k.nom} ${k.n}`, sous: k.sous || "" };
  }
  /** Ce que ce niveau fera choisir, avant d'y toucher : { ou, dit }, « 2 spells », « Druid subclass ». */
  function apercu(classe) {
    const c = { classe, pris: {}, points: {}, pv: null }; if (!classeOk(f, classe)) return [];
    return etapes(f, c, L).map((e) => ({ ou: chapitre(e.id, c.pris, f.rules), titre: e.titre, dit: e.genre === "pv" ? `Hit Points (d${e.de})` : e.genre === "points" ? `${e.libre + e.lie} skill point${e.libre + e.lie > 1 ? "s" : ""}` : e.n > 1 && e.genre === "liste" ? `${e.titre} (${e.n})` : e.titre }));
  }
  function vue() {
    const n = brouillon(), vers = don ? f.lvl : f.lvl < 20 ? f.lvl + 1 : null, c = n?.classe ? propre(f, choixDe(n), L) : null, ok = c && classeOk(f, c.classe, c.hors), trous = c ? manque(f, c, L) : ["classe"], { siennes, autres } = classesOuvertes(f);
    const l = ok ? etapes(f, c, L).map((e) => dit(e, c, n)) : [], k = ok && cible(f, c).c, destin = arcanes(f, ok ? vers : null);
    if (destin?.vers) l.push({ id: "destin", ou: "destiny", titre: "Destiny Score", genre: "destin", bon: true, attend: !signee(n, "destin"), pris: [`${destin.ici.score} → ${destin.vers.score}`] });
    const donne = ok && !don ? espece(f, monte(f, { classe: c.classe, pris: {}, points: {}, pv: null }, L).fiche) : [];
    if (donne.length) l.push({ id: "espece", ou: "species", titre: f.esp, genre: "espece", bon: true, attend: !signee(n, "espece"), pris: donne.map((x) => x.nom), lignes: donne });
    /* Eric, 28/12 : « Etape 1 fiche de résumé dans le builder. Ce qui change, je valide que j'ai bien vu mais où je n'ai rien à faire. »
       `apporte` : ce que le niveau change avec les choix déjà faits, dès qu'il a une classe ; `vu` : il l'a lu ; `rouvert` : un niveau déjà gagné, qu'on reprend. */
    const apporte = ok ? { ...resume(), pv: c.pv !== undefined } : null;
    return { nom: doc.name, lvl: f.lvl, cls: f.cls, sub: f.sub, rules: f.rules || "fh", vers, cours: Boolean(n?.classe), classe: ok ? { nom: k.nom, n: k.n, sous: k.sous || "" } : null,
      apporte, vu: Boolean(n?.classe) && signee(n, "vu"), rouvert: Boolean(n?.ouvert), hors: Boolean(don), dons: lesDons(),
      /* Eric, 28/12, « manage spells » : `echange`, la classe dont on change un sort en ce moment ; `echangeables`, les classes qui ont un tour
         ou un sort à changer, et ce qu'elles permettent ; `echanges`, ceux déjà faits hors des niveaux (ils se défont) */
      echange: don?.quoi === "sorts" ? don.classe : null, echangeables: don || n?.classe ? [] : echangeables(),
      echanges: j.evenements.map((e, k) => ({ k, classe: e.spells, n: e.at, part: [...(e.pris?.["oubli:tours"] || []), ...(e.pris?.["oubli:sorts"] || [])], vient: [...(e.pris?.tours || []), ...(e.pris?.sorts || [])] })).filter((x) => x.classe), retires: j.evenements.map((e, k) => ({ k, nom: e.drop })).filter((x) => x.nom),
      classes: { siennes: siennes.map((c) => ({ ...c, plein: c.n >= 20, moins: dernierDe(c.nom) })), autres: autres.map((c) => ({ ...c, donne: N.classes[c.nom].multi || "", ...(N.classes[c.nom].livre ? { livre: N.classes[c.nom].livre } : {}) })) },
      etapes: l, attend: ok ? [...new Set(l.filter((e) => e.attend).map((e) => e.ou))] : n?.classe ? ["class"] : [], pret: Boolean(ok) && !trous.length && !(don?.quoi === "sorts" && !aChange(c)),
      resume: apporte && !trous.length ? apporte : null, troues: suivi.filter((x) => x.trous).map((x) => x.n), base: base.lvl, avant: Boolean(base.avant) && j.fait <= base.lvl, fait: j.fait,
      niveaux: Object.entries(j.niveaux).filter(([n, x]) => Number(n) <= j.fait && Number(n) <= f.lvl && x.classe).map(([n, x]) => ({ n: Number(n), classe: x.classe, sous: x.pris.sous?.[0] || "", don: ditDon(x.pris) })),
      caracs: NOMS.map((nom, i) => ({ nom, clef: AB[i], score: f.abil[i], mod: mod(f.abil[i]), porte: vivant(f, p.boites).abil[i], depart: base.abil[i], niveaux: hausses.filter((h) => h.i === i).map(({ n, plus, don }) => ({ n, plus, ...(don ? { don } : {}) })),
        evenements: j.evenements.map((e, k) => ({ k, plus: e.by, n: e.at, note: e.note || "", ...suite(e) })).filter((e) => j.evenements[e.k].ab === AB[i]) })), detail: detailDesCaracs({ doc: avecJournal(doc, j), depart: base, fiche: f, hausses, boites: p.boites }), espece: f.esp,
      destin: destin && { ...destin, cartes: CARTES, ajoutes: j.evenements.map((e, k) => ({ k, n: e.at, note: e.note || "", ...suite(e) })).filter((x) => j.evenements[x.k].awak), autres: j.destin.eveils || 0, depart: { clef: ARCANES[base.arc] ? base.arc : null, nom: ARCANES[base.arc]?.name || "", eveils: eveilsDe(base) } }, prochains: siennes.map((c) => ({ classe: c.nom, n: prochainDon(ok && k.nom === c.nom ? k : c) })).filter((x) => x.n), suite: Object.keys(j.niveaux).some((n) => Number(n) > f.lvl + 1 && Number(n) <= j.fait) };
  }
  /** Eric, 28/12 au soir : « Je préfère avoir une liste de tous les choix faits depuis la création. En cliquant on arrive dans des sous
      pages, qui proposent tous les choix sous forme de liste. » Chaque niveau du journal, dans l'ordre, avec ses étapes telles qu'elles se
      posaient alors (la fiche d'avant ce niveau, pas celle d'aujourd'hui), les options avec leur texte.
      `etat` : "tenu", il a été rejoué ; "ouvert", celui qu'on est en train de choisir ou de changer (`neuf` : il n'avait jamais été
      validé) ; "attend", écrit au-delà de celui-là : ses choix sont là, sans leurs listes, jusqu'à ce que celui d'avant tienne. */
  function histoire() {
    const raconte = (n, avant, c, etat, plus = {}) => { const { c: k } = cible(avant, c); return { n, etat, classe: k.nom, k: k.n, sous: k.sous || "", etapes: etapes(avant, c, L).map((e) => dit(e, c, j.niveaux[n], etat === "tenu" ? avant : null, true)), ...plus }; };
    const l = suivi.map(({ n, avant, c }) => raconte(n, avant, c, "tenu")), b = don ? null : brouillon(), ici = f.lvl + 1;
    if (b?.classe) { const c = propre(f, choixDe(b), L), neuf = ici > j.fait; l.push(classeOk(f, c.classe, c.hors) ? raconte(ici, f, c, "ouvert", { neuf }) : { n: ici, etat: "ouvert", neuf, classe: b.classe, k: 0, sous: "", etapes: [], ferme: true }); }
    for (const [q, x] of Object.entries(j.niveaux)) if (Number(q) > ici && x.classe) l.push({ n: Number(q), etat: "attend", classe: x.classe, pris: structuredClone(x.pris), points: { ...x.points }, pv: x.pv || null });
    return l;
  }
  /** Ce qu'on a commencé hors des niveaux, un don ou un échange de sort, avec ses étapes ; rien quand il n'y en a pas. */
  function horsNiveau() {
    if (!don) return null; const c = propre(f, choixDe(don), L);
    return { quoi: don.quoi === "sorts" ? "sorts" : "don", classe: don.classe, note: don.note || "", etapes: etapes(f, c, L).map((e) => dit(e, c, don, null, true)), pret: !manque(f, c, L).length && !(don.quoi === "sorts" && !aChange(c)) };
  }
  /** La fiche avec le niveau en cours tel qu'il est choisi pour l'instant, même incomplet. */
  const enCours = () => { const n = don ? null : brouillon(); if (!n?.classe) return f; const c = propre(f, choixDe(n), L); return classeOk(f, c.classe, c.hors) ? monte(f, c, L).fiche : f; };
  /** Eric, 29/12 : « Spell plus intéressant d'avoir les sorts connus classés par lvl. […] Des slots, cocher décocher des sorts, dans la
      liste des connus. Et avec un + je vais chercher un spell pour remplir le slot. » ; « spell known, spells prepared, spell list pour
      le sorcier barde etc… » Par classe qui lance (magieDe) : ses tours et ses sorts, chacun avec d'où il vient (`n` et `id` : le niveau
      du journal et son étape ; `k` : l'échange qui l'a amené, et `pour` celui qu'il a remplacé ; `base` : la fiche de départ ; `don` :
      un don), `fixe` (pourquoi il ne se choisit pas) et `change` (il peut partir pour un autre, hors des niveaux) ; `libres` : les
      places que le niveau en cours laisse à remplir, par étape ; `offre` : ce que ses listes proposent, avec de quoi chercher.
      `autres` : ce qui ne vient d'aucune classe (espèce, dons, objets). `jour` : combien se préparent chaque jour, dans quoi, et
      `venus` : ceux que les niveaux ont rendus préparés d'office (la fiche les prépare quand le niveau monte). */
  function magie() {
    const b = don ? null : brouillon(), c = b?.classe && classeOk(f, b.classe) ? propre(f, choixDe(b), L) : null, enc = c ? monte(f, c, L) : null, fc = enc?.fiche || f, sp = fc.spells; if (!sp) return null;
    const libre = !don && !b?.classe, M = magieDe(fc, L);
    const pas = [...suivi.map(({ n, c: x }) => [n, x.pris, { n, classe: x.classe }]), ...j.evenements.map((e, k) => [e.at + 0.5, e.pris || {}, e.spells ? { k, classe: e.spells, part: [...(e.pris?.["oubli:tours"] || []), ...(e.pris?.["oubli:sorts"] || [])] } : e.feat ? { k, don: e.feat } : null]).filter((x) => x[2]),
      ...(c ? [[f.lvl + 1, c.pris, { n: f.lvl + 1, classe: c.classe }]] : [])].sort((x, y) => x[0] - y[0]), dou = new Map();
    for (const [, pris, o] of pas) for (const [id, noms] of Object.entries(pris)) if (!id.startsWith("oubli:")) noms.forEach((x, i) => { const { part, ...reste } = o; dou.set(cle(x), id.includes(":") ? { don: id.slice(id.indexOf(":") + 1) } : { ...reste, id, ...(part ? { pour: part.length === noms.length ? part[i] : part.join(", "), seul: part.length === 1 && noms.length === 1 } : {}) }); });
    const de = (x) => SRD[x]?.de_ || L.sorts[x]?.class_keys || fc.textes?.sorts?.[x]?.de_ || [], pareil = (l, x) => l.some((y) => cle(y) === cle(x));
    const aQui = (x, tour) => { const o = dou.get(cle(x)); if (o?.don) return ""; if (o?.classe && M.some((m) => m.classe === o.classe)) return o.classe; return M.find((m) => pareil(m.toujours, x) || de(x).some((q) => (tour ? [m.liste] : m.listes).includes(q)))?.classe || ""; };
    const partent = (classe) => { if (!libre) return { tours: [], sorts: [] }; const e = etapes(f, sortsHors({ spells: classe }), L), l = (id) => e.find((x) => x.id === id)?.oubli.liste.map((o) => o.nom) || []; return { tours: l("tours"), sorts: l("sorts") }; };
    const un = (m, x, tour, ou) => { const o = dou.get(cle(x)) || { base: true }, e = sortDe(x, L), don_ = sp.free?.[x], p = m && partent(m.classe)[tour ? "tours" : "sorts"];
      const fixe = o.don ? `From ${o.don}` : m && pareil(m.toujours, x) ? "Always prepared" : don_ === "staff" ? "From an item" : don_ ? "Granted, not chosen" : ou === "only" ? "Cast without a slot" : "";
      return { nom: x, rang: tour ? 0 : e.l ?? 1, ...o, ...(fixe ? { fixe } : {}), ...(p && pareil(p, x) && !fixe ? { change: true } : {}), ...(ou === "livre" ? { livre: true } : {}) }; };
    const tous = [...sp.cantrips.map((x) => [x, true, "cantrips"]), ...(sp.livre || []).map((x) => [x, false, "livre"]), ...sp.known.map((x) => [x, false, "known"]), ...(sp.only || []).map((x) => [x, false, "only"])], vus = new Set();
    const rangs = (l) => l.sort((x, y) => x.rang - y.rang || x.nom.localeCompare(y.nom));
    const champ = (o) => { const e = SRD[o.nom], q = L.sorts[o.nom], d = e?.d || q?.duration || "", r = e?.r || q?.range || ""; return { nom: o.nom, rang: o.rang, src: o.livre || (e?.fh ? FATE[0] : "SRD"), ecole: e?.k || (q?.school_key ? q.school_key[0].toUpperCase() + q.school_key.slice(1) : ""), temps: e?.t || q?.casting_time || "", portee: r, comp: (e?.c || q?.components || "").replace(/\s*\(.*$/, ""), conc: /^Conc/.test(d), duree: d, rit: Boolean(e?.rit || q?.ritual), aire: r.includes(" / "), x: o.x || "" }; };
    const etapesDuNiveau = c ? etapes(f, c, L) : [];
    const lesClasses = M.map((m) => {
      const miens = tous.filter(([x, tour]) => aQui(x, tour) === m.classe && !vus.has(cle(x))); for (const [x] of miens) vus.add(cle(x));
      const place = (e, n) => ({ id: e.id, n, titre: e.titre, combien: e.n, pris: e.pris, libres: Math.max(0, e.n - e.pris.length), offre: e.liste.filter((o) => !o.non).map((o) => o.nom) });
      /* les niveaux déjà tenus où des tours ou des sorts restent à prendre (`libre`) : leurs places, du plus bas au plus haut */
      const troues = suivi.filter((x) => x.trous && x.c.classe === m.classe).flatMap((x) => etapes(x.avant, x.c, L).filter((e) => (e.id === "tours" || e.id === "sorts") && e.pris.length < e.n).map((e) => place(e, x.n)));
      const ouvert = [...troues, ...(c?.classe === m.classe ? etapesDuNiveau.filter((e) => e.id === "tours" || e.id === "sorts").map((e) => place(e, f.lvl + 1)) : [])];
      return { ...m, genre: (m.genre === "livre" && !sp.livre) || (m.genre === "jour" && !jourDe(sp).includes(m.classe)) ? "connus" : m.genre, /* née au builder, au niveau 1 : ce qu'elle a préparé là est ce qu'elle sait, jusqu'au premier niveau gagné */ tours: rangs(miens.filter(([, tour]) => tour).map(([x, , ou]) => un(m, x, true, ou))), sorts: rangs(miens.filter(([, tour]) => !tour).map(([x, , ou]) => un(m, x, false, ou))), libres: ouvert,
        offre: [...lesSorts([m.liste], L, { min: 0, max: 0 }), ...lesSorts(m.listes, L, { max: m.rang })].map(champ) };
    });
    const jours = jourDe(sp), max = fc.mag?.slots.length || 0, su = (x) => Boolean(SRD[x] || L.sorts[x]?.description || fc.textes?.sorts?.[x]);
    const bassin = sp.day ? [...(sp.livre || []).map((x) => ({ ...champ({ nom: x, rang: sortDe(x, L).l ?? 1 }), classe: "Wizard" })), ...lesSorts(jours, L, { max }).filter((o) => su(o.nom) && !pareil(sp.livre || [], o.nom)).map((o) => ({ ...champ(o), classe: jours.find((q) => de(o.nom).includes(q)) || jours[0] }))].filter((o) => !pareil(sp.known, o.nom)) : [];
    return { classes: lesClasses, autres: rangs(tous.filter(([x]) => !vus.has(cle(x))).map(([x, tour, ou]) => un(null, x, tour, ou))), jour: sp.day ? { max: sp.day, classes: [...jours, ...(sp.livre ? ["Wizard"] : [])], bassin, venus: [...new Set([...venus, ...(enc?.prets || [])])] } : null, libre, lvl: fc.lvl };
  }
  /** Les dons de la fiche et d'où chacun vient : `k` un don pris hors des niveaux (il se reprend), `n` le niveau qui l'a donné (il se
      rouvre), `base` un don venu avec la fiche de départ (il se retire). */
  function lesDons() {
    const deBase = new Set(donsDe(base).map((d) => cle(d.nom))), duNiveau = (nom) => Object.entries(j.niveaux).find(([q, x]) => Number(q) <= f.lvl && [x.pris.hausse?.[0], x.pris.lecon?.[0], x.pris.style?.[0]].some((y) => y && cle(y) === cle(nom)))?.[0];
    return donsDe(f).map((d) => { const k = j.evenements.findIndex((e) => e.feat && cle(e.feat) === cle(d.nom)), n = k < 0 && duNiveau(d.nom); return { ...d, ...(k >= 0 ? { k, cause: j.evenements[k].note || "", ...suite(j.evenements[k]) } : n ? { n: Number(n) } : deBase.has(cle(d.nom)) ? { base: true } : {}) }; });
  }
  const suite = (e) => ({ ...(e.dm ? { dm: e.dm } : {}), ...(e.on ? { on: e.on } : {}) }), ceJour = () => new Date().toISOString().slice(0, 10);
  const occupe = () => (brouillon()?.classe ? "Finish or drop what you started first." : "");
  const echangeables = () => classes(f).map((k) => ({ classe: k.nom, quoi: etapes(f, sortsHors({ spells: k.nom }), L).map((e) => e.oubli.titre) })).filter((x) => x.quoi.length);
  const GESTES = {
    /** Eric, 28/12 : « Ajouter enlever des feats ». Commencer un don hors des niveaux ; `defait` le lâche, `confirme` l'écrit. */
    don({ note } = {}) { if (occupe()) return occupe(); don = { ...niveauVide(), classe: classes(f)[0].nom, hors: true, note: String(note || "").trim().slice(0, 200) }; },
    /** Eric, 28/12, « manage spells » : commencer l'échange d'un tour ou d'un sort de cette classe, hors des niveaux ; `defait` le lâche,
        `confirme` l'écrit. */
    sorts({ classe } = {}) { if (occupe()) return occupe(); if (!echangeables().some((x) => x.classe === classe)) return "This class has no cantrip or spell to change."; don = { ...niveauVide(), classe, hors: true, quoi: "sorts", note: "" }; },
    /** Eric, 29/12 : « cocher décocher des sorts, dans la liste des connus. Et avec un + je vais chercher un spell pour remplir le
        slot. » Un tour ou un sort pour un autre, hors des niveaux, d'un seul geste : l'échange s'écrit en entier ou pas du tout.
        `genre` : "tours" ou "sorts". */
    async troque({ classe, genre, part, vient }) {
      const m = GESTES.sorts({ classe }); if (m) return m;
      await GESTES.pose({ id: `oubli:${genre}`, noms: [part] }); await GESTES.pose({ id: genre, noms: [vient] });
      const c = propre(f, choixDe(don), L), tient = (c.pris[`oubli:${genre}`] || []).includes(part) && (c.pris[genre] || []).includes(vient) && !manque(f, c, L).length;
      if (!tient) { don = null; return `${vient} cannot take the place of ${part} here.`; }
      return GESTES.confirme();
    },
    /** retirer un don venu avec la fiche de départ ; celui d'un niveau se change en rouvrant ce niveau */
    lache({ nom }) {
      if (occupe()) return occupe(); const d = lesDons().find((x) => cle(x.nom) === cle(nom)); if (!d) return "This feat is not on the sheet.";
      if (!d.base) return d.n ? `This feat came with level ${d.n}: open that level to change it.` : "This feat was added here: take it back instead.";
      j.evenements.push({ drop: d.nom, at: f.lvl, note: "" }); refais();
    },
    /** changer de classe repart de zéro ; un dé de vie lancé, lui, reste lancé */
    classe: async ({ classe }) => { if (don) return don.quoi === "sorts" ? "A spell change has no class to choose." : "A feat has no class to choose."; const n = brouillon(); if (n?.classe === classe) return; await r.lis([classe].filter((c) => r.L.classes[c])); j.niveaux[f.lvl + 1] = { ...niveauVide(n?.des), classe, ouvert: Boolean(n?.ouvert) }; const de = N.classes[classe]?.de; if (n?.des[de]) mets({ pv: "die" }); },
    async pose({ id, noms }) { touche(id, id.replace(/^oubli:/, ""), ...(id === "hausse" ? ["scores", ...(don ? ["vu"] : [])] : [])); const n = brouillon(); mets({ pris: { ...n.pris, [id]: noms } }); if (id === "hausse") { const { scores, ...reste } = brouillon().pris; mets({ pris: reste }); } await r.lis(noms); refais(); const x = brouillon(); if (x?.classe) mets({ pris: propre(f, choixDe(x), L).pris }); },
    points({ nom, rangs }) { touche("points"); const { [nom]: _, ...reste } = brouillon().points; mets({ points: rangs ? { ...reste, [nom]: rangs } : reste }); },
    signe({ id }) { touche(); const n = brouillon(); mets({ vus: [...new Set([...n.vus, id])] }); },
    /** `valeur` : Eric, 29/12, « Je veux les dés 3D quand jets à faire ou choisir la valeur ». Le dé lancé à la table se dit ici ; il
        compte comme le dé de ce niveau, et se redit tant qu'on veut. */
    pv({ pv, valeur, rends, encore, trace }) {
      touche("pv"); const n = brouillon(), de = N.classes[n.classe].de, tenu = n.des[de];
      /* Eric, 31/12 : « Autorise le retirage de dés. Mais enregistre qu'il y a eu un cheat ». Un dé lancé ici qu'on relance, qu'on
         remplace par une valeur ou par la valeur fixe laisse sa trace (`trace` : Manage sait que ce dé a été lancé ici, et non dit). */
      const note = (now, by) => { if (tenu && (encore || trace) && (by === "roll" || now !== tenu)) (j.retouches ||= []).push({ k: "hp", n: f.lvl + 1, d: de, was: tenu, now, by, on: new Date().toISOString() }); };
      if (valeur !== undefined) { if (!Number.isInteger(valeur) || valeur < 1 || valeur > de) return `Between 1 and ${de}.`; note(valeur, "hand"); return void mets({ pv: "die", des: { ...n.des, [de]: valeur } }); }
      if (pv === "fixed" && rends) { const { [de]: _, ...des } = n.des; return void mets({ pv, des }); }   // une valeur dite à l'instant se reprend
      /* Eric, 31/12 : « Serait bien de pouvoir retirer les dés si besoin ». Le dé se relance (`encore`), et la valeur fixe se reprend
         après un jet ; chaque jet va au journal de la partie. */
      if (pv === "fixed") { if (n.pv === "die") note("fixed", "fixed"); return void mets({ pv }); } if (n.des[de] && !encore) return void mets({ pv: "die" });
      const jet = rnd(de); note(jet, "roll"); mets({ pv: "die", des: { ...n.des, [de]: jet } }); p.jet?.({ label: `Hit Points, level ${f.lvl + 1}`, formula: `d${de}`, total: jet });
    },
    /** `trous` (Manage, `libre`) : le niveau tient même s'il y reste à choisir ; ceux d'après s'ouvrent, et rien ne s'enregistre d'ici là. */
    async confirme({ trous = false } = {}) {
      const n = brouillon(), c = propre(f, choixDe(n), L), manquent = manque(f, c, L);
      if (manquent.length && !(trous && j.libre && !don && !manquent.includes("classe"))) return manquent.includes("classe") ? "This class is closed to this character." : "Something is still to choose.";
      if (don?.quoi === "sorts" && !aChange(c)) return "Nothing leaves yet: drag one you know to Leaves.";
      if (don) { await r.lis([...nomsDe(monte(f, c, L).fiche)]); j.evenements.push(don.quoi === "sorts" ? { spells: c.classe, at: f.lvl, note: don.note, pris: c.pris } : { feat: c.pris.hausse[0], at: f.lvl, note: don.note, on: ceJour(), pris: c.pris, points: c.points }); don = null; return void refais(); }
      await r.lis([...nomsDe(monte(f, c, L).fiche)]); mets({ pris: c.pris, points: c.points, ouvert: false, vus: [] }); j.fait = Math.max(j.fait, f.lvl + 1); avantDeRouvrir = null; refais();
    },
    /** rouvrir un niveau gagné pour en changer les choix ; ceux d'après restent écrits, et reviennent quand il est validé */
    rouvre({ n }) { if (don) return occupe(); if (j.niveaux[n]) { avantDeRouvrir ||= structuredClone({ niveaux: j.niveaux, fait: j.fait }); j.niveaux[n].ouvert = true; refais(); } },
    /** Eric, 28/12 : quitter sans valider perd les choix. Un niveau rouvert se referme tel qu'il était avant qu'on y touche ; si cette page
        ne l'a pas vu s'ouvrir (elle a été rechargée depuis), il se referme sur ses choix du moment quand il n'y manque rien. */
    referme() {
      const n = brouillon(); if (!n?.ouvert) return;
      if (avantDeRouvrir) { j.niveaux = avantDeRouvrir.niveaux; j.fait = avantDeRouvrir.fait; avantDeRouvrir = null; return void refais(); }
      const c = propre(f, choixDe(n), L); if (manque(f, c, L).length) return "This level was open before, and something is still to choose in it.";
      mets({ pris: c.pris, points: c.points, ouvert: false, vus: [] }); refais();
    },
    /** une caractéristique montée hors des niveaux, et ce qui l'a donnée */
    evenement({ ab, plus, note }) {
      const i = AB.indexOf(ab), mot = String(note || "").trim().slice(0, 200); if (i < 0) return "Which score?"; if (!mot) return "Say what changed it: a magic item, a boon, a curse."; if (!Math.round(plus)) return "By how much?"; if (f.abil[i] + plus > MAX_SCORE) return `${NOMS[i]} cannot go above ${MAX_SCORE}.`; if (f.abil[i] + plus < 1) return `${NOMS[i]} cannot go below 1.`;
      j.evenements.push({ ab, by: Math.round(plus), at: f.lvl, note: mot, on: ceJour() }); refais();
    },
    efface({ k }) { j.evenements.splice(k, 1); refais(); },
    /** Eric, 28/12 : « Changer mon arcane ». La carte de départ, reprise, n'écrit rien. */
    arcane({ arc }) {
      if (!aUnDestin(base)) return "This character has no Destiny."; if (arc !== "none" && !ARCANES[arc]) return "Which card?";
      if ((arc === "none" ? null : arc) === (ARCANES[base.arc] ? base.arc : null)) delete j.destin.arc; else j.destin.arc = arc; refais();
    },
    /** « changer mon nombre d'awakenings (+1 à mon score) » : n, le nombre voulu */
    eveils({ n }) {
      if (!aUnDestin(base)) return "This character has no Destiny."; if (!Number.isInteger(n) || n < 0 || n > 20) return "Between 0 and 20 Arcane Awakenings.";
      const plus = n - eveilsDe(base) - eveilsAjoutes(j); if (plus) j.destin.eveils = plus; else delete j.destin.eveils; refais();
    },
    /** Eric, 31/12 : un éveil de plus, et ce qui l'a donné. Il compte tout de suite ; il se relit dans Tweaks & Cheats tant que le DM
        ne l'a pas validé. */
    eveil({ note }) {
      if (!aUnDestin(base)) return "This character has no Destiny."; if (eveilsDe(f) >= 20) return "Between 0 and 20 Arcane Awakenings.";
      j.evenements.push({ awak: 1, at: f.lvl, note: String(note || "").trim().slice(0, 200), on: ceJour() }); refais();
    },
    /** Eric, 31/12 : « S'ils sont justifiés et validés par le DM, ils iront dans inheritance & evolutions ». Le DM valide (ou reprend sa
        validation) un don ajouté, un score changé, un éveil ajouté : rien ne change sur la fiche, seule la ligne change de section. */
    valide({ k, oui }) {
      const e = j.evenements[k]; if (!e || !(e.ab || e.feat || e.awak)) return "Nothing to validate here.";
      if (oui) e.dm = ceJour(); else delete e.dm; refais();
    },
    /** Eric, 29/12 : « On devrait pouvoir rajouter 3 lvl de guerrier d'un coup et résoudre à la fin. » Un niveau de plus au-dessus de
        celui qu'on choisit : il attend, avec sa classe, que ceux d'avant tiennent. `depile` retire le plus haut de ceux qui attendent. */
    async empile({ classe }) {
      if (don) return occupe(); if (!brouillon()?.classe) return "Start a level first."; if (!N.classes[classe]) return "Which class?";
      await r.lis([classe].filter((c) => r.L.classes[c])); let n = f.lvl + 2; while (j.niveaux[n]?.classe) n++; if (n > 20) return "Level 20 is the last one.";
      j.niveaux[n] = { ...niveauVide(j.niveaux[n]?.des), classe };
    },
    depile() {
      const n = Math.max(0, ...Object.keys(j.niveaux).map(Number).filter((q) => q > f.lvl + 1 && j.niveaux[q].classe)); if (!n) return "No level waits.";
      if (Object.keys(j.niveaux[n].des).length) j.niveaux[n] = niveauVide(j.niveaux[n].des); else delete j.niveaux[n];
    },
    /** défaire : ce niveau et ceux d'après disparaissent, sauf les dés déjà lancés */
    defait({ n }) { if (don) { don = null; return; } for (const k of Object.keys(j.niveaux)) if (Number(k) >= n) { if (Object.keys(j.niveaux[k].des).length) j.niveaux[k] = niveauVide(j.niveaux[k].des); else delete j.niveaux[k]; } j.fait = Math.min(j.fait, n - 1); if (j.fait <= base.lvl) j.fait = 0; refais(); },
    /** Eric, 1/1/2027 : « pouvoir remettre en question les premiers niveaux de la classe choisie. Si j'ai pris Fighter, je peux annuler
        et mettre Rogue. » La première classe change dans la création (`change`) ; une classe prise plus tard, ici : tous ses niveaux
        passent à l'autre, et ce qui ne s'y choisit plus retombe au rejeu (`propre`), comme quand la première change. */
    async remplace({ classe, par }) {
      if (!N.classes[par]) return "Which class?"; if (classes(base).some((c) => c.nom === classe)) return "These levels came with the sheet.";
      const siens = Object.values(j.niveaux).filter((n) => n?.classe === classe); if (!siens.length) return "No level was gained in this class.";
      await r.lis([par].filter((c) => r.L.classes[c])); for (const n of siens) n.classe = par; refais(); rendsLesPoints();
    },
    /** Eric, 27/12 : « Monter et descendre de niveau doit pouvoir être commandé dans class. » Descendre d'un niveau dans UNE classe :
        son dernier s'en va, ceux d'après glissent d'un cran avec leurs choix ; le dé qu'il avait lancé attend le prochain niveau. */
    retire({ classe }) {
      if (brouillon()?.classe) return "Finish or drop the level you started first."; const n = dernierDe(classe); if (!n) return "This level came with the sheet.";
      const des = j.niveaux[n].des, haut = f.lvl; for (let k = n; k < haut; k++) j.niveaux[k] = j.niveaux[k + 1];
      if (Object.keys(des).length) j.niveaux[haut] = niveauVide(des); else delete j.niveaux[haut];
      j.fait = j.fait - 1 <= base.lvl ? 0 : j.fait - 1; refais();
    },
  };
  return { vue, resume, apercu, histoire, horsNiveau,
    /** Manage : les niveaux se choisissent dans l'ordre qu'on veut (voir `rejoue`). Jamais écrit dans le document. */
    libre(oui = true) { j.libre = Boolean(oui); refais(); },
    /** La fiche telle que le journal la rejoue en ce moment : à lire, jamais à changer. */
    fiche: () => f, magie,
    /** La même, avec le niveau en cours tel qu'il est choisi pour l'instant, même incomplet : ce que la fiche deviendra. */
    ficheEnCours: enCours,
    /** @returns {Promise<string|undefined>} un mot quand le geste est refusé */
    geste: async (g) => { if (["pose", "points", "signe", "pv", "confirme"].includes(g.quoi) && !brouillon()?.classe) return "Choose a class first."; return GESTES[g.quoi]?.(g); },
    /** Le texte d'une option, dans nos mots ou ceux du SRD. */
    async texte({ id, nom }) {
      await r.lis([nom], "voir"); const e = brouillon()?.classe && etapes(f, propre(f, choixDe(brouillon()), L), L).flatMap((e) => (e.oubli ? [e, { id: e.oubli.id, liste: e.oubli.liste }] : [e])).find((e) => e.id === id), o = e?.liste?.find((o) => o.nom === nom), b = r.L.sorts[nom] || r.L.dons[nom] || r.L.sous[nom];
      return { titre: nom, sous: o?.sous || "", x: b?.description || (b?.features?.length ? b.features.filter((x) => x.level === 3).map((x) => `${x.name}. ${x.text}`).join("\n\n") : b?.lue ? `Its features are not on the shelf yet: read them in ${b.livre}, page ${b.page}.` : "") || o?.x || SRD[nom]?.x || N.dons[nom]?.x || "" };   // un don déjà sur la fiche se lit aussi (la page d'un don, dans Manage)
    },
    /** La ligne entière d'une option venue d'un livre ouvert, telle que le livre la donne (pour sa carte), ou rien. */
    async ligne({ nom }) { await r.lis([nom], "voir"); return r.L.sorts[nom] || r.L.dons[nom] || r.L.sous[nom] || r.L.classes[nom] || null; },
    /** Eric, 31/12 : « On attend trop avant de voir une carte, ou le temps de validation d'un choix. » Ce qui vient d'un livre se lit au
        serveur, ligne par ligne : Manage demande d'avance celles qui sont à l'écran (`noms`), et celles que le personnage porte déjà
        (sans `noms`), pour qu'une carte s'ouvre et qu'un choix se valide sans attendre. Lues « pour voir » : rien n'est gardé de plus. */
    lis: (noms) => r.lis(noms || [...nomsDe(f)], "voir").then(() => {}, () => {}),
    /** La création a changé sous les niveaux : on les rejoue. */
    change(d, b) {
      /* Eric, 31/12 : « Pouvoir changer la classe du lvl 1 serait bien aussi. » Les niveaux gagnés dans l'ancienne première classe la
         suivent dans la nouvelle ; ce qui ne s'y choisit plus retombe au rejeu (`propre`), et ce qui s'y choisit se demande. */
      const avant = classes(base)[0]?.nom, apres = classes(b)[0]?.nom;
      if (avant && apres && avant !== apres) for (const n of Object.values(j.niveaux)) if (n?.classe === avant) n.classe = apres;
      doc = d; base = b; refais(); if (avant && apres && avant !== apres) rendsLesPoints();
    },
    /** L'espèce d'un personnage recopié : { nom, id, choix, g } (espece.js), ou rien pour revenir à celle de la copie. */
    espece(e) { j.espece = e || null; refais(); }, especePrise: () => j.espece, depart: () => base,
    /** Une trace de plus dans « Tweaks & cheats » (les scores de la création refaits, la première classe changée) ; rien ne se rejoue. */
    retouche(t) { (j.retouches ||= []).push({ ...t, on: new Date().toISOString() }); }, retouches: () => (j.retouches || []).slice(),
    /** Eric, 31/12 : « Undo » au pied de la section développée ne reprend que ce qui vient d'y être changé. `photo` : l'état d'avant ;
        `reviens` y retourne. Un dé de vie lancé depuis reste lancé, avec sa trace (il est déjà écrit). */
    photo: () => ({ etat: structuredClone({ j, don, avantDeRouvrir }), doc, base }),
    reviens(ph) {
      const des = Object.entries(j.niveaux).map(([n, x]) => [n, { ...(x?.des || {}) }]).filter(([, d]) => Object.keys(d).length), jets = (j.retouches || []).filter((t) => t.k === "hp");
      const e = structuredClone(ph.etat); for (const k of Object.keys(j)) delete j[k]; Object.assign(j, e.j); don = e.don; avantDeRouvrir = e.avantDeRouvrir; doc = ph.doc; base = ph.base;
      for (const [n, d] of des) { j.niveaux[n] ||= niveauVide(); j.niveaux[n].des = { ...j.niveaux[n].des, ...d }; }
      for (const t of jets) if (!(j.retouches ||= []).some((x) => x.k === "hp" && x.on === t.on)) j.retouches.push(t);
      refais();
    },
    choix: () => choixDuJournal(j), doc: () => avecJournal(doc, j), livres: () => r.lues() };
}
