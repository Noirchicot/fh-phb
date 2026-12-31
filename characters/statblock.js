/* Un statblock : celui d'un sidekick ou d'un familier (notes.js). Rien ici ne dessine ni ne lance : on lit un statblock collé, texte
   ou HTML, on écrit le HTML qu'AboveVTT reçoit, et on trouve dans une phrase ce qui se lance.

   Le format écrit est le « format canonique » d'Eric (son coffre Obsidian, « 5.RPG/Above VTT/AboveVTT Statblock Format.md », et les
   fiches de ses PNJ entre « DEBUT STATBLOCK ABOVE » et « FIN STATBLOCK ABOVE ») : le cadre de D&D Beyond à une colonne, <h1> pour le
   nom (son outil avtt-token.mjs le lit), la taille en tête de la ligne en italique, les séparateurs SVG de D&D Beyond et jamais de
   <hr>, une seule rangée de scores « 12 (+1) », des <h3> pour les sections, ni <style> ni script, et ses balises :
   [spell]ID-slug;Nom[/spell] (identifiants 2024), [condition]Poisoned[/condition], [dice]1d20+5[/dice]. */

export const AB = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
/** Les lignes simples, dans l'ordre où le statblock les dit : [champ, mot]. */
export const LIGNES = [["saves", "Saving Throws"], ["skills", "Skills"], ["tools", "Tools"], ["vuln", "Damage Vulnerabilities"], ["res", "Damage Resistances"], ["imm", "Damage Immunities"], ["cimm", "Condition Immunities"], ["gear", "Gear"], ["senses", "Senses"], ["langs", "Languages"]];
export const TITRES = ["Traits", "Actions", "Bonus Actions", "Reactions", "Legendary Actions", "Lair Actions", "Mythic Actions", "Equipment"];
export const ETATS = ["Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened", "Grappled", "Incapacitated", "Invisible", "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious"];
const CHAMPS = ["nom", "meta", "ac", "init", "hp", "speed", ...LIGNES.map(([k]) => k), "cr", "pb", "corps"];
const LONG = { nom: 60, meta: 120, corps: 12000 };
const SEP = '<p><img class="mon-stat-block__separator-img" src="https://www.dndbeyond.com/file-attachments/0/579/stat-block-header-bar.svg" alt="" /></p>';

export const vide = (nom = "") => ({ nom, meta: "", ac: "", init: "", hp: "", speed: "", abil: [10, 10, 10, 10, 10, 10], saves: "", skills: "", tools: "", vuln: "", res: "", imm: "", cimm: "", gear: "", senses: "", langs: "", cr: "", pb: "", corps: "", mep: "" });
/** Ce qu'on a gardé, remis en forme : rien de plus que les champs connus, chacun à sa longueur. */
export function sain(x) {
  const s = vide(), o = x && typeof x === "object" ? x : {};
  for (const k of CHAMPS) if (typeof o[k] === "string") s[k] = o[k].slice(0, LONG[k] || 300);
  if (Array.isArray(o.abil)) s.abil = AB.map((_, i) => borne(o.abil[i]));
  s.mep = o.mep === "2024" ? "2024" : ""; // la mise en page : celle de 2014 (« Armor Class », « Challenge »), ou celle de 2024 (« AC », « CR »)
  return s;
}
const borne = (n) => { const v = Math.round(Number(n)); return Number.isFinite(v) ? Math.max(1, Math.min(30, v)) : 10; };
const nb = (t) => { const m = /[+\-−–]?\s*\d+/.exec(String(t ?? "")); return m ? Number(m[0].replace(/[−–]/, "-").replace(/\s/g, "")) : null; };
export const mod = (score) => Math.floor((score - 10) / 2);
export const signe = (n) => (n < 0 ? "−" : "+") + Math.abs(n);

