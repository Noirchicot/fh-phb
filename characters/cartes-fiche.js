/* ══ DE LA FICHE AUX CARTES ══════════════════════════════════════════════════════
   Eric, 30/12, 02:33 : « Parfait je valide tu peux peupler tout le site web avec ces fiches ».
   Ce que la fiche tient d'un personnage (une attaque, un trait, un objet, un sort) devient le modèle d'une carte ; carte.js la dessine,
   modeles.js et modeles-objets.js disent la grille de chaque famille. Ici, seulement ce que la fiche sait de plus : ses usages qui restent,
   ses bonus, ce qu'il porte. ⛔ Aucun nom de personnage, aucune règle devinée : une case sans donnée garde son tiret. */
import { F, uses, left } from "./etat.js";
import N from "./niveaux.js";
import ARS from "./arsenal.js";
import COURANTS from "./materiel-srd.js";
import TRAITS from "./traits.js";
import SRD from "./srd.js";
import { OUTILS, ESPECES } from "./faits.js";
import { fait, munitionDe } from "./calcul.js";
import { article, texteDe, valeur, tousRayons, chargesDe } from "./coffre.js";
import { sourceDe, sourceDuLivre, mot, phrase, legende } from "./sources.js";
import { modeleDe, capacite, invocation, metamagie, don, sort, corps, geste, cle, grand, auChoix, parTour } from "./modeles.js";
import { arme, armure, magique, materiel, regle, vibration } from "./modeles-objets.js";
import { catalyseur, soulgem } from "./modeles-forge.js";
import { pieceDe } from "./atelier.js";
import { ppDeLaGemme } from "./soulforge.js";
import { FAMILLES } from "./familles.js";

const table = (t, nom) => t[nom] ?? Object.entries(t).find(([k]) => cle(k) === cle(nom))?.[1];
const regles = () => (F.rules === "srd" ? "srd" : "fh");
/** Une source telle que sources.js la dit, en haut à gauche d'une carte. */
const citee = (s) => (s && s.code !== "?" ? { src: mot(s), srcNom: s.page ? `${legende(s)}, page ${s.page}` : legende(s) } : { src: "" });

