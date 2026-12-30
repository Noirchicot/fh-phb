/* ══ LES CARTES DE LA FORGE ET DE L'ENTRAÎNEMENT ═════════════════════════════════
   Catalyseur, soulgem (et l'essence dont elle vient), Soulcore (sa famille ou sa voie), rituel noir, entraînement. Mêmes règles que
   modeles.js : la donnée telle qu'elle est, un tiret quand elle ne dit rien, rien de deviné.

     catalyseur({ x, nom? })          x : une entrée de soulforge-data.js (SF_DATA.catalysts)
     soulgem({ pp, creature, cr, type, esprit, essence? })   creature vide : une gemme de cette puissance, sans créature
     soulcore({ voie | famille, S })  S : soulcore-boosts.js (SF_SOULCORE2)
     rituel({ nom, quoi, faits: [[k, texte]], suite: [paragraphes], niveau, de, a })
     formation({ nom, x })            seuls les rites noirs et le Garrot en ont une (Eric, 30/12, 01:39) */
import { base, corps, grand, cle, case1 } from "./modeles.js";
export { formation } from "./modeles.js";

/* ── l'échelle des PP (chapitre Soulforge Crafting, §2) : [rang, FP de la créature, valeur de la gemme en po] ── */
export const PALIERS = [null, ["Common", "1 to 2", 50], ["Uncommon", "3 to 4", 100], ["Uncommon+", "5 to 6", 250], ["Rare", "7 to 8", 500], ["Rare+", "9 to 10", 750], ["Very Rare", "11 to 12", 1000], ["Very Rare+", "13 to 14", 2500], ["Legendary", "15 to 16", 5000], ["Legendary+", "17 to 18", 10000], ["Epic", "19 to 20", 25000], ["Epic+", "21 to 22", 50000]];
const palier = (pp) => PALIERS[Math.max(1, Math.min(11, Number(pp) || 1))];
const FAMS = ["weapon", "armor", "body", "wondrous"], MOTS = { weapon: "Weapons", armor: "Armor", body: "Body Forging", wondrous: "Wondrous" }, TROIS = 3; // trois voies par famille
const CARAC = /\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) sav(?:e|ing throw)/;

