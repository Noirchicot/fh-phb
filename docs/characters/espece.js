/* ══ L'ESPÈCE D'UN PERSONNAGE RECOPIÉ ═══════════════════════════════════════════════════════════════════════════════
   Eric, 29/12 au soir, sur une capture du Manage de son druide, une flèche vers la ligne Species : « PROBLÈME POURQUOI TU DOIS
   ALLER FOUILLER DANS LE BUILDER ? », et « Objectif les races accessibles ici sans faire des pull à droite à gauche ».

   Un personnage recopié de Beyond n'a pas de création : son document porte une fiche, pas des choix. Ce qui sait ce qu'une espèce
   donne (les couches de règles, les livres de la table, ce qui se choisit sous elle) vit dans le builder ; cette page n'en recopie
   rien. Elle lui tend donc un personnage d'EMPRUNT (un guerrier de niveau 1, qui ne déclare aucun livre), lui fait prendre l'espèce
   voulue par le pont de la création (creation-pont.js), et lit dans ce qu'il dérive ce qui est à l'espèce : ses traits, leurs
   compteurs, sa vitesse, ses sorts. Le personnage d'emprunt n'est écrit nulle part.

   Ce qui en est gardé va dans le journal du personnage (journal.js, `levels.species`) et se pose sur sa fiche de départ à la place
   de l'espèce recopiée (monte.js, `changeDEspece`) : la fiche se rouvre ensuite sans le builder.

   ⛔ Compétences, langues, dons et caractéristiques ne suivent pas : sur une fiche recopiée, rien ne dit lesquels venaient de
      l'espèce. Ils se changent dans leurs sections de Manage, et la page Species le dit. */
import { suitLaMaitrise } from "./calcul.js";
import SRD from "./sorts-srd.js";

