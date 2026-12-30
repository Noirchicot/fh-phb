/* ══ LES CARTES DES PAGES DU SITE ═══════════════════════════════════════════════
   Eric, 30/12, 02:33 : « Parfait je valide tu peux peupler tout le site web avec ces fiches ».
   Une page (chapitre, rites, tarot, atelier) dit ce qu'on a touché : { quoi, nom, … } ; ce module en fait le modèle et ouvre la carte.
   Il n'est chargé qu'au premier geste (javascripts/fh-cartes.js), avec les mêmes données que la fiche : une carte dit partout la même chose.
   ⛔ Ce que la page seule sait (`x`, ses paragraphes) est lu dans la page, jamais recopié ici. */
import { ouvrirCarte } from "./carte.js";
import N from "./niveaux.js";
import ARCANES from "./arcanes.js";
import { modeleDe, base, sort, don, espece, geste, cle, case1, grand, auChoix, parTour } from "./modeles.js";
import { regle, magique, vibration, dirPrix, dirPoids } from "./modeles-objets.js";
import { catalyseur, soulgem, soulcore, rituel, formation } from "./modeles-forge.js";
import { REVUS, OUTILS } from "./noms.js";

const FHD = ["Araag", "Elestu", "Loroka", "Hoddon"], egal = (a, b) => cle(a) === cle(b);
const seul = (l) => l.join("\n").replace(/\*\*/g, "");

/* ── ce qui s'apprend ── */
const EPUISE = /until you finish|when you finish|once you use|expend|regain (?:one|all|the ability)|number of times/i;
const AGIT = /can take (?:one |an |the )?(?:additional |extra )?\w* ?action\b/i;
/** Une capacité lue sur sa page : les cases ne disent que ce que son texte dit d'une seule façon. */
function capacite(d) {
  const x = seul(d.x), g = geste(x), court = /finish a Short or Long Rest|finish a Short Rest or a? ?Long Rest/.test(x), s = /finish a Short Rest/.test(x), l = /finish a Long Rest/.test(x), limite = EPUISE.test(x);
  const recharge = !limite ? "" : court && !/\bone expended use\b/.test(x) ? "Any rest" : s && l ? "In the text" : s ? "Short Rest" : l ? "Long Rest" : "";
  return base(d.fam || "feature", { nom: d.nom, src: d.src }, { sub: d.classe || "", facts: { Level: d.niveau ? String(d.niveau) : "", Activation: g || (/\b(Bonus Action|Reaction|Magic action|Utilize action|as an action)\b/i.test(x) || auChoix(x, d.nom) ? "In the text" : limite || AGIT.test(x) ? "" : "Passive"), Uses: limite ? "In the text" : g ? "" : /\b(Bonus Action|Reaction|Magic action|as an action)\b/i.test(x) || AGIT.test(x) ? "" : auChoix(x, d.nom) ? parTour(x) : "Always on", Recharge: recharge }, body: d.x });
}
/** Une sous-classe de Fate's Hand, lue sur sa page : ses capacités, niveau par niveau. */
function sousClasse(d) {
  if (!d.caps) return modeleDe("subclass", { nom: d.nom, src: "SRD" });
  const n = [...new Set(d.caps.map((c) => c.niveau))].filter(Boolean);
  return base("subclass", { nom: d.nom, src: "FHD" }, { sub: d.classe ? `${d.classe} subclass` : "", facts: { Class: d.classe || "", "Taken at": n.length ? `Level ${n[0]}` : "", "Features at": n.join(", "), Prerequisite: /^\*\*Prerequisite\.\*\*/m.test(d.x.join("\n")) ? "In the text" : "None" },
    body: [...d.x, ...d.caps.flatMap((c) => (/^(\*\*|• )/.test(c.x[0] || "**") ? [`**Level ${c.niveau}, ${c.nom}.**`, ...c.x] : [`**Level ${c.niveau}, ${c.nom}.** ${c.x[0]}`, ...c.x.slice(1)]))] });
}
function peuple(d) {
  const m = espece({ nom: d.nom, src: FHD.includes(d.nom) ? "FHD" : "SRD", x: "" }); m.body = (d.x || []).filter((p) => !/^\*\*Destiny\.\*\* Base \d\.?$/.test(p) && !/^\*\*Darkvision\.\*\* \d+ f(?:ee)?t\.?$/.test(p)); return m;
}
/* un don de Fate's Hand se lit sur sa page, où ses puces sont entières ; sa ligne « General feat (level 4+, CHA 13+) » est déjà dans la grille */
function leDon(d) {
  const fh = d.x?.length, m = don({ nom: d.nom, src: fh ? "FHD" : "SRD" }); if (fh) m.body = [...m.body.filter((p) => /^\*\*Prerequisite\.\*\*/.test(p)), ...d.x.filter((p) => !/^FH5\+ — /.test(p))]; return m;
}

/* ── les sorts ── */
function leSort(d) {
  const revu = Object.entries(REVUS).find(([k]) => egal(k, d.nom))?.[1], m = sort({ nom: d.nom, src: /^(Consecration|Transfer Essence|Devil-Vision|Appease the Chaos)$/.test(d.nom) ? "FHD" : "SRD" });
  if (revu) { m.tags = ["In Fate’s Hand", ...m.tags]; m.body = [...m.body, "**In Fate’s Hand**", ...revu]; } return m;
}

