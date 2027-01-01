/* ══ LES NIVEAUX GAGNÉS, EN CHOIX ═══════════════════════════════════════════════
   Eric, 27/12, 15:28 : « Le builder = création et level up. » 15:36 : « refaire son perso de A à Z ».
   Un niveau n'est pas un résultat, c'est une suite de CHOIX, rangés dans le document avec ceux de la création. La fiche se
   refait en les rejouant (rejoue.js) : changer un choix d'avant, même au niveau 1, refait tous les niveaux d'après, et en
   défaire un ne laisse rien derrière lui. Ici, l'écriture seule ; aucune règle, aucun écran.

   Dans build.choices, des lignes plates { path, value }, à côté de celles du builder, qui ne les lit pas :
     levels.creation          ce personnage est né dans Manage et n'est pas fini (naissance.js) ; Save, tout choisi, retire la marque
     levels.done              le plus haut niveau validé
     levels[7].class          la classe qui monte
     levels[7].pick[0]        « étape|nom » : ce qui a été pris à une étape (monte.js, etapes)
     levels[7].points[0]      « compétence|rangs montés »
     levels[7].hp             "fixed" ou "die"
     levels[7].d8             ce que le dé de vie a dit : un dé lancé le reste, même si le niveau est défait
     levels[7].seen[0]        une étape signée d'un « Done » (Eric, 27/12 : « le done qui remplit le point vert ») ; "open" : ce niveau
                              avait déjà été validé, on en change un choix. Un niveau validé n'en garde aucune
     levels.events[0].ab      une caractéristique changée hors des niveaux : .by de combien (en plus ou en moins), .at à quel niveau, .note ce qui l'a donnée
                              (Eric, 27/12 : « certains événements exceptionnels peuvent augmenter les caracs […] demander un texte »)
     levels[7].open           rouvert pour être changé : la fiche s'arrête au niveau d'avant tant qu'il n'est pas validé
     levels.events[1].feat    un don pris hors des niveaux (Eric, 28/12 : « Ajouter enlever des feats ») : .at, .note, et ce qu'il a fait
                              choisir, comme un niveau : .pick[0] « étape|nom », .points[0] « compétence|rangs »
     levels.events[4].awak    un Arcane Awakening ajouté hors des règles (Eric, 31/12) : .at, .note ce qui l'a donné, .on le jour
     levels.events[k].dm      le jour où le DM a validé ce don, ce score ou cet éveil : sa ligne quitte Tweaks & Cheats pour l'Inheritance
     levels.events[2].drop    un don que la fiche de départ portait, retiré : .at, .note
     levels.events[3].spells  un tour ou un sort changé hors des niveaux (Eric, 28/12 : « je ne vois pas de "manage spells" ») : la classe
                              dont la liste sert ; .at, .note, et .pick[0] « oubli:sorts|nom » celui qui part, « sorts|nom » celui qui
                              vient (« oubli:tours », « tours » pour un tour de magie)
     levels.destiny.arcana    l'Arcane majeur changé depuis Modify my character : sa clef, ou "none" (Eric, 28/12 : « Changer mon arcane »)
     levels.destiny.awakenings  les Arcane Awakenings de plus (ou de moins) que la fiche de départ : « +1 à mon score » chacun
     levels.species.name      l'espèce d'un personnage RECOPIÉ, changée depuis Manage (Eric, 29/12 au soir, devant l'espèce de son druide :
                              « POURQUOI TU DOIS ALLER FOUILLER DANS LE BUILDER ? », « les races accessibles ici ») : son nom
     levels.tweaks[0]         une retouche ou une triche, gardée pour être relue (Eric, 31/12 : « Autorise le retirage de dés. Mais
                              enregistre qu'il y a eu un cheat dans une section tweaks & cheats ») : un texte JSON { k, was, now, on, … }.
                              k "hp" : le dé de vie d'un niveau (n, d) relancé ou repris ; "abil" : les six scores de la création refaits
                              (how : la méthode) ; "class" : la première classe changée. Rien ne s'y rejoue : c'est une trace.
     levels.species.data      ce qu'elle pose sur la fiche à la place de celle qui y était recopiée, en un texte JSON (espece.js) :
                              { id, choix, g } l'espèce dans les règles du builder, ce qui a été choisi sous elle, et ce qu'elle donne */
