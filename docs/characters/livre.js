/* ══ LE LIVRE DE LA CAMPAGNE ════════════════════════════════════════════════════
   Eric, 28/12, 20:30 : « Quand les joueurs ramènent des sorts de je ne sais où. On met les sorts dans campaign book, on nomme
   tout de même son origine. Idem pour les feats. » 20:34, sur la carte : « Ils proposent, tu acceptes. »
   Une page par campagne, la même pour tous : le joueur demande une ligne, le DM la lit, la corrige s'il faut, et l'ouvre. Ouverte,
   elle se lit et se prend comme celle de n'importe quel livre, sur la fiche et dans le builder ; c'est le serveur qui la sert.
   Rien n'entre sans dire d'où il vient, même « I do not know ». */
import { btn, card, close, el, open } from "./ui.js";
import { modeleDe } from "./modeles.js";
import { N } from "./regles-jeu.js";
import { GRANDS, NOMS as GENRE, enBrouillon as brouillonDe, enLigne as ligneDe, pages, vide as videDe } from "./livre-ecrire.js";
import { CONNUES, codeDe, deLOrigine, legende, mot, parOrdre, phrase } from "./sources.js";

const ECOLES = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"], CLASSES = ["Artificer", "Bard", "Cleric", "Druid", "Paladin", "Ranger", "Sorcerer", "Warlock", "Wizard"];
const CARACS = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" }, GENRES = { origin: "Origin feat", general: "General feat", "fighting-style": "Fighting style", "epic-boon": "Epic boon", dragonmark: "Dragonmark feat" };
const TYPES = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
const grand = (m) => m[0].toUpperCase() + m.slice(1), pluriel = (n, m) => `${n} ${m}${n === 1 ? "" : "s"}`;
const INCONNUE = "I do not know";

let c = null, x = null, lignes = null, genres = ["spell", "feat"];       // la campagne ; ce que compte.js nous tend { demande, mj, tete, pose, retour, recoit } ; les lignes du livre
const brouillons = new Map();                // une ligne commencée attend qu'on la finisse, tant que la page est ouverte
const chemin = (id) => `/campaigns/${encodeURIComponent(c.code)}/book${id === undefined ? "" : "/" + id}`;

/* un livre se cite en trois lettres : le bas de la page est le seul endroit qui dit lequel c'est */
const codes = () => { const l = [...new Map((lignes || []).filter((y) => y.origin.code !== "?").map((y) => deLOrigine(y.origin)).sort(parOrdre).map((s) => [mot(s), s])).values()];
  return l.length > 0 && el("section", { cls: "groupe" }, el("h2", {}, "Where they come from"), el("dl", { cls: "sigles" }, l.map((s) => el("div", {}, el("dt", {}, mot(s)), el("dd", {}, s.code === "HBW" ? "Homebrew" : legende(s)))))); };
