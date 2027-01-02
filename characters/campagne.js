/* ══ LA PORTE DE LA CAMPAGNE ═══════════════════════════════════════════════════
   Eric, 27/12 : « Code de campagne, nom du personnage = accès à la fiche. Code de campagne, nom du DM =
   accès à toutes les fiches. » Ce fichier demande le code et le nom, ouvre la fiche, puis enregistre l'état
   de jeu au serveur quand il change. Il ne connaît aucune règle d'accès : c'est le serveur qui répond.
   Le même jour, 13:43 : « le DM décide du nom du joueur et du code perso ». Qui se connecte ainsi a un compte (compte.js) ;
   le code de campagne et le nom du personnage n'ouvrent plus que les fiches sans joueur. */
import { $, el, open, close, btn, card, avis, occupe } from "./ui.js";
import { appel, table, DEMO } from "./transport.js";
import { S, F } from "./etat.js";
import { sure } from "./portrait.js";
import { courtDe } from "./sources.js";
import { lignes, retiens, oublie, entreDans, naissance, compte, deconnecte } from "./carnet.js";
import { champ, chezSoi, seConnecter } from "./compte.js";
import { ficheDe, persosIci } from "./du-builder.js";
import { pontDeCreation } from "./creation-pont.js";
import { N, joue, jourDe } from "./regles-jeu.js";
import { voyant } from "./voyant.js";
import { aRejouer, classesDites, especeDite, lisJournal } from "./journal.js";
import { enCreation, nait, pretsDe, provisoire, retiensPrets } from "./naissance.js";
import { detailDesCaracs } from "./caracs-detail.js";
import SORTS from "./sorts.js";
import SORTS_FH from "./sorts-fh.js";
import { APP } from "./volet.js";

const BUILDER = "https://noirchicot.github.io/fhpc/ui/builder/index.html", REGLES = "https://noirchicot.github.io/fh-phb/";
const PONT = BUILDER.replace("index.html", "creation-pont.html");
/* le builder s'ouvre comme partout sur le site : dans sa fenêtre, à sa taille (fh-widget.js) ; un onglet sur iPad */
const aller = (ou) => { if (DEDANS) return void auxParents("au-builder"); const a = el("a", { href: BUILDER + ou, "data-fh-widget": "", ...(DEMO ? { target: "_blank", rel: "noopener" } : {}) }); document.body.append(a); a.click(); a.remove(); };
const lien = (mot, href) => el("a", { cls: "btn info", href, target: "_blank", rel: "noopener" }, mot);
const mots = (slug) => slug && slug.split("-").map((m) => m[0].toUpperCase() + m.slice(1)).join(" ");
const qui = (r) => [mots(r.species), mots(r.class), r.level && `level ${r.level}`].filter(Boolean).join(", ") || "Just created";

let fiche = null;                 // { start, etat } : ce que la fiche nous tend
let moi = null;                   // { player, code } : son compte ; ou { code, name, key } : l'ancienne porte
let vu = null;                    // la dernière réponse du serveur
let ouverte = null;               // la fiche ouverte : { id, name, doc, brev, rev, texte, local }
/* où vit la fiche ouverte : par son numéro dans un compte, par son nom à l'ancienne porte */
const ici_ = (o, quoi) => `/sheets/${moi.player ? o.id : encodeURIComponent(o.name)}/${quoi}`;
/* la page se recharge entre deux fiches, et revient du builder par « Retour » : ce qui était ouvert se rouvre */
const PORTE = "fh-porte", PORTE_APP = "fh-porte-app";
const reprendra = (x) => { try { const ou = APP ? localStorage : sessionStorage, cle = APP ? PORTE_APP : PORTE; x ? ou.setItem(cle, JSON.stringify(x)) : ou.removeItem(cle); } catch { /* la porte se redemandera */ } };
/* l'app (volet.js) se rouvre sur la fiche qu'on y a laissée ; un onglet neuf, sur la liste */
const aReprendre = () => { if (APP) try { return JSON.parse(localStorage.getItem(PORTE_APP)); } catch { return null; } if (performance.getEntriesByType("navigation")[0]?.type === "navigate") return null; try { return JSON.parse(sessionStorage.getItem(PORTE)); } catch { return null; } };
/* le builder (fhpc, sheet-hub.mjs) ouvre une fiche par son adresse : #open=<id>, suivi de « &builder » quand elle est
   dans son Sheet, et de « &anvil » pour l'enclume. Là, elle lui rend la main au lieu de changer de page. Avec « &levels »,
   elle ne montre rien : elle compte les niveaux pour les écrans du builder (niveaux-pont.js). */