const ORDRE = ["str", "dex", "con", "int", "wis", "cha"], ECO = { bonus: "Bonus Action", reaction: "Reaction", action: "Action" };
const SOUS = (chemin) => chemin === "species" || /^species[.[]/.test(chemin);
/** Ce qui vit sous l'espèce dans un document du builder : l'espèce elle-même et ce qui a été choisi sous elle. */
export const choixDEspece = (doc) => (doc?.build?.choices || []).filter((c) => c && SOUS(c.path));

/* Le personnage d'emprunt : un guerrier de niveau 1, ses six scores, rien d'autre. C'est le moins que le builder accepte de dériver
   (trouvé à l'essai : sans `units`, il ne dit aucune vitesse ; sans `overrides`, il refuse le document). Il ne déclare aucune couche :
   le builder lui donne la pile qu'il a montée, avec les livres de la table que la fiche lui apporte. */
const EMPRUNT = { schema: "fh-char/1", id: "species-look", name: "Species look", lang: "en", units: { distance: "ft", weight: "lb" },
  build: { layers: [], budgets: {}, overrides: [], confirmed: [], choices: [{ path: "level", value: 1 }, { path: "class", ref: { kind: "class", id: "srd:class:en:fighter" } },
    { path: "abilities.mode", value: "standard" }, ...ORDRE.map((k, i) => ({ path: `abilities.${k}`, value: [15, 14, 13, 12, 10, 8][i] }))] } };
/** Le personnage d'emprunt, avec ces choix d'espèce. @param {object[]} [choix] ceux que le journal garde (`choixDEspece` d'une réponse précédente) */
export const emprunt = (choix = null) => { const doc = structuredClone(EMPRUNT); if (choix?.length) doc.build.choices.push(...structuredClone(choix)); return doc; };

/* ce qui se choisit sous une espèce et qui ne change rien à une fiche recopiée : on ne le demande pas */
const SANS_EFFET = /skillBudget|\.skills?\[|originFeat|anguages?\[|\.tools?\b|\.size\[/;
/** Les questions de l'espèce qui comptent pour une fiche recopiée. @param {object[]} lignes `vue.lignes` du pont */
export const questions = (lignes) => (lignes || []).filter((l) => l.racine === "species" && l.genre === "un" && !SANS_EFFET.test(l.path));

/** Ce qui se compare d'une espèce à l'autre, lu dans le personnage d'emprunt : la vitesse de marche, et ce que l'espèce met dans le Score de
    Destiny (`base` : son Destiny Base seul). Le builder dit d'où vient chaque part du Score ; on n'en recalcule aucune. */
export function mesures(doc, lignes) {
  const r = doc?.resolved, parts = ((r?.stats || []).find((s) => s.id === "fh:destiny")?.breakdown || []).filter((x) => x?.source?.kind === "species" && Number.isFinite(x.value));
  const vision = (r?.senses || []).find((x) => x?.id === "darkvision");
  return { speed: Number.isFinite(r?.speeds?.walk) ? r.speeds.walk : null, destin: parts.reduce((t, x) => t + x.value, 0), base: parts.find((x) => /^Destiny Base/.test(x.label || ""))?.value ?? parts[0]?.value ?? 0,
    /* pour la carte de l'espèce (View) : sa taille et sa vision dans le noir, en pieds, 0 quand elle n'en a pas */
    /* une espèce qui laisse choisir sa taille (Human, Aasimar…) n'en a aucune tant que la question n'a pas de réponse : la carte
       dit alors ses choix, « Medium / Small », au lieu d'un tiret (vu au vrai serveur par le fil qui publie, 30/12) */
    taille: typeof r?.identity?.size === "string" && r.identity.size ? r.identity.size : ((lignes || []).find((l) => /(^|\.)size\[/.test(l.path || ""))?.options || []).map((o) => o.nom).filter(Boolean).join(" / "), vision: Number.isFinite(vision?.value) ? vision.value : 0 };
}

/* Le personnage d'emprunt est de niveau 1 : un trait qui vient plus tard, le builder le tait. La ligne d'un livre dit à quel niveau il vient
   (`trait_levels`) et combien de fois il sert (`trait_uses`) : on le garde avec son niveau, et la fiche le pose quand elle y est (monte.js). */
function plusTard(ligne) {
  const usages = Array.isArray(ligne?.trait_uses) ? ligne.trait_uses : [], traits = [], res = [];
  for (const { trait, level } of Array.isArray(ligne?.trait_levels) ? ligne.trait_levels : []) {
    const t = (ligne.traits || []).find((x) => x?.id === trait); if (!t?.name || !(level > 1)) continue;
    const u = usages.find((x) => x?.trait === trait), max = u?.max?.fixed, eco = ECO[u?.action?.economy] || "", compte = Number.isInteger(max) && max > 0;
    if (compte) res.push([t.id, t.name, max, u.recharge === "short" ? max : 0, max < 5 ? t.name : "", false, level]);
    traits.push([t.name, eco, { ...(compte ? { res: t.id } : {}), ...(eco ? { a: eco } : {}) }, typeof t.text === "string" ? t.text : "", level]);
  }
  return { traits, res };
}
const NOMS = { Strength: "str", Dexterity: "dex", Constitution: "con", Intelligence: "int", Wisdom: "wis", Charisma: "cha" };
/** « You know Light; Charisma is its spellcasting ability. » : un tour que la ligne d'un livre donne en toutes lettres. @returns {[string, string|undefined]|null} */
function tourDit(texte) {
  const n = /^You know (?:the )?([A-Z][\w’' ]*?)(?: cantrip)?[;.,]/.exec(texte || "")?.[1]; if (!n || !SRD[n] || SRD[n].l) return null;
  return [n, NOMS[/(\w+) is (?:its|your) spellcasting ability/.exec(texte)?.[1]]];
}

/** Ce qu'une espèce pose sur une fiche, lu dans le personnage d'emprunt que le builder vient de dériver avec elle.
    @param {object} doc le document rendu par le pont
    @param {{ ligne?: object|null, avant?: {speed:number|null, destin:number|null, base:number}|null, own?: boolean }} [plus] ligne : celle d'un livre de la table, pour ce
      qu'elle porte et que le builder ne lit pas (`resistances`, `spells`, un tour dit en toutes lettres) ou tait au niveau 1 (`plusTard`) ; avant : ce que `mesures` dit de l'espèce que la fiche portait, quand
      la liste la connaît ; own : un texte en nos mots
    @returns {{ traits: [string, string, object, string, number?][], res: [string, string, number, number, string, boolean, number?][], speed: number|null, avant: number|null, destin: number, def: string[], sorts: [string, number, string|null][], own?: 1 }|null}
      le dernier nombre d'un trait et d'un compteur : le niveau où il vient, quand ce n'est pas le premier
      destin : ce que le Score de Destiny gagne ou perd au change (le Splinter of Anon de l'elfe) */
export function ceQueDonne(doc, { ligne = null, avant = null, own = false } = {}) {
  const r = doc?.resolved, nom = r?.identity?.species; if (!nom) return null;
  const actions = (r.actions || []).filter((a) => a.category !== "attack"), compteurs = (r.resources || []).filter((x) => !x.die), res = [];
  const traits = (r.traits || []).filter((t) => t?.name && String(t.source || "").split(" — ")[0] === nom).map((t) => {
    const a = actions.find((x) => x.name === t.name || x.id === t.id), c = compteurs.find((x) => x.id === (t.resourceId || a?.resourceId)) || compteurs.find((x) => x.name === t.name) || compteurs.find((x) => x.id === t.id || t.name.startsWith(`${x.name} (`)), eco = a ? ECO[a.economy] || "" : "";
    if (c && !res.some((x) => x[0] === c.id)) res.push([c.id, c.name, c.max, c.recharge === "short" ? c.max : c.shortRegain || 0, c.max < 5 ? c.name : "", suitLaMaitrise({ k: c.id, n: c.name })]);
    return [t.name.replace(/ \(fh\)$/, ""), eco, { ...(c ? { res: c.id } : {}), ...(eco ? { a: eco } : {}) }, typeof t.text === "string" ? t.text : ""];
  });
  /* ses sorts : ceux que le builder dérive (le tour d'une lignée), puis ceux que la ligne d'un livre nomme pour une fiche recopiée,
     chacun avec le compteur du trait qui le donne (un trait dont le nom finit par celui du sort) */
  const sorts = [], sort = (n, ab, k) => { if (typeof n === "string" && n && !sorts.some((x) => x[0] === n)) sorts.push([n, ORDRE.includes(ab) ? ORDRE.indexOf(ab) : 5, k || null]); };
  /* le builder nomme comme le sort, et non comme le trait, le compteur d'un sort qu'une lignée lance sans emplacement (Forest Folk) */
  const compte = (n) => { const c = compteurs.find((x) => x.name === n); if (!c) return null; if (!res.some((x) => x[0] === c.id)) res.push([c.id, `${n}, no slot`, c.max, c.recharge === "short" ? c.max : c.shortRegain || 0, "", suitLaMaitrise({ k: c.id, n })]); return c.id; };
  for (const s of r.spellSources || []) if (s?.source === nom) for (const x of s.spells || []) sort(x.name, s.ability, compte(x.name));
  for (const s of Array.isArray(ligne?.spells) ? ligne.spells : []) { const t = traits.find((t) => t[2].res && (t[0] === s.name || t[0].endsWith(`: ${s.name}`))); sort(s.name, s.ability, t?.[2].res); }
  for (const t of Array.isArray(ligne?.traits) ? ligne.traits : []) { const d = tourDit(t?.text); if (d) sort(d[0], d[1], null); }
  const tard = plusTard(ligne); for (const t of tard.traits) if (!traits.some((x) => x[0] === t[0])) { traits.push(t); res.push(...tard.res.filter((x) => x[0] === t[2].res)); }
  /* une espèce que la liste ne connaît pas (celle d'une fiche recopiée d'ailleurs) : sa vitesse ne se devine pas, la fiche garde la sienne ;
     son Destiny Base est compté comme celui de la nouvelle, seul ce que la nouvelle a en plus s'ajoute. La ligne d'un livre peut n'en dire
     aucun : toute espèce en a un, le même ; la fiche garde donc le sien, et ne rend que ce que l'ancienne avait en plus */
  const m = mesures(doc), a = avant?.base && Number.isFinite(avant.destin) ? avant : null;
  const ac = ligne?.armor_class_bonus?.value;
  return { traits, res, ...(Number.isInteger(ac) ? { ac } : {}), speed: m.speed, avant: Number.isFinite(avant?.speed) ? avant.speed : null, destin: m.base ? m.destin - (a ? a.destin : m.base) : a ? a.base - a.destin : 0,
    def: (Array.isArray(ligne?.resistances) ? ligne.resistances : []).filter((x) => typeof x === "string"), sorts, ...(own ? { own: 1 } : {}) };
}