/* ── le catalyseur ── */
/* trois catalyseurs de Nymedes ont leur ambiance et leur règle dans une seule phrase (comme l'atelier, SYNTH_FIX) */
const ENTIERS = { "Whispering Lobe": ["Spell · Magic action", "Cast Detect Thoughts (level 2).", "3/long rest"], "Alpha’s Crest Feathers": ["3 rounds", "You have Advantage on attack rolls against a creature within 5 feet of one of your allies.", "3/long rest"], "Blue Crystal Horn Splinter": ["Always on", "You gain an edge on Hunting checks.", null] };
/* le DD et l'attaque viennent de l'objet : la formule, jamais le nombre calculé sur les PP du catalyseur */
const formule = (t) => String(t || "").replace(/\bDC (?:10 \+ SP|\d+)/g, "DC 10 + SP").replace(/\b(Touch|[Aa]ttack) (?:\+\d+|SP \+ 2)/g, "$1 SP + 2");
/** Les façons d'un pouvoir : [{ nom, quand, effet, usages }], comme l'atelier les montre. */
function lectures(x) {
  const p = x.power || {}; if (p.readings?.length) return p.readings.map((r) => ({ nom: r.show_label && p.readings.length > 1 ? r.label : "", quand: formule(r.index_lines[0]), effet: formule(r.index_lines[1]).replace(` · ${r.uses_text}`, ""), usages: r.uses_text }));
  const f = ENTIERS[x.full_name || x.catalyst_name]; if (f) return [{ nom: "", quand: f[0], effet: f[1], usages: f[2] }];
  const e = String(p.effect ?? p.text ?? "").replace(/\s+/g, " ").trim(), m = /(?:^|·\s*)(\d+\/(?:long|short) rest)\.\s*/.exec(e); if (!e) return [];
  return [{ nom: "", quand: formule(m ? e.slice(0, m.index).replace(/\s*·\s*$/, "") || "No action" : "Always on"), effet: formule(m ? e.slice(m.index + m[0].length) : e), usages: m?.[1] || null }];
}
const LIMITES = { melee_attacks_only: "melee attacks only", melee_or_touch_only: "melee or touch only", bearer_ac_only: "AC of the bearer only", apply_no_unapproved_stacking: "does not stack with other AC bonuses without the GM", bearer_only_casting: "on the bearer only", proposed_bearer_only_casting: "on the bearer only" };
/* où il va : « Weapons · Armor (Shade, Aegis) » ; les limites d'une famille se lisent avec elle */
function vaDans(x) {
  const l = FAMS.map((f) => { const a = x.access?.[f]; if (!a) return (x.items || FAMS).includes(f) ? { f, t: MOTS[f], tout: true } : null; if (a.gate === "denied") return null; if (a.gate === "review") return { f, t: `${MOTS[f]} (GM review)` };
    const lim = [...new Set((a.constraints || []).map((k) => LIMITES[k]).filter(Boolean))], voies = a.paths.length && a.paths.length < TROIS ? [a.paths.join(", ")] : []; return { f, t: MOTS[f] + ([...voies, ...lim].length ? ` (${[...voies, ...lim].join("; ")})` : ""), tout: !voies.length && !lim.length }; }).filter(Boolean);
  return { l, tout: l.length === FAMS.length && l.every((z) => z.tout) };
}
const PRISE = (u, quand) => (u ? grand(String(u).replace("/long rest", " / Long Rest").replace("/short rest", " / Short Rest")) : /Always on/.test(quand) ? "Always on" : /at will/i.test(quand) ? "At will" : "");
export function catalyseur(o) {
  const x = o.x, p = x.power || {}, l = lectures(x), va = vaDans(x), pp = p.pp || 1, tout = l.map((r) => `${r.quand} ${r.effet}`).join(" "), sauve = p.save || CARAC.exec(l.map((r) => r.quand).join(" "))?.[1], attaque = /attack SP \+ 2/i.test(tout);
  const usages = [...new Set(l.map((r) => PRISE(r.usages, r.quand)))], nom = o.nom || x.catalyst_name, long = x.full_name && x.full_name !== nom ? x.full_name : "";
  const phrase = (t) => t.replace(/ · /g, ", ").replace(/\.?$/, ".");
  return base("catalyst", { nom, src: "FHD" }, { sub: `${x.creature}, ${x.type}${x.spirit ? " Spirit" : ""}, CR ${x.cr}`, facts: { Power: `${pp} PP`, Tier: palier(pp)[0], Save: sauve ? sauve.slice(0, 3).toUpperCase() : attaque ? "Attack" : "None", Uses: usages.length === 1 ? usages[0] : usages.length ? "In the text" : "" },
    tags: [...String(p.element || "").split(/[ /,]+| or /).filter((e) => /^[a-z]+$/.test(e) && e.length > 3).map(grand), va.tout ? "Any item" : "", /^\d+-foot \w+$/.test(p.target || "") ? p.target : ""].filter(Boolean),
    body: [...(long ? [`${long}.`] : []), ...corps(p.desc), ...l.map((r) => `**${r.nom ? `${p.name || nom}, ${r.nom.toLowerCase()}` : p.name || nom}.** ${[r.quand && phrase(r.quand), phrase(r.effet.replace(/ · /g, ", "))].filter(Boolean).join(" ")}`),
      ...(va.l.length ? [`**Binds to.** ${va.tout ? "Any item, on any path" : va.l.map((z) => z.t).join(" · ")}.`] : []), ...(/\bSP\b/.test(tout) ? ["**SP.** The Soulcore Power of the item that carries it: the PP of its catalysts, added up."] : [])] });
}

/* ── la soulgem ── */
export function soulgem(o) {
  const pp = Math.max(1, Math.min(11, Number(o.pp) || 1)), [rang, fp, valeur] = palier(pp), prix = `${valeur.toLocaleString("en-US")} GP`, qui = o.creature || "";
  const fait = o.essence ? [`The Essence of a creature, taken with its signature organ. It is not a gem yet.`, `**Infuse it.** Within 1 hour of the harvest, hold a gem worth at least ${prix} against it and cast Transfer Essence. It becomes a ${pp} PP Soulgem.`]
    : o.esprit ? ["A gem that already holds the creature’s Essence, embedded in its body. It carries one catalyst, of at most its own PP."] : ["A gem filled with a creature’s Essence. It carries one catalyst, of at most its own PP.", `**Making it.** Within 1 hour of harvesting the creature’s signature organ, hold a gem worth at least ${prix} against it and cast Transfer Essence. No check.`];
  return base("soulgem", { nom: qui ? `${qui} ${o.essence ? "Essence" : "Soulgem"}` : `${rang} Soulgem`, src: "FHD" }, { kind: o.essence ? "Essence" : undefined, sub: qui ? [o.type && `${o.type}${o.esprit ? " Spirit" : ""}`, o.cr && `CR ${o.cr}`].filter(Boolean).join(", ") : "Any gem worth its price",
    facts: { Power: `${pp} PP`, Tier: rang, "Gem value": o.esprit ? "Embedded" : prix, Creature: o.cr ? `CR ${o.cr}` : `CR ${fp}` }, tags: o.essence ? ["Decays in 1 hour"] : [`Holds up to ${pp} PP`], body: [...fait, "**In the item.** An item holds at most three Soulgems and three catalysts, for 11 SP in all."] });
}