/** « 12 lines, 2 waiting for you » */
export const dit = (livre, mj) => [livre.open ? pluriel(livre.open, "line") : "Empty for now", livre.asked && `${livre.asked} waiting for ${mj ? "you" : "your DM"}`].filter(Boolean).join(", ");
export async function ouvreLeLivre(campagne, outils) {
  if (!c || c.code !== campagne.code) lignes = null; c = campagne; x = outils; peins();
  const r = await x.demande("GET", chemin()); if (!x.la()) return; if (r.ok) { lignes = r.body.lines; genres = r.body.kinds || genres; } peins(r.ok ? "" : r.body.error);
}
const quoi = (l) => (l.kind === "species" ? "Species" : l.kind === "class" ? "Class" : l.kind === "subclass" ? `${l.data?.class_keys?.[0] || ""} subclass`.trim() : l.kind === "feat" ? GENRES[l.category] : l.level ? `Level ${l.level} spell` : "Cantrip");
function peins(faute = "") {
  const mj = x.mj, attend = (lignes || []).filter((l) => l.state === "asked"), dedans = (lignes || []).filter((l) => l.state === "open");
  const groupe = (titre, sous, ...k) => el("section", { cls: "groupe" }, el("h2", {}, titre, sous && el("small", {}, sous)), k);
  const rayons = [["Species", dedans.filter((l) => l.kind === "species")], ["Classes", dedans.filter((l) => l.kind === "class")], ["Subclasses", dedans.filter((l) => l.kind === "subclass")], ["Feats", dedans.filter((l) => l.kind === "feat")], ...Array.from({ length: 10 }, (_, n) => [n ? `Level ${n}` : "Cantrips", dedans.filter((l) => l.kind === "spell" && l.level === n)])].filter(([, l]) => l.length);
  x.pose([x.tete(c.code, "Campaign book"), el("div", { cls: "retour" }, btn(mj ? "Back to the table" : "Back to my characters", "", x.retour)),
    faute && el("p", { cls: "faute seule", role: "alert" }, faute),
    el("p", { cls: "libre" }, mj ? "What your players bring from a book you do not share, a site or their own head goes here, and says where it comes from. A line is open to this campaign as soon as you accept it." : "Found a spell or a feat in no book of this campaign? Ask for it here and say where it comes from. Once your DM accepts it, you can take it like any other."),
    el("div", { cls: "deux" }, btn(mj ? "Add a spell" : "Ask for a spell", "", () => ecrire("spell")), btn(mj ? "Add a feat" : "Ask for a feat", "", () => ecrire("feat")),
      /* un serveur d'avant ne dit pas ce qu'il sait garder : il n'a que les sorts et les dons */
      mj && GRANDS.filter((k) => genres.includes(k)).map((k) => btn(`Add a ${GENRE[k]}`, "", () => ecrire(k)))),
    !lignes && !faute && el("p", { cls: "libre" }, "Opening…"),
    attend.length > 0 && groupe(mj ? "Waiting for you" : "Waiting for your DM", mj ? "Read it, change it if you like, then accept it" : "Only you and your DM see them", el("ul", { cls: "p lignes" }, attend.map((l) => el("li", {},
      el("span", {}, el("b", {}, l.name), el("small", {}, [quoi(l), phrase(deLOrigine(l.origin)), l.by && `asked by ${l.by}`].filter(Boolean).join(" · "))), btn("Read", "", () => lire(l)), mj && btn("Accept", "ok", () => ecrit("PUT", l.id, {})))))),
    rayons.map(([titre, l]) => groupe(titre, null, el("div", { cls: "voies tomes" }, l.map((y) => el("button", { cls: "lc-o", on: () => lire(y) }, y.name, el("small", {}, y.origin.code === "?" ? "Origin unknown" : mot(deLOrigine(y.origin)))))))),
    lignes && !lignes.length && el("p", { cls: "libre" }, "Nothing here yet."),
    codes()].flat(9).filter(Boolean));
}
async function ecrit(method, id, body, rate) {
  const r = await x.demande(method, chemin(id), body); if (!r.ok) return rate ? rate(r.body.error) : (close(), peins(r.body.error)), false;
  lignes = r.body.lines; c = x.recoit(r.body.home) || c; close(); peins(); return true;
}

/* ── lire une ligne ── */
async function lire(l) {
  let d = l.data;
  if (!d) { const id = `campaign-${c.code.toLowerCase()}`, r = await x.demande("GET", `/books/${id}/${encodeURIComponent(l.line)}`); if (!r.ok) return peins(r.body.error); d = { ...r.body.data, description: r.body.data.description.replace(/\n\nOrigin[^\n]*$/, "") }; }
  if (l.kind === "class") (await import("./classe-livre.js")).entre({ [l.name]: { ...d, livre: l.origin.code } }); // sa carte lit la classe à côté des douze
  const espece = GRANDS.includes(l.kind) && !genres.includes(l.kind), mien = x.mj || l.state === "asked", o = deLOrigine(l.origin), connue = l.origin.code !== "?";
  const m = modeleDe(l.kind, { nom: l.name, src: connue ? mot(o) : "", srcNom: connue ? legende(o) : undefined, ligne: d, x: d.description || "Its text is not written yet." });
  card({ m, apres: [d.higher && el("p", {}, el("b", {}, "Higher slots."), ` +${d.higher} ${d.higher > 1 ? "dice" : "die"} for each slot level above ${d.level}.`), (o.page || !connue) && el("p", { cls: "origine" }, connue && el("b", {}, "Origin."), ` ${phrase(o)}${connue ? "." : ""}`)].filter(Boolean),
    acts: [x.mj && l.state === "asked" && btn("Accept", "ok", () => ecrit("PUT", l.id, {})), mien && !espece && btn("Change", "", () => ecrire(l.kind, l, enBrouillon(l, d))), mien && btn(x.mj ? (l.state === "asked" ? "Refuse" : "Remove") : "Take back", "ko", () => (l.state === "open" ? retire(l) : ecrit("DELETE", l.id)))].filter(Boolean) });
}
const retire = (l) => card({ title: `Remove ${l.name}?`, sub: quoi(l), body: [el("p", {}, "Nobody can take it any more. A character who already has it keeps its name, and the text it had when it was taken.")], acts: [btn("Keep", "", () => lire(l)), btn("Remove", "ko", () => ecrit("DELETE", l.id))] });