/* ── ce que ses chiffres disent ── */
/** La classe d'armure, en nombre ; null quand rien ne le dit. */
export const caDe = (s) => nb(s.ac);
/** Ses points de vie : le nombre, et les dés entre parenthèses quand il y en a. @returns {{max:(number|null), des:(number[]|null)}} */
export function pvDe(s) { const d = /(\d+)\s*d\s*(\d+)(?:\s*([+\-−–])\s*(\d+))?/.exec(s.hp); return { max: nb(s.hp), des: d ? [Number(d[1]), Number(d[2]), d[4] ? (d[3] === "+" ? 1 : -1) * Number(d[4]) : 0] : null }; }
/** L'initiative : ce qui est écrit, sinon la Dextérité. */
export const initDe = (s) => nb(s.init) ?? mod(s.abil[1]);
/** Les six sauvegardes : celle qui est écrite (« Dex +5 », « DEX +5 »), sinon le modificateur. */
export function sauvegardes(s) {
  const dites = {}; for (const m of String(s.saves).matchAll(/\b(str|dex|con|int|wis|cha)\w*\s*([+\-−–]\s*\d+)/gi)) dites[m[1].toUpperCase()] = nb(m[2]);
  return AB.map((a, i) => dites[a] ?? mod(s.abil[i]));
}
/** Les compétences écrites : [[nom, bonus]]. */
export const competences = (s) => [...String(s.skills).matchAll(/([A-Za-z][A-Za-z' ]*?)\s*([+\-−–]\s*\d+)/g)].map((m) => [m[1].trim(), nb(m[2])]);

/* ── le corps : des titres de section seuls sur leur ligne, et des paragraphes « Nom. Texte » ── */
const titreDe = (l) => { const t = l.replace(/^#+\s*/, "").replace(/[:.]$/, "").trim(), connu = TITRES.find((x) => x.toLowerCase() === t.toLowerCase()); return connu || (/^#/.test(l) && t ? t.slice(0, 40) : null); };
/* une ligne de sorts : « Cantrips : », « 1st Level (4 slots) : », « At will: », « 2/day each: » */
const LISTE = /^(cantrips?(?:\s*\(at will\))?|at will|rituals?(?:\s*\([^)]*\))?|\d+\s*\/\s*day(?:\s+each)?|(\d)(?:st|nd|rd|th)[ -]level(?:\s*\([^)]*\))?)(\s*):\s*(.*)$/i;
/** Une ligne du corps : `{ nom, point, t }` (nom vide quand elle ne commence pas par lui ; `point` : le nom finit par un point), ou
    `{ liste, niveau, couleur, t }` pour une ligne de sorts (`couleur` : elle a son paragraphe et son mot en couleur, ce que disent
    un niveau, ou une espace avant les deux-points : « At will : » ; sans elle, « At will: » suit le paragraphe d'avant). Un nom se dit aussi entre deux paires d'étoiles : « **Spell Slots** 3 × 1st level ». */
export function paragraphe(l) {
  const g = /^\*\*(.{1,80}?)\*\*\s*(.*)$/s.exec(l); if (g) return { nom: g[1].replace(/\.$/, ""), point: /\.$/.test(g[1]), t: g[2] };
  const s = LISTE.exec(l); if (s) { const niveau = s[2] ? Number(s[2]) : /^cantrip/i.test(s[1]) ? 0 : null; return { liste: s[1].replace(/\s+/g, " "), niveau, couleur: niveau != null || !!s[3], t: s[4] }; }
  const c = /^([A-Za-z][A-Za-z0-9/' ]{1,28}?(?:\s*\([^)]*\))?)\s+:\s*(\[spell\].*)$/i.exec(l); if (c) return { liste: c[1].replace(/\s+/g, " "), niveau: null, couleur: true, t: c[2] }; // « Ritual (no slot) : [spell]… »
  const m = /^(.{2,60}?\.)\s+(.+)$/s.exec(l);
  return m && /^[A-Z0-9(]/.test(m[1]) && !/^(The|It|If|When|While|Once|Each|On|In|As|At|A|An|This|That|Its|Hit|Melee|Ranged)\s/.test(m[1]) && m[1].split(/\s+/).length <= 7 ? { nom: m[1].slice(0, -1), point: true, t: m[2] } : { nom: "", t: l };
}
/** Le corps, section par section : [[titre, [paragraphes]]]. Ce qui précède le premier titre est « Traits ». */
export function sectionsDe(corps) {
  const out = []; let ici = null;
  for (const l of String(corps || "").split(/\n+/).map((x) => x.trim()).filter(Boolean)) {
    const t = titreDe(l); if (t) { ici = [t, []]; out.push(ici); continue; }
    if (!ici) { ici = ["Traits", []]; out.push(ici); }
    ici[1].push(paragraphe(l));
  }
  return out.filter(([, p]) => p.length);
}

/* ── ce qui se lit et se lance dans une phrase ── */
const BALISE = /\[(spell|condition|dice)\]([\s\S]*?)\[\/\1\]/gi;
const TON = /\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*/g;
const JET = /(\d+)\s*d\s*(\d+)(?:\s*([+\-−–])\s*(\d+))?|([+\-−–]\d+)(?=\s*(?:to hit|,?\s*(?:reach|range)))|((?:Attack Roll|Attack):\s*)([+\-−–]\d+)/g;
const des = (m) => [Number(m[1]), Number(m[2]), m[4] ? (m[3] === "+" ? 1 : -1) * Number(m[4]) : 0], lancable = ([n, f]) => n >= 1 && n <= 40 && f >= 2 && f <= 100;
/** Une phrase en morceaux : `{ t }` du texte ; `{ t, d20 }` un d20 avec ce bonus ; `{ t, des: [n, f, m], sorte }` des dés, et ce
    qu'ils font quand la phrase le dit (« piercing damage ») ; `{ t, sort }` un sort ; `{ t, etat }` un état ; `g` ou `i` en plus quand le morceau est en gras ou en italique. */
export function morceaux(texte) {
  const out = []; let ton = null;
  const pose = (x) => out.push(ton ? { ...x, ...ton } : x);
  /* dans le texte nu : un état dit par son nom (« Poisoned »), et les mots que le statblock écrit en italique (« Hit: ») */
  const mots = (t) => { let i = 0; for (const m of t.matchAll(AUTO)) { if (m.index > i) pose({ t: t.slice(i, m.index) }); pose(m[1] ? { t: m[0], i: true } : { t: m[0], etat: m[0] }); i = m.index + m[0].length; } if (i < t.length) pose({ t: t.slice(i) }); };
  const nu = (t) => {
    let i = 0;
    for (const m of t.matchAll(JET)) {
      const debut = m.index + (m[6] ? m[6].length : 0); if (debut > i) mots(t.slice(i, debut));
      if (m[1] && lancable(des(m))) { const suite = /^\)?\s*([A-Za-z]+)\s+damage/.exec(t.slice(m.index + m[0].length)); pose({ t: m[0], des: des(m), sorte: suite ? suite[1].toLowerCase() + " damage" : "" }); }
      else if (m[1]) pose({ t: m[0] }); else pose({ t: m[5] || m[7], d20: nb(m[5] || m[7]) });
      i = m.index + m[0].length;
    }
    if (i < t.length) mots(t.slice(i));
  };
  const balises = (s) => {
    let i = 0;
    for (const m of s.matchAll(BALISE)) {
      if (m.index > i) nu(s.slice(i, m.index));
      const genre = m[1].toLowerCase(), dedans = m[2].trim();
      if (genre === "spell") { const nom = dedans.includes(";") ? dedans.slice(dedans.indexOf(";") + 1).trim() : dedans; pose({ t: nom, sort: nom }); }
      else if (genre === "condition") pose({ t: dedans, etat: dedans });
      else { const d = /^(\d+)\s*d\s*(\d+)(?:\s*([+\-−–])\s*(\d+))?$/.exec(dedans); if (d && lancable(des(d))) pose({ t: dedans, des: des(d), sorte: "" }); else pose({ t: dedans }); }
      i = m.index + m[0].length;
    }
    if (i < s.length) nu(s.slice(i));
  };
  /* « **gras** » et « *italique* » : on ôte les étoiles, chaque morceau garde son ton (g, i) */
  let i = 0; const s = String(texte || "");
  for (const m of s.matchAll(TON)) {
    if (m.index > i) balises(s.slice(i, m.index));
    ton = m[1] != null ? { g: true } : { i: true }; balises(m[1] ?? m[2]); ton = null;
    i = m.index + m[0].length;
  }
  if (i < s.length) balises(s.slice(i));
  return out;
}
/** La même phrase sans ses balises : pour le journal de la table, ou pour chercher. */
export const sansBalises = (t) => morceaux(t).map((x) => x.t).join("");

/* ── lire un statblock collé ── */
const ENTITES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", minus: "−", ndash: "–", mdash: "—", times: "×", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", eacute: "é", egrave: "è", agrave: "à" };
/** Le texte d'un statblock écrit en HTML : une ligne par paragraphe, les titres <h2>…<h6> marqués d'un « # », le gras entre deux
    paires d'étoiles, l'italique entre deux étoiles. */
export function texteDuHtml(h) {
  return String(h).replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/\s+/g, " ")
    .replace(/<(strong|b)\b[^>]*>\s*<span\b[^>]*>([\s\S]*?)<\/span>([\s\S]*?)<\/\1>/gi, "$2$3") // le mot en couleur d'une ligne de sorts
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, _, x) => (x.trim() ? `**${x.trim()}**${/\s$/.test(x) ? " " : ""}` : x)).replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, _, x) => (x.trim() ? `*${x.trim()}*${/\s$/.test(x) ? " " : ""}` : x))
    .replace(/<br\s*\/?>/gi, "\n").replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, "\n$1\n").replace(/<h[2-6]\b[^>]*>([\s\S]*?)<\/h[2-6]>/gi, "\n# $1\n")
    .replace(/<\/(p|div|tr|li|table|thead|tbody|ul|ol)>/gi, "\n").replace(/<(p|div|tr|li|table)\b[^>]*>/gi, "\n").replace(/<\/(td|th)>/gi, " ").replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENTITES[n.toLowerCase()] ?? m)
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}
const defi = (s, v) => { const m = /^(.*?)\s*\bproficiency bonus\b[:\s]*(.*)$/i.exec(v); if (m) { s.cr = m[1].trim(); s.pb = m[2].trim(); } else { const p = /^(.*?)\s*[;(,]\s*PB\s*([+\-−–]?\d+)\s*\)?$/i.exec(v); if (p) { s.cr = p[1].trim() + (/\([^)]*$/.test(p[1]) ? ")" : ""); s.pb = p[2]; } else s.cr = v; } };
const CLEFS = [
  [/^(?:armor class|ac)\b[:\s]*(.*)$/i, (s, v) => { const m = /^(.*?)\s*\binitiative\b[:\s]*(.*)$/i.exec(v); if (m) { s.ac = m[1]; s.init = m[2]; } else s.ac = v; }],
  [/^initiative\b[:\s]*(.*)$/i, (s, v) => { s.init = v; }],
  [/^(?:hit points|hp)\b[:\s]*(.*)$/i, (s, v) => { s.hp = v; }],
  [/^speed\b[:\s]*(.*)$/i, (s, v) => { s.speed = v; }],
  [/^saving throws\b[:\s]*(.*)$/i, (s, v) => { s.saves = v; }],
  [/^skills\b[:\s]*(.*)$/i, (s, v) => { s.skills = v; }],
  [/^tools\b[:\s]*(.*)$/i, (s, v) => { s.tools = v; }],
  [/^(?:damage )?vulnerabilit(?:y|ies)\b[:\s]*(.*)$/i, (s, v) => { s.vuln = v; }],
  [/^(?:damage )?resistances?\b[:\s]*(.*)$/i, (s, v) => { s.res = v; }],
  [/^condition immunit(?:y|ies)\b[:\s]*(.*)$/i, (s, v) => { s.cimm = v; }],
  /* la mise en page de 2024 dit les deux sur une ligne : « Poison; Exhaustion, Poisoned » */
  [/^(?:damage )?immunit(?:y|ies)\b[:\s]*(.*)$/i, (s, v) => { const [a, b] = v.split(/\s*;\s*/); if (b && !s.cimm) { s.imm = a; s.cimm = b; } else if (!b && v.split(/\s*,\s*/).every((x) => ETATS.some((e) => e.toLowerCase() === sansBalises(x).toLowerCase()))) s.cimm = v; else s.imm = v; }],
  [/^gear\b[:\s]*(.*)$/i, (s, v) => { s.gear = v; }],
  [/^senses\b[:\s]*(.*)$/i, (s, v) => { s.senses = v; }],
  [/^languages\b[:\s]*(.*)$/i, (s, v) => { s.langs = v; }],
  [/^(?:challenge(?: rating)?|cr)\b[:\s]*(.*)$/i, defi],
  [/^(level\b[:\s]*.*)$/i, (s, v) => defi(s, v.replace(/^level\b[:\s]*/i, "Level "))],
  [/^proficiency bonus\b[:\s]*(.*)$/i, (s, v) => { s.pb = v; }],
];
const TAILLES = /^(tiny|small|medium|large|huge|gargantuan)\b/i;
const ITALIQUES = /\b((?:Melee or Ranged|Melee|Ranged) (?:Weapon |Spell )?Attack(?: Roll)?:|Hit or Miss:|Hit:|Miss:|Failure or Success:|Fail(?:ure)?:|Success:|Trigger:|Response:|(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:)/g;
const DEJA = new RegExp(`\\*${ITALIQUES.source.slice(2)}\\*`, "g");
/* une ligne qui ne porte que des caractéristiques, leurs chiffres ou les mots de leur tableau */
const queDesScores = (l) => !l.replace(/\b(str|dex|con|int|wis|cha|mod|save|strength|dexterity|constitution|intelligence|wisdom|charisma)\b/gi, "").replace(/[\d\s()+\-−–|:,./]/g, "");

/** Un statblock collé : du texte (un livre, une page, la mise en page de 2014 ou de 2024) ou le HTML d'Eric pour AboveVTT. Ce qui
    n'est pas reconnu reste dans le corps : rien n'est jeté. @returns le statblock, ou null si le texte est vide */
export function lire(texte) {
  let brut = String(texte || "").replace(/\r/g, "");
  const html = /<\/?(p|div|h1|h3|table|strong|br)\b/i.test(brut); if (html) brut = texteDuHtml(brut);
  const lignes = brut.replace(/\u00a0/g, " ").split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).filter(Boolean);
  if (!lignes.length) return null;
  /* le HTML dit en gras les mots des lignes et les noms : les lignes de chiffres perdent leurs étoiles, un nom ne garde les siennes
     que là où le point ne suffit pas à le dire, et ce que l'écriture met d'elle-même en italique (« Hit: ») n'en a pas besoin */
  const debut = lignes.findIndex((l) => titreDe(l)), sansTon = (l) => l.replace(/\*+/g, "").replace(/\s+/g, " ").trim();
  lignes.forEach((l, i) => {
    if (!l.includes("*")) return;
    const mot = /^\*\*([^*]+?)\*\*/.exec(l)?.[1];
    if ((i < 2 && !mot) || (mot && !/\.$/.test(mot) && (debut < 0 || i < debut) && CLEFS.some(([re]) => re.test(mot + " x")))) { lignes[i] = sansTon(l); return; }
    l = l.replace(DEJA, "$1"); const n = /^\*\*([^*]+?)\.\*\*\s*(.*)$/.exec(l);
    lignes[i] = n && paragraphe(`${n[1]}. ${n[2]}`).nom === n[1] ? `${n[1]}. ${n[2]}` : l;
  });
  const s = vide(lignes.shift().replace(/^#+\s*/, "").slice(0, 60));
  if (lignes[0] && !titreDe(lignes[0]) && !CLEFS.some(([re]) => re.test(lignes[0])) && (TAILLES.test(lignes[0]) || /,/.test(lignes[0])) && lignes[0].length < 120) s.meta = lignes.shift();
  /* les six scores : « STR 10 +0 +0 », « STR 15 (+2) », ou l'en-tête puis six valeurs, en ligne ou en colonne */
  const tete = lignes.findIndex((l) => titreDe(l)), plat = (tete < 0 ? lignes : lignes.slice(0, tete)).join(" "), dits = {}, sauves = [];
  const rang = /\bSTR\s+DEX\s+CON\s+INT\s+WIS\s+CHA\s+((?:\d{1,2}\s*(?:\(\s*[+\-−–]?\s*\d+\s*\))?\s*){6})/i.exec(plat);
  if (rang) [...rang[1].matchAll(/(\d{1,2})\s*(?:\(\s*[+\-−–]?\s*\d+\s*\))?/g)].slice(0, 6).forEach((m, i) => { dits[AB[i]] = Number(m[1]); });
  else for (const m of plat.matchAll(/\b(STR|DEX|CON|INT|WIS|CHA)\b\s*:?\s*(\d{1,2})\b(?:\s*\(?\s*([+\-−–]\s*\d+)(?:\s*\))?)?(?:\s+([+\-−–]\s*\d+))?/gi)) {
    const a = m[1].toUpperCase(); if (a in dits) continue; dits[a] = Number(m[2]);
    if (m[4] != null && nb(m[4]) !== mod(dits[a])) sauves.push(`${a[0]}${a.slice(1).toLowerCase()} ${signe(nb(m[4]))}`);
  }
  s.abil = AB.map((a) => borne(dits[a] ?? 10));
  /* une valeur sous son mot (« Armor Class », puis « 11 » à la ligne) rejoint son mot */
  const seuls = /^(armor class|ac|hit points|hp|speed|initiative|saving throws|skills|senses|languages|challenge|cr|proficiency bonus)$/i;
  for (let i = 0; i < lignes.length - 1; i++) if (seuls.test(lignes[i]) && !titreDe(lignes[i + 1])) lignes.splice(i, 2, `${lignes[i]} ${lignes[i + 1]}`);
  if (lignes.some((l, i) => (debut < 0 || i < debut) && /^(AC|HP|CR)\b/.test(l)) || /\bSTR\s+\d{1,2}\s+[+\-−–]\s*\d+\s+[+\-−–]\s*\d+/.test(plat)) s.mep = "2024";
  let section = false, vu = false; const corps = [];
  for (const l of lignes) {
    const titre = titreDe(l); if (titre) { section = true; corps.push(TITRES.includes(titre) ? titre : `# ${titre}`); continue; }
    if (!section) {
      const c = CLEFS.find(([re]) => re.test(l)); if (c) { c[1](s, c[0].exec(l)[1].trim()); vu = true; continue; }
      if (queDesScores(l)) continue;
      if (!vu && !s.meta && l.length < 120) { s.meta = l; continue; }
    }
    /* une phrase coupée par la mise en page revient dans son paragraphe */
    const a = corps.at(-1), p = paragraphe(l);
    if (!html && a && !titreDe(a) && !p.liste && !l.startsWith("**") && (/^[a-z]/.test(l) || (!/[.!?:)\]]$/.test(a) && !paragraphe(a).liste))) corps[corps.length - 1] = `${a} ${l}`; else corps.push(l);
  }
  if (!s.saves && sauves.length) s.saves = sauves.join(", ");
  s.corps = corps.join("\n");
  return sain(s);
}

