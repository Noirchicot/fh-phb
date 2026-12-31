/* ══ UN PERSONNAGE NÉ AU BUILDER ═══════════════════════════════════════════════
   Son document porte déjà tout ce que la fiche montre : le builder l'a calculé (`resolved`). Ici on TRADUIT ces
   nombres dans le bloc que la fiche dessine ; on n'en recalcule aucun. Les textes (sorts, traits) viennent du même
   document et rejoignent les bibliothèques de la page, par nom. */
import SORTS from "./sorts.js";
import SORTS_FH from "./sorts-fh.js";
import TRAITS from "./traits.js";
import ARCANES from "./arcanes.js";
import { tourDe } from "./calcul.js";

const ORDRE = ["str", "dex", "con", "int", "wis", "cha"], MAITRISE = { novice: "½", adept: "1", expert: "2" };
const TYPES = "Acid|Bludgeoning|Cold|Fire|Force|Lightning|Necrotic|Piercing|Poison|Psychic|Radiant|Slashing|Thunder";
const ECO = { bonus: "Bonus Action", reaction: "Reaction", action: "Action" };
/** « 1d8+3 » → [1, 8, 3] ; un nombre seul → ce nombre. */
const des = (t) => { const m = /^(\d+)d(\d+)\s*(?:([+-])\s*(\d+))?$/.exec(String(t).replace(/−/g, "-").trim()); return m ? [+m[1], +m[2], m[4] ? +(m[3] + m[4]) : 0] : Number(t) || 0; };
const pieds = (t) => String(t || "").replace(/ feet\b/, " ft.").replace(/ foot\b/, " ft.");
const uniques = (l) => [...new Set(l.filter(Boolean))];