const lien_ = () => { const m = /^#open=([^&]+)(&builder)?(&anvil)?(&levels)?$/.exec(location.hash); try { return m && { id: decodeURIComponent(m[1]), enclume: Boolean(m[3]), niveaux: Boolean(m[4]) }; } catch { return null; } };
const DEDANS = window.parent !== window && /&builder/.test(location.hash), auxParents = (fh, plus) => { parent.postMessage({ fh, ...plus }, location.origin); };   // des accolades : sous Safari, un postMessage en appel terminal d'une flèche (depuis une promesse ou un minuteur) arrive avec pour source la fenêtre qui le reçoit, et le builder, qui n'écoute que son cadre, perdait les réponses d'erreur des niveaux (mesuré au moteur de Safari, 29/12)
/* Eric, 27/12, 19:23 : « pouvoir transformer en app pour pouvoir réduire la fiche latéralement ». L'app vit chez le builder (fhpc,
   ui/app/) : installée, ou dans une fenêtre étroite qui se range d'elle-même à droite de l'écran. Au doigt, le système tient les
   fenêtres : il ne reste que l'installation. */
const APPLI = BUILDER.replace("builder/index.html", "app/"), ONGLET = !APP && !DEDANS && !DEMO, ETROITE = ONGLET && !matchMedia("(pointer: coarse)").matches;
async function enFenetre() {
  const w = window.open("", "sowlreach", `popup,width=420,height=${Math.min(760, screen.availHeight)},left=${(screen.availLeft || 0) + screen.availWidth - 420},top=${screen.availTop || 0}`);
  if (!w) return card({ title: "Narrow window", sub: "Your browser blocked it", body: [el("p", {}, "Allow pop-ups for this site, then try again.")] });
  const o = ouverte; if (!o && w.sowlreach) return w.focus(); /* déjà ouverte : elle revient devant telle qu'elle est */
  if (o) { await enregistrer(); try { localStorage.setItem(PORTE_APP, sessionStorage.getItem(PORTE)); } catch { /* elle s'ouvrira sur la liste */ } }
  w.location.href = APPLI; w.focus(); if (o) sortir();
}
const fenetre = () => ONGLET && el("p", { cls: "libre" }, "Sowlreach beside your map: ", ETROITE && [el("button", { type: "button", on: enFenetre }, "open a narrow window"), " or "], el("a", { href: APPLI, target: "_blank", rel: "noopener" }, ETROITE ? "install the app" : "Install the app"), ".");
const dehorsEncore = () => document.documentElement.classList.contains("seuil");

/* ── l'accueil « My characters » ──
   Eric, 27/12 : « au lieu de create character, mets plutôt my characters dans le menu du site », puis « remodifie
   l'accueil derrière ». Qui revient trouve ses personnages d'abord, à un toucher ; qui arrive trouve la campagne d'abord. */
/* qui porte le sac commun (coffre.js) : la même question aux deux portes */
table.partage = (methode, corps) => appel(moi, methode, moi.player ? `/campaigns/${encodeURIComponent(table.code)}/bag` : "/bag", corps);
const lune = () => el("button", { cls: "astre", id: "astre2", "aria-label": "Switch between day and night", on: () => $("astre").click() }, el("span"));
let brouillon = { code: "", name: "" };
/* tout en haut : le titre, ce qu'on fait ici, et la sortie dès que cet appareil retient quelque chose */
const tete = (titre, sous, bas) => el("header", { cls: "ink" }, el("div", {}, el("div", { cls: "chemin" }, !DEDANS && el("a", { cls: "chez", href: "../", ...(APP && { target: "_blank", rel: "noopener" }) }, "Fate’s Hand"), el("span", { cls: "marque" }, "Sowlreach")), el("h1", {}, titre), el("p", {}, sous)), el("div", { cls: "droite" }, (compte() || lignes().length > 0) && btn("Sign out", "", partir), lune()), bas);
function partir() {
  const c = compte();
  card({ title: "Sign out?", sub: c ? c.player : "On this device", body: [el("p", {}, `This device forgets ${c?.role === "dm" ? "your name, the DM key" : c ? "your name, your code" : "the codes, the DM key if it was given"} and the campaigns it opened. Nothing is deleted: signing in brings everything back.`)],
    acts: [btn("Stay", "", close), btn("Sign out", "ko", () => { deconnecte(); outils.vue = null; reprendra(null); moi = null; vu = null; brouillon = { code: "", name: "" }; close(); accueil(); })] });
}
/* l'ancienne porte, pour les fiches qui n'ont pas encore de joueur */
function rejoindre(faute, seul) {
  const [code, lc] = champ("Campaign code", { value: brouillon.code, autocapitalize: "characters", maxlength: 24 });
  const [nom, ln] = champ("Character’s name", { value: brouillon.name, maxlength: 60 });
  const f = el("form", { cls: "p rejoindre" }, el("h2", {}, "Open with a campaign code"), el("p", {}, "For a character that has no player yet: the campaign’s code, then the character’s first name."),
    el("div", { cls: "champs" }, lc, ln, el("button", { cls: "btn ok", type: "submit" }, "Open")), faute && el("p", { cls: "faute", role: "alert" }, faute));
  f.addEventListener("submit", (e) => { e.preventDefault(); brouillon = { code: code.value, name: nom.value }; if (!code.value.trim() || !nom.value.trim()) return accueil("Both the code and the name are needed."); entrer(brouillon); });
  if (faute || seul) setTimeout(() => (code.value && !faute.includes("code") ? nom : code).focus({ preventScroll: true }));
  return f;
}
/* une carte par personnage : le portrait, le nom, la classe, la table où il joue */
function tuile(x) {
  const s = x.sheet, face = sure(s.face), va = () => (x.local ? ouvrirIci(s.id) : x.role === "dm" ? enDM(x) : entrer(x));
  return el("div", { cls: "p perso", style: `--ton:${fhTon.couleur(s.ton || "Bronze")}` },
    el("button", { cls: "va", "aria-label": `Open ${s.name}`, on: va }, el("span", { cls: "im" }, face ? el("img", { src: face, alt: "" }) : el("b", { cls: "mono" }, s.name[0])), el("b", { cls: "nom" }, s.name), el("span", { cls: "quoi" }, s.quoi), el("span", { cls: "table" }, x.title)),
    !x.tenu && el("button", { cls: "oter", "aria-label": `Remove ${s.name} from this device`, on: () => ote(x, s.name) }, "×"));
}
/* les personnages du builder, gardés dans ce navigateur : ceux d'une campagne se rangent sous elle, les autres sont à toi seul */
let ici = [];
function lesPersos(l) {
  const joues = l.filter((x) => x.role === "player" && x.sheet).map((x) => ({ ...x, tenu: ici.some((p) => p.doc.id === x.sheet.id) }));
  const seuls = ici.filter((p) => !joues.some((x) => x.sheet.id === p.doc.id)).map(({ doc, code }) => {
    const mj = code && l.find((x) => x.role === "dm" && x.code === code), sheet = { id: doc.id, name: doc.name, quoi: ditDe(doc, avecNiveaux(doc).fiche || ficheDe(doc)), face: null };
    return mj ? { ...mj, sheet, tenu: true } : { local: true, tenu: true, title: "Only on this device", sheet };
  });
  return [...joues, ...seuls];
}
const ote = (x, nom) => card({ title: `Remove ${nom}?`, sub: "From this device only", body: [el("p", {}, "The sheet stays in the campaign. The same code and name bring it back.")], acts: [btn("Remove", "ko", () => { oublie(x); close(); accueil(); }), btn("Keep", "", close)] });
/* la clé du DM retenue avant les comptes : elle ouvre la table */
const enDM = (x) => outils.entre({ player: x.name, code: x.key || "" });
const tuileMJ = (x) => el("div", { cls: "p perso mj" }, el("button", { cls: "va", "aria-label": `Open ${x.title} as the DM`, on: () => enDM(x) }, el("span", { cls: "im" }, el("img", { src: "img/back.webp", alt: "" })), el("b", { cls: "nom" }, x.title), el("span", { cls: "quoi" }, "Characters, players, books"), el("span", { cls: "table" }, "Dungeon Master")), el("button", { cls: "oter", "aria-label": `Remove ${x.title} from this device`, on: () => ote(x, x.title) }, "×"));
const libre = () => el("p", { cls: "libre" }, "No campaign? The ", el("a", { href: BUILDER, "data-fh-widget": "", target: "_blank", rel: "noopener" }, "builder"), " and the ", el("a", { href: REGLES, target: "_blank", rel: "noopener" }, "rules"), " are open to everyone, with the SRD and Fate’s Hand.");
function accueil(faute = "", porte = "") {
  if (outils.vue) return void outils.vue(faute || porte);
  if (compte()) return void chezSoi({ ...outils, faute });
  const l = lignes(), persos = lesPersos(l), mj = l.filter((x) => x.role === "dm"), vide = !l.length && !persos.length, essai = (mot, f) => el("button", { type: "button", on: f }, mot);
  $("accueil").replaceChildren(...[tete("My characters", vide ? "Your sheets will wait for you here" : "Tap one to open its sheet"),
    vide && seConnecter(outils, porte),
    !vide && el("div", { cls: "persos" }, mj.map(tuileMJ), persos.map(tuile), el("button", { cls: "perso neuf", on: () => outils.nouveau(null) }, el("span", { cls: "im" }, el("i", {}, "+")), el("b", { cls: "nom" }, "New character"), el("span", { cls: "quoi" }, "Built step by step"))),
    !vide && seConnecter(outils, porte),
    el("details", { cls: "ancienne", open: Boolean(faute) }, el("summary", {}, "I only have a campaign code"), rejoindre(faute, false)),
    libre(), fenetre(),
    DEMO && el("div", { cls: "demo" }, "Demo shortcuts. Nothing leaves this browser.", el("div", { cls: "row" },
      DEMO.joueurs.map((j) => essai(`${j.player}, ${j.code}`, () => outils.entre(j))), essai("Eric, with the key", () => outils.entre({ player: "Eric", code: DEMO.key })), essai("A wrong code", () => outils.entre({ player: "Player 1", code: "NOPE" })), essai(`${DEMO.code} + ${DEMO.sansJoueur}`, () => entrer({ code: DEMO.code, name: DEMO.sansJoueur }))))].filter(Boolean));
}
/* ce que le compte demande à la porte */
const outils = {
  tete, libre, fenetre, DEMO, local: () => ici, peint: () => dehorsEncore(),
  accueil, entre: null, // posé par compte.js
  async ouvre(id) {
    moi = compte(); let r; try { r = await appel(moi, "GET", `/sheets/${id}`); } catch { return accueil("The campaign server did not answer. Nothing was changed; try again."); }
    if (!r.ok) return accueil(r.body.error);
    vu = r.body; table.code = vu.campaign?.code || null; montrer(vu.sheet);
  },
  ouvreIci: (id) => ouvrirIci(id), dit: (doc) => ditDe(doc, avecNiveaux(doc).fiche || ficheDe(doc)), document: (doc) => avecNiveaux(doc),
  /* la page qui prend la place de l'accueil : la création d'un personnage (compte.js), ou rien */
  vue: null, nouveau: null,
  /* le builder s'ouvre avec ces choix, et y range le personnage qu'il crée ; la démo, elle, le crée sans lui */
  builder: (choix) => { naissance(choix); aller("#new"); },
  /* Eric, 1/1/2027 : « créer un perso avec l'expert (Modify) à partir du lvl 1 ». Son document neuf ; compte.js le range, puis l'ouvre. */
  nait: async (choix) => { const pont = pontDeCreation(PONT, {}); try { return await nait(pont, choix); } finally { pont.ferme(); } },
};
async function entrer(v) {
  moi = { code: v.code.trim().toUpperCase(), name: v.name.trim(), key: v.key || "" }; table.code = moi.code;
  let r; try { r = await appel(moi, "GET", ""); } catch { return accueil("The campaign server did not answer. Nothing was changed; try again."); }
  if (r.status === 401) return accueil("", "The DM signs in here, with the DM key.");
  if (r.status === 404) return accueil("The campaign server is not online yet. Your own characters still open here.");
  if (r.status === 403) return accueil(r.body.signIn || /own code/.test(r.body.error) ? "This character has a player now: sign in above with your name and your own code." : /name/.test(r.body.error) ? "The DM has not added this name to the campaign. Check the spelling, or ask them." : "This campaign code is unknown.");
  if (!r.ok) return accueil(r.body.error);
  vu = r.body; close();
  if (vu.role !== "player") entreDans({ role: "player", code: moi.code, name: moi.name });
  brouillon = { code: "", name: "" };
  if (vu.role === "guest") { if (dehorsEncore()) accueil(); return inconnu(); }
  montrer(vu.sheet);
}
/* un personnage qui n'est dans aucune campagne : la même fiche, son état de jeu et ses niveaux gardés dans ce navigateur */
const JEU = (id) => "fh-jeu-" + id, MONTE = (id) => "fh-monte-" + id;
/** Son document, avec la fiche que Manage lui a faite ici s'il en a une. */
const avecNiveaux = (doc) => { try { const fiche = JSON.parse(localStorage.getItem(MONTE(doc.id))); return fiche ? { ...doc, fiche } : doc; } catch { return doc; } };
async function ouvrirIci(id) {
  ici = await persosIci();
  const p = ici.find((x) => x.doc.id === id); if (!p) return accueil("This character is no longer in this browser.");
  const doc = avecNiveaux(p.doc); if (!doc.fiche && !ficheDe(doc)) return pasFinie(doc);
  let play = null; try { play = JSON.parse(localStorage.getItem(JEU(id))); } catch { /* il repart à neuf */ }
  moi = null; vu = null; montrer({ name: doc.name, build: doc, play, local: true, buildRevision: p.revision });
}
/* retour à l'accueil : la page se recharge, la fiche suivante part d'un écran neuf */
async function sortir() { await enregistrer(); if (DEDANS) { close(); return auxParents("mes-persos"); } reprendra(null); ouverte = null; if (demarree) return location.reload(); close(); accueil(); }

/* ── un nom que la campagne attend, sans fiche encore ── */
function inconnu() {
  open(el("h3", {}, moi.name), el("div", { cls: "st" }, "No sheet yet"), el("hr"),
    el("p", {}, "The campaign is waiting for you. The builder knows where you come from: Save character, at the end, and the sheet opens here."), livres(vu.books),
    el("div", { cls: "row" }, btn("Back", "", close), DEMO ? btn("Create it, as the builder would", "ok", creer) : btn("Create this character", "ok", () => { close(); aller("#new"); })));
}
async function creer() {
  const document = await DEMO.document(moi.name), r = await appel(moi, "POST", "/sheets", { document });
  if (!r.ok) { close(); return accueil(r.body.error); }
  vu = { ...vu, role: "player", sheet: r.body }; montrer(r.body);
}
/** Ce que l'accueil montrera de lui la prochaine fois. */
const souvenir = (s, f) => { /* f : sa fiche au départ ; les niveaux gagnés sont dans le document */ if (vu?.role !== "player" || moi.player) return; const x = { role: "player", code: moi.code, name: s.name, title: vu.campaign.title }; entreDans(x);
  retiens({ ...x, sheet: { id: s.build.id, name: s.name, face: s.play?.S?.portrait?.grand || s.build.portrait?.grand || null, ton: s.play?.S?.ton || f?.ton || null, quoi: ditDe(s.build, f), fiche: Boolean(s.build.fiche) } }); };
/** « Elf Wizard 1 » ; sans classe encore, ce que ses choix en disent. */
function ditDe(doc, f) {
  if (f) { const cls = classesDites(f.cls, doc); return `${cls.includes(",") ? "" : especeDite(f.esp, doc) + " "}${cls}`; }
  const de = (p) => doc.build.choices.find((x) => x.path === p); return qui({ species: de("species")?.ref?.id.split(":").pop(), class: de("class")?.ref?.id.split(":").pop(), level: de("class") && de("level")?.value });
}
const livres = (l) => el("p", {}, l.length ? ["Books shared by the DM: ", el("b", {}, l.map(courtDe).join(", ")), "."] : "The DM has not shared any book yet: SRD and Fate’s Hand only.");

/* ── la fiche ── */
/* Les 339 sorts du SRD ne se chargent que pour qui en a besoin : un druide, un clerc, un magicien qui préparent dans toute
   leur liste, ou un sort appris que la bibliothèque de la page n'a pas. */
async function bibliotheque(f) {
  const sp = f?.spells; if (!sp) return; Object.assign(SORTS, f.textes?.sorts);
  if (f.rules !== "srd") for (const [n, e] of Object.entries(SORTS_FH)) SORTS[n] = e;
  const siens = [...sp.cantrips, ...sp.known, ...(sp.only || []), ...(sp.livre || [])], jour = jourDe(sp), liste = jour.length && (f.mag.slots.length > 3 || jour.some((c) => c !== "Druid"));
  if (!liste && siens.every((n) => SORTS[n])) return;
  for (const [n, e] of Object.entries((await import("./sorts-srd.js")).default)) { if (SORTS[n]) SORTS[n].de_ ||= e.de_; else SORTS[n] = e; }
}
/* né au builder : la fiche qu'on tire de son document, avec les capacités de sa classe, que le builder ne liste pas */
async function dessine(doc) { const f = ficheDe(doc); if (f) joue(f.rules); return f && (await import("./monte.js")).acquis(f); }
async function montrer(s) {
  if (!s.local && enCreation(s.build)) return enManage(s);
  /* Recopié de Beyond, le document porte son dessin ; né au builder, la fiche se dessine de ce qu'il a calculé. */
  /* une classe du livre de la campagne se lit d'abord : la fiche ne sait compter que celles qu'elle connaît */
  const porte = { mj: vu?.role === "dm", livres: vu?.books || [], etagere: etagere(s) }, brute = s.build.fiche || ficheDe(s.build), gardees = brute && classesDites(brute.cls, s.build).split(", ").some((c) => !N.classes[c.replace(/ \d+$/, "")]) ? await (await import("./rejoue.js")).classesDuPersonnage(brute, s.build, porte, s.play?.S?.livres) : null;
  Object.assign(table, porte); // ce que ses livres ouverts ajoutent à la boutique (coffre.js)
  const base = s.build.fiche || await dessine(s.build); souvenir(s, base);
  if (!base) return pasFinie(s.build);
  reprendra(s.local ? { local: s.build.id } : moi.player ? { id: s.id } : moi);
  if (demarree) return location.reload();
  /* les niveaux gagnés se rejouent sur ce départ */
  const m = aRejouer(s.build) ? await (await import("./rejoue.js")).ficheMontee(s.build, base, porte, gardees || s.play?.S?.livres) : { fiche: base, prets: [] };
  const vraie = vu?.lines?.length ? (await import("./monte.js")).avecLeLivre(m.fiche, vu.lines) : m.fiche;
  await bibliotheque(vraie); const coches = s.play ? retiensPrets(s.build.id, null) : pretsDe(s.build.id); fiche.start({ ...s.build, fiche: vraie, depart: base, prets: coches || m.prets }, s.play); demarree = true;
  ouverte = { id: s.id, name: s.name, doc: s.build, brev: s.buildRevision, rev: s.playRevision, texte: null, local: s.local, base, fiche: m.fiche, hausses: m.hausses || [] };
  ouverte.texte = JSON.stringify(fiche.etat()); if (m.livres || gardees) S.livres = m.livres || gardees;
  $("persos-mot").textContent = vu?.role === "dm" ? "The table" : "Characters"; $("persos").setAttribute("aria-label", vu?.role === "dm" ? "The table: every character, campaign and player" : "My characters");
  document.documentElement.classList.remove("seuil"); close(); scrollTo(0, 0); garde("Saved"); dispatchEvent(new Event("fh-ouverte"));
}
let demarree = false;
/** Eric, 31/12 : le détail d'un score, « consultable dans la fiche » : ses jets, son Inheritance, ses dons, ce qui l'a changé, son total.
    `boites` : ce qu'il porte maintenant. Sans personnage ouvert par ici (un exemple), rien. */
export const detailDuScore = (i, boites) => (ouverte ? detailDesCaracs({ doc: ouverte.doc, depart: ouverte.base, fiche: ouverte.fiche, hausses: ouverte.hausses, boites })[i] : null);
/** Un personnage né dans Manage et pas encore fini (naissance.js) : il s'y rouvre, sur une fiche prêtée le temps qu'il en ait une. Rien
    de cette fiche ne s'enregistre : la sienne naîtra de son document, une fois fini. */
async function enManage(s) {
  reprendra(moi.player ? { id: s.id } : moi); if (demarree) return location.reload();
  Object.assign(table, { mj: vu?.role === "dm", livres: vu?.books || [], etagere: etagere(s) });
  if (dehorsEncore()) accueil(); card({ title: s.name, sub: "Not finished yet", body: [el("p", {}, "Reading the builder’s rules…")], acts: [] });
  const etag = etagereGardee(s), pont = pontDeCreation(PONT, { livres: vu?.books || [], etagere: etag }), r = await provisoire(pont, s.build, dessine);
  if (!r.base) { pont.ferme(); reprendra(null); return card({ title: s.name, sub: "Not finished yet", body: [el("p", {}, `${r.mot} Nothing was changed.`)], acts: [btn("Back", "", close), btn("Try again", "ok", () => enManage(s))] }); }
  fiche.start({ ...s.build, fiche: r.base, depart: r.base, prets: [] }, null); demarree = true;
  ouverte = { id: s.id, name: s.name, doc: s.build, brev: s.buildRevision, rev: s.playRevision, texte: null, base: r.base, fiche: r.base, hausses: [], neuf: true };
  await gerer(null, { pont, etag, vue: r.vue });
}
/* sans classe ni scores, il n'y a pas de fiche à montrer : on ramène là où il s'est arrêté */
function pasFinie(doc) {
  if (dehorsEncore()) accueil(); const mj = vu?.role === "dm";
  card({ title: doc.name, sub: ditDe(doc, null), body: [el("p", {}, `This character is not finished. ${mj ? "Its sheet" : "The sheet"} appears once the builder has a class and the six ability scores.`)],
    acts: [!mj && btn("Continue in the builder", "ok", () => { close(); aller("#open=" + encodeURIComponent(doc.id)); })] });
}

/* ── l'enregistrement : un envoi groupé, deux secondes après le dernier geste ── */
let attente = 0, envoi = null, dernier = "", ditGarde = "";
/* Eric, 27/12, 15:28 : « S'il y a un save c'est dans Manage, mais je suppose que tout est sauvegardé en live. » Tout l'est : le
   bouton dit Manage, et ne dit autre chose que si rien ne part. L'enclume, elle, le dit toujours. */
const garde = (mot, ton = "") => { ditGarde = { Saved: "Everything is saved as you play.", "Saving…": "Saving what you just did…" }[mot] || `${mot}: this screen tries again by itself.`; $("garde").textContent = ton ? mot : "Expert"; $("garde").dataset.ton = ton; const l = $("garde-dit"); if (l) l.textContent = ditGarde; };
setInterval(() => {
  if (!ouverte || envoi || ouverte.arret || ouverte.neuf) return;
  const t = JSON.stringify(fiche.etat());
  if (t === ouverte.texte) return;
  if (t !== dernier) { dernier = t; clearTimeout(attente); garde("Saving…"); attente = setTimeout(enregistrer, 2000); }
}, 500);
function enregistrer() {
  if (!ouverte || envoi || ouverte.arret || ouverte.neuf) return envoi;
  clearTimeout(attente);
  const o = ouverte, etat = fiche.etat(), t = JSON.stringify(etat);
  if (t === o.texte) return null;
  if (o.local) { try { localStorage.setItem(JEU(o.doc.id), t); o.texte = t; garde("Saved"); } catch { garde("Not saved", "ko"); } return null; }
  envoi = appel(moi, "PUT", ici_(o, "play"), { play: etat, revision: o.rev }).then((r) => {
    if (r.ok) { o.rev = r.body.playRevision; o.texte = t; garde("Saved"); }
    else if (r.status === 409) { o.arret = true; garde("Not saved", "ko"); ailleurs(o, r.body.current); }
    else { garde("Not saved", "ko"); attente = setTimeout(enregistrer, 10000); }
  }, () => { garde("Offline", "ko"); attente = setTimeout(enregistrer, 10000); }).finally(() => { envoi = null; });
  return envoi;
}
/* La même fiche a bougé sur un autre écran : on demande, on n'écrase rien. */
function ailleurs(o, loin) {
  card({ title: "Changed on another screen", sub: o.name, body: [el("p", {}, "This sheet was also changed somewhere else since you opened it. Nothing was overwritten. Which one do you keep?")],
    acts: [btn("This screen", "ok", () => { o.rev = loin.playRevision; o.arret = false; close(); enregistrer(); }), btn("The other one", "", () => { o.texte = JSON.stringify(fiche.etat()); location.reload(); })] });
}
addEventListener("visibilitychange", () => { if (document.hidden) enregistrer(); });

/** Le portrait va dans le document du personnage : tous ses écrans, et celui du DM, le voient. Un document du builder est
    fermé, il refuserait ce champ : son portrait, plus léger, va avec l'état de jeu. Rend celui qui a été gardé, ou null. */
export async function gardePortrait(portrait, leger) {
  const o = ouverte;
  if (!o.doc.fiche || o.local) { S.portrait = leger; await enregistrer(); souvenir({ name: o.name, build: o.doc, play: { S } }, ficheDe(o.doc)); return leger; }
  const envoi = () => appel(moi, "PUT", ici_(o, "build"), { document: { ...o.doc, portrait }, revision: o.brev });
  try {
    let r = await envoi();
    if (r.status === 409 && r.body.current) { o.doc = r.body.current.build; o.brev = r.body.current.buildRevision; r = await envoi(); }
    if (r.ok) { o.doc = { ...o.doc, portrait }; o.brev = r.body.buildRevision; souvenir({ name: o.name, build: o.doc, play: { S } }, o.doc.fiche); }
    return r.ok ? portrait : null;
  } catch { return null; }
}

/* ── la gestion du personnage ──
   Eric, 28/12 : « Un bouton avec une roue crantée ou autre chose = character management. Dedans : Level up […] Modify my
   character. Je peux refaire mon perso de A à Z », « Bouton management de perso et un bouton menu my characters », « On dégage le
   cheat. On dégage la version simplifiée ». Les deux se font dans le builder, avec ses étapes ; ici, on ne fait qu'y mener. */
export function enclume() {
  /* Eric, 28/12 au soir, devant la vue globale : « C'est ce que je veux pour manage character. Ça fait tout ! » Un personnage tenu
     par le serveur s'y ouvre. */
  /* Eric, 30/12 : « Retire du builder lvl 1 tout ce qui a été rajouté pour monter en lvl […] pour monter plus haut en niveau il faut
     aller dans l'expert ». Celui que le builder garde dans ce navigateur s'y ouvre donc aussi : son Save retourne dans la mémoire du
     builder, par sa page cachée (`rangeIci`). Reste à l'ancien menu celui qui porte encore un niveau pris sur la fiche avant le
     journal (27/12, `fh-monte-…`) : ce niveau se défait d'abord. */
  if (ouverte && !(ouverte.local && ouverte.doc.fiche)) return void gerer();
  enclumeAncienne();
}
async function gerer(section, neuf = null) {
  const o = ouverte, mj = vu?.role === "dm"; await enregistrer(); close();
  const avant = o.doc.fiche?.avant && lisJournal(o.doc).fait <= o.base.lvl, main = mj && S.main && Object.values(S.main).some((v) => (typeof v === "object" ? Object.values(v).some(Boolean) : v));
  /* Eric, 31/12 : « toujours très lente ». Tant que Manage est ouvert, ce qui a été lu sur l'étagère du serveur (la table d'un livre, une
     ligne) ne se redemande pas : le journal rejoué et la page du builder lisaient chacun les mêmes. Un échec ne se garde pas. */
  const etag = neuf?.etag || etagereGardee(o), { gestion } = await import("./gestion.js"), pont = neuf?.pont || pontDeCreation(PONT, { livres: vu?.books || [], etagere: etag });
  const ecris = (doc) => (o.local ? rangeIci(o, doc, pont) : ecrireDoc(o, doc));
  await gestion({ o, mj, section: typeof section === "string" ? section : null, copie: Boolean(o.doc.fiche), args: { base: o.base, livres: vu?.books || [], etagere: etag, garde: S.livres },
    /* tout s'écrit d'un coup : les livres lus dans l'état de jeu, puis le document ; la fiche se recharge dessus */
    /* `prets` : Eric, 29/12, « d'autres doivent choisir leur pool de sorts » : ce qui est préparé pour le jour se choisit aussi là */
    prets: () => (o.neuf ? pretsDe(o.doc.id) || [] : S.prep.slice()),
    neuf: neuf && { vue: neuf.vue }, ferme: o.neuf ? sortir : null,
    /* Eric, 29/12 au soir, une image à l'appui : « Le sheet Peek devrait ressembler à ça », la vraie fiche à droite de Manage. Ce que
       son cadre reçoit (plus bas, `enApercu`) : le document tel que les choix le font, enregistrés ou non, et l'état de jeu d'ici
       sans ce qui ne se regarde pas ; `la` : l'onglet où le cadre précédent en était. En texte : aucun objet ne passe d'une fenêtre
       à l'autre. Ce que les choix préparent pour le jour s'y voit comme Save l'écrirait (`ecrire`, plus bas). */
    apercu: async (doc, prets, la) => {
      const e = fiche.etat(), f = vu?.lines?.length ? (await import("./monte.js")).avecLeLivre(doc.fiche, vu.lines) : doc.fiche;
      return JSON.stringify({ mj, doc: { ...doc, fiche: f, depart: o.base, prets: [] }, jeu: { ...(o.neuf ? {} : e), S: { ...(o.neuf ? { lum: e.S.lum, ton: e.S.ton } : e.S), ...la, livres: null, mode: "single", sat: null, ...(prets && { prep: prets.noms, vu: e.S.vu && { ...e.S.vu, lvl: prets.lvl } }) } } });
    },
    /* Eric, 29/12 : « On doit pouvoir changer la species dans modify. » Le builder dit ce qui s'y choisit et recalcule (creation-pont.js) ;
       `dessine` refait la fiche de départ de ce qu'il rend. Un personnage recopié n'a pas de création : le pont ne lui sert qu'à
       choisir son espèce (Eric, 29/12 au soir : « les races accessibles ici » ; espece.js). */
    creation: pont, dessine,
    /* ce qu'un niveau gagné là rend préparé d'office y a déjà été montré (et peut-être décoché) : la fiche, en se rouvrant, n'a plus
       à le rajouter (etat.js, rattrape, ne le fait que si le niveau a monté depuis `vu`) ; les points de vie, eux, suivent toujours */
    ecrire: async (doc, livres, prets) => { if (o.neuf) { retiensPrets(doc.id, prets?.noms || null); return ecris(doc); } S.livres = livres; if (prets) { S.prep = prets.noms; if (S.vu) S.vu = { ...S.vu, lvl: prets.lvl }; } await enregistrer(); if (o.arret) return AILLEURS; return ecris(doc); },
    ecrisSeul: ecris,
    demande: ({ title, sub, mot, oui, non }) => card({ title, sub, body: [el("p", {}, mot)], acts: [btn(non[0], "", () => { close(); non[1](); }), btn(oui[0], "ko", () => { close(); oui[1](); })] }),
    versLeBuilder: DEMO || o.neuf ? null : modifier,
    autres: o.neuf ? [] : [avant && [`Undo level ${F.lvl}`, "It was taken on the sheet, before levels moved to the builder", defaireLAncien], main && ["Clear the hand changes", "Made with the old Cheat: the sheet follows its document again", effacerLaMain], ETROITE && ["Narrow window", "This sheet alone, at the right of your screen", enFenetre]].filter(Boolean) });
}
function enclumeAncienne() {
  const o = ouverte; if (!o) return; const mj = vu?.role === "dm", va = (mot, sous, on) => el("button", { cls: "opt va-la", disabled: !on, on }, el("b", {}, mot), el("span", {}, sous));
  const avant = o.doc.fiche?.avant && lisJournal(o.doc).fait <= o.base.lvl, main = mj && S.main && Object.values(S.main).some((v) => (typeof v === "object" ? Object.values(v).some(Boolean) : v));
  open(el("h3", {}, F.nom), el("div", { cls: "st" }, F.cls), el("hr"),
    /* ne passe plus ici que le personnage de ce navigateur qui porte un niveau pris sur la fiche avant le journal : les niveaux se
       prennent dans Manage, qui s'ouvre dès que ce niveau-là est défait */
    va("Level up", avant ? `Undo level ${F.lvl} first: levels are now taken in Expert mode, which opens once it is undone` : "Levels are now taken in Expert mode", null),
    va(mj ? "Modify this character" : "Modify my character", "Redo it from A to Z: card, awakenings, feats, levels", modifier),
    avant && va(`Undo level ${F.lvl}`, "It was taken on the sheet, before levels moved to the builder", defaireLAncien),
    main && va("Clear the hand changes", "Made with the old Cheat: the sheet follows its document again", effacerLaMain),
    ETROITE && va("Narrow window", "This sheet alone, at the right of your screen", enFenetre),
    el("p", { cls: "aide", id: "garde-dit" }, ditGarde));
}
/** Eric, 28/12 : « je ne vois pas de "manage spells" ». Le bouton de la page Spells : tout ce qui touche à ses sorts, et où ça se fait.
    Préparer pour le jour se fait ici (page-sorts.js le donne) ; apprendre et changer se font dans Manage (gestion.js). */
export function gererLesSorts({ preparer } = {}) {
  const o = ouverte; if (!o || !F.spells) return; const mj = vu?.role === "dm", va = (mot, sous, on) => el("button", { cls: "opt va-la", disabled: !on, on }, el("b", {}, mot), el("span", {}, sous));
  const { day, livre } = F.spells;
  open(el("h3", {}, "Manage spells"), el("div", { cls: "st" }, F.cls), el("hr"),
    preparer && va("Prepare for the day", `${S.prep.length} of ${day} chosen, from ${livre ? "your spellbook" : "your whole list"}`, preparer),
    /* Eric, 29/12 : « Le builder n'est utile que pour la découverte au lvl 1 ». Un personnage tenu par le serveur change ses sorts dans
       Manage, section Spells ouverte ; celui que le builder garde dans ce navigateur garde le chemin du builder. */
    ...(o.local && o.doc.fiche ? [va("Change a spell", `A cantrip or a spell ${mj ? "this character knows" : "you know"}, for another`, changerUnSort)]
      : [va("Change or learn spells", `Every spell ${mj ? "this character has" : "you have"}, level by level, and the list to choose from`, () => gerer("Spells"))]));
}
/** Le bouton My characters de la fiche : la liste, ou la table pour le DM. */
export const mesPersos = () => { if (ouverte) sortir(); };
/** Les livres ouverts à ce personnage : leurs noms, ou une ligne (serveur, readBook). */
const etagere = (s) => (s.local || !moi ? async () => null : (chemin) => appel(moi, "GET", (moi.player ? `/sheets/${s.id}` : "") + "/books" + chemin));
/** La même, qui ne redemande pas ce qui a déjà été lu ; un échec ne se garde pas. */
function etagereGardee(s) {
  const lus = new Map(), lit = etagere(s);
  return (chemin) => lus.get(chemin) || (lus.set(chemin, lit(chemin).then((r) => { if (!r?.ok) lus.delete(chemin); return r; }, (e) => { lus.delete(chemin); throw e; })), lus.get(chemin));
}
const AILLEURS = "This character changed on another screen since you opened it. Close it and open it again; nothing was changed.";
/** Le document neuf, sur la révision qu'on a ouverte. Rend un mot quand rien n'a été écrit. */
async function ecrireDoc(o, doc) {
  let r; try { r = await appel(moi, "PUT", ici_(o, "build"), { document: doc, revision: o.brev }); } catch { return "The campaign server did not answer. Nothing was changed; try again."; }
  if (r.status === 409 && r.body.current) return AILLEURS;
  if (!r.ok) return r.body.error;
  o.doc = doc; o.brev = r.body.buildRevision; return null;
}
/** Le même, pour le personnage que le builder garde dans ce navigateur : par la page cachée du builder, sur la révision lue en ouvrant. */
const AILLEURS_ICI = "This character changed in another window since you opened it. Close it and open it again; nothing was changed.";
async function rangeIci(o, doc, pont) {
  if (!pont) return "This page cannot reach the builder that keeps this character. Nothing was changed.";
  const r = await pont.range(doc, o.brev ?? null);
  if (r.ok) { o.doc = doc; o.brev = r.revision; return null; }
  return r.conflit ? AILLEURS_ICI : r.raison || "The builder did not store it. Nothing was changed.";
}
/** Level up et Modify my character : le builder s'ouvre sur ce personnage. Dans son Sheet, c'est lui qui change d'étape. */
async function versLeBuilder(geste, ancre, suite = "") {
  const o = ouverte; if (!o) return;
  if (DEMO) return card({ title: geste === "monter" ? "Level up" : "Modify my character", sub: "In the builder", body: [el("p", {}, "This demo has no builder. On the site, this button opens it on this character: a summary first, then only the steps where something is to choose.")], acts: [btn("Back", "", enclume)] });
  await enregistrer(); close(); if (DEDANS) return auxParents(geste, { id: o.doc.id });
  const a = el("a", { href: `${BUILDER}${ancre}${encodeURIComponent(o.doc.id)}${suite}`, "data-fh-widget": "" }); document.body.append(a); a.click(); a.remove();
}
/* `&spells` : Modify my character s'ouvre sur sa page Class, là où un sort se change */
const modifier = () => versLeBuilder("modifier", "#modify="), changerUnSort = () => versLeBuilder("modifier", "#modify=", "&spells");
/** Défaire un niveau gagné avant le journal des niveaux (27/12, le matin) : la fiche entière d'avant était gardée dans la neuve.
    Revenu là où le builder l'avait laissé, il redevient le document du builder, sans bloc `fiche`. */
async function ancien() {
  const o = ouverte, { fiche: f, builder, main } = o.doc.fiche.avant, nu = builder && !f.avant; await enregistrer(); if (o.arret) return AILLEURS;
  if (o.local) { try { nu ? localStorage.removeItem(MONTE(o.doc.id)) : localStorage.setItem(MONTE(o.doc.id), JSON.stringify({ ...f, textes: o.doc.fiche.textes })); } catch { return "This browser has no room left. Nothing was changed."; } }
  else { const choices = o.doc.build.choices.map((c) => (c.path === "level" ? { ...c, value: f.lvl, ...(c.label ? { label: `Level ${f.lvl}` } : {}) } : c)), m = await ecrireDoc(o, { ...o.doc, build: { ...o.doc.build, choices }, fiche: nu ? undefined : { ...f, textes: o.doc.fiche.textes } }); if (m) return m; }
  if (builder && main) S.main = main; await enregistrer(); location.reload(); return null;
}
const defaireLAncien = () => card({ title: `Undo level ${F.lvl}?`, sub: F.nom, body: [el("p", {}, "The sheet goes back to what it was before this level. Gear, coin and Destiny stay as they are.")],
  acts: [btn("Keep it", "", close), btn(`Undo level ${F.lvl}`, "ko", async () => { const mot = await ancien(); if (mot) card({ title: "Nothing was changed", sub: F.nom, body: [el("p", {}, mot)] }); })] });
/* Le Cheat est parti (Eric, 28/12) ; ce qu'il avait changé à la main reste appliqué (modifie.js) tant que le DM ne l'efface pas. */
const effacerLaMain = () => card({ title: "Clear the hand changes?", sub: F.nom, body: [el("p", {}, "Scores, hit points, skills, card or Destiny Score changed by hand with the old Cheat go back to what the character’s document says. Modify this character, in the builder, is where they change now.")],
  acts: [btn("Keep them", "", close), btn("Clear them", "ko", async () => { S.main = null; await enregistrer(); location.reload(); })] });

/** Le bouton Campaign de la fiche. */
export function carteCampagne() {
  card({ title: vu?.campaign?.title || F.nom, sub: `${vu?.campaign ? `Campaign ${vu.campaign.code}` : vu ? "On its own, in no campaign" : "On this device, in no campaign"}`, body: [vu?.campaign && livres(vu.books || []), voyant(vu?.role === "dm"), el("div", { cls: "ln" }, el("span", {}, "Rolls and spells go to the game log"), el("button", { cls: "btn", role: "switch", "aria-checked": String(S.auto), on: () => { S.auto = !S.auto; carteCampagne(); } }, S.auto ? "On" : "Off")),
      el("p", {}, `Rules: ${F.rules === "srd" ? "SRD" : "Fate’s Hand"}.`, vu?.campaign?.rules && vu.campaign.rules !== (F.rules || "fh") && el("b", {}, " This campaign plays other rules: this character no longer fits it.")), el("p", {}, "Any card can also be sent by hand, with its Send to game log button.", DEMO && " In this demo the log stays in this browser; on the site it is the AboveVTT log of the table.")].filter(Boolean),
    acts: [DEMO && btn("See the game log", "info", DEMO.voir), lien("Rules", REGLES), btn(vu?.role === "dm" ? "The table" : "My characters", "", sortir)].filter(Boolean) });
}

/** Un personnage par l'id de son document : celui du compte, sinon celui que le builder garde dans ce navigateur. */
async function ouvrirParLien({ id, enclume: avec, niveaux }) {
  if (niveaux) return pont(id);
  if (avec) { history.replaceState(null, "", location.hash.replace("&anvil", "")); addEventListener("fh-ouverte", enclume, { once: true }); }
  if (!DEDANS) history.replaceState(null, "", location.pathname + location.search);
  let r = null; if (compte()) try { r = await appel(compte(), "GET", ""); } catch { /* hors ligne : celui d'ici */ }
  const la = r?.ok && r.body.sheets.find((s) => s.doc === id && !s.deletedAt), ancienne = !compte() && ligneDe(id);
  return la ? outils.ouvre(la.id) : ancienne ? entrer(ancienne) : ouvrirIci(id);
}
/* L'ancienne porte (code de campagne et nom du personnage) n'a pas de compte : le carnet de cet appareil sait dans quelle campagne
   il est. Sans cela, ces personnages n'auraient plus de level up depuis que la petite interface est partie (28/12). */
const ligneDe = (id) => lignes().find((x) => x.role === "player" && x.sheet?.id === id);
/** La fiche en coulisse, pour les écrans de niveau du builder : son document au serveur quand il y en a un, ses livres, son sac. */
async function pont(id) {
  let s = null, faute = null; moi = compte();
  if (moi) try { const r = await appel(moi, "GET", ""), la = r.ok && r.body.sheets.find((x) => x.doc === id && !x.deletedAt), une = la && await appel(moi, "GET", `/sheets/${la.id}`); if (une?.ok) { vu = une.body; s = vu.sheet; table.code = vu.campaign?.code || null; } else if (!r.ok) faute = r.body.error; } catch { faute = "The campaign server did not answer."; }
  const ancienne = !moi && ligneDe(id);
  if (ancienne) try { moi = { code: ancienne.code, name: ancienne.name, key: "" }; table.code = moi.code; const r = await appel(moi, "GET", ""); if (r.ok && r.body.sheet) { vu = r.body; s = vu.sheet; } else if (!r.ok) faute = r.body.error; } catch { faute = "The campaign server did not answer."; }
  const o = s && { id: s.id, name: s.name, doc: s.build, brev: s.buildRevision };
  (await import("./niveaux-pont.js")).sert({ id, faute, s, livres: vu?.books || [], etagere: s ? etagere(s) : async () => null, dessine, ecrireDoc: (doc) => ecrireDoc(o, doc), dit: auxParents });
}
/* ── Sheet peek : cette même page, dans un cadre à côté de Manage (gestion.js, « la fiche, à côté »). Elle se dessine de ce que Manage
   lui tend, ne connaît ni compte ni campagne et n'écrit rien : `ouverte` reste vide, donc rien ne s'enregistre. Elle se regarde :
   ses onglets tournent, ses pages défilent ; tout autre geste attend qu'on quitte Manage, et le dit. ── */
const APERCU = window.parent !== window && location.hash === "#peek";
async function enApercu() {
  let d = null; try { d = JSON.parse(parent.fhGestion.apercu()); } catch { /* personne à côté, ou une autre origine : rien à montrer */ }
  if (!d) return;
  await bibliotheque(d.doc.fiche); fiche.start(d.doc, d.jeu); demarree = true;
  $("persos-mot").textContent = d.mj ? "The table" : "Characters";
  const passe = (e) => e.target.closest?.('[role="tab"],.fil button,#avis') || e.type.startsWith("key");
  let dit = 0;
  for (const t of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "dblclick", "contextmenu", "input", "change"]) addEventListener(t, (e) => {
    if (passe(e)) return; e.stopImmediatePropagation(); if (!/^(pointer|touch)/.test(t)) e.preventDefault();
    if (t === "click" && Date.now() - dit > 3000) { dit = Date.now(); avis({ ico: "ico-manage", titre: "A look at your choices", sous: "This sheet plays again once you leave Expert mode" }); }
  }, { capture: true, passive: t.startsWith("touch") });
  document.documentElement.classList.remove("seuil"); document.documentElement.classList.add("apercu");
  await Promise.race([document.fonts.ready, new Promise((f) => setTimeout(f, 400))]);
  try { parent.fhGestion.pret(window, () => JSON.stringify({ tab: S.tab, grp: S.grp, fil: S.fil })); } catch { /* Manage s'est fermé entre-temps */ }
}
/* le builder, dans l'app, revient ici sur la liste, quelle que soit la fiche laissée ouverte */
const LISTE = "#characters", sansAncre = () => history.replaceState(null, "", location.pathname + location.search);
/** Appelée par la fiche une fois prête : elle attend derrière la porte. */
export function porte(f) {
  fiche = f; if (APERCU) return void enApercu();
  /* la même fenêtre, une autre fiche : seule l'adresse change, rien ne se rechargerait */
  addEventListener("hashchange", () => { if (lien_()) location.reload(); else if (location.hash === LISTE) { sansAncre(); if (ouverte) sortir(); } });
  if (DEDANS) addEventListener("message", (e) => { if (e.source === parent && e.origin === location.origin && e.data?.fh === "enclume" && ouverte && !occupe()) enclume(); });
  const demande = lien_(); if (location.hash === LISTE) { sansAncre(); reprendra(null); }
  outils.entre = (x) => seConnecter(outils) && outils.entre(x);
  if (demande) { if (!DEDANS) accueil(); addEventListener("focus", relireIci); return void ouvrirParLien(demande); }
  const repris = aReprendre();
  if (!(repris?.id && compte())) accueil(); if (repris) repris.local ? ouvrirIci(repris.local) : repris.id ? compte() && outils.ouvre(repris.id) : entrer(repris);
  relireIci();
  /* le builder écrit d'une autre fenêtre : au retour ici, ses personnages ont pu changer */
  addEventListener("focus", relireIci);
  addEventListener("pageshow", (e) => { if (e.persisted) relireIci(); });
}
let peint = "";
async function relireIci() {
  if (!dehorsEncore()) return;
  ici = await persosIci(); if (compte()) return void (!occupe() && chezSoi(outils));
  const t = JSON.stringify([lignes(), ici]);
  if (t === peint || !dehorsEncore() || [...$("accueil").querySelectorAll("input")].some((i) => i.value)) return; // rien de neuf, ou quelqu'un écrit
  if (peint || ici.length) accueil(); peint = t;
}