/* ── les objets : la carte de la boutique de la fiche, prix et poids compris ── */
let sac = null;
async function objet(d) {
  sac ||= Promise.all([import("./cartes-fiche.js"), import("./coffre.js").then((k) => k.boutique().then(() => k))]); const [c, k] = await sac;
  const outil = OUTILS.find((o) => egal(o, d.nom)); if (outil && !d.magique) return modeleDe("tool", { nom: outil, src: "SRD" });
  const m = c.modeleObjet({ nom: d.nom }, { neuf: true }), v = k.article(d.nom)?.v; if (!v) return m;
  /* plusieurs versions sous un même nom (« Arcane Focus ») : chacune a son prix, et son poids */
  if (m.facts.Cost === "") m.facts.Cost = "Varies"; if (m.facts.Weight === "") m.facts.Weight = "Varies"; m.body = [...m.body.filter((p) => !/^No rules text/.test(p)), "**Versions**", ...v.map(([n, prix, lb]) => `• ${[n.replace(/^=/, ""), dirPrix(prix), d.magique || !lb ? "" : dirPoids(lb)].filter(Boolean).join(", ")}`)]; return m;
}
/** Un objet magique de Fate's Hand, lu sur sa page : sa première ligne dit son genre et sa rareté. */
function merveille(d) {
  const tete = d.tete || "", m = magique({ nom: d.nom, src: "FHD", genre: "wondrous-item", m: grand((/\b(common|uncommon|rare|very rare|legendary|artifact)\b/i.exec(tete) || [""])[0].toLowerCase()), at: /requires? attunement/i.test(tete) || /requires? attunement/i.test(seul(d.x)), x: "" });
  if (/rarity by|varies/i.test(tete)) m.facts.Rarity = "Varies"; Object.assign(m.facts, { Activation: "In the text", Uses: "In the text" }); m.body = d.x; return m;
}

/* ── les règles ── */
const ETATS = "Blinded|Charmed|Deafened|Exhaustion|Frightened|Grappled|Incapacitated|Invisible|Paralyzed|Petrified|Poisoned|Prone|Restrained|Stunned|Unconscious".split("|"), ACTIONS = "Attack|Dash|Disengage|Dodge|Help|Hide|Influence|Magic|Ready|Search|Study|Utilize".split("|"), ZONES = "Cone|Cube|Cylinder|Emanation|Line|Sphere".split("|");
const uneRegle = (d) => regle({ nom: d.nom, src: "SRD", genre: d.genre || (ETATS.includes(d.nom) ? "Condition" : ACTIONS.includes(d.nom) ? "Action" : ZONES.includes(d.nom) ? "Area of Effect" : "Rule"), x: d.x.join("\n") });

/* ── le destin ── */
const lArcane = (nom) => Object.values(ARCANES).find((a) => egal(a.name, nom));
function laVibration(d) {
  for (const a of d.arcane ? [lArcane(d.arcane)] : Object.values(ARCANES)) { const v = a?.vib?.find((z) => egal(z.name, d.nom)); if (v) return v.c ? vibration({ nom: v.name, arcane: a.name, vp: v.vp, c: v.c }) : base("vibration", { nom: v.name, src: "FHD" }, { or: true, sub: `Arcane Vibration · ${a.name}`, facts: { Vibration: `VP ${v.vp}`, Cost: "1 Point" }, body: [grand(v.effect)] }); }
  throw new Error(`no vibration ${d.nom}`);
}

/* ── la forge ── */
let boosts = null;
async function leSoulcore(d) { boosts ||= globalThis.SF_SOULCORE2 ? Promise.resolve() : import("../soulcore-boosts.js"); await boosts; return soulcore({ ...d, S: globalThis.SF_SOULCORE2 }); }

const PAR = {
  spell: leSort, feat: leDon, item: objet, wonder: merveille, rule: uneRegle, feature: capacite, class: (d) => modeleDe("class", { nom: d.nom, src: "SRD" }), subclass: sousClasse, species: peuple,
  arcana: (d) => modeleDe("arcana", { nom: d.nom, src: "FHD" }), vibration: laVibration, skill: (d) => modeleDe("skill", { nom: d.nom, src: "FHD" }), tool: (d) => modeleDe("tool", { nom: d.nom, src: "SRD" }),
  training: (d) => { const m = formation({ nom: d.nom, src: "FHD" }); m.body = d.x; return m; }, ritual: (d) => rituel({ ...d, quoi: d.dit }), catalyst: catalyseur, soulgem, soulcore: leSoulcore,
};
/** Le modèle de ce qu'une page a dit. */
export async function modele(d) { const f = PAR[d.quoi]; if (!f) throw new Error(`no card for ${d.quoi}`); return f(d); }
/** Ouvre la carte. @param options celles de carte.js (actes, surFermeture) */
export async function ouvre(d, options = {}) { return ouvrirCarte(await modele(d), options); }