/* ── les armes et les attaques ── */
const DISTANCE = /bow|sling|crossbow|blowgun|pistol|musket|rifle/i;
const encre = (n) => (/bow/i.test(n) ? "ink-bow-l" : /staff|club|mace/i.test(n) ? "ink-quarterstaff-l" : /axe/i.test(n) ? "ink-axe-l" : /greatsword|maul/i.test(n) ? "ink-greatsword-l" : /spear|javelin|trident|pike|halberd|glaive|lance/i.test(n) ? "ink-spear-l" : "ink-longsword-l");
function attaque(a) {
  if (a.id === "unarmed-strike") return { ico: "unarmed", ink: "ico-unarmed-t", name: a.name, sub: "Melee Attack", rg: "5 ft.", rs: "Reach", hit: a.bonus, ...degats(a), ...(a.ability === "dex" ? {} : { str: 1 }), type: "bludgeoning", notes: "Melee Attack" };
  const props = a.properties || [], loin = DISTANCE.test(a.name), jet = props.some((p) => /^Thrown/.test(p)), [court, long] = (/(\d+)\s*\/\s*(\d+)/.exec(`${a.range || ""} ${props.join(" ")}`) || []).slice(1);
  const regles = uniques([...props.map((p) => p.replace(/\s*\(.*/, "")), a.mastery]).filter((r) => TRAITS[r]);
  return { ico: loin ? "ranged" : "melee", ink: encre(a.name), name: a.name, sub: loin ? "Ranged Weapon" : jet ? "Melee or thrown" : "Melee Weapon", rg: loin ? `${court || 30} ft.` : props.includes("Reach") ? "10 ft." : "5 ft.",
    rs: loin ? (long ? `Long ${long}` : "Range") : jet && court ? `Thrown ${court}/${long}` : "Reach", hit: a.bonus, ...degats(a), type: a.damage?.[0]?.type || "bludgeoning", ...(a.ability === "str" ? { str: 1 } : {}), notes: uniques([...props.map((p) => p.replace(/\s*\(.*/, "")), a.mastery]).join(", ") || "Weapon", ...(regles.length ? { rules: regles } : {}) };
}
function degats(a) {
  const l = [...(a.damage || []).slice(0, 1), ...(a.twoHandedDamage || []).slice(0, 1)].map((d) => des(d.dice));
  return l.length && l.every(Array.isArray) ? { dmg: l } : { flat: Number(l[0]) || 0 };
}

/* ── les sorts : ceux de la bibliothèque gardent leurs dés relus, les autres se lisent dans leur texte ── */
function sort(s) {
  const x = s.text || "", e = { l: s.level, t: s.castingTime || "Action", r: pieds(s.range), c: "", d: s.concentration && !/^Concentration/.test(s.duration) ? `Concentration, ${(s.duration || "").replace(/^Up/, "up")}` : s.duration || "", x };
  const jet = /(?:ranged|melee) spell attack/i.test(x), sauve = s.saveAbility || (/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/.exec(x) || [])[1];
  if (jet || s.castType === "attack") e.atk = 1;
  if (sauve) e.s = sauve.slice(0, 3).toUpperCase();
  if (s.ritual) e.rit = 1;
  const d = new RegExp(`(\\d+)d(\\d+)(?: \\+ (\\d+))? (${TYPES}) damage`).exec(x), h = /Hit Points equal to (\d+)d(\d+) plus your spellcasting/.exec(x), up = /increases by (\d+)d\d+ for each spell slot level above/.exec(x);
  if (d) e.dm = [[+d[1], +d[2], d[4].toLowerCase(), 0, +d[3] || 0]];
  if (h) e.h = [+h[1], +h[2]];
  if (up) e.up = +up[1];
  return e;
}

/* « Light and Medium armor and Shields », « Simple weapons and Martial weapons that have the Light property » : une phrase du SRD,
   une ligne par mot sur la fiche, dans les mots que la montée de niveau et le calcul de l'attaque reconnaissent */
const motsDArmure = (t) => { const l = ["Light", "Medium", "Heavy"].filter((a) => t.toLowerCase().includes(a.toLowerCase())).map((a) => a + " Armor").concat(/shield/i.test(t) ? ["Shields"] : []); return l.length ? l : [t]; };
const motsDArme = (t) => { const p = /that have the ([\w ]+?) propert/i.exec(t)?.[1], l = [...(/simple/i.test(t) ? ["Simple Weapons"] : []), ...(/martial weapons/i.test(t) ? ["Martial Weapons" + (p ? ` (${p})` : "")] : [])]; return l.length ? l : [t]; };
/** @returns {object|null} le bloc que la fiche dessine ; null tant que la classe et les six scores manquent. */
export function ficheDe(doc) {
  const r = doc.resolved, id = r?.identity;
  if (!r?.abilities || !r.vitals?.hpMax || !id?.classes?.length) return null;
  const lvl = id.level || 1, abil = ORDRE.map((k) => r.abilities[k].score), sc = r.spellcasting && !Array.isArray(r.spellcasting) ? r.spellcasting : (r.spellcasting || [])[0], sources = [...(sc ? [sc] : []), ...(r.spellSources || [])];
  const choix = (p) => doc.build.choices.find((c) => c.path === p), srd = !doc.build.layers.some((l) => /^fh-/.test(l.id));

  /* les sorts, une fois chacun, dans la bibliothèque de la page */
  const tousSorts = [...new Map(sources.flatMap((s) => s.spells || []).map((s) => [s.name, s])).values()];
  for (const s of tousSorts) SORTS[s.name] ||= SORTS_FH[s.name] || sort(s);
  const mags = sources[0], slots = Object.entries(sc?.slots || {}).sort(([a], [b]) => a - b).map(([, v]) => v.max);

  /* les compteurs : les dés de vie ont leur place à part */
  /* Heroic Inspiration a sa case sur la fiche : ici on ne retient que « il la regagne à chaque Long Rest » (Resourceful) */
  /* Un compteur lu dans une colonne de la table de classe porte le nom de la colonne (« Rages », « Favored Enemy ») ; la fiche le cherche
     sous le nom de ce qu'il compte. Sans cela la montée de niveau en posait un second : « Rages 2 » à côté de « Rage 3 ». */
  const NOM_FICHE = { rages: "Rage", favored_enemy: "Hunter’s Mark, no slot", "lay-on-hands": "Lay On Hands, points" };
  const INSP = "heroic-inspiration", dv = (r.resources || []).filter((x) => x.die && /hit-point-di|hit-di/.test(x.id)), res = (r.resources || []).filter((x) => !dv.includes(x) && x.id !== INSP).map((x) => ({ k: x.id, n: NOM_FICHE[x.id] || x.name, max: x.max, sr: x.recharge === "short" ? x.max : x.shortRegain || 0, ...(x.max < 5 ? { strip: x.name } : {}) }));

  /* les traits, rangés par origine ; le texte du document fait foi */
  const actions = (r.actions || []).filter((a) => a.category !== "attack"), groupes = new Map(), vus = new Set();
  const pose = (titre, nom, texte, o) => { if (texte) TRAITS[nom] = { x: texte }; if (!TRAITS[nom]) return; vus.add(nom); if (!groupes.has(titre)) groupes.set(titre, []); groupes.get(titre).push([nom, o.a || "", o]); };
  for (const t of r.traits || []) {
    const a = actions.find((x) => x.name === t.name || x.id === t.id), k = t.resourceId || a?.resourceId || res.find((x) => x.n === t.name)?.k;
    pose(t.source?.split(" — ")[0] || (t.category === "feat" || /feat/.test(t.id) ? "Feats" : t.category === "weapon-mastery" ? "Weapon Mastery" : "Traits"), t.name.replace(/ \(fh\)$/, ""), t.text, { ...(k && res.some((x) => x.k === k) ? { res: k } : {}), ...(a ? { a: ECO[a.economy] } : {}) });
  }
  for (const a of actions) if (!vus.has(a.name)) pose("Actions", a.name, a.text, { a: ECO[a.economy], ...(a.resourceId && res.some((x) => x.k === a.resourceId) ? { res: a.resourceId } : {}) });

  /* le corps et le sac */
  const libres = ["fourreau1", "fourreau2", "fourreau3", "fourreau4"], boites = {}, pack = [];
  /* la pierre d'une soulgem est un choix du document, pas une ligne de `resolved` : la fiche la garde en note */
  const rangs = [...new Set(doc.build.choices.map((c) => /^gear\[(\d+)\]$/.exec(c.path)?.[1]).filter(Boolean).map(Number))].sort((a, b) => a - b);
  const pierre = (i) => { const c = rangs.length === (r.gear || []).length && choix(`gear[${rangs[i]}].gem`); return c?.ref ? `Gem: ${c.ref.id.split(":").pop().replace(/-s(?=-|$)/g, "’s").split("-").map((m) => m[0].toUpperCase() + m.slice(1)).join(" ")}` : null; };
  for (const [i, g] of (r.gear || []).entries()) {
    const arme = (r.actions || []).some((a) => a.gearId === g.id), armure = /armor|leather|mail|plate|breastplate|hide\b/i.test(g.name) && !/kit|tool/i.test(g.name), o = { nom: g.name, qte: g.quantity || 1, equipped: Boolean(g.equipped), attuned: Boolean(g.attuned), locked: false, ...(g.note || pierre(i) ? { note: g.note || pierre(i) } : {}) }; // la note du builder : « Crafted by … »
    const place = g.equipped && (armure && !boites.torse1 ? "torse1" : (arme || /^shield\b/i.test(g.name)) && libres.length ? libres.shift() : null);
    if (place) boites[place] = o; else pack.push({ ...o, equipped: false, ...(arme || armure || g.equipped ? { porte: true } : {}) });
  }

  /* Tough : « Your Hit Point maximum increases by an amount equal to twice your character level. » Le builder ne compte pas encore les
     points de vie d'un don ; quand il le fera, il le dira dans ses effets appliqués (`effects.applied`), et on ne comptera plus rien ici. */
  const compte = (cible, nom) => (r.effects?.applied || []).some((e) => e.target === cible && e.object === nom);
  /* « La parole du MJ bat le JSON » : un nombre fixé à la main dans le builder (`build.overrides`) ne reçoit rien de plus */
  const fixe = (chemin) => (doc.build.overrides || []).some((o) => o?.path === chemin);
  const dur = (r.traits || []).some((t) => t.name === "Tough") && !compte("hp.max", "Tough") && !fixe("resolved.vitals.hpMax") ? 2 * lvl : 0;

  /* l'Arcane et le Score de Destiny : Fate's Hand seulement */
  const arcane = choix("fh.destiny.arcana"), nomArc = arcane && (arcane.label || arcane.ref?.id.split(":").pop().replace(/-/g, " ")), cle = (t) => String(t || "").toLowerCase().replace(/^the /, "");
  const textes = (l, mots) => uniques((l || []).map((x) => x.text).filter((t) => t && t !== "None").flatMap(mots)), outils = r.tools || [];
  const armures = textes(r.training?.armor, motsDArmure), toutesArmes = textes(r.training?.weapons, motsDArme), armes = toutesArmes.filter((t) => !(t.startsWith("Martial Weapons (") && toutesArmes.includes("Martial Weapons")));
  const tours = tousSorts.filter((s) => s.level === 0 && SORTS[s.name].atk && SORTS[s.name].dm).map((s) => tourDe(s.name, SORTS[s.name], lvl, { hit: mags.attackBonus }));
  return {
    ...(srd ? { rules: "srd" } : {}), ...(fixe("resolved.ac") ? { acFixe: true } : {}), esp: id.species || "", cls: id.classes.map((c) => `${c.name} ${c.level}`).join(", "), sub: uniques(id.classes.map((c) => c.subclass)).join(", "), lvl, pb: r.proficiency, init: r.initiative?.bonus ?? r.abilities.dex.mod, ac: r.ac, speed: r.speeds?.walk ?? 30, max: r.vitals.hpMax + dur,
    hd: dv.length ? dv.map((x) => [+x.die.replace(/^\d*d/, ""), x.max]) : [[8, lvl]], abil, save: ORDRE.map((k) => r.saves[k].bonus), prof: ORDRE.flatMap((k, i) => (r.saves[k].proficient ? [i] : [])),
    sk: Object.fromEntries((r.skills || []).map((s) => [s.name, [s.bonus, MAITRISE[s.proficiency], s.ability.toUpperCase()]])),
    tools: [...outils.map((t) => [t.name, t.ability?.toUpperCase() || "INT", t.bonus, MAITRISE[t.proficiency]]), ...[...armures, ...armes].map((t) => [t])],
    train: [armures.join(", ") || "None", armes.join(", ") || "None", outils.map((t) => t.name).join(", ") || "None", (r.languages || []).map((l) => l.name).join(", ") || "None"],
    att: [...(r.actions || []).filter((a) => a.category === "attack" && a.economy === "action" && a.damage).map(attaque), ...tours],
    mag: mags ? { dc: mags.dc, hit: mags.attackBonus, mod: r.abilities[mags.ability]?.mod ?? 0, slots } : null,
    /* `classe` : les sorts pris à la création dans la liste de SA classe. Un sort d'un livre n'est pas dans les listes de la page : sans ce
       mot, à la première montée d'un druide ou d'un clerc, il restait « Always on the sheet », en plus des sorts préparés du jour. */
    spells: mags ? { cantrips: tousSorts.filter((s) => s.level === 0).map((s) => s.name), known: tousSorts.filter((s) => s.level > 0).map((s) => s.name), ...(sc && id.classes.some((c) => c.name === sc.name) ? { classe: (sc.spells || []).filter((s) => s.level > 0).map((s) => s.name) } : {}) } : null,
    res, insp: (r.resources || []).some((x) => x.id === INSP), traits: [...groupes], arc: arcane ? Object.values(ARCANES).find((a) => cle(a.name) === cle(nomArc))?.n || null : null, score: srd ? 0 : (r.stats || []).find((s) => s.id === "fh:destiny")?.value || 1, eveils: 0, gear: { or: { ...r.currency }, boites, pack }
  };
}

/* ── les personnages que le builder garde dans ce navigateur ──
   Même adresse, donc même mémoire. On lit et on referme tout de suite : une base tenue ouverte bloquerait le builder
   le jour où il la fait grandir. Rien n'y est jamais écrit d'ici, et une base absente n'est pas créée.
   @returns {Promise<{doc:object, code:string|null}[]>} code : la campagne à laquelle le builder l'a rattaché */
export function persosIci() {
  return new Promise((fini) => {
    let demande; try { demande = indexedDB.open("fhpc"); } catch { return fini([]); }
    demande.onupgradeneeded = () => demande.transaction.abort();
    demande.onerror = (e) => { e.preventDefault(); fini([]); };
    demande.onsuccess = () => {
      const base = demande.result, rend = (l) => { base.close(); fini(l); };
      try {
        const t = base.transaction(["personnages", "reglages"]), lus = t.objectStore("personnages").getAll(), liens = t.objectStore("reglages").get("campagne-personnages");
        t.onabort = () => rend([]);
        t.oncomplete = () => rend(lus.result.flatMap((v) => { try { const doc = JSON.parse(v.texte); return typeof doc.id === "string" ? [{ doc, revision: typeof v.revision === "string" ? v.revision : null, code: liens.result?.[doc.id]?.code || null }] : []; } catch { return []; } }).sort((a, b) => String(b.doc.modified).localeCompare(String(a.doc.modified))));
      } catch { rend([]); }
    };
  });
}