/* ── les capacités : espèce, classe, sous-classe, dons ── */
/** La famille d'un groupe de la page Traits : son titre est une classe, l'espèce, les dons ou l'historique, sinon une sous-classe. */
function groupe(titre) {
  const nu = titre.replace(/, (?:Fate’s Hand|FHD)$/, ""), fh = nu !== titre;
  if (N.classes[nu]) return { fam: "feature", classe: nu, src: "SRD" };
  if (cle(nu) === cle(F.esp)) return { fam: "trait", classe: nu };
  if (/^Feats?$/.test(nu)) return { fam: "feat" };
  const chez = Object.entries(N.classes).find(([, c]) => c.sous.some(([s]) => cle(s) === cle(nu))), sienne = String(F.sub || "").split(", ").some((s) => cle(s) === cle(nu));
  if (chez || sienne || fh) return { fam: "subfeature", classe: nu, chez: chez?.[0], ...(fh ? { src: "FHD" } : chez ? { src: "SRD" } : {}) };
  return { fam: "feat", fond: nu };
}
const ECHELLE = (n) => { for (const [c, v] of Object.entries(N.classes)) { const k = v.cap.find(([, x]) => cle(x) === cle(n)); if (k) return [c, k[0]]; for (const s of v.sous) { const z = s[2].find(([, x]) => cle(x) === cle(n)); if (z) return [c, z[0]]; } } return []; };
const REPOS = (r) => (r.dawn ? "At dawn" : r.sr ? (r.sr >= r.max ? "Any rest" : `${r.sr} / Short Rest`) : "Long Rest");
const AU_NIVEAU = /^(?:Starting at|Beginning at|When you reach|Once you reach)(?: character)? level (\d+)/;
/** Le modèle d'une ligne de la page Traits, [nom, sous-titre, options], dans le groupe `titre`. */
export function modeleTrait([n, sous = "", o = {}], titre = "") {
  const t = TRAITS[o.x || n] || { x: "" }, g = titre ? groupe(titre) : { fam: "rule" }, x = t.x, r = o.res && uses(o.res), src = t.own ? "" : g.src || (g.fam === "trait" || g.fam === "feat" ? "SRD" : "");
  if (g.fam === "rule") return regle({ nom: n, genre: /^Reaction/.test(sous) ? "Reaction" : "Action", src: "SRD", sous: sous.replace(/^Reaction, /, "").replace(/^./, (c) => c.toUpperCase()), x });
  /* le sous-titre de la fiche dit un niveau, un geste, ou un choix : les deux premiers ont leur case, le choix devient une étiquette */
  const dits = sous.split(", ").filter(Boolean), niveau = dits.map((d) => /^([A-Z][a-z]+) (\d+)$/.exec(d)).find((m) => m && N.classes[m[1]]), GESTE = /^(Bonus Action|Reaction|Magic action|Action)$/i, action = dits.find((d) => GESTE.test(d));
  const etiquette = dits.filter((d) => !(niveau && d === niveau[0] && g.fam !== "feat") && !GESTE.test(d) && d !== "Metamagic" && !/^\d+ points?$/.test(d)).join(", ");
  const d = { nom: n, src, x, regles: regles(), classe: g.classe }, inv = g.classe === "Warlock" && table(N.invocations, n), met = table(N.metamagies, n), connu = table(N.dons, n);
  const m = inv ? invocation(d) : met && /Metamagic/.test(sous) ? metamagie(d) : g.fam === "feat" || (connu && /Fighting Style/.test(sous)) ? don({ ...d, src: connu ? src : t.own ? "" : src }) : capacite({ ...d, fam: g.fam, niveau: niveau?.[2] || (g.fam === "trait" ? "" : ECHELLE(n)[1]) });
  if (t.own) m.src = "";
  if (m.fam !== "feat") Object.assign(m.facts, { Level: m.facts.Level || (g.fam === "trait" ? AU_NIVEAU.exec(x)?.[1] || "1" : ""), Activation: action ? action.replace("Magic action", "Magic Action") : m.facts.Activation || o.a || (r || !x ? "" : /\b(Bonus Action|Reaction|Magic action|Utilize action|Magic Action)\b/.test(x) || auChoix(x, n) ? "In the text" : "Passive") });
  if (m.facts.Activation === "Passive" && m.fam !== "feat") m.facts.Uses ||= "Always on";
  else if (!r && m.fam !== "feat" && auChoix(x, n)) m.facts.Uses ||= parTour(x);
  if (r && m.fam !== "feat") Object.assign(m.facts, { Uses: m.kind === "Metamagic Option" ? m.facts.Uses : `${left(o.res)} of ${r.max}`, Recharge: REPOS(r) });
  /* une réserve qui porte un autre nom que la capacité (« Channel Divinity », « Sorcery Points ») se nomme, avec ce que l'usage en prend */
  const reserve = r && (cle(r.n) !== cle(n) || m.fam === "feat") ? `${r.n}, ${left(o.res)} of ${r.max}` : "", aussi = o.aussi && uses(o.aussi[0]) ? `${uses(o.aussi[0]).n}, ${left(o.aussi[0])} of ${uses(o.aussi[0]).max}` : "";
  m.tags = [...(m.tags || []), grand(etiquette), reserve, aussi, o.temp && `${o.temp} temporary Hit Points`].filter(Boolean);
  if (t.own) m.sub = [m.sub, "in our own words"].filter(Boolean).join(", ").replace(/^i/, "I");
  return m;
}
/** La carte derrière le titre d'un groupe : la classe, la sous-classe, l'espèce. null quand la fiche n'en sait rien de plus. */
const FHD = ["Araag", "Elestu", "Loroka", "Hoddon"];
/* une espèce d'ailleurs, dont la fiche ne tient que les traits : sa grille ne garde que ce qu'ils disent */
const deFiche = (m) => ({ ...m, sans: [...(m.sans || []), ...FAMILLES[m.fam].grille.filter((k) => !m.facts[k])] });
export function modeleGroupe(titre) {
  const g = groupe(titre), liste = () => F.traits.find(([t]) => t === titre)?.[1] || [];
  if (g.fam === "feature") return modeleDe("class", { nom: g.classe, src: "SRD", regles: regles() });
  if (g.fam === "subfeature") {
    const s = g.chez && N.classes[g.chez].sous.find(([k]) => cle(k) === cle(g.classe)); if (s) return modeleDe("subclass", { nom: g.classe, src: g.src || "", classe: g.chez });
    /* une sous-classe d'ailleurs : sa classe est celle du groupe d'avant, ses rangs ceux que ses lignes disent */
    const l = liste(), avant = F.traits.map(([t]) => t), classe = avant.slice(0, avant.indexOf(titre)).reverse().find((t) => N.classes[t]) || "", rangs = [...new Set(l.map(([, sous]) => Number(new RegExp(`^${classe || "[A-Z][a-z]+"} (\\d+)`).exec(sous || "")?.[1])).filter(Boolean))].sort((a, b) => a - b);
    const m = modeleDe("subclass", { nom: g.classe, src: g.src || "", classe, x: l.map(([n, , o]) => `${n}. ${TRAITS[o?.x || n]?.x || ""}`).join("\n") });
    return deFiche({ ...m, facts: { ...m.facts, Class: classe, ...(rangs.length ? { "Features at": rangs.join(", ") } : {}) } });
  }
  if (g.fam === "trait") { const l = liste(), vue = l.map(([n, s, o]) => /Darkvision (\d+)|^(\d+) f(?:ee)?t/.exec(`${n === "Darkvision" ? "" : n + " "}${s} ${TRAITS[o?.x || n]?.x || ""}`)).find(Boolean); return deFiche(modeleDe("species", { nom: F.esp, src: !ESPECES[F.esp] ? "" : FHD.includes(F.esp) ? "FHD" : "SRD", regles: regles(), faits: { ...(vue ? { vision: Number(vue[1] || vue[2]) } : {}) }, x: l.map(([n, , o]) => `${n}. ${TRAITS[o?.x || n]?.x || ""}`).join("\n") })); }
  return null;
}

