/* ══ LES NIVEAUX GAGNÉS, EN CHOIX ═══════════════════════════════════════════════
   Eric, 27/12, 15:28 : « Le builder = création et level up. » 15:36 : « refaire son perso de A à Z ».
   Un niveau n'est pas un résultat, c'est une suite de CHOIX, rangés dans le document avec ceux de la création. La fiche se
   refait en les rejouant (rejoue.js) : changer un choix d'avant, même au niveau 1, refait tous les niveaux d'après, et en
   défaire un ne laisse rien derrière lui. Ici, l'écriture seule ; aucune règle, aucun écran.

   Dans build.choices, des lignes plates { path, value }, à côté de celles du builder, qui ne les lit pas :
     levels.done              le plus haut niveau validé
     levels[7].class          la classe qui monte
     levels[7].pick[0]        « étape|nom » : ce qui a été pris à une étape (monte.js, etapes)
     levels[7].points[0]      « compétence|rangs montés »
     levels[7].hp             "fixed" ou "die"
     levels[7].d8             ce que le dé de vie a dit : un dé lancé le reste, même si le niveau est défait
     levels[7].seen[0]        une étape signée d'un « Done » (Eric, 27/12 : « le done qui remplit le point vert ») ; "open" : ce niveau
                              avait déjà été validé, on en change un choix. Un niveau validé n'en garde aucune
     levels.events[0].ab      une caractéristique montée hors des niveaux : .by de combien, .at à quel niveau, .note ce qui l'a donnée
                              (Eric, 27/12 : « certains événements exceptionnels peuvent augmenter les caracs […] demander un texte »)
     levels[7].open           rouvert pour être changé : la fiche s'arrête au niveau d'avant tant qu'il n'est pas validé */
const DIT = /^levels\[(\d+)\]\.([a-z]+)(\d+)?(?:\[\d+\])?$/;
const EVENEMENT = /^levels\.events\[(\d+)\]\.(ab|by|at|note)$/;
const mien = (c) => /^levels[.[]/.test(c.path);
export const sansNiveaux = (choices) => choices.filter((c) => !mien(c));

/** Un niveau vide. @returns {{classe:string|null, pris:object, points:object, pv?:"fixed"|"die", des:object, vus:string[], ouvert:boolean}} */
export const niveauVide = (des = {}) => ({ classe: null, pris: {}, points: {}, pv: undefined, des, vus: [], ouvert: false });
/** @returns {{fait:number, niveaux:Object<number, object>, evenements:{ab:string, by:number, at:number, note:string}[]}} fait : 0 quand aucun niveau n'a été gagné ici */
export function lisJournal(doc) {
  const j = { fait: 0, niveaux: {}, evenements: [] };
  for (const { path, value } of doc.build.choices) {
    if (path === "levels.done") { j.fait = Number(value) || 0; continue; }
    const e = EVENEMENT.exec(path); if (e) { (j.evenements[e[1]] ||= {})[e[2]] = value; continue; }
    const m = DIT.exec(path); if (!m) continue;
    const n = j.niveaux[m[1]] ||= niveauVide({}), [avant, apres] = coupe(value);
    if (m[2] === "class") n.classe = value; else if (m[2] === "pick") (n.pris[avant] ||= []).push(apres); else if (m[2] === "points") n.points[avant] = Number(apres);
    else if (m[2] === "hp") n.pv = value; else if (m[2] === "d") n.des[m[3]] = value; else if (m[2] === "seen") n.vus.push(value); else if (m[2] === "open") n.ouvert = value === true;
  }
  j.evenements = j.evenements.filter((e) => e?.ab && e.by > 0);
  return j;
}
/** Ce document a-t-il quelque chose à rejouer sur sa création ? */
export const aRejouer = (doc) => { const j = lisJournal(doc); return Boolean(j.fait || j.evenements.length); };
/* la barre qui sépare est la dernière : un nom n'en porte jamais */
const coupe = (v) => { const t = String(v), i = t.lastIndexOf("|"); return [t.slice(0, i), t.slice(i + 1)]; };
export function choixDuJournal(j) {
  const l = j.fait ? [{ path: "levels.done", value: j.fait }] : [];
  for (const [k, n] of Object.entries(j.niveaux)) {
    const met = (quoi, value) => l.push({ path: `levels[${k}].${quoi}`, value });
    if (n.classe) met("class", n.classe);
    Object.entries(n.pris).flatMap(([id, noms]) => noms.map((nom) => `${id}|${nom}`)).forEach((v, i) => met(`pick[${i}]`, v));
    Object.entries(n.points).filter(([, r]) => r).forEach(([nom, r], i) => met(`points[${i}]`, `${nom}|${r}`));
    if (n.pv) met("hp", n.pv); for (const [d, r] of Object.entries(n.des)) met(`d${d}`, r);
    n.vus.forEach((v, i) => met(`seen[${i}]`, v)); if (n.ouvert) met("open", true);
  }
  j.evenements.forEach((e, i) => { for (const q of ["ab", "by", "at", "note"]) l.push({ path: `levels.events[${i}].${q}`, value: e[q] }); });
  return l;
}
/** Le document avec ce journal, le reste intact. */
export const avecJournal = (doc, j) => ({ ...doc, build: { ...doc.build, choices: [...sansNiveaux(doc.build.choices), ...choixDuJournal(j)] } });

/** « Druid 6 » et ses niveaux gagnés : « Druid 7, Bard 1 ». Pour les listes, sans rejouer la fiche. */
export function classesDites(cls, doc) {
  const j = lisJournal(doc), l = cls.split(", ").map((c) => { const [, nom, n] = /^(.*) (\d+)$/.exec(c) || [null, c, 1]; return [nom, Number(n)]; });
  for (let n = l.reduce((t, [, x]) => t + x, 1); n <= j.fait && j.niveaux[n]?.classe && !j.niveaux[n].ouvert; n++) { const c = l.find(([x]) => x === j.niveaux[n].classe); if (c) c[1]++; else l.push([j.niveaux[n].classe, 1]); }
  return l.map(([nom, n]) => `${nom} ${n}`).join(", ");
}