/* ── écrire une ligne ── par petites pages, pour que chacune tienne à l'écran */
const vide = (kind) => ({ name: "", origine: "", page: "", adapte: false, ...(GRANDS.includes(kind) ? videDe(kind) : kind === "spell" ? { level: 1, school_key: "", class_keys: [], casting_time: "Action", range: "", components: "V, S", duration: "Instantaneous", ritual: false, jet: "", dice: "", what: "", higher: 0 } : { category: "general", prerequisite: "", from: [] }), description: "" });
function enBrouillon(l, d) {
  const o = l.origin, rend = { ...vide(l.kind), name: l.name, origine: o.code === "?" ? INCONNUE : o.name, page: o.page || "", adapte: o.adapted, description: d.description || "" };
  if (GRANDS.includes(l.kind)) return { ...rend, ...brouillonDe(l.kind, d) };
  if (l.kind === "feat") return { ...rend, category: d.category, prerequisite: d.prerequisite || "", from: d.ability_increase?.from || [] };
  const des = d.damage?.[0] || d.healing || d.extra;
  return { ...rend, level: d.level, school_key: d.school_key, class_keys: d.class_keys, casting_time: d.casting_time, range: d.range, components: d.components, duration: d.duration, ritual: d.ritual, jet: d.cast_type === "attack" ? "attack" : d.save_ability || "",
    dice: des?.dice || "", what: d.damage ? d.damage[0].types[0] : d.healing ? (d.healing.modifier ? "heal+" : "heal") : d.extra ? "extra" : "", autre: d.extra?.what || "", higher: d.higher || 0 };
}
function enLigne(kind, d) {
  const inconnue = !d.origine.trim() || d.origine.trim() === INCONNUE, origin = inconnue ? { code: "?", name: "Origin unknown", adapted: d.adapte } : { code: codeDe(d.origine), name: d.origine, page: d.page, adapted: d.adapte };
  if (GRANDS.includes(kind)) return { kind, name: d.name, data: { ...ligneDe(kind, d), description: d.description, origin } };
  if (kind === "feat") return { kind, name: d.name, data: { category: d.category, prerequisite: d.prerequisite, ...(d.from.length ? { ability_increase: { from: d.from } } : {}), description: d.description, origin } };
  const dice = d.dice.replace(/\s/g, ""), effet = !dice ? {} : TYPES.includes(d.what) ? { damage: [{ dice, types: [d.what] }] } : /^heal/.test(d.what) ? { healing: { dice, modifier: d.what === "heal+" } } : { extra: { dice, what: d.autre?.trim() || "extra" } };
  return { kind, name: d.name, data: { level: Number(d.level), school_key: d.school_key, class_keys: d.class_keys, casting_time: d.casting_time, range: d.range, components: d.components, duration: d.duration, ritual: d.ritual, ...(d.jet === "attack" ? { cast_type: "attack" } : d.jet ? { save_ability: d.jet } : {}), ...effet, ...(dice && d.level > 0 ? { higher: Number(d.higher) || 0 } : {}), description: d.description, origin } };
}
function ecrire(kind, l = null, d = null, page = 0, faute = "") {
  const cle = `${c.code} ${l ? l.id : kind}`; d ||= brouillons.get(cle) || vide(kind); brouillons.set(cle, d);
  const encore = (plus = {}, mot = "") => ecrire(kind, l, Object.assign(d, plus), page, mot), va = (n, mot) => ecrire(kind, l, d, n, mot);
  const note = (champ) => (e) => { d[champ] = e.target.value; };
  const saisie = (titre, champ, attrs = {}, aide) => { const i = el(attrs.rows ? "textarea" : "input", { autocomplete: "off", ...attrs, ...(attrs.rows ? {} : { value: d[champ] }) }); if (attrs.rows) i.value = d[champ]; i.addEventListener("input", note(champ)); return el("label", { cls: "champ" }, titre, i, aide && el("small", {}, aide)); };
  const choisi = (titre, champ, liste, apres) => { const s = el("select", {}, liste.map(([v, m]) => el("option", { value: v, selected: String(v) === String(d[champ]) }, m))); s.addEventListener("change", (e) => { d[champ] = e.target.value; apres?.(); }); return el("label", { cls: "champ" }, titre, s); };
  const jetons = (liste, pris, on) => el("div", { cls: "voies" }, liste.map(([v, m, dit]) => el("button", { type: "button", cls: "lc-o", ...(dit ? { title: dit, "aria-label": dit } : {}), "aria-pressed": String(pris(v)), on: () => on(v) }, m)));
  const bascule = (champ, ordre) => (v) => encore({ [champ]: ordre.filter((y) => (y === v ? !d[champ].includes(v) : d[champ].includes(y))) });
  const propose = (id, l) => el("datalist", { id }, l.map((v) => el("option", { value: v })));

  /* une origine déjà écrite dans ce livre se redonne d'un toucher, comme les livres connus */
  const autres = [...new Set((lignes || []).filter((y) => y.origin.code !== "?").map((y) => y.origin.name))].filter((n) => !CONNUES.some((k) => k.nom === n)), origines = [...CONNUES.map((k) => k.nom), ...autres].slice(0, 12);
  const PAGES = [[`The ${kind === "spell" || kind === "feat" ? kind : GENRE[kind]}, and where it comes from`, () => [saisie("Name", "name", { maxlength: 60, autocapitalize: "words" }),
      saisie("Where it comes from", "origine", { maxlength: 80, list: "origines" }, "A book, a site, a person. Say so if you do not know."), /* le code au toucher, le nom entier dans la case ; un code déjà montré laisse place au nom (deux auteurs de HBW) */ jetons([...origines.map((n, i) => [n, origines.findIndex((y) => codeDe(y) === codeDe(n)) < i ? n.replace(/^Homebrew, /, "") : codeDe(n), n]), [INCONNUE, INCONNUE]], (v) => v === d.origine, (v) => encore({ origine: v === d.origine ? "" : v })),
      el("div", { cls: "ajout" }, saisie("Page", "page", { maxlength: 12 }), el("button", { type: "button", cls: "lc-o", "aria-pressed": String(d.adapte), on: () => encore({ adapte: !d.adapte }) }, "Adapted to 5.5", el("small", {}, "Its book plays the 2014 rules")))], () => (!d.name.trim() ? "Give it a name." : !d.origine.trim() ? "Say where it comes from, even if you do not know." : "")]];
  if (kind === "spell") PAGES.push(["How it is cast", () => [el("div", { cls: "paire" }, choisi("Level", "level", Array.from({ length: 10 }, (_, n) => [n, n ? `Level ${n}` : "Cantrip"])), choisi("School", "school_key", [["", "Choose"], ...ECOLES.map((k) => [k.toLowerCase(), k])]),
      saisie("Casting time", "casting_time", { list: "temps", maxlength: 60 }), saisie("Range", "range", { list: "portees", maxlength: 60, placeholder: "60 feet" }), saisie("Duration", "duration", { list: "durees", maxlength: 60 })),
      el("div", { cls: "ajout" }, saisie("Components", "components", { list: "composantes", maxlength: 120 }), jetons([[true, "Ritual"]], () => d.ritual, () => encore({ ritual: !d.ritual }))),
      propose("composantes", ["V, S", "V, S, M", "V, S, M (a pearl worth 100 GP)"]), propose("temps", ["Action", "Bonus Action", "Reaction", "1 minute", "10 minutes", "1 hour"]), propose("portees", ["Self", "Touch", "30 feet", "60 feet", "90 feet", "120 feet"]), propose("durees", ["Instantaneous", "1 round", "Concentration, up to 1 minute", "Concentration, up to 10 minutes", "Concentration, up to 1 hour", "8 hours"]),
      el("h4", {}, "Who can learn it"), jetons(CLASSES.map((k) => [k, k]), (v) => d.class_keys.includes(v), bascule("class_keys", CLASSES))], () => (!d.school_key ? "Choose its school." : !d.class_keys.length ? "Choose at least one class." : "")]);
  const texte = saisie("What it does", "description", { rows: 6, maxlength: 3900 }, "In your own words, not copied from its book.");
  if (GRANDS.includes(kind)) PAGES.push(...pages(kind, { d, encore, c, classes: [...new Set([...Object.keys(N.classes).filter((k) => !N.classes[k].ferme), ...(lignes || []).filter((y) => y.kind === "class").map((y) => y.name)])].sort() }));
  else PAGES.push(kind === "spell" ? ["What it does", () => [el("div", { cls: "paire" }, choisi("Attack or save", "jet", [["", "Neither"], ["attack", "Spell attack"], ...Object.keys(CARACS).map((v) => [v, `${v.toUpperCase()} save`])]), saisie("Dice", "dice", { maxlength: 6, placeholder: "2d8, or nothing" }),
      choisi("The dice are", "what", [["", "Choose"], ...TYPES.map((t) => [t, grand(t)]), ["heal+", "Healing + modifier"], ["heal", "Healing"], ["extra", "Another kind"]], () => encore()), d.what === "extra" ? saisie("What they are", "autre", { maxlength: 40, placeholder: "extra damage" }) : choisi("Per higher slot", "higher", [0, 1, 2, 3, 4].map((n) => [n, n ? pluriel(n, "die").replace("dies", "dice") : "Nothing"]))), texte], () => (d.dice.trim() && !/^\s*[1-9]\d?\s*d\s*(4|6|8|10|12)\s*$/i.test(d.dice) ? "Dice are written 2d8." : d.dice.trim() && !d.what ? "Say what these dice are." : "")]
    : ["What it does", () => [el("div", { cls: "paire" }, choisi("Kind", "category", Object.entries(GENRES)), saisie("Prerequisite", "prerequisite", { maxlength: 120, placeholder: "Level 4+" })), el("h4", {}, "It raises one of these by 1"), jetons(Object.entries(CARACS), (v) => d.from.includes(v), bascule("from", Object.keys(CARACS))), texte], () => ""]);

  const [titre, dessin, manque] = PAGES[page], petite = PAGES[page].ouverte?.(), referme = PAGES[page].referme, dernier = page === PAGES.length - 1, envoie = async () => { if (await ecrit(l ? "PUT" : "POST", l?.id, enLigne(kind, d), (mot) => encore({}, grand(mot) + "."))) brouillons.delete(cle); };
  const f = el("form", { cls: "ecrit" }, dessin(), faute && el("p", { cls: "faute", role: "alert" }, faute),
    el("div", { cls: "row" }, petite ? btn("Cancel", "", () => referme(false)) : page > 0 ? btn("Back", "", () => va(page - 1)) : btn("Cancel", "", () => { brouillons.delete(cle); close(); }), el("button", { cls: "btn ok", type: "submit" }, petite ? "Keep it" : !dernier ? "Next" : x.mj ? (l?.state === "asked" ? "Accept" : l ? "Save" : "Put it in the book") : l ? "Save" : "Ask my DM")));
  f.addEventListener("submit", (e) => { e.preventDefault(); if (petite) return referme(true); const mot = manque(); if (mot) return encore({}, mot); dernier ? envoie() : va(page + 1); });
  open(el("h3", {}, d.name.trim() && page ? d.name : l ? "Change this line" : `A ${GENRE[kind] || kind}`), el("div", { cls: "st" }, `${titre}. ${page + 1} of ${PAGES.length}`), el("hr"), f, propose("origines", origines));
}