/* ── écrire ── */
const ech = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const RE_ETATS = new RegExp(`\\b(${ETATS.join("|")})\\b`, "g");
const AUTO = new RegExp(`${ITALIQUES.source}|\\b(?:${ETATS.join("|")})\\b`, "g");
/* hors de ses balises, une phrase prend celles des états ; ce qui est déjà balisé passe tel quel */
const horsBalises = (t, f) => { let i = 0, out = ""; const s = String(t || ""); for (const m of s.matchAll(BALISE)) { out += f(s.slice(i, m.index)) + ech(m[0]); i = m.index + m[0].length; } return out + f(s.slice(i)); };
/* « **gras** » et « *italique* », une fois le reste écrit */
const ton = (h) => h.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>").replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");
const phrase = (t) => ton(horsBalises(String(t || "").replace(DEJA, "$1"), (x) => ech(x).replace(RE_ETATS, "[condition]$1[/condition]").replace(ITALIQUES, "<em>$1</em>")));
const etats = (t) => horsBalises(t, (x) => ech(x).replace(new RegExp(RE_ETATS.source, "gi"), (m) => `[condition]${ETATS.find((e) => e.toLowerCase() === m.toLowerCase())}[/condition]`));
/* les sorts d'une liste : chacun prend sa balise quand on connaît son identifiant 2024 ; `ids` : { nom en minuscules: "ID-slug" } */
const clefSort = (n) => n.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
function sorts(t, ids, italique) {
  return ton(horsBalises(t, (x) => x.split(/,(?![^(]*\))/).map((un) => {
    const m = /^(\s*\**)(.*?)(\**\s*(?:\([^)]*\))?\s*)$/.exec(un), id = ids?.[clefSort(m[2])], e = id && italique && !m[1].includes("*") ? "*" : "";
    return ech(m[1]) + (id ? `${e}[spell]${id};${ech(m[2])}[/spell]${e}` : ech(m[2])) + ech(m[3]);
  }).join(",")));
}
const ORDINAUX = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
/* une ligne de sorts à la façon d'Eric : le mot en couleur, la virgule entre les sorts, un <br /> à partir du 2e niveau (et, pour
   « At will », « 1/day each », à partir de la deuxième ligne) */
