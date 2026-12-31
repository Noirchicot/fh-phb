/* ══ CE QUE LA FICHE SAIT COMPTER ═══════════════════════════════════════════════
   Le texte d'une capacité vient des règles (niveaux.js) ou d'un livre de la campagne. Ici, ce qu'elle a de vivant sur
   la fiche : l'action qu'elle prend, ses dés, son compteur et ce qu'un repos court en rend, les sorts qu'elle donne.
   Une capacité absente d'ici garde son texte, sans bouton.

   x : { n: niveau dans la classe, m: modificateurs, t: ligne de la table, pb, sous }
   → { o: options du trait, r: [clé, nom, maximum, rendu par un repos court, mot de la bande], s: [[sort, compteur ou "atwill"]] } */
const A = "Action", B = "Bonus Action", R = "Reaction", FOR = 0, DEX = 1, CON = 2, INT = 3, SAG = 4, CHA = 5;
const fois = (x, i) => Math.max(1, x.m[i]), nombre = (t) => Number(/\d+/.exec(t)?.[0] || 0), des = (t) => /(\d*)d(\d+)/i.exec(t).slice(1).map((n) => Number(n || 1));
const une = (cle, nom, sr = 0) => [cle, nom, 1, sr], toutes = (cle, nom, n, mot) => [cle, nom, n, n, mot];
const rage = (x) => nombre(x.t.dit["Rage damage"]);

