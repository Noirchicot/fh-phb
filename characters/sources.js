/* ══ D'OÙ VIENT UN SORT ══════════════════════════════════════════════════════════
   Eric, 28/12, 20:34 : « Filtre aussi par source (PHB, SRD , XGE*, HOF) *=adaptation en 5.5 ».
   Et à 22:16 : « Quand tu cites les livres toujours 3 lettres : PHB / XGE / DMG / Etc. »
   Une source est un code de trois lettres, un nom entier, et l'étoile quand la table l'a adaptée à la 5.5. Partout où un livre
   se cite, c'est son code (`mot`, `phrase`, `courtDe`) ; le nom entier ne se lit qu'à la légende (page Books, livre de la campagne).
   ⭐ LA SEULE LISTE DE CODES. Le builder garde la même pour les livres de l'étagère (interrupteurs.mjs, COURTS_DE_LA_TABLE) :
   outils/codes.mjs compare les deux.
   Un sort pris dans un livre la porte (`src`, posé par monte.js) ; sur une fiche recopiée, on la lit dans la page notée (`p`).
   ⛔ Aucun nom de sort ici : la page est publique. Une origine que rien ne dit se dit inconnue, et c'est le livre de la
   campagne qui la donnera. */

/** Les livres de l'étagère, par leur id. */
export const LIVRES = {
  "phb-2024": ["PHB", "Player’s Handbook (2024)"], "dmg-2024": ["DMG", "Dungeon Master’s Guide (2024)"], xgte: ["XGE", "Xanathar’s Guide to Everything"], frhof: ["HOF", "Forgotten Realms: Heroes of Faerûn"],
  efota: ["EFA", "Eberron: Forge of the Artificer"], exeb: ["EXE", "Exploring Eberron (2024)"], "valda-gunslinger": ["GUN", "The Gunslinger Class: Valda’s Spire of Secrets"]
};
/** Les pages notées sur une fiche recopiée : « XGtE 158 », « TGC ». Les sorts d'Elemental Evil y portent leur page de Xanathar's. */
const PAGES = {
  "PHB-2024": LIVRES["phb-2024"], PHB: ["P14", "Player’s Handbook (2014)"], EE: LIVRES.xgte, XGtE: LIVRES.xgte, TCoE: ["TCE", "Tasha’s Cauldron of Everything"],
  FRHoF: LIVRES.frhof, TGC: LIVRES["valda-gunslinger"], HGtMH1: ["HGM", "Heliana’s Guide to Monster Hunting"], TCSR: ["TCS", "Tal’Dorei Campaign Setting Reborn"], DDBD: ["DDB", "D&D Beyond Drops"]
};
/** Fate’s Hand, les règles de la table (Eric, 28/12, 23:54 : « Fate’s hand : FHD ») : son code quand une ligne en vient ; ses mots
    quand on nomme les règles qu'un personnage joue. */
export const FATE = ["FHD", "Fate’s Hand"];
const MAISON = "HBW", SRD = { code: "SRD", nom: "SRD 5.2.1", adapte: false }, INCONNUE = { code: "?", nom: "Origin unknown", adapte: false };
const fait = (l, page) => l && { code: l[0], nom: l[1], adapte: false, ...(page ? { page } : {}) };
const TOUS = [...new Set([...Object.values(LIVRES), ...Object.values(PAGES), FATE])], plat = (t) => t.normalize("NFD").replace(/[^A-Za-z0-9 ]/g, "").toLowerCase().trim();

/** Le code d'une origine qu'on écrit à la main : celui du livre s'il est connu, « HBW » pour une création maison, sinon ses trois
    premières initiales, ou ses trois premières lettres. ⛔ Jamais celui d'un autre livre. */