/* ── les actions et les états ── */
export const modeleAction = (n, x, sous) => regle({ nom: n, genre: "Action", src: n === "Improvise" ? "" : "SRD", sous, x });
export const modeleEtat = (n, x, maison) => regle({ nom: n, genre: "Condition", src: maison ? "FHD" : "SRD", x });

/* ── les attaques et les objets ── */
const MAITRISES = ["Cleave", "Graze", "Nick", "Push", "Sap", "Slow", "Topple", "Vex"], PROPRIETES = ["Ammunition", "Finesse", "Heavy", "Light", "Loading", "Reach", "Thrown", "Two-Handed", "Versatile"];
const TYPES = /^(bludgeoning|piercing|slashing)$/;
/** L'arme d'une attaque : celle de l'arsenal, ou, pour une arme renommée, ce que sa ligne en dit. */
function armeDe(a, x) {
  if (x?.arme) return { base: x.base, a: x.arme };
  const dits = `${a.notes || ""}, ${(a.rules || []).join(", ")}`.split(/, | or /), p = PROPRIETES.filter((k) => dits.includes(k) || (k === "Thrown" && /^Thrown/.test(a.rs)) || (k === "Reach" && a.rg === "10 ft.")), de = (d) => d && `${d[0]}d${d[1]}`, loin = /^Long (\d+)/.exec(a.rs), jet = /^Thrown (\d+\/\d+)/.exec(a.rs);
  if (!a.dmg && !p.length) return null;
  return { a: { d: de(a.dmg?.[0]), v: a.dmg?.[1] && de(a.dmg[1]), t: a.type, m: MAITRISES.find((k) => dits.includes(k)), cat: dits.find((k) => /^(Simple|Martial)$/.test(k)), p, loin: loin ? 1 : 0, rg: loin ? `${Number.parseInt(a.rg, 10)}/${loin[1]}` : jet?.[1] } };
}
const lesRegles = (a) => [...a.p, a.m].filter((r) => r && TRAITS[r]).map((r) => [r, TRAITS[r].x]);
let rayonDe = null, rayonsLus = null;
/** Le rayon où la boutique range un objet : « Ropes and Climbing ». */
const rayon = (nom) => { const R = tousRayons(); if (R !== rayonsLus) rayonDe = new Map((rayonsLus = R).flatMap((r) => r.sous.flatMap((s) => s.objets.map((n) => [n, s.nom])))); return rayonDe.get(nom) || rayonDe.get(nom.replace(/^(.+) (\S+)$/, "$2, $1")); };
/** Le texte du SRD pour un objet courant : « Bullseye Lantern » se lit aussi « Lantern, Bullseye » ; une munition, un parchemin prennent celui de leur sorte. */
const courant = (nom) => { const nu = nom.replace(/ \([^)]*\)$/, ""), t = COURANTS[nom] || COURANTS[nu] || COURANTS[nu.replace(/^(.+) (\S+)$/, "$2, $1")]; return t ? t.join("\n\n") : /^(Arrows|(Blowgun|Crossbow|Firearm|Sling) (Needles|Bolts|Bullets))$/.test(nu) ? COURANTS.Ammunition[0].split(/(?<=\.) /).slice(0, 2).join(" ") : ""; };
/** Ce qu'une gemme vaut à la revente, et ce qu'elle peut porter à la forge (Fate's Hand). */
const texteDeGemme = (a) => { const pp = ppDeLaGemme({ value_gp: a.gemme }); return ["The market buys a gem back at its full price.", F.rules !== "srd" && (pp ? `**Soulforging.** It can hold the Essence of a creature of up to ${pp} PP, and become a Soulgem.` : "**Soulforging.** Too small to hold an Essence: that takes a gem worth at least 50 GP.")].filter(Boolean).join("\n\n"); };
/** Une Essence, un catalyseur, une soulgem : la carte de sa famille, sous le nom qu'il a dans le sac. */
function modelePiece(o, { piece, creature: c, part: d }, tags) {
  const m = piece === "catalyst" ? catalyseur({ x: { catalyst_name: d.name, creature: d.creature, type: d.creature_type, cr: d.cr, items: d.fits, power: { name: d.power, pp: d.pp, effect: d.effect.replace(/ · (?=\d+\/(?:long|short) rest\.)/, "· "), desc: d.description } } })
    : soulgem({ pp: c.pp, creature: c.nom, cr: c.cr, type: c.type, essence: piece === "essence" });
  m.name = o.nom; m.tags = [...tags, ...(m.tags || []), o.qte > 1 && `×${o.qte}`, o.note].filter(Boolean); return m;
}
/** Un objet, sien ou en rayon, avec l'attaque qu'il donne quand il en donne une.
    @param o { nom, qte, attuned, ch } @param p { neuf, attaque, tags } */