export const SAIT = {
  Artificer: {
    "Tinker’s Magic": (x) => ({ o: { a: A }, r: ["tinker-s-magic", "Tinker’s Magic", fois(x, INT), 0, "Tinker"] }), "Magic Item Tinker": () => ({ o: { a: B }, r: une("drain", "Drain an item"), plus: [une("transmute", "Transmute an item")] }),
    "Flash of Genius": (x) => ({ o: { a: R }, r: ["flash-of-genius", "Flash of Genius", fois(x, INT), x.n >= 20 ? fois(x, INT) : x.n >= 14 ? 1 : 0, "Genius"] }), "Spell-Storing Item": (x) => ({ o: { a: A }, r: ["spell-storing", "Spell-Storing Item", 2 * fois(x, INT), 0] })
  },
  Barbarian: {
    Rage: (x) => ({ o: { a: B, rage: 1 }, r: ["rage", "Rage", x.t.res.Rage, 1, "Rage"] }),
    Frenzy: (x) => ({ o: { roll: [rage(x), 6, 0, "extra damage"] } }), Retaliation: () => ({ o: { a: R } }), "Intimidating Presence": () => ({ o: { a: B }, r: une("presence", "Intimidating Presence") }),
    "Persistent Rage": (x) => ({ o: { rend: ["rage", x.t.res.Rage] }, r: une("persist", "Persistent Rage") })
  },
  Bard: {
    "Bardic Inspiration": (x) => ({ o: { a: B, roll: [1, des(x.t.dit["Bardic die"])[1], 0, "Bardic Inspiration"] }, r: ["bardic", "Bardic Inspiration", fois(x, CHA), x.n >= 5 ? fois(x, CHA) : 0, "Inspiration"] }),
    Countercharm: () => ({ o: { a: R } }), "Cutting Words": (x) => ({ o: { a: R, res: "bardic", roll: [1, des(x.t.dit["Bardic die"])[1], 0, "taken off the roll"] } }),
    "Tactical Precision": () => ({ o: { res: "bardic" } }), "Eagle's Eye": () => ({ o: { a: R, res: "bardic" } }), "Words of Creation": () => ({ s: [["Power Word Heal"], ["Power Word Kill"]] })
  },
  Cleric: {
    "Channel Divinity": (x) => ({ o: { a: A }, r: ["cd", "Channel Divinity", x.t.res["Channel Divinity"], 1, "Channel"] }), "Preserve Life": () => ({ o: { a: A, res: "cd" } }),
    "Divine Intervention": () => ({ o: { a: A }, r: une("di", "Divine Intervention") }), "Blessed Healer": () => ({})
  },
  Druid: {
    Druidic: () => ({ s: [["Speak with Animals"]] }), "Wild Shape": (x) => ({ o: { a: B, temp: x.sous === "Circle of the Moon" ? 3 * x.n : x.n }, r: ["ws", "Wild Shape", x.t.res["Wild Shape"], 1, "Wild Shape"] }),
    "Wild Companion": () => ({ o: { a: A, res: "ws" } }), "Wild Resurgence": () => ({ r: une("wr", "Wild Resurgence, a slot") }), "Land’s Aid": (x) => ({ o: { a: A, res: "ws", roll: [x.n >= 14 ? 4 : x.n >= 10 ? 3 : 2, 6, 0, "Necrotic, or healing"] } }),
    "Natural Recovery": () => ({ r: une("ns", "Natural Recovery, slots"), plus: [une("nr", "A circle spell, no slot")] }), Archdruid: () => ({ r: une("archi", "Nature Magician") })
  },
  Fighter: {
    "Second Wind": (x) => ({ o: { a: B, heal: [1, 10, x.n] }, r: ["sw", "Second Wind", x.t.res["Second Wind"], 1, "Second Wind"] }), "Action Surge": (x) => ({ r: toutes("surge", "Action Surge", x.n >= 17 ? 2 : 1, "Surge") }),
    "Tactical Mind": () => ({ o: { res: "sw", roll: [1, 10, 0, "added to the check"] } }), Indomitable: (x) => ({ r: ["indom", "Indomitable", x.n >= 17 ? 3 : x.n >= 13 ? 2 : 1, 0, "Indomitable"] })
  },
  Monk: {
    "Monk’s Focus": (x) => ({ r: toutes("focus", "Focus Points", x.t.res["Focus Points"], "Focus") }), "Uncanny Metabolism": (x) => ({ o: { roll: [1, des(x.t.dit["Martial arts"])[1], x.n, "healing"], rend: ["focus", x.t.res["Focus Points"]] }, r: une("metab", "Uncanny Metabolism") }),
    "Deflect Attacks": (x) => ({ o: { a: R, roll: [1, 10, x.m[DEX] + x.n, "damage taken off"] } }), "Slow Fall": () => ({ o: { a: R } }), "Stunning Strike": () => ({ o: { res: "focus" } }), "Superior Defense": () => ({ o: { res: "focus", cout: 3 } }),
    "Wholeness of Body": (x) => ({ o: { a: B, heal: [1, des(x.t.dit["Martial arts"])[1], x.m[SAG]] }, r: ["whole", "Wholeness of Body", fois(x, SAG), 0, "Wholeness"] }), "Quivering Palm": () => ({ o: { res: "focus", cout: 4 } })
  },
  Paladin: {
    "Lay On Hands": (x) => ({ o: { a: B }, r: ["loh", "Lay On Hands, points", 5 * x.n, 0] }), "Paladin’s Smite": () => ({ r: une("smite", "Divine Smite, no slot"), s: [["Divine Smite", "smite"]] }), "Channel Divinity": (x) => ({ o: { a: B }, r: ["cd", "Channel Divinity", x.t.res["Channel Divinity"], 1, "Channel"] }),
    "Faithful Steed": () => ({ r: une("steed", "Find Steed, no slot"), s: [["Find Steed", "steed"]] }), "Abjure Foes": () => ({ o: { a: A, res: "cd" } }), "Sacred Weapon": () => ({ o: { res: "cd" } }), "Holy Nimbus": () => ({ o: { a: B }, r: une("nimbe", "Holy Nimbus") })
  },
  Ranger: {
    "Favored Enemy": (x) => ({ r: ["fe", "Hunter’s Mark, no slot", x.t.res["Favored Enemy"], 0, "Hunter’s Mark"], s: [["Hunter’s Mark", "fe"]] }), "Tireless": (x) => ({ o: { a: A, roll: [1, 8, fois(x, SAG), "temporary Hit Points"] }, r: ["tireless", "Tireless", fois(x, SAG), 0, "Tireless"] }),
    "Nature’s Veil": (x) => ({ o: { a: B }, r: ["veil", "Nature’s Veil", fois(x, SAG), 0, "Nature’s Veil"] }), "Superior Hunter’s Defense": () => ({ o: { a: R } })
  },
  Rogue: {
    "Sneak Attack": (x) => ({ o: { roll: [...des(x.t.dit["Sneak attack"]), 0, "extra damage"] } }), "Cunning Action": () => ({ o: { a: B } }), "Steady Aim": () => ({ o: { a: B } }), "Uncanny Dodge": () => ({ o: { a: R } }), "Stroke of Luck": () => ({ r: une("stroke", "Stroke of Luck", 1) }), "Fast Hands": () => ({ o: { a: B } }),
    "Precision Cut": () => ({ o: { a: B } }), "Quiet Casting": () => ({ o: { a: B } })
  },
  Sorcerer: {
    "Innate Sorcery": () => ({ o: { a: B }, r: ["innate", "Innate Sorcery", 2, 0, "Innate Sorcery"] }), "Font of Magic": (x) => ({ o: { a: B, font: 1 }, r: ["sp", "Sorcery Points", x.t.res["Sorcery Points"], 0, "Sorcery"] }),
    "Sorcerous Restoration": (x) => ({ o: { rend: ["sp", Math.floor(x.n / 2)] }, r: une("srest", "Sorcerous Restoration") }), "Dragon Wings": () => ({ o: { a: B }, r: une("ailes", "Dragon Wings") }), "Dragon Companion": () => ({ r: une("dragon", "Summon Dragon, no slot"), s: [["Summon Dragon", "dragon"]] }),
    "Lunar spells": () => ({ r: une("lune", "A lunar spell, no slot") }), "The sky is the limit": () => ({ o: { roll: [1, 10, 0, "the moon"] } }), "Lunar Shift": (x) => ({ o: { a: B }, r: une("shift", "Lunar Shift", x.n >= 14 ? 1 : 0) }), "Lunar Connection I": () => ({ r: une("lc1", "Lunar Connection I") }),
    "Lunar Ascendance": () => ({ o: { a: B }, r: une("ascend", "Lunar Ascendance") }), "Lunar Connection II": () => ({ r: une("lc2", "Lunar Connection II") }), "Lunar Harmony": () => ({ o: { a: B }, r: une("harmonie", "Lunar Harmony") })
  },
  Warlock: {
    "Magical Cunning": () => ({ o: { pact: 1 }, r: une("mc", "Magical Cunning") }), "Contact Patron": () => ({ r: une("patron", "Contact Other Plane, no slot"), s: [["Contact Other Plane", "patron"]] }),
    "Dark One’s Own Luck": (x) => ({ o: { roll: [1, 10, 0, "added to the roll"] }, r: ["dol", "Dark One’s Own Luck", fois(x, CHA), 0, "Own Luck"] }), "Hurl Through Hell": () => ({ o: { roll: [8, 10, 0, "Psychic damage"] }, r: une("hell", "Hurl Through Hell") })
  },
  Wizard: { "Arcane Recovery": () => ({ r: une("ar", "Arcane Recovery") }), Overchannel: () => ({}) }
};