/* ── le Soulcore : une famille d'objets, ou une de ses voies ── */
const VA = { Shade: "Light, Medium", Bastion: "Medium, Heavy", Aegis: "Any armor" }, FAMILLE = { weapon: "Weapon", armor: "Armor", body: "Body", wondrous: "Wondrous" }, TIENT = { weapon: "Any weapon", armor: "Armor, Shield", body: "The body", wondrous: "Any other item" };
const minus = (t) => (t ? t[0].toLowerCase() + t.slice(1) : "");
const don = (rang) => (b) => `**${rang}, ${b.name}.** ${[b.when, b.uses && minus(b.uses), b.dur && !/^Instantaneous$/.test(b.dur) && minus(b.dur)].filter(Boolean).join(", ")}. ${b.text}`.replace(/permanent, always on\. /i, "Always on. ");
export function soulcore({ voie, famille, S }) {
  const v = voie && S.paths[voie], f = v ? v.family : famille, F = S.families[f] || {};
  const eveils = "**Awakenings.** A minor boost at 3 SP, a major at 5, one of each at 7 and at 9, an Artifact awakening at 11.";
  const corpsV = v ? [v.tag, eveils, ...(v.minor || []).map(don("Minor")), ...(v.major || []).map(don("Major")), `**Edge.** At 9 SP, +2 to one skill (${v.skills.join(", ")}) or to two different tools (${v.tools.join(", ")}).`, ...(voie === "Bastion" ? ["**Shield.** Bastion also fits a shield."] : [])]
    : [F.tag, `**Paths.** ${(F.paths || []).join(", ")}. One is chosen, and it opens its own boosts.`, eveils, ...(F.minor || []).map(don("Minor")), ...(F.major || []).map(don("Major")), ...(S.rules?.limits?.[f] ? [`**Limits.** ${S.rules.limits[f]}`] : [])];
  return base("soulcore", { nom: v ? voie : F.name || famille, src: "FHD" }, { sub: v ? `${F.name || FAMILLE[f]}, path` : "Item family", facts: { Family: FAMILLE[f], Fits: (v && VA[voie]) || TIENT[f], "Awakens at": "3 SP", "Edge at": "9 SP" }, tags: v ? v.skills.slice(0, 3) : [], body: corpsV.filter(Boolean) });
}

/* ── le rituel noir ── */
const premier = (t) => Number(/^\s*(\d+)/.exec(t || "")?.[1]) || 0, dit = (l, k) => l.find(([c]) => cle(c) === cle(k))?.[1] || "";
export function rituel(o) {
  const l = o.faits || [], n = o.niveau || premier(dit(l, "Level")), monte = n && (o.a > n || /\+\d/.test(dit(l, "Level")) || o.plus), suite = monte ? "+" : "", pas = /steps? of (.+?)$/.exec(dit(l, "Lead check"))?.[1] || "", mene = /^(Arcana|Religion)/.exec(dit(l, "Lead check"))?.[1] || "", duree = /^(\d+ (?:hours?|minutes?|days?|year)|All but eternal)/.exec(dit(l, "Duration"))?.[1] || "", cout = dit(l, "Components");
  const court = { "All but eternal": "Lasting" }, sauf = new Set(["Lead check"].map(cle));
  return base("ritual", { nom: o.nom, src: "FHD" }, { sub: mene ? `Led with ${mene}` : o.sous || "", facts: { Level: n ? (o.a > n ? `${n} to ${o.a}` : `${n}${suite}`) : /^Half/.test(dit(l, "Level")) ? "Half" : "", Grimoire: case1((dit(l, "Grimoire").match(/^(Rare|Very Rare|Legendary)/) || [""])[0]), "Lead DC": n ? `${12 + n}${suite}` : "", "Dance DC": n ? `${8 + Math.floor(n / 2)}${suite}` : "", Step: pas.replace("minutes", "min").replace("minute", "min"), Duration: court[duree] || duree.replace("minutes", "min"), "Failed step": n ? `${n}d10${suite}` : "", Components: /^None/.test(cout) ? "None" : cout ? case1(cout) : "" },
    tags: o.tags || [], body: [o.quoi, ...l.filter(([k, t]) => !sauf.has(cle(k)) && !(cle(k) === "level" && /^\d+$/.test(t)) && !(cle(k) === "components" && /^None/.test(t))).map(([k, t]) => `**${k}.** ${t.replace(/\.?$/, ".")}`), ...(o.suite || [])].filter(Boolean) });
}
