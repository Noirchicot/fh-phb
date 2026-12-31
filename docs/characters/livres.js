/* ══ LES LIVRES, À LIRE ET À PRENDRE ═════════════════════════════════════════════
   Eric, 31/12, 03:33 : « Le livre de campagne est attaché à une campagne. Donc il est verrouillé ouvert dans ma campagne. Distingue-le
   des autres livres je pense. Un view/select serait bien pour les autres livres. On a une petite description du livre, puis son
   contenu, x feats x spells etc. » Et à 03:07 : « Quand on allume le moteur FH logiquement FHD doit s'allumer aussi et être verrouillé. »

   Une seule liste pour la table du DM, les réglages d'une campagne, ceux d'un personnage et la page de création.
   ⛔ PUBLIC : des descriptions dans nos mots et des nombres, jamais le nom d'une ligne d'un livre acheté. Les nombres se comptent
   sur ce que le serveur donne ; ceux de Fate's Hand sont les nôtres. */
import { btn, el } from "./ui.js";
import { carteOuverte, ouvrirCarte } from "./carte.js";
import { FATE, codeDuSien, courtDe, sourceDuLivre } from "./sources.js";

const DITS = {
  "phb-2024": "The rules every player starts from: classes, species, feats and spells for the 2024 edition. The SRD gives a part of it to everyone; this book adds more.",
  "dmg-2024": "The Dungeon Master’s side of the 2024 rules. Here it brings its treasure to Wares: magic items the SRD leaves out, gems, art objects and trade goods.",
  xgte: "An older collection of character options, written for the 2014 rules.",
  frhof: "Heroes of the Forgotten Realms: subclasses, feats and spells tied to the lands and factions of Faerûn.",
  efota: "Eberron, where magic runs trains and airships: dragonmarks, their feats and subclasses. The Artificer class is not counted here: it is in the campaign book.",
  exeb: "A deeper look at Eberron, with more subclasses, feats and spells for its characters.",
  "valda-gunslinger": "Firearms and the people who live by them: subclasses for the Gunslinger, and feats and spells about guns."
};
const DIT_FATE = "Our own additions to the core rules: its peoples and their languages, its subclasses, its spells, Soulforging and the Dark Rituals. Destiny, the skills and the tools are not in the book: they are the Fate’s Hand rules, and the book goes with them.";
const DIT_SIEN = "The book of this campaign: what the table brings from elsewhere, or adapts for itself. Each line says where it comes from, and the DM decides what goes in.";

/* genre d'une ligne : au singulier, au pluriel ; l'ordre est celui de la carte */
const GENRES = { species: ["Species", "species", "species"], class: ["Classes", "class", "classes"], subclass: ["Subclasses", "subclass", "subclasses"], feat: ["Feats", "feat", "feats"], spell: ["Spells", "spell", "spells"], item: ["Magic items", "magic item", "magic items"],
  background: ["Backgrounds", "background", "backgrounds"], language: ["", "language", "languages"], training: ["", "training", "trainings"], ritual: ["", "Dark Ritual", "Dark Rituals"], gem: ["", "gem", "gems"], catalyst: ["", "catalyst", "catalysts"], ammunition: ["", "kind of ammunition", "kinds of ammunition"], monster: ["", "monster for the DM only", "monsters for the DM only"] };
/** Ce que Fate's Hand contient (inventaire du 31/12, fil « Faire de FHD un vrai livre »). */
export const CONTENU_FATE = { species: 4, subclass: 4, feat: 4, spell: 4, item: 2, language: 12, training: 1, ritual: 11, gem: 27, catalyst: 562, ammunition: 4 };