/** La même chose, lue dans la ligne d'un livre.
    action ; uses: { max: { fixed | ability | proficiency | by_level }, recharge, short: ce qu'un repos court rend } ;
    costs: ce que l'usage dépense (COUTS), price: combien ; damage: [{ dice, by_level, count, plus, flat, types, again }],
    healing: { …, self: pour lui seul }, roll: { …, what } pour un dé qui ne blesse ni ne soigne.
    dice : « 2d8 », « d6 », ou le dé de sa classe (DE_CLASSE) ; again : relancé les tours suivants sans rien dépenser. */
const COUTS = { "bardic-inspiration": "bardic", "channel-divinity": "cd", focus: "focus", indomitable: "indom", "sorcery-points": "sp", "wild-shape": "ws", "psionic-energy": "l-psionic-power" };
const DE_CLASSE = { "bardic-inspiration": (x) => x.t.dit["Bardic die"], "martial-arts": (x) => x.t.dit["Martial arts"], "psionic-energy": (x) => (x.n >= 17 ? "d12" : x.n >= 11 ? "d10" : x.n >= 5 ? "d8" : "d6") };
const CARACS = ["str", "dex", "con", "int", "wis", "cha"], auNiveau = (t, n) => Object.entries(t || {}).filter(([de]) => Number(de) <= n).pop()?.[1];
const plusDuLivre = (p, x) => (p === "level" ? x.n : p === "half-level" ? Math.floor(x.n / 2) : p ? Math.max(...[p].flat().map((c) => x.m[CARACS.indexOf(c)])) : 0);
function desDuLivre(d, x) {
  const mot = auNiveau(d.by_level, x.n) || d.dice, [nombre, faces] = /^\d*d\d+$/i.test(DE_CLASSE[mot]?.(x) || mot) ? des(DE_CLASSE[mot]?.(x) || mot) : [], c = d.count;
  return faces && [c?.ability ? Math.max(c.min || 1, x.m[CARACS.indexOf(c.ability)]) : c || nombre, faces, plusDuLivre(d.plus, x) + (d.flat || 0)];
}
export function saitDuLivre(f, cle, x) {
  const u = f.uses, m = u?.max || {}, max = u && (auNiveau(m.by_level, x.n) || m.fixed || (m.proficiency ? m.proficiency * x.pb : m.ability ? Math.max(m.min || 1, x.m[CARACS.indexOf(m.ability)]) : 1));
  const d = f.roll || f.damage?.[0] || f.healing, coup = d && desDuLivre(d, x), cout = COUTS[f.costs], prix = f.price || 1, o = {};
  const act = { bonus: B, reaction: R, action: A, magic: A }[f.action], types = f.damage?.[0]?.types?.map((t) => t[0].toUpperCase() + t.slice(1));
  if (act) o.a = act;
  if (coup && d.self) o.heal = coup;
  else if (coup) o.roll = [...coup, d.what || (types ? `${types.length > 2 ? types.slice(0, -1).join(", ") + " or " + types.at(-1) : types.join(" or ")} damage${f.healing ? ", or healing" : ""}` : "healing")];
  if (coup && d.again) o.encore = 1;
  /* ce qu'il dépense : le compteur de la classe, ou en plus de sa propre limite */
  if (cout && max) o.aussi = [cout, prix]; else if (cout) Object.assign(o, { res: cout }, prix > 1 ? { cout: prix } : {});
  return { o, ...(max ? { r: [cle, f.name, max, u.recharge === "short" ? max : u.short || 0, ...(max < 5 ? [f.name] : [])] } : {}) };
}