export function modeleObjet(o, { neuf = false, attaque = null, tags = [] } = {}) {
  const p = pieceDe(o.nom); if (p) return modelePiece(o, p, tags);
  const nom = o.nom.replace(/, second$/, ""), x = fait(o), a = article(nom), n = a?.lot || 1, v = valeur(nom, o.note), w = armeDe(attaque || {}, x), ch = chargesDe(nom), t = texteDe(nom), magie = Boolean(a?.m || x.rare || attaque?.magic);
  const commun = { nom: o.nom, ...(a?.livre ? citee(sourceDuLivre(a.livre.id, a.livre.name)) : { src: a?.fh ? "FHD" : a ? "SRD" : "" }), m: a?.m || "", magie, at: a?.at || x.at, tenu: o.attuned, plus: x.plus, x: t || "", prix: v == null ? null : v * (neuf ? n : 1), lb: a?.lb == null ? null : neuf ? a.lb : a.lb / n, tags: [...tags, neuf && n > 1 && `Sold by ${n}`, o.qte > 1 && `×${o.qte}`, o.note].filter(Boolean) };
  if (w && (x.arme || TYPES.test(attaque?.type || ""))) return arme({ ...commun, base: w.base, a: w.a, munition: munitionDe(nom), regles: lesRegles(w.a) });
  if (x.armure || x.bouclier) return armure({ ...commun, base: x.base, a: x.armure, bouclier: x.bouclier });
  if (magie || a?.boire) return magique({ ...commun, m: a?.m || (nom.startsWith("Potion") ? "Common" : ""), genre: a?.cat || (/^(Potion|Elixir|Oil|Philter)\b/.test(nom) ? "potion" : ""), charges: ch && !neuf ? [ch.max - Math.min(ch.max, o.ch || 0), ch.max] : null });
  const k = !a && Object.keys(OUTILS).find((z) => cle(z) === cle(nom)), m = materiel({ ...commun, x: a?.gemme ? texteDeGemme(a) : a?.plein ? [a.x && `${a.x}.`, "The market buys it back at its full price."].filter(Boolean).join(" ") : t || (a?.dedans ? "" : courant(nom)), nom: k || nom, rayon: a && rayon(nom), dedans: a?.dedans, sous: a?.gemme ? "Gemstone" : a?.plan ? "Soulforging blueprint" : a || k ? undefined : "Personal item" });
  m.name = o.nom; if (commun.tags.length) m.tags = [...(m.tags || []), ...commun.tags.filter((z) => !m.tags?.includes(z))];
  if (!m.body.length) m.body = ["No rules text for this one. Ask the DM if it does something special."];
  return m;
}
/** Une attaque qui n'est ni un sort ni un objet : la frappe à mains nues. */
export const modeleFrappe = (a, degats) => { const m = regle({ nom: a.name, genre: "Attack", src: "SRD", sous: a.rg, x: SRD.unarmed }); m.tags = [`${degats} ${grand(a.type)}`]; return m; };

