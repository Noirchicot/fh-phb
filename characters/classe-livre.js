/* ══ UNE CLASSE VENUE D'UN LIVRE ════════════════════════════════════════════════
   Eric, 30/12 : « manque artificier. Uniquement si Eberron, mets-le dans le campaign book. » Les douze classes du SRD sont dans
   niveaux.js ; une classe du livre de la campagne arrive en une ligne (fh-worker, `kind: "class"`), que ce fichier traduit dans la
   même forme et range à côté des douze. Tout le reste (monte.js, rejoue.js, les cartes) la lit alors sans savoir d'où elle vient.
   Une classe déjà prise reste avec le personnage quand son livre se referme ; elle n'est plus proposée aux autres (`ferme`). */
import { poseClasse, N } from "./regles-jeu.js";
import SRD from "./listes.js";
import { COMPETENCES } from "./faits.js";
import { AB, INCANTE } from "./calcul.js";

const cle = (t) => t.replace(/['’]/g, "’").toLowerCase();
/** « srd:skill:en:sleight-of-hand » → « Sleight of Hand » : les noms de Fate's Hand (Perception y est Vigilance), ou ceux du SRD. */
const competences = (ids, srd) => (ids || []).map((id) => { const s = id.split(":").pop(); return Object.entries(COMPETENCES).filter(([n]) => n !== "Perception").map(([n, x]) => [n, x[3]]).find((l) => l.some((n) => n && n.toLowerCase().replace(/\W+/g, "-") === s)); }).filter(Boolean).map(([n, x]) => (srd ? x : n)).filter(Boolean);
/** La ligne d'un livre, dans la forme de niveaux.js. */
export function entree(d) {
  /* ce qu'une capacité compte, dans la forme que capacites.js lit d'un livre */
  const compte = (x) => { const u = (d.resource_uses || []).find((u) => cle(u.feature || "") === cle(x.name)); return u ? [{ name: x.name, uses: { max: u.max.ability ? { ability: u.max.ability, min: u.max.minimum || 1 } : u.max, recharge: u.recharge }, action: u.action?.economy }] : []; };
  const rangs = (d.levels.at(-1).spell_slots || []).filter(Boolean).length;
  return { rythme: rangs > 5 ? "plein" : rangs ? "demi" : "", de: d.hit_die, prim: d.primary_ability_keys, mode: d.primary_ability_mode || "all", sorts: d.spellcasting_ability_key || null, armes: d.weapon_proficiencies || "", armures: d.armor_training || "", multi: d.multiclass || null,
    comp: competences(d.fh?.skills || d.skill_choice?.from), compSrd: competences(d.skill_choice?.from, true),
    niv: d.levels.map((l) => { const { cantrips, prepared_spells: sorts, ...r } = l.resources || {}, dit = Object.fromEntries((d.resource_columns || []).filter((c) => r[c.key] != null).map((c) => [c.label, String(r[c.key])]));
      return { f: l.features, ...(cantrips ? { cantrips } : {}), ...(sorts ? { sorts } : {}), ...(Object.keys(dit).length ? { dit } : {}), slots: (l.spell_slots || []).filter(Boolean) }; }),
    cap: d.features.map((x) => [x.level, x.name, x.description, ...compte(x)]), pts: d.levels.map(() => [0, 0]), sous: [],
    /* pour sa carte : ce que faits.js dit des douze */
    faits: [(d.saving_throw_keys || []).map((k) => k.toUpperCase()).join(", "), d.fh?.points?.free || 0, d.fh?.points?.skills || 0, d.fh?.points?.tools || 0], livre: d.livre || "" };
}
const listes = new Map(); // nom de la classe → les noms de sa liste de sorts, comparables
/** Range à côté des douze les classes lues dans `lignes` ({ nom: ligne }). @param {(x:object)=>boolean} ouverte son livre est-il encore ouvert ? */
export function entre(lignes, ouverte = () => true) {
  for (const [nom, d] of Object.entries(lignes || {})) {
    if (!d?.levels || (N.classes[nom] && !N.classes[nom].livre && !listes.has(nom))) continue; // pas encore lue, ou une des douze
    const l = new Set((d.spell_list || []).map(cle)); listes.set(nom, l); if (d.spellcasting_ability_key) INCANTE[nom] = AB.indexOf(d.spellcasting_ability_key.toUpperCase()); poseClasse(nom, { ...entree(d), ...(ouverte(d) ? {} : { ferme: 1 }) });
    for (const [n, e] of Object.entries(SRD)) if (l.has(cle(n)) && e.de_ && !e.de_.includes(nom)) e.de_.push(nom);
  }
}
/** Les sorts d'un livre que la liste d'une de ces classes nomme : elle peut les apprendre, même quand le livre ne la connaît pas. */
export const avecSesClasses = (nom, classes = []) => [...classes, ...[...listes].filter(([c, l]) => l.has(cle(nom)) && !classes.includes(c)).map(([c]) => c)];