/* ── les capacités qui demandent de choisir une de leurs options ── */
export const CHOIX = /one of the following (?:feature )?(?:options|sacred roles)|gain one of the following/;
/** « Name. Its text. » : les paragraphes d'une capacité qui en sont les options. */
export const optionsDe = (texte) => texte.split(/\n+/).slice(1).map((p) => /^([A-Z][^.]{2,40})\. (.+)$/s.exec(p)).filter(Boolean).map(([, nom, x]) => [nom, x]);

/* ── les sorts que donnent un don ou une invocation ──
   fixes : appris d'office ; tours, un : à choisir ; libre : une fois par repos long sans emplacement */
export const SORTS_DES_DONS = {
  "Magic Initiate": { listes: ["Cleric", "Druid", "Wizard"], tours: 2, un: { n: 1, max: 1 }, libre: 1 },
  "Fey Touched": { fixes: ["Misty Step"], un: { n: 1, max: 1, ecoles: ["Divination", "Enchantment"] }, libre: 1 },
  "Shadow Touched": { fixes: ["Invisibility"], un: { n: 1, max: 1, ecoles: ["Illusion", "Necromancy"] }, libre: 1 },
  "Ritual Caster": { un: { n: 2, max: 1, rituel: 1 } }, Telekinetic: { fixes: ["Mage Hand"] }, Telepathic: { fixes: ["Detect Thoughts"], libre: 1 },
  "Pact of the Tome": { tours: 3, un: { n: 2, max: 1, rituel: 1 } }, "Druidic Warrior": { listes: ["Druid"], tours: 2 }, "Blessed Warrior": { listes: ["Cleric"], tours: 2 }
};
/** Un don qui donne des options de métamagie, et des points qui ne servent qu'à elles (TCE*, écrit dans le livre de la campagne) ;
    `res` : son compteur, que page-sorts.js dépense avant les Sorcery Points de la classe. */