export function codeDe(nom) {
  const dit = plat(nom), connu = TOUS.find((l) => dit === plat(l[1]) || dit === l[0].toLowerCase()) || PAGES[Object.keys(PAGES).find((k) => dit === plat(k))]; if (connu) return connu[0];
  if (/^homebrew/.test(dit)) return MAISON;
  const mots = dit.split(/\s+/).filter((m, i, l) => l.length === 1 || !/^(the|of|to|and|by|a)$/.test(m)), lettres = mots.join(""), initiales = mots.map((m) => m[0]).join("");
  const essais = [mots.length > 2 && initiales, lettres, lettres[0] + lettres.slice(-2)].filter(Boolean).map((m) => m.slice(0, 3).toUpperCase().padEnd(3, "X")); return lettres ? essais.find((m) => !TOUS.some((l) => l[0] === m) && m !== MAISON && m !== "SRD") || essais[0] : "?";
}
/** La source d'un livre de l'étagère ; un livre arrivé depuis prend le code de son nom. */
export const sourceDuLivre = (id, nom) => fait(LIVRES[id]) || (nom ? { code: codeDe(nom), nom, adapte: false } : INCONNUE);
/** Une ligne qui dit d'où elle vient, Fate’s Hand par son code : « Moonkeeper, FHD ». ⛔ À l'affichage seulement : les fiches gardent
    leurs titres, et les tables leurs mots. */
export const citeFate = (t) => t.replace(/(^|, )Fate’s Hand$/, `$1${FATE[0]}`);
/** Le livre d'une campagne se cite par le code de sa campagne. Eric, 30/12, 04:36 : « c'est un livre à part entière donc fait le
    apparaître dans la liste des livres, c'est le livre FH2 (comme ça ça se distingue d'un potentiel livre FHD qui couvre le lore) ». */
export const codeDuSien = (code) => code.toUpperCase();
/** Un livre dans une liste : « PHB », « FH2 ». */
export const courtDe = (b) => (b.own ? codeDuSien(b.id.replace(/^campaign-/, "")) : sourceDuLivre(b.id, b.name).code);
/** Celle que le serveur dit d'une ligne du livre de la campagne. */
export const deLOrigine = (o) => ({ code: o.code, nom: o.name, adapte: o.adapted, ...(o.page ? { page: o.page } : {}) });
/** La source d'un sort tel que la fiche l'écrit (une entrée de SORTS).
    @returns {{code:string, nom:string, adapte:boolean, page?:string}} */
export function sourceDe(nom, sort) {
  if (sort?.src) return sort.src;
  if (sort?.fh) return fait(FATE);
  if (sort && sort.x && !sort.own) return SRD;
  const [livre, page] = (sort?.p || "").split(" "), lue = fait(PAGES[livre], page); if (lue) return lue;
  const auteur = / \(([^)]+)\)$/.exec(nom || ""); return auteur ? { code: MAISON, nom: `Homebrew, ${auteur[1]}`, adapte: false } : INCONNUE;
}
/** Le mot du filtre et des listes : « PHB », « XGE* ». */
export const mot = (s) => s.code + (s.adapte ? "*" : "");
/** Une ligne citée entière : « XGE*, page 158 » ; une création maison dit aussi de qui elle est, une origine inconnue se dit en mots. */
export const phrase = (s) => (s.code === "?" ? s.nom : `${mot(s)}${s.code === MAISON && s.nom.includes(", ") ? s.nom.slice(s.nom.indexOf(", ")) : ""}${s.page ? `, page ${s.page}` : ""}`);
/** La légende d'un code, la seule place d'un nom entier : « Xanathar’s Guide to Everything, adapted to 5.5 ». */
export const legende = (s) => s.nom + (s.adapte ? ", adapted to 5.5" : "");
/** Les origines qu'on propose d'un toucher au livre de la campagne. */
export const CONNUES = [LIVRES.xgte, PAGES.TCoE, PAGES.HGtMH1, PAGES.TCSR, PAGES.DDBD, [MAISON, "Homebrew"]].map((l) => fait(l));
/** L'ordre des boutons : les règles d'abord, l'inconnu en dernier. */
const ORDRE = ["SRD", "FHD", "PHB", "DMG", "HOF"], rang = (c) => { const i = ORDRE.indexOf(c); return c === "?" ? 99 : i < 0 ? 50 : i; };
export const parOrdre = (a, b) => rang(a.code) - rang(b.code) || mot(a).localeCompare(mot(b));