const lus = new Map(); // un livre compté ne se recompte pas tant que sa version ne change pas ; celui d'une campagne bouge, on le relit
const compte = (lignes) => { const n = {}; for (const l of lignes) n[l.kind] = (n[l.kind] || 0) + 1; return n; };
async function contenu(b, demande) {
  if (b.fate) return b.mj ? { ...CONTENU_FATE, monster: (await monstresDe(demande))?.length } : CONTENU_FATE;
  const cle = `${b.id} ${b.version || ""}`; if (!b.own && lus.has(cle)) return lus.get(cle);
  const r = await demande("GET", `/books/${encodeURIComponent(b.id)}`); if (b.own && r.status === 404) return {}; /* celui d'une campagne qui n'a encore aucune ligne */ if (!r.ok || !Array.isArray(r.body.lines)) return null;
  const n = compte(r.body.lines); if (!b.own) lus.set(cle, n); return n;
}
/** Les monstres de Fate’s Hand, pour le DM seul : le serveur les garde sur son étagère privée et ne les donne qu’à lui. ⛔ Rien d’eux ici. */
let monstres = null;
export async function monstresDe(demande) {
  if (!monstres) { const r = await demande("GET", "/monsters"); if (r.ok && Array.isArray(r.body.monsters)) monstres = r.body.monsters; }
  return monstres;
}
const enListe = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);
/** Le modèle de la carte. @param n ses lignes par genre ; `undefined` : on les compte ; `null` : le serveur n'a pas répondu */
export function modeleDuLivre(b, n) {
  const src = b.own ? { code: codeDuSien(b.id.replace(/^campaign-/, "")), nom: "Campaign book" } : b.fate ? { code: FATE[0], nom: FATE[1] } : sourceDuLivre(b.id, b.name);
  const la = Object.keys(GENRES).filter((k) => n?.[k]), cases = la.filter((k) => GENRES[k][0]).slice(0, 4), reste = la.filter((k) => !cases.includes(k)), toutes = Object.values(GENRES).map(([t]) => t).filter(Boolean);
  const facts = Object.fromEntries(cases.map((k) => [GENRES[k][0], n[k]]));
  const plus = reste.map((k) => `${n[k]} ${GENRES[k][n[k] === 1 ? 1 : 2]}`), dit = b.fate ? DIT_FATE : b.own ? DIT_SIEN : DITS[b.id] || "A book your DM keeps on the shelf.";
  return { fam: "book", kind: b.own ? "Campaign Book" : b.fate ? "Fate’s Hand Book" : "Book", name: b.own ? src.code : src.nom, src: src.code, srcNom: src.nom, facts, sans: toutes.filter((t) => !(t in facts)),
    body: [dit, n === undefined ? "Counting what it holds…" : n === null ? "What it holds could not be read just now. Close this card and try again." : !la.length ? "Nothing in it yet." : plus.length ? `**Also in it.** ${enListe(plus)}.` : "",
      n && la.length && !b.fate && !b.own ? "The numbers count what this site holds of the book, beyond the SRD." : ""].filter(Boolean) };
}
/** View. La carte s'ouvre tout de suite, ses nombres arrivent ensuite ; fermée entre-temps, elle ne revient pas. */
export async function voirLeLivre(b, { demande, select, verrou }) {
  const options = { select, apres: verrou ? [el("p", {}, el("b", {}, "Locked."), ` ${verrou}`)] : [] }, su = b.fate ? !b.mj && CONTENU_FATE : b.own ? undefined : lus.get(`${b.id} ${b.version || ""}`);
  const la = ouvrirCarte(modeleDuLivre(b, su || undefined), options); if (su) return;
  const n = await contenu(b, demande); if (la.carte.isConnected && carteOuverte()) ouvrirCarte(modeleDuLivre(b, n), options);
}

/** Une ligne : le code, le nom, ce qu'il en est ; puis View, et Select ou un cadenas.
    @param p.verrou pourquoi il ne se touche pas ; p.etat le mot du cadenas (« Always open ») ; p.actes d'autres gestes à la place de Select */
export function ligneDuLivre(b, { demande, sous, pris, on, verrou, etat, actes }) {
  const code = b.fate ? FATE[0] : courtDe(b), nom = b.fate ? FATE[1] : b.own ? b.titre || "Campaign book" : sourceDuLivre(b.id, b.name).nom, select = on && { pris, on };
  const voir = btn("View", "", () => voirLeLivre(b, { demande, select, verrou })); voir.setAttribute("aria-label", `View ${nom}`); voir.dataset.k = `voir|${b.id || FATE[0]}`;
  const prend = on && el("button", { type: "button", cls: "btn ok prend", "aria-pressed": String(Boolean(pris)), "aria-label": `Select ${nom}`, "data-k": `prend|${b.id}`, on: () => on() }, pris ? "Selected" : "Select");
  return el("li", { cls: b.own ? "sien" : "" }, el("span", {}, el("b", {}, code, el("i", {}, nom)), sous && el("small", {}, sous)), el("div", { cls: "gestes" }, voir, prend, !on && etat && el("span", { cls: "cadenas" }, etat), actes));
}
export const LIVRE_FATE = { fate: true };
export const AVEC_LES_REGLES = "It goes with the Fate’s Hand rules: it opens and closes with them.", SANS_LES_REGLES = "The SRD rules leave it out. It opens with the Fate’s Hand rules.", A_SA_CAMPAGNE = "It belongs to this campaign and is always open to its players.";

/** Les livres d'un choix : Fate's Hand suit les règles, celui de la campagne est à part, les autres se prennent un par un.
    @param p.sien celui de la campagne { id, titre? }, toujours ouvert ; p.prend absent : rien ne se choisit, la campagne impose */
export function rayon({ liste, regles, pris, prend, sien, demande }) {
  const fate = regles === "fh", autres = liste.filter((b) => !b.own), pretes = liste.filter((b) => b.own && b.id !== sien?.id), ligne = (b) => ligneDuLivre(b, { demande, ...(prend ? { pris: pris.includes(b.id), on: () => prend(b.id) } : { etat: "Open" }) });
  return [sien && el("ul", { cls: "lignes livres a-part" }, ligneDuLivre({ ...sien, own: true }, { demande, sous: "It belongs to this campaign", verrou: A_SA_CAMPAGNE, etat: "Always open" })),
    el("ul", { cls: "lignes livres" }, (fate || prend) && ligneDuLivre(LIVRE_FATE, { demande, sous: fate ? "Goes with the rules" : "Closed: the SRD rules leave it out", verrou: fate ? AVEC_LES_REGLES : SANS_LES_REGLES, etat: fate ? "Always open" : "Closed" }), autres.map(ligne)),
    pretes.length > 0 && el("ul", { cls: "lignes livres a-part" }, pretes.map(ligne))].filter(Boolean);
}