function ligneDeSorts(p, ids, premiere) {
  const cases = /\(([^)]*)\)/.exec(p.liste)?.[1], c = (x) => `<span style="color: #993366;">${x}</span>`;
  const nom = ech(p.niveau === 0 ? "Cantrips" : p.niveau != null ? ORDINAUX[p.niveau] + " Level" : p.liste.replace(/\s*\([^)]*\)/, ""));
  const mot = p.niveau === 0 || (p.niveau == null && premiere && !cases) ? `<strong>${c(nom + " ")}:</strong> `
    : p.niveau === 1 || (p.niveau == null && premiere) ? `<strong>${c(nom + " ")}${cases ? `(${ech(cases)}) ` : ""}:&nbsp;</strong>`
      : `<br /><strong>${c(nom)}${cases ? ` (${ech(cases).replace(/ /g, "&nbsp;")})` : ""} :&nbsp;</strong>`;
  return `  <p>${mot}${sorts(p.t, ids, false)}</p>`;
}
const SEPARE = ["", "  " + SEP, ""];
/* l'en-tête et les lignes, dans la mise en page de 2014 : celle du format canonique d'Eric */
function tete2014(s, l) {
  l.push(`  <p><strong>Armor Class</strong> ${ech(s.ac || "10")}</p>`);
  if (s.init) l.push(`  <p><strong>Initiative</strong> ${ech(s.init)}</p>`);
  l.push(`  <p><strong>Hit Points</strong> ${ech(s.hp || "1")}</p>`, `  <p><strong>Speed</strong> ${ech(s.speed || "30 ft.")}</p>`);
  l.push(...SEPARE, "  <table>", "    <tr>", `      ${AB.map((a) => `<th>${a}</th>`).join("")}`, "    </tr>", "    <tr>", `      ${s.abil.map((v) => `<td>${v} (${signe(mod(v))})</td>`).join("")}`, "    </tr>", "  </table>", ...SEPARE);
  for (const [k, mot] of LIGNES) if (s[k]) l.push(`  <p><strong>${mot}</strong> ${k === "cimm" ? etats(s[k]) : ech(s[k])}</p>`);
  const niveau = /^level\b\s*(.*)$/i.exec(s.cr), defi = niveau ? `<strong>Level</strong> ${ech(niveau[1])}` : s.cr ? `<strong>Challenge</strong> ${ech(s.cr)}` : "";
  if (defi || s.pb) l.push(`  <p>${[defi, s.pb ? `<strong>Proficiency Bonus</strong> ${ech(s.pb)}` : ""].filter(Boolean).join(" &nbsp;&nbsp; ")}</p>`);
}
/* les mêmes dans la mise en page de 2024, telle qu'Eric l'écrit : « AC … Initiative », « HP », le tableau MOD / SAVE, « CR 4 (XP 1,100; PB +2) » */
function tete2024(s, l) {
  const sv = sauvegardes(s), pm = (n) => (n < 0 ? "-" : "+") + Math.abs(n), trio = (i) => `      <th>${AB[i]}</th><td>${s.abil[i]}</td><td>${pm(mod(s.abil[i]))}</td><td>${pm(sv[i])}</td>`;
  l.push(`  <p><strong>AC</strong> ${ech(s.ac || "10")}${s.init ? ` &nbsp;&nbsp; <strong>Initiative</strong> ${ech(s.init)}` : ""}</p>`, `  <p><strong>HP</strong> ${ech(s.hp || "1")}</p>`, `  <p><strong>Speed</strong> ${ech(s.speed || "30 ft.")}</p>`);
  l.push(...SEPARE, "  <table>", "    <tr>", ...[0, 1, 2].map(() => "      <th></th><th></th><th>MOD</th><th>SAVE</th>"), "    </tr>", "    <tr>", trio(0), trio(1), trio(2), "    </tr>", "    <tr>", trio(3), trio(4), trio(5), "    </tr>", "  </table>", ...SEPARE);
  const imm = [ech(s.imm), etats(s.cimm)].filter(Boolean).join("; ");
  for (const [mot, v] of [["Skills", ech(s.skills)], ["Tools", ech(s.tools)], ["Vulnerabilities", ech(s.vuln)], ["Resistances", ech(s.res)], ["Immunities", imm], ["Gear", ech(s.gear)], ["Senses", ech(s.senses)], ["Languages", ech(s.langs)]]) if (v) l.push(`  <p><strong>${mot}</strong> ${v}</p>`);
  const niveau = /^level\b\s*(.*)$/i.exec(s.cr);
  if (niveau) l.push(`  <p>${[`<strong>Level</strong> ${ech(niveau[1])}`, s.pb ? `<strong>Proficiency Bonus</strong> ${ech(s.pb)}` : ""].filter(Boolean).join(" &nbsp;&nbsp; ")}</p>`);
  else if (s.cr || s.pb) { const c = s.cr || "0"; l.push(`  <p><strong>CR</strong> ${ech(!s.pb ? c : /\)$/.test(c) ? `${c.slice(0, -1)}; PB ${s.pb})` : `${c} (PB ${s.pb})`)}</p>`); }
}
/** Le statblock dans le format d'Eric pour AboveVTT : ce qu'on colle dans une note ou dans le statblock d'un jeton. */
export function htmlAbove(x, ids = null) {
  const s = sain(x), l = [`  <h1>${ech(s.nom || "Unnamed")}</h1>`];
  if (s.meta) l.push(`  <p><em>${ech(s.meta)}</em></p>`);
  l.push(...SEPARE);
  (s.mep === "2024" ? tete2024 : tete2014)(s, l);
  for (const [titre, paras] of sectionsDe(s.corps)) {
    l.push(...SEPARE, `  <h3>${ech(titre)}</h3>`, "");
    let dernier = -1, avant = null; // le paragraphe qu'une ligne « At will: » prolonge ; la ligne d'avant
    for (const p of paras) {
      if (p.liste && p.couleur) { l.push(ligneDeSorts(p, ids, !(avant?.liste && avant.couleur)), ""); dernier = -1; }
      else if (p.liste) { const suite = `<br />${ech(p.liste)}: ${sorts(p.t, ids, true)}`; if (dernier >= 0) l[dernier] = l[dernier].replace(/<\/p>$/, `${suite}</p>`); else { l.push(`  <p>${suite.slice(6)}</p>`, ""); dernier = l.length - 2; } }
      else { l.push(`  <p>${p.nom ? `<strong>${ech(p.nom)}${p.point ? "." : ""}</strong> ` : ""}${phrase(p.t)}</p>`, ""); dernier = l.length - 2; }
      avant = p;
    }
    while (l.at(-1) === "") l.pop();
  }
  return `<div class="statblock">\n<div class="Basic-Text-Frame stat-block-background one-column-stat">\n\n${l.join("\n")}\n\n</div>\n</div>`;
}
/** Le même, en page qui se lit seule : on l'ouvre dans un navigateur, on l'imprime, on le range. Les balises y deviennent des mots. */
export function htmlPage(x, ids = null) {
  const s = sain(x), corps = htmlAbove(s, ids).replace(/\[spell\][^;\]]*;([^\]]*)\[\/spell\]/g, "$1").replace(/\[(?:spell|condition|dice)\]([^\]]*)\[\/(?:spell|condition|dice)\]/g, "$1");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${ech(s.nom || "Statblock")}</title>