const DIT = /^levels\[(\d+)\]\.([a-z]+)(\d+)?(?:\[\d+\])?$/;
const EVENEMENT = /^levels\.events\[(\d+)\]\.(ab|by|at|note|feat|drop|spells|awak|dm|on)$/, DE_L_EVENEMENT = /^levels\.events\[(\d+)\]\.(pick|points)\[\d+\]$/;
const DESTIN = /^levels\.destiny\.(arcana|awakenings)$/, ESPECE = /^levels\.species\.(name|data)$/, RETOUCHE = /^levels\.tweaks\[\d+\]$/;
const mien = (c) => /^levels[.[]/.test(c.path);
export const sansNiveaux = (choices) => choices.filter((c) => !mien(c));

/** Un niveau vide. @returns {{classe:string|null, pris:object, points:object, pv?:"fixed"|"die", des:object, vus:string[], ouvert:boolean}} */
export const niveauVide = (des = {}) => ({ classe: null, pris: {}, points: {}, pv: undefined, des, vus: [], ouvert: false });
/** Un événement : { ab, by, at, note } une caractéristique montée ; { feat, at, note, pris, points } un don pris ; { drop, at, note } un don retiré ;
    { spells, at, note, pris } un tour ou un sort changé.
    @returns {{fait:number, niveaux:Object<number, object>, evenements:object[], destin:{arc?:string, eveils?:number}}} fait : 0 quand aucun niveau n'a été gagné ici */
export function lisJournal(doc) {
  const j = { fait: 0, niveaux: {}, evenements: [], destin: {}, espece: null, retouches: [] }, esp = {};
  for (const { path, value } of doc.build.choices) {
    if (RETOUCHE.test(path)) { try { const t = JSON.parse(value); if (t && typeof t.k === "string") j.retouches.push(t); } catch { /* illisible : pas de trace */ } continue; }
    const s = ESPECE.exec(path); if (s) { esp[s[1]] = value; continue; }
    if (path === "levels.creation") { if (value === true) j.creation = true; continue; }
    if (path === "levels.done") { j.fait = Number(value) || 0; continue; }
    const e = EVENEMENT.exec(path); if (e) { (j.evenements[e[1]] ||= {})[e[2]] = value; continue; }
    const q = DE_L_EVENEMENT.exec(path); if (q) { const x = j.evenements[q[1]] ||= {}, [avant, apres] = coupe(value); if (q[2] === "pick") ((x.pris ||= {})[avant] ||= []).push(apres); else (x.points ||= {})[avant] = Number(apres); continue; }
    const d = DESTIN.exec(path); if (d) { if (d[1] === "arcana") j.destin.arc = String(value); else if (Math.round(Number(value))) j.destin.eveils = Math.round(Number(value)); continue; }
    const m = DIT.exec(path); if (!m) continue;
    const n = j.niveaux[m[1]] ||= niveauVide({}), [avant, apres] = coupe(value);
    if (m[2] === "class") n.classe = value; else if (m[2] === "pick") (n.pris[avant] ||= []).push(apres); else if (m[2] === "points") n.points[avant] = Number(apres);
    else if (m[2] === "hp") n.pv = value; else if (m[2] === "d") n.des[m[3]] = value; else if (m[2] === "seen") n.vus.push(value); else if (m[2] === "open") n.ouvert = value === true;
  }
  /* une espèce dont le texte ne se relit pas n'a rien à poser : la fiche garde celle qu'elle portait */
  if (typeof esp.name === "string" && esp.name && typeof esp.data === "string") try { const d = JSON.parse(esp.data); if (d?.g && Array.isArray(d.g.traits)) j.espece = { nom: esp.name, id: d.id || null, choix: Array.isArray(d.choix) ? d.choix : [], g: d.g }; } catch { /* illisible */ }
  j.evenements = j.evenements.filter((e) => (e?.ab && Math.round(e.by)) || e?.feat || e?.drop || e?.spells || e?.awak).map((e) => (e.feat ? { ...e, pris: e.pris || { hausse: [e.feat] }, points: e.points || {} } : e.spells ? { ...e, pris: e.pris || {}, points: {} } : e));
  return j;
}
/** Ce document a-t-il quelque chose à rejouer sur sa création ? */
export const aRejouer = (doc) => { const j = lisJournal(doc); return Boolean(j.fait || j.evenements.length || destinChange(j) || j.espece); };
/** « Elf », ou l'espèce qu'il a prise depuis dans Manage. Pour les listes, sans rejouer la fiche. */
export const especeDite = (esp, doc) => lisJournal(doc).espece?.nom || esp;
/** Modify my character a-t-il touché au Destin ? */
export const destinChange = (j) => j.destin.arc !== undefined || Boolean(j.destin.eveils);
/* la barre qui sépare est la dernière : un nom n'en porte jamais */
const coupe = (v) => { const t = String(v), i = t.lastIndexOf("|"); return [t.slice(0, i), t.slice(i + 1)]; };
export function choixDuJournal(j) {
  const l = [...(j.creation ? [{ path: "levels.creation", value: true }] : []), ...(j.fait ? [{ path: "levels.done", value: j.fait }] : [])];
  for (const [k, n] of Object.entries(j.niveaux)) {
    const met = (quoi, value) => l.push({ path: `levels[${k}].${quoi}`, value });
    if (n.classe) met("class", n.classe);
    Object.entries(n.pris).flatMap(([id, noms]) => noms.map((nom) => `${id}|${nom}`)).forEach((v, i) => met(`pick[${i}]`, v));
    Object.entries(n.points).filter(([, r]) => r).forEach(([nom, r], i) => met(`points[${i}]`, `${nom}|${r}`));
    if (n.pv) met("hp", n.pv); for (const [d, r] of Object.entries(n.des)) met(`d${d}`, r);
    n.vus.forEach((v, i) => met(`seen[${i}]`, v)); if (n.ouvert) met("open", true);
  }
  j.evenements.forEach((e, i) => {
    for (const q of ["ab", "by", "feat", "drop", "spells", "awak", "at", "note", "on", "dm"]) if (e[q] !== undefined) l.push({ path: `levels.events[${i}].${q}`, value: e[q] });
    Object.entries(e.pris || {}).flatMap(([id, noms]) => noms.map((nom) => `${id}|${nom}`)).forEach((v, k) => l.push({ path: `levels.events[${i}].pick[${k}]`, value: v }));
    Object.entries(e.points || {}).filter(([, r]) => r).forEach(([nom, r], k) => l.push({ path: `levels.events[${i}].points[${k}]`, value: `${nom}|${r}` }));
  });
  if (j.destin.arc !== undefined) l.push({ path: "levels.destiny.arcana", value: j.destin.arc }); if (j.destin.eveils) l.push({ path: "levels.destiny.awakenings", value: j.destin.eveils });
  (j.retouches || []).forEach((t, i) => l.push({ path: `levels.tweaks[${i}]`, value: JSON.stringify(t) }));
  if (j.espece) l.push({ path: "levels.species.name", value: j.espece.nom }, { path: "levels.species.data", value: JSON.stringify({ id: j.espece.id, choix: j.espece.choix, g: j.espece.g }) });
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
