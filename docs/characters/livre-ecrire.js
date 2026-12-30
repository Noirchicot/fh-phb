/* ══ ÉCRIRE UNE ESPÈCE, UNE SOUS-CLASSE, UNE CLASSE ═════════════════════════════
   Eric, 30/12 : « Pouvoir enrichir livre de campagne à la main bien, c'est un livre à part entière. »
   livre.js tient les pages, les brouillons et l'envoi ; ce fichier sait ce que ces trois genres demandent. Un brouillon est à plat, en
   mots simples ; `enLigne` en fait ce que le serveur lit (fh-worker, src/book.js), et `enBrouillon` refait le chemin inverse.
   ⭐ Une ligne qui existe garde tout ce que ces pages ne montrent pas (`d.garde`) : corriger un mot ne perd rien. */
import { btn, el } from "./ui.js";
import { N } from "./regles-jeu.js";
import { COMPETENCES, OUTILS } from "./faits.js";
import { courtDe, legende, sourceDuLivre } from "./sources.js";

export const GRANDS = ["species", "subclass", "class"], NOMS = { species: "species", subclass: "subclass", class: "class" };
const AB = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };
const TYPES = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
const slug = (t) => t.normalize("NFD").replace(/\p{M}|[’']/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "line";
const grand = (m) => m[0].toUpperCase() + m.slice(1), clean = (t) => String(t ?? "").replace(/\s+/g, " ").trim(), nombre = (v) => Number(v) || 0;
/* une compétence se nomme ici comme sur la fiche ; son id est celui du SRD quand elle y est */
const COMPS = Object.entries(COMPETENCES).filter(([n]) => n !== "Perception").map(([n, x]) => ({ n, srd: x[3] || "", id: x[3] ? `srd:skill:en:${slug(x[3])}` : `fh:skill:en:${slug(n)}` }));
const outilId = (n) => `srd:tool:en:${n.replace(/[’']/g, "-").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
/* les noms d'une liste écrite à la main : une virgule, un point-virgule ou une ligne entre deux */
const noms = (t) => [...new Set(String(t || "").split(/[,;\n]+/).map(clean).filter(Boolean))];

/* ── un trait, une capacité ── */
const neuve = (kind) => ({ nom: "", niveau: kind === "species" ? 1 : kind === "class" ? 1 : 3, texte: "", fois: "", repos: "long", prend: "", sorts: "" });
const FOIS = { species: ["1", "2", "3", "pb"], subclass: ["1", "2", "3", "pb", ...Object.keys(AB)], class: ["1", "2", "3", ...Object.keys(AB)] };
const ditFois = (v) => (v === "" ? "As often as they like" : v === "tel" ? "As it is written" : v === "pb" ? "Proficiency Bonus" : AB[v] ? `${v.toUpperCase()} modifier` : v === "1" ? "Once" : v === "2" ? "Twice" : `${v} times`);
const PREND = [["", "Nothing special"], ["action", "An action"], ["bonus", "A Bonus Action"], ["reaction", "A Reaction"]];
const PB = { base: 2, plus_one_at_levels: [5, 9, 13, 17] };
const lisFois = (m) => (m?.fixed && m.fixed < 4 ? String(m.fixed) : m?.proficiency === 1 || (m?.base === 2 && String(m.plus_one_at_levels) === "5,9,13,17") ? "pb" : m?.ability && (m.min ?? m.minimum) === 1 ? m.ability : m ? "tel" : "");
const maxDe = (kind, x) => (x.fois === "tel" ? x.max : x.fois === "pb" ? (kind === "species" ? PB : { proficiency: 1 }) : AB[x.fois] ? { ability: x.fois, ...(kind === "class" ? { minimum: 1 } : { min: 1 }) } : { fixed: Number(x.fois) });
const sortsDits = (t) => { const l = {}; for (const ligne of String(t || "").split(/\n+/).filter((x) => x.trim())) { const m = /^\s*(\d+)\s*[:.]\s*(.+)$/.exec(ligne); if (!m || m[1] < 3 || m[1] > 20) return null; l[m[1]] = noms(m[2]); } return l; };

/* ── un brouillon neuf ── */
export function vide(kind) {
  const tous = { entrees: [], ouverte: null, garde: {}, needs: "" };
  if (kind === "species") return { ...tous, taille: "medium", creature: "Humanoid", vitesse: 30, vision: 0, resistances: [], base: 2, ca: 0, points: 0 };
  if (kind === "subclass") return { ...tous, classe: "" };
  return { ...tous, de: 8, prim: [], ou: false, saves: [], armures: "None", armes: "Simple weapons", outils: "", comps: [], nComps: 2, libres: 10, lies: 2, liesOutils: 0, seconde: "", depart: "",
    magie: "", carac: "", tours: 0, sorts: "", sousA: [6, 10, 14], tel: false };
}
/** Une ligne du livre, telle que le serveur la garde, remise en brouillon. */
export function enBrouillon(kind, d) {
  const r = { ...vide(kind), needs: d.needs || "" };
  if (kind === "species") {
    const tard = new Map((d.trait_levels || []).map((x) => [x.trait, x.level])), u = new Map((d.trait_uses || []).map((x) => [x.trait, x]));
    return { ...r, taille: d.size_choice ? "either" : d.size_key || "medium", creature: d.creature_type, vitesse: d.speed_ft, vision: d.senses?.find((x) => x.id === "darkvision")?.range_ft || 0, resistances: d.resistances || [], base: d.destiny?.base ?? 2, ca: d.armor_class_bonus?.value || 0,
      points: d.skill_points?.by_level?.[1] || 0, garde: { taille: d.size_choice ? "either" : d.size_key, size: d.size, size_choice: d.size_choice?.options.map((o) => ({ id: o.id, said: o.extrait })), spells: d.spells, granted_skill_budget: d.granted_skill_budget },
      entrees: d.traits.map((t) => ({ ...neuve(kind), nom: t.name, texte: t.text, niveau: tard.get(t.id) || 1, points: d.skill_points?.trait === t.id, ...lu(u.get(t.id), u.get(t.id)?.action?.economy) })) };
  }
  if (kind === "subclass") return { ...r, classe: d.class_keys[0], entrees: d.features.map((f) => ({ ...neuve(kind), nom: f.name, texte: f.text, niveau: f.level, sorts: Object.entries(f.spells || {}).map(([n, l]) => `${n}: ${l.join(", ")}`).join("\n"), ...lu(f.uses, f.action) })) };
  const u = new Map((d.resource_uses || []).map((x) => [x.feature, x])), rangs = d.levels[19].spell_slots.filter(Boolean).length;
  return { ...r, de: d.hit_die, prim: d.primary_ability_keys, ou: d.primary_ability_mode === "any", saves: d.saving_throw_keys, armures: d.armor_training, armes: d.weapon_proficiencies, outils: d.tool_proficiencies === "None" ? "" : d.tool_proficiencies,
    comps: COMPS.filter((c) => d.fh.skills.includes(c.id)).map((c) => c.n), nComps: d.skill_choice.count, libres: d.fh.points.free, lies: d.fh.points.skills, liesOutils: d.fh.points.tools, seconde: d.multiclass, depart: d.starting_equipment,
    magie: rangs ? "tel" : "", carac: d.spellcasting_ability_key || "", tours: d.levels[0].resources.cantrips || 0, sorts: (d.spell_list || []).join(", "), sousA: d.levels.filter((x) => x.features.includes("Subclass feature")).map((x) => x.level), tel: Boolean(rangs),
    garde: { levels: d.levels, resource_columns: d.resource_columns, siens: d.features.map((f) => [f.level, f.name]), outils: d.tool_proficiencies, granted_tool_ids: d.granted_tool_ids, feature_choices: d.feature_choices, subclasses: d.subclasses, fh: d.fh, depuis: d.skill_choice.from, comps: COMPS.filter((c) => d.fh.skills.includes(c.id)).map((c) => c.n), usages: d.resource_uses },
    entrees: d.features.map((f) => ({ ...neuve(kind), nom: f.name, texte: f.description, niveau: f.level, ...lu(u.get(f.name), u.get(f.name)?.action?.economy) })) };
}
const lu = (u, eco) => ({ ...(u ? { fois: lisFois(u.max), max: u.max, repos: u.recharge } : {}), prend: PREND.some(([v]) => v === eco) ? eco : "" });

/* ── ce qui part au serveur ── */
const besoin = (d) => (d.needs ? { needs: d.needs } : {});
export function enLigne(kind, d) { return kind === "species" ? espece(d) : kind === "subclass" ? sousClasse(d) : classe(d); }
function espece(d) {
  const ids = []; for (const x of d.entrees) { let s = slug(x.nom); for (let n = 2; ids.includes(s); n++) s = `${slug(x.nom)}-${n}`; ids.push(s); }
  const deux = "Medium or Small, chosen when you take this species", meme = d.garde.taille === d.taille, i = d.entrees.findIndex((x) => x.points), k = i >= 0 ? i : Math.max(0, d.entrees.findIndex((x) => /skill|tool/i.test(x.texte)));
  return { creature_type: d.creature, speed_ft: nombre(d.vitesse), darkvision_ft: nombre(d.vision), destiny_base: nombre(d.base), resistances: d.resistances, ...besoin(d),
    ...(d.taille === "either" ? { size: meme ? d.garde.size : deux, size_choice: (meme && d.garde.size_choice) || [{ id: "medium", said: "Medium" }, { id: "small", said: "Small" }] } : { size_key: d.taille, ...(meme && d.garde.size ? { size: d.garde.size } : {}) }),
    ...(nombre(d.ca) ? { armor_class_bonus: nombre(d.ca) } : {}), ...(nombre(d.points) ? { skill_points: { trait: ids[k], points: nombre(d.points) } } : {}), ...(d.garde.spells ? { spells: d.garde.spells } : {}), ...(d.garde.granted_skill_budget ? { granted_skill_budget: d.garde.granted_skill_budget } : {}),
    traits: d.entrees.map((x) => ({ name: x.nom, text: x.texte, ...(nombre(x.niveau) > 1 ? { level: nombre(x.niveau) } : {}) })),
    trait_uses: d.entrees.map((x, j) => x.fois && { trait: ids[j], max: maxDe("species", x), recharge: x.repos, ...(x.prend ? { economy: x.prend } : {}) }).filter(Boolean) };
}
const sousClasse = (d) => ({ class_keys: [d.classe], ...besoin(d), features: d.entrees.map((x) => { const s = sortsDits(x.sorts); return { level: nombre(x.niveau), name: x.nom, text: x.texte, ...(x.fois ? { uses: { max: maxDe("subclass", x), recharge: x.repos } } : {}), ...(x.prend ? { action: x.prend } : {}), ...(s && Object.keys(s).length ? { spells: s } : {}) }; }) });

const ASI = "Ability Score Improvement", SUITE = [ASI, "Subclass feature"];
/** Les capacités que toute classe a, quand on ne les a pas écrites : elles se corrigent ensuite comme les autres. */
function communes(d, nom) {
  const a = (mot) => d.entrees.some((x) => mot.test(x.nom)), l = [], e = (niveau, n, texte) => l.push({ ...neuve("class"), nom: n, niveau, texte });
  if (d.magie && !a(/^Spellcasting$/)) e(1, "Spellcasting", `You cast ${nom} spells with ${AB[d.carac]}. Each morning, after a Long Rest, you choose the spells you prepare, from the whole ${nom} list and of a level you have slots for. Your slots come back on a Long Rest.`);
  if (!a(/Subclass$/)) e(3, `${nom} Subclass`, `You choose a ${nom} subclass. It gives you features now and at later ${nom} levels.`);
  if (!a(/^Ability Score Improvement$/)) e(4, ASI, `You gain the Ability Score Improvement feat, or another feat you qualify for. You gain one again at ${nom} levels 8, 12 and 16.`);
  if (!a(/^Epic Boon$/)) e(19, "Epic Boon", "You gain an Epic Boon feat, or another feat you qualify for.");
  return l;
}
/** Les emplacements, les sorts préparés et les tours : ceux du Cleric pour un lanceur entier, ceux du Paladin pour un demi. */
const magieA = (d, n) => { const plein = d.magie === "full", ligne = N.classes[plein ? "Cleric" : "Paladin"].niv[n - 1], tours = nombre(d.tours) && nombre(d.tours) + (plein ? (n >= 4) + (n >= 10) : (n >= 10) + (n >= 14)); return { resources: { cantrips: tours || null, prepared_spells: ligne.sorts }, spell_slots: Array.from({ length: plein ? 9 : 5 }, (_, i) => ligne.slots[i] || 0) }; };
function classe(d) {
  const nom = clean(d.name), entrees = [...d.entrees, ...communes(d, nom)].sort((a, b) => a.niveau - b.niveau), garde = d.magie === "tel" || (d.garde.levels && !d.magie && !d.tel), comps = d.garde.comps && String(d.garde.comps) === String(d.comps) ? null : COMPS.filter((c) => d.comps.includes(c.n));
  const levels = Array.from({ length: 20 }, (_, i) => { const n = i + 1, vieux = d.garde.levels?.[i], /* ce que sa table répète (une carac de plus aux niveaux 8, 12 et 16) n'a pas de texte à lui : il reste */
      autres = vieux ? vieux.features.filter((x) => x !== SUITE[1] && !d.garde.siens.some(([m, y]) => m === n && y === x) && (entrees.some((e) => e.nom === x) || !d.garde.siens.some(([, y]) => y === x))) : [8, 12, 16].includes(n) ? [ASI] : [];
    return { level: n, proficiency_bonus: 2 + Math.floor(i / 4), features: [...entrees.filter((x) => nombre(x.niveau) === n).map((x) => x.nom), ...autres, ...(d.sousA.includes(n) ? [SUITE[1]] : [])], ...(garde ? { resources: vieux.resources, spell_slots: vieux.spell_slots } : d.magie ? magieA(d, n) : { resources: {}, spell_slots: [] }) }; });
  const srd = d.garde.depuis && !comps ? d.garde.depuis : comps.filter((c) => c.srd).map((c) => c.id), outils = noms(d.outils), connus = outils.filter((n) => OUTILS[n.replace(/'/g, "’")]), memes = d.garde.outils && clean(d.outils || "None") === d.garde.outils;
  const armure = /None/.test(d.armures) ? "" : d.armures.replace(/^Light, Medium, and Heavy/, "Light and Medium"), parle = d.comps.length && [...new Set(srd)].map((id) => COMPS.find((c) => c.id === id)?.srd).filter(Boolean);
  return { hit_die: nombre(d.de), primary_ability_keys: d.prim, primary_ability_mode: d.ou && d.prim.length > 1 ? "any" : "all", saving_throw_keys: d.saves, ...(d.magie ? { spellcasting_ability_key: d.carac } : {}), ...besoin(d),
    skill_choice: { count: nombre(d.nComps), from: srd }, skill_proficiencies: `Choose ${d.nComps}: ${parle.slice(0, -1).join(", ")}${parle.length > 1 ? ", or " : ""}${parle.at(-1)}`, weapon_proficiencies: d.armes, armor_training: d.armures, tool_proficiencies: clean(d.outils) || "None",
    starting_equipment: clean(d.depart) || "Choose A or B: (A) Dagger, Explorer’s Pack, and 10 GP; or (B) 75 GP", multiclass: clean(d.seconde) || `Hit Point Die${armure ? ` and training with ${armure}${/armor/.test(armure) ? "" : " armor"}` : ""}`,
    granted_tool_ids: memes ? d.garde.granted_tool_ids : connus.map((n) => outilId(n)), feature_choices: memes ? d.garde.feature_choices : [], features: entrees.map((x) => ({ level: nombre(x.niveau), name: x.nom, text: x.texte })), levels,
    resource_columns: garde ? d.garde.resource_columns : d.magie ? [...(nombre(d.tours) ? [{ key: "cantrips", label: "Cantrips" }] : []), { key: "prepared_spells", label: "Prepared Spells" }] : [],
    resource_uses: entrees.filter((x) => x.fois).map((x) => ({ id: slug(x.nom), ...(d.garde.usages?.find((u) => u.feature === x.nom) || {}), feature: x.nom, max: maxDe("class", x), recharge: x.repos, ...(x.prend ? { action: { economy: x.prend, category: "utility" } } : { action: undefined }) })),
    spell_list: d.magie ? noms(d.sorts) : [], subclasses: d.garde.subclasses || [],
    fh: { points: { free: nombre(d.libres), skills: nombre(d.lies), tools: nombre(d.liesOutils) }, skills: comps ? comps.map((c) => c.id) : d.garde.fh.skills, blurb: d.garde.fh?.blurb || clean(d.description).slice(0, 590) || `${nom}, a class of this campaign.`, ...(d.garde.fh?.lore ? { lore: d.garde.fh.lore } : {}) } };
}

/* ── les pages ── */
/** @param o ce que livre.js prête : { d, encore, c (la campagne), classes (les noms des classes qu'on peut nommer) }
    @returns {[string, () => any[], () => string][]} le titre, son dessin, ce qui manque ; la page des traits rend aussi `ouverte` */
export function pages(kind, { d, encore, c, classes }) {
  const saisie = (o, titre, champ, attrs = {}, aide) => { const i = el(attrs.rows ? "textarea" : "input", { autocomplete: "off", ...attrs, ...(attrs.rows ? {} : { value: o[champ] }) }); if (attrs.rows) i.value = o[champ]; i.addEventListener("input", (e) => { o[champ] = e.target.value; }); return el("label", { cls: "champ" }, titre, i, aide && el("small", {}, aide)); };
  const choisi = (o, titre, champ, liste, apres) => { const s = el("select", {}, liste.map(([v, m]) => el("option", { value: v, selected: String(v) === String(o[champ]) }, m))); s.addEventListener("change", (e) => { o[champ] = e.target.value; apres?.(); }); return el("label", { cls: "champ" }, titre, s); };
  const jetons = (liste, champ) => el("div", { cls: "voies" }, liste.map(([v, m]) => el("button", { type: "button", cls: "lc-o", "aria-pressed": String(d[champ].includes(v)), on: () => encore({ [champ]: liste.map(([x]) => x).filter((x) => (x === v) !== d[champ].includes(x)) }) }, m)));
  const paire = (...k) => el("div", { cls: "paire" }, k), H = (t) => el("h4", {}, t), n = (a, b, dit = String) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, dit(a + i)]);
  /* Eric, 30/12 : « uniquement si Eberron » : une ligne peut attendre qu'un livre soit ouvert */
  const livres = [...new Map([...(c.books || []).filter((b) => !b.own).map((b) => [b.id, `${courtDe(b)}, ${legende(sourceDuLivre(b.id, b.name))}`]), ...(d.needs ? [[d.needs, legende(sourceDuLivre(d.needs, d.needs))]] : [])])];
  const ouvre = () => (livres.length ? choisi(d, "Offered", "needs", [["", "Always"], ...livres.map(([v, m]) => [v, `Only while ${m} is open`])]) : null);
  const mot = kind === "species" ? "trait" : "feature";

  const liste = [kind === "species" ? "Its traits" : "Its features", () => {
    const x = d.ouverte?.x;
    if (!x) return [d.entrees.length ? el("div", { cls: "long" }, el("ul", { cls: "p lignes traits" }, d.entrees.map((y, i) => [y, i]).sort(([a, i], [b, j]) => a.niveau - b.niveau || i - j).map(([y, i]) => el("li", {}, el("span", {}, el("b", {}, y.nom), el("small", {}, [(kind !== "species" || nombre(y.niveau) > 1) && `Level ${y.niveau}`, y.fois && `${ditFois(y.fois)}, back on a ${grand(y.repos)} Rest`, PREND.find(([v]) => v && v === y.prend)?.[1]].filter(Boolean).join(" · ") || "Always there")), btn("Edit", "", () => encore({ ouverte: { i, x: { ...y } } })))))) : el("p", { cls: "aide" }, kind === "class" ? "Write what this class can do, level by level. Its subclass at level 3, the ability scores at levels 4, 8, 12 and 16, and the Epic Boon at 19 come by themselves." : kind === "species" ? "Write what this species can do, one trait at a time." : "Write what this subclass gives, one feature at a time, from level 3."),
      btn(`Add a ${mot}`, "", () => encore({ ouverte: { i: null, x: neuve(kind) } }))];
    return [paire(saisie(x, "Name", "nom", { maxlength: 60, autocapitalize: "words" }), choisi(x, kind === "species" ? "From character level" : "At level", "niveau", n(kind === "subclass" ? 3 : 1, 20)),
        choisi(x, "How often", "fois", [["", ditFois("")], ...FOIS[kind].map((v) => [v, ditFois(v)]), ...(x.fois === "tel" ? [["tel", ditFois("tel")]] : [])], () => encore()), choisi(x, "It takes", "prend", PREND), x.fois && choisi(x, "It comes back on", "repos", [["short", "A Short or Long Rest"], ["long", "A Long Rest"]])),
      saisie(x, "What it does", "texte", { rows: 5, maxlength: 3900 }, "In your own words, not copied from its book."), kind === "subclass" && saisie(x, "Spells it keeps prepared, if any", "sorts", { rows: 2, placeholder: "3: Bless, Shield of Faith" }, "One line per class level: 3: Bless, Shield of Faith"),
      d.ouverte.i !== null && btn(`Remove this ${mot}`, "ko", () => encore({ entrees: d.entrees.filter((_, i) => i !== d.ouverte.i), ouverte: null }))];
  }, () => (d.entrees.length ? "" : `Add at least one ${mot}.`)];
  /** la petite page ouverte dans celle-là : `referme` la garde ou l'oublie */
  liste.ouverte = () => Boolean(d.ouverte); liste.referme = (garder) => {
    const { i, x } = d.ouverte || {}; if (!garder) return encore({ ouverte: null });
    x.nom = clean(x.nom); if (!x.nom) return encore({}, `Give this ${mot} a name.`); if (!x.texte.trim()) return encore({}, "Say what it does."); if (d.entrees.some((y, j) => j !== i && y.nom.toLowerCase() === x.nom.toLowerCase())) return encore({}, `There is already a ${mot} called ${x.nom}.`);
    if (kind === "subclass" && !sortsDits(x.sorts)) return encore({}, "Its spells are written 3: Bless, Shield of Faith, one line per level from 3.");
    encore({ entrees: i === null ? [...d.entrees, x] : d.entrees.map((y, j) => (j === i ? x : y)), ouverte: null }); };
  const texte = ["What it is", () => [saisie(d, "In a few lines", "description", { rows: 6, maxlength: 3900 }, "What a player reads first. In your own words.")], () => ""];

  if (kind === "species") return [["Its body", () => [paire(choisi(d, "Size", "taille", [["medium", "Medium"], ["small", "Small"], ["either", "Either"]]), choisi(d, "Speed", "vitesse", [...new Set([25, 30, 35, 40, nombre(d.vitesse)])].sort((a, b) => a - b).map((v) => [v, `${v} feet`])),
      choisi(d, "Darkvision", "vision", [...new Set([0, 60, 90, 120, nombre(d.vision)])].sort((a, b) => a - b).map((v) => [v, v ? `${v} feet` : "None"])), choisi(d, "Bonus to AC", "ca", n(0, 3, (v) => (v ? `+${v}` : "None")))),
      H("It resists"), jetons(TYPES.map((t) => [t, grand(t)]), "resistances")], () => ""],
    ["At this table", () => [paire(saisie(d, "Creature type", "creature", { maxlength: 40 }), choisi(d, "Destiny Base", "base", n(0, 6)), choisi(d, "Free skill points at creation", "points", n(0, 9)), ouvre())], () => ""], liste, texte];
  if (kind === "subclass") return [["Its class", () => [choisi(d, "It is a subclass of", "classe", [["", "Choose"], ...[...new Set([...classes, d.classe].filter(Boolean))].map((k) => [k, k])]), ouvre()], () => (d.classe ? "" : "Choose its class.")], liste, texte];

  const ARMURES = ["None", "Light armor", "Light armor and Shields", "Light and Medium armor and Shields", "Light, Medium, and Heavy armor and Shields"], ARMES = ["Simple weapons", "Simple and Martial weapons"], avec = (l, v) => [...new Set([...l, v])].map((x) => [x, x]);
  const prends = async (k) => { const S = (await import("./listes.js")).default, l = Object.entries(S).filter(([, e]) => !e.fh && e.de_?.includes(k)).map(([x]) => x); encore({ sorts: noms([d.sorts, l.join(",")].join(",")).sort((a, b) => a.localeCompare(b)).join(", ") }); };
  return [["Its numbers", () => [paire(choisi(d, "Hit Die", "de", [6, 8, 10, 12].map((v) => [v, `d${v}`])), ouvre()), H("Its main ability"), jetons(Object.entries(AB), "prim"), d.prim.length > 1 && el("div", { cls: "voies" }, [[false, "All of them"], [true, "Any of them"]].map(([v, m]) => el("button", { type: "button", cls: "lc-o", "aria-pressed": String(d.ou === v), on: () => encore({ ou: v }) }, m))),
      H("Its two saving throws"), jetons(Object.entries(AB), "saves")], () => (!d.prim.length ? "Choose its main ability." : d.saves.length !== 2 ? "Choose two saving throws." : "")],
    ["What it is trained in", () => [choisi(d, "Armor", "armures", avec(ARMURES, d.armures)), choisi(d, "Weapons", "armes", avec(ARMES, d.armes)), saisie(d, "Tools", "outils", { maxlength: 300, placeholder: "Thieves’ Tools, or nothing" }), saisie(d, "What a character starts with", "depart", { maxlength: 480, placeholder: "Choose A or B: (A) Dagger, Explorer’s Pack, and 10 GP; or (B) 75 GP" }, "Keep this way of writing it: the builder reads it.")], () => ""],
    ["Its skills", () => [el("div", { cls: "long" }, jetons(COMPS.map((k) => [k.n, k.n]).sort(([a], [b]) => a.localeCompare(b)), "comps")), paire(choisi(d, "Free points", "libres", n(0, 20)), choisi(d, "Points bound to these", "lies", n(0, 9)), choisi(d, "Points bound to tools", "liesOutils", n(0, 9)), choisi(d, "Skills in a plain 5E game", "nComps", n(1, 6)))], () => (COMPS.filter((k) => k.srd && d.comps.includes(k.n)).length < nombre(d.nComps) ? `Choose at least ${d.nComps} of the skills a plain 5E game has too.` : "")],
    ["Its magic", () => [paire(choisi(d, "It casts", "magie", [["", "No spells"], ...(d.tel ? [["tel", "As its table says"]] : []), ["half", "Up to level 5"], ["full", "Up to level 9"]], () => encore()), d.magie && choisi(d, "With", "carac", [["", "Choose"], ...Object.entries(AB)]), ["half", "full"].includes(d.magie) && choisi(d, "Cantrips at level 1", "tours", n(0, 4))),
      ...(d.magie ? [saisie(d, "Its spell list", "sorts", { rows: 4 }, "Names, with a comma between two. A name no open book has stays silent."), el("p", { cls: "aide" }, "Add the whole list of"), el("div", { cls: "voies" }, ["Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"].map((k) => el("button", { type: "button", cls: "lc-o", on: () => prends(k) }, k)))] : []),
      H("Its subclass gives more at"), jetons(n(5, 18).filter(([v]) => ![8, 12, 16].includes(v)), "sousA")], () => (d.magie && !d.carac ? "Choose the ability it casts with." : d.magie && !noms(d.sorts).length ? "Give it a spell list." : "")],
    liste, ["As a second class", () => [saisie(d, "What it gives", "seconde", { rows: 3, maxlength: 480 }, "Left empty: its Hit Point Die and its training, without Heavy armor.")], () => ""], texte];
}