/* ── les sorts ── */
/** Un sort de la fiche, avec ce que le personnage en fait : son temps, son DD, ses dés au rang choisi.
    @param p { e (l'entrée de sorts.js), x, temps, comp, jet, effet, ecole } */
export function modeleSort(n, { e, x, temps, comp, jet, effet, ecole }) {
  const s = sourceDe(n, e), auteur = / \(([^)]+)\)$/.exec(n), m = sort({ nom: n, ...citee(s), x, e: { ...e, k: ecole || e.k } });
  if (temps) m.facts["Casting time"] = temps; if (comp) m.facts.Components = comp; if (jet) m.facts["Attack / Save"] = jet; if (effet) m.facts.Effect = effet;
  if (s.code === "HBW" && auteur) { m.name = n.slice(0, auteur.index); m.sub = `Homebrew, ${auteur[1]}`; }
  if (s.page) m.body.push(`**Source.** ${phrase(s)}${e.own ? ", in our own words" : ""}.`); else if (e.own && e.x) m.body.push("In our own words.");
  return m;
}

/* ── le destin ── */
export const modeleVibration = (A, v) => vibration({ nom: v.name, arcane: A.name, vp: v.vp, c: v.c });
export const modeleArcane = (A) => modeleDe("arcana", { clef: A.n, nom: A.name, src: "FHD" });
export { corps, regle };