<style>
body{margin:24px;background:#efe9dc;font:15px/1.45 Georgia,"Times New Roman",serif;color:#1b1916}
.statblock{max-width:460px;margin:0 auto}.Basic-Text-Frame{padding:16px 20px;background:#fdf8ec;border:1px solid #a7a3a0;box-shadow:0 2px 10px #0003}
h1{margin:0;font:700 27px/1.15 Georgia,serif;color:#7a200d;font-variant:small-caps}
h3{margin:12px 0 4px;padding-bottom:2px;border-bottom:1.5px solid #7a200d;font:400 20px/1.2 Georgia,serif;color:#7a200d;font-variant:small-caps}
p{margin:5px 0}img.mon-stat-block__separator-img{display:block;width:100%;height:5px}
table{width:100%;border-collapse:collapse;color:#7a200d}th,td{padding:2px 4px;text-align:center}
@media print{body{background:#fff;margin:0}.Basic-Text-Frame{box-shadow:none}}
</style></head><body>
${corps}
</body></html>
`;
}
/** Le même en texte nu : ce qui part au journal de la table. `faits` : huit au plus ; `texte` : les sections. */
export function enTexte(x) {
  const s = sain(x), sv = sauvegardes(s);
  const faits = [["AC", s.ac], ["HP", s.hp], ["Speed", s.speed], ["Abilities", AB.map((a, i) => `${a} ${s.abil[i]} (${signe(mod(s.abil[i]))})`).join(", ")],
    ["Saves", AB.map((a, i) => (sv[i] !== mod(s.abil[i]) ? `${a} ${signe(sv[i])}` : "")).filter(Boolean).join(", ")], ["Skills", s.skills], ["Senses", s.senses], [/^level\b/i.test(s.cr) ? "Level" : "CR", s.cr.replace(/^level\s*/i, "")]].filter(([, v]) => v).map(([k, v]) => [k, sansBalises(v).slice(0, 160)]);
  const reste = [["Vulnerabilities", s.vuln], ["Resistances", s.res], ["Immunities", [s.imm, s.cimm].filter(Boolean).join("; ")], ["Gear", s.gear], ["Languages", s.langs]].filter(([, v]) => v).map(([n, v]) => `${n}: ${sansBalises(v)}`);
  const corps = sectionsDe(s.corps).flatMap(([titre, paras]) => [titre.toUpperCase(), ...paras.map((p) => (p.liste ? `${p.liste}: ${sansBalises(p.t)}` : p.nom ? `${p.nom}${p.point ? "." : ":"} ${sansBalises(p.t)}` : sansBalises(p.t)))]);
  return { faits, texte: [...reste, ...corps].join("\n\n") };
}