export const META_DES_DONS = { "Metamagic Adept": { n: 2, res: ["ma", "Metamagic Adept points", 2, 0, "Metamagic"] } };
export const INVOCATIONS = { "Armor of Shadows": "Mage Armor", "Ascendant Step": "Levitate", "Fiendish Vigor": "False Life", "Mask of Many Faces": "Disguise Self", "Master of Myriad Forms": "Alter Self", "Misty Visions": "Silent Image", "Otherworldly Leap": "Jump", "Pact of the Chain": "Find Familiar", "Visions of Distant Realms": "Arcane Eye", "Whispers of the Grave": "Speak with Dead" };

/* ── les tiers de lanceur, et le voleur qui copie ses sorts (Spell Rigger, sa propre table) ── */
const palier = (n, l) => l.reduce((v, [de, x]) => (n >= de ? x : v), 0);
export const COPISTES = {
  "Eldritch Knight": { cantrips: (n) => palier(n, [[3, 2], [10, 3]]), sorts: (n) => palier(n, [[3, 3], [4, 4], [7, 5], [8, 6], [10, 7], [11, 8], [13, 9], [14, 10], [16, 11], [19, 12], [20, 13]]) },
  "Arcane Trickster": { cantrips: (n) => palier(n, [[3, 3], [10, 4]]), sorts: (n) => palier(n, [[3, 3], [4, 4], [7, 5], [8, 6], [10, 7], [11, 8], [13, 9], [14, 10], [16, 11], [19, 12], [20, 13]]), fixes: ["Mage Hand"] },
  "Spell Rigger": { cantrips: (n) => palier(n, [[3, 3], [5, 4], [9, 5]]), sorts: (n) => palier(n, [[3, 3], [5, 4], [7, 5], [9, 6], [11, 7], [13, 8], [15, 9], [17, 10], [19, 11]]), rang: (n) => (n < 3 ? 0 : Math.min(5, Math.floor((n - 1) / 2))) }
};
/* l'école qu'une sous-classe de magicien met dans son grimoire */
export const ECOLES = { Evoker: "Evocation", Abjurer: "Abjuration", Diviner: "Divination", Illusionist: "Illusion" };

/* ── ce qu'une capacité ou un don change dans les nombres ── f : la fiche neuve, déjà au bon niveau ; x : comme plus haut */
const sauve = (f, l) => { for (const i of l) if (!f.prof.includes(i)) { f.prof = [...f.prof, i]; f.save = f.save.map((s, k) => (k === i ? s + f.pb : s)); } };
/** Une armure, une arme de plus dans « Proficiencies ». */
export function entraine(f, i, mots) {
  const la = f.train[i] === "None" ? [] : f.train[i].split(", "), neufs = mots.filter((m) => !la.some((x) => x.toLowerCase().replace(/s$/, "").includes(m.toLowerCase().replace(/s$/, ""))));
  f.train = f.train.map((t, k) => (k === i ? [...la, ...neufs].join(", ") || "None" : t)); f.tools = [...f.tools, ...neufs.map((m) => [m])];
}
export const EFFETS = {
  "Danger Sense": (f) => { f.adv = { ...f.adv, 1: "unless Incapacitated" }; }, "Fast Movement": (f) => { f.speed += 10; }, Roving: (f) => { f.speed += 10; }, Speedy: (f) => { f.speed += 10; }, "Boon of Speed": (f) => { f.speed += 30; },
  "Disciplined Survivor": (f) => sauve(f, [0, 1, 2, 3, 4, 5]), "Slippery Mind": (f) => sauve(f, [SAG, CHA]), "Aura of Protection": (f, x) => { f.save = f.save.map((s) => s + fois(x, CHA)); },
  Alert: (f) => { f.init += f.pb; }, Tough: (f) => { f.max += 2 * f.lvl; }, "War Caster": (f) => { f.conc = true; f.adv = { ...f.adv, 2: "to keep Concentration" }; }, "Eldritch Mind": (f) => EFFETS["War Caster"](f),
  "Boon of Fortitude": (f) => { f.max += 40; }, "Draconic Resilience": (f, x) => { f.max += x.n; },
  Archery: (f) => { f.att = f.att.map((a) => (a.ico === "ranged" ? { ...a, hit: a.hit + 2 } : a)); }, Dueling: (f) => { f.att = f.att.map((a) => (a.ico === "melee" && a.dmg && !/Two-Handed/.test(a.notes) ? { ...a, dmg: a.dmg.map(([k, v, p], i) => [k, v, i ? p : p + 2]) } : a)); },
  "Great Weapon Fighting": (f) => { f.att = f.att.map((a) => (a.ico === "melee" && /Two-Handed|Versatile/.test(a.notes) ? { ...a, gwf: 1 } : a)); }, "Great Weapon Master": (f) => { f.att = f.att.map((a) => (/Heavy/.test(a.notes) ? { ...a, heavy: f.pb } : a)); },
  "Brothers in Arms": (f) => { entraine(f, 0, ["Medium Armor", "Shields"]); entraine(f, 1, ["Martial Weapons"]); }, "Drilled in Steel": (f) => entraine(f, 0, ["Heavy Armor"]), Warden: (f) => { entraine(f, 0, ["Medium Armor"]); entraine(f, 1, ["Martial Weapons"]); }, Protector: (f) => { entraine(f, 0, ["Heavy Armor"]); entraine(f, 1, ["Martial Weapons"]); },
  "Lightly Armored": (f) => entraine(f, 0, ["Light Armor", "Shields"]), "Moderately Armored": (f) => entraine(f, 0, ["Medium Armor"]), "Heavily Armored": (f) => entraine(f, 0, ["Heavy Armor"]), "Martial Weapon Training": (f) => entraine(f, 1, ["Martial Weapons"]),
  Auspicious: (f) => { f.score += 2; }, "Elemental Affinity": (f, x, quoi) => { f.def = { ...f.def, r: [...(f.def?.r || []), quoi] }; }
};
/** Les points de compétence qu’une capacité ajoute, hors de la table de la classe ; tous libres (Eric, 2026-12-27, pour Skill Expert). */
export const POINTS = { "College of Lore": { 3: 6 }, Skilled: 6, "Skill Expert": 4 };
export const LIES = { Barbarian: ["Survival", "Hunting", "Vigilance"], Wizard: ["Arcana", "History", "Investigation", "Medicine", "Nature", "Religion"] };
/* les sorts d'une lignée, aux niveaux 3 et 5 du personnage */
/** Ce qu'une espèce ne donne qu'au niveau 5 : le builder ne le met pas sur une fiche de niveau 1. (SRD 5.2.1) */
export const A_CINQ = [
  { espece: /Goliath/, du: /^giant-ancestry$/, nom: "Large Form", res: "large", x: "Starting at character level 5, you can change your size to Large as a Bonus Action if you’re in a big enough space. This transformation lasts for 10 minutes or until you end it (no action required). For that duration, you have Advantage on Strength checks, and your Speed increases by 10 feet. Once you use this trait, you can’t use it again until you finish a Long Rest." },
  { espece: /Dragonborn/, du: /^breath-weapon$/, nom: "Draconic Flight", res: "wings", x: "When you reach character level 5, you can channel draconic magic to give yourself temporary flight. As a Bonus Action, you sprout spectral wings on your back that last for 10 minutes or until you retract the wings (no action required) or have the Incapacitated condition. During that time, you have a Fly Speed equal to your Speed. Your wings appear to be made of the same energy as your Breath Weapon. Once you use this trait, you can’t use it again until you finish a Long Rest." },
];
export const LIGNEES = { Drow: ["Faerie Fire", "Darkness"], "High Elf": ["Detect Magic", "Misty Step"], "Wood Elf": ["Longstrider", "Pass without Trace"], Abyssal: ["Ray of Sickness", "Hold Person"], Chthonic: ["False Life", "Ray of Enfeeblement"], Infernal: ["Hellish Rebuke", "Darkness"] };
