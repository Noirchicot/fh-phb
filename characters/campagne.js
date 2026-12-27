/* ══ LA PORTE DE LA CAMPAGNE ═══════════════════════════════════════════════════
   Eric, 27/12 : « Code de campagne, nom du personnage = accès à la fiche. Code de campagne, nom du DM =
   accès à toutes les fiches. » Ce fichier demande le code et le nom, ouvre la fiche, puis enregistre l'état
   de jeu au serveur quand il change. Il ne connaît aucune règle d'accès : c'est le serveur qui répond. */
import { $, el, open, close, btn, card } from "./ui.js";
import { appel, table, DEMO } from "./transport.js";
import { S, F } from "./etat.js";
import { sure } from "./portrait.js";
import { lignes, retiens, oublie, entreDans, sors } from "./carnet.js";
import { ficheDe, persosIci } from "./du-builder.js";
import SORTS from "./sorts.js";
import TRAITS from "./traits.js";

const BUILDER = "https://noirchicot.github.io/fhpc/ui/builder/index.html", REGLES = "https://noirchicot.github.io/fh-phb/";
/* le builder s'ouvre comme partout sur le site : dans sa fenêtre, à sa taille (fh-widget.js) ; un onglet sur iPad */
const aller = (ou) => { const a = el("a", { href: BUILDER + ou, "data-fh-widget": "", ...(DEMO ? { target: "_blank", rel: "noopener" } : {}) }); document.body.append(a); a.click(); a.remove(); };
const lien = (mot, href) => el("a", { cls: "btn info", href, target: "_blank", rel: "noopener" }, mot);
const mots = (slug) => slug && slug.split("-").map((m) => m[0].toUpperCase() + m.slice(1)).join(" ");
const qui = (r) => [mots(r.species), mots(r.class), r.level && `level ${r.level}`].filter(Boolean).join(", ") || "Just created";

let fiche = null;                 // { start, etat } : ce que la fiche nous tend
let moi = null;                   // { code, name, key } : ce que la personne a dit
let vu = null;                    // la dernière réponse du serveur
let ouverte = null;               // la fiche ouverte : { name, doc, brev, rev, texte, local }
/* la page se recharge entre deux fiches, et revient du builder par « Retour » : ce qui était ouvert se rouvre */
const PORTE = "fh-porte";
const reprendra = (x) => { try { x ? sessionStorage.setItem(PORTE, JSON.stringify(x)) : sessionStorage.removeItem(PORTE); } catch { /* la porte se redemandera */ } };
const aReprendre = () => { if (performance.getEntriesByType("navigation")[0]?.type === "navigate") return null; try { return JSON.parse(sessionStorage.getItem(PORTE)); } catch { return null; } };
const dehorsEncore = () => document.documentElement.classList.contains("seuil");

/* ── l'accueil « My characters » ──
   Eric, 27/12 : « au lieu de create character, mets plutôt my characters dans le menu du site », puis « remodifie
   l'accueil derrière ». Qui revient trouve ses personnages d'abord, à un toucher ; qui arrive trouve la campagne d'abord. */
const champ = (nom, attrs, aide) => { const i = el("input", { autocomplete: "off", spellcheck: "false", ...attrs }); return [i, el("label", { cls: "champ" }, nom, i, aide && el("small", {}, aide))]; };
const lune = () => el("button", { cls: "astre", id: "astre2", "aria-label": "Switch between day and night", on: () => $("astre").click() }, el("span"));
let brouillon = { code: "", name: "" };
function rejoindre(faute, seul) {
  const [code, lc] = champ("Campaign code", { value: brouillon.code, autocapitalize: "characters", maxlength: 24 });
  const [nom, ln] = champ("Your name", { value: brouillon.name, maxlength: 60 });
  const f = el("form", { cls: "p rejoindre" }, el("h2", {}, "Join a campaign"), el("p", {}, "The code comes from your DM. Then your character’s first name, or the DM’s own name."),
    el("div", { cls: "champs" }, lc, ln, el("button", { cls: "btn ok", type: "submit" }, "Open")), faute && el("p", { cls: "faute", role: "alert" }, faute));
  f.addEventListener("submit", (e) => { e.preventDefault(); brouillon = { code: code.value, name: nom.value }; if (!code.value.trim() || !nom.value.trim()) return accueil("Both the code and the name are needed."); entrer(brouillon); });
  if (faute || seul) setTimeout(() => (code.value && !faute.includes("code") ? nom : code).focus({ preventScroll: true }));
  return f;
}
/* une carte par personnage : le portrait, le nom, la classe, la table où il joue */
function tuile(x) {
  const s = x.sheet, face = sure(s.face), va = () => (x.local ? ouvrirIci(s.id) : entrer(x));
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
    return mj ? { ...mj, sheet, ouvre: doc.name, tenu: true } : { local: true, tenu: true, title: "Only on this device", sheet };
  });
  return [...joues, ...seuls];
}
const ote = (x, nom) => card({ title: `Remove ${nom}?`, sub: "From this device only", body: [el("p", {}, "The sheet stays in the campaign. The same code and name bring it back.")], acts: [btn("Remove", "ko", () => { oublie(x); close(); accueil(); }), btn("Keep", "", close)] });
const tuileMJ = (x) => el("div", { cls: "p perso mj" }, el("button", { cls: "va", "aria-label": `Open ${x.title} as the DM`, on: () => entrer(x) }, el("span", { cls: "im" }, el("img", { src: "img/back.webp", alt: "" })), el("b", { cls: "nom" }, x.title), el("span", { cls: "quoi" }, "All sheets, books, names"), el("span", { cls: "table" }, "Dungeon Master")), el("button", { cls: "oter", "aria-label": `Remove ${x.title} from this device`, on: () => ote(x, x.title) }, "×"));
function accueil(faute = "") {
  const l = lignes(), persos = lesPersos(l), mj = l.filter((x) => x.role === "dm"), vide = !l.length && !persos.length;
  const essai = (mot, v) => el("button", { type: "button", on: () => entrer(v) }, mot), campagne = rejoindre(faute, vide);
  $("accueil").replaceChildren(...[el("header", { cls: "ink" }, el("div", {}, el("a", { cls: "chez", href: "../" }, "Fate’s Hand"), el("h1", {}, "My characters"), el("p", {}, vide ? "Your sheets will wait for you here" : "Tap one to open its sheet")), lune()),
    vide && campagne,
    el("div", { cls: "persos" }, mj.map(tuileMJ), persos.map(tuile), el("button", { cls: "perso neuf", on: nouveau }, el("span", { cls: "im" }, el("i", {}, "+")), el("b", { cls: "nom" }, "New character"), el("span", { cls: "quoi" }, "Built step by step"))),
    !vide && campagne,
    el("p", { cls: "libre" }, "No campaign? The ", el("a", { href: BUILDER, target: "_blank", rel: "noopener" }, "builder"), " and the ", el("a", { href: REGLES, target: "_blank", rel: "noopener" }, "rules"), " are open to everyone, with the SRD and Fate’s Hand."),
    DEMO && el("div", { cls: "demo" }, "Demo shortcuts. Nothing leaves this browser.", el("div", { cls: "row" },
      DEMO.noms.map((n) => essai(n, { code: DEMO.code, name: n })), essai("Someone else", { code: DEMO.code, name: "Sorrel" }), essai("Eric, no key", { code: DEMO.code, name: "Eric" }), essai("Eric, with the key", { code: DEMO.code, name: "Eric", key: DEMO.key })))].filter(Boolean));
}
/* un nouveau personnage naît dans le builder, dans une campagne ou seul : c'est la campagne où l'on est qui le lui dit */
function nouveau() {
  const tables = [...new Map(lignes().sort((a, b) => (a.role === "dm") - (b.role === "dm")).map((x) => [x.code, x])).values()]; // le DM y crée en DM
  card({ title: "New character", sub: "Where will they play?", body: [el("p", {}, tables.length ? "In a campaign, the sheet is saved there, its DM can read it, and the books they shared are open to you." : "Join your campaign first and the character is saved there, with the books your DM shared. Or build one on its own.")],
    acts: [...tables.map((x) => btn(`In ${x.title}`, "ok", () => dansLaCampagne(x))), btn("On its own", "info", () => { close(); sors(); aller("#new"); }), btn("Cancel", "", close)] });
}
function dansLaCampagne(x) {
  if (x.role === "dm") { close(); entreDans(x); return aller("#new"); }
  const [nom, ln] = champ("Character’s name", { maxlength: 60 }, "The name your DM is waiting for."), f = el("form", {}, ln, el("div", { cls: "row" }, el("button", { cls: "btn ok", type: "submit" }, "Continue"), btn("Cancel", "", close)));
  f.addEventListener("submit", (e) => { e.preventDefault(); if (nom.value.trim()) { close(); entrer({ code: x.code, name: nom.value }); } });
  open(el("h3", {}, `New character in ${x.title}`), el("hr"), f); nom.focus({ preventScroll: true });
}
/* la clé du DM, demandée une fois par appareil */
function demandeCle(faute = "") {
  const [k, lk] = champ("DM key", { type: "password", autocomplete: "current-password" }, "Asked once on each device."), f = el("form", {}, lk, faute && el("p", { cls: "faute", role: "alert" }, faute), el("div", { cls: "row" }, el("button", { cls: "btn ok", type: "submit" }, "Open"), btn("Cancel", "", close)));
  f.addEventListener("submit", (e) => { e.preventDefault(); entrer({ ...moi, key: k.value }); });
  open(el("h3", {}, "Dungeon Master"), el("div", { cls: "st" }, `Campaign ${moi.code}`), el("hr"), f); k.focus({ preventScroll: true });
}
async function entrer(v) {
  moi = { code: v.code.trim().toUpperCase(), name: v.name.trim(), key: v.key || "" }; table.code = moi.code;
  let r; try { r = await appel(moi, "GET", ""); } catch { return accueil("The campaign server did not answer. Nothing was changed; try again."); }
  if (r.status === 401) return demandeCle(r.body.needKey ? "" : "This is not the DM’s key.");
  if (r.status === 404) return accueil("The campaign server is not online yet. Your own characters still open here.");
  if (r.status === 403) return accueil(/name/.test(r.body.error) ? "The DM has not added this name to the campaign. Check the spelling, or ask them." : "This campaign code is unknown.");
  if (!r.ok) return accueil(r.body.error);
  vu = r.body; close();
  if (vu.role !== "player") entreDans({ role: vu.role === "dm" ? "dm" : "player", code: moi.code, name: moi.name });
  brouillon = { code: "", name: "" };
  if (vu.role === "guest") { if (dehorsEncore()) accueil(); return inconnu(); }
  if (vu.role === "dm") { retiens({ role: "dm", code: moi.code, name: moi.name, key: moi.key, title: vu.campaign.title }); if (dehorsEncore()) accueil(); return v.ouvre ? uneFiche(v.ouvre) : ecranMJ(); }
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
  moi = null; vu = null; montrer({ name: doc.name, build: doc, play, local: true });
}
/* retour à l'accueil : la page se recharge, la fiche suivante part d'un écran neuf */
async function sortir() { await enregistrer(); reprendra(null); ouverte = null; if (demarree) return location.reload(); close(); accueil(); }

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
const souvenir = (s, f) => { if (vu?.role !== "player") return; const x = { role: "player", code: moi.code, name: s.name, title: vu.campaign.title }; entreDans(x);
  retiens({ ...x, sheet: { id: s.build.id, name: s.name, face: s.play?.S?.portrait?.grand || s.build.portrait?.grand || null, ton: s.play?.S?.ton || f?.ton || null, quoi: ditDe(s.build, f), fiche: Boolean(s.build.fiche) } }); };
/** « Elf Wizard 1 » ; sans classe encore, ce que ses choix en disent. */
function ditDe(doc, f) {
  if (f) return `${f.cls.includes(",") ? "" : f.esp + " "}${f.cls}`;
  const de = (p) => doc.build.choices.find((x) => x.path === p); return qui({ species: de("species")?.ref?.id.split(":").pop(), class: de("class")?.ref?.id.split(":").pop(), level: de("class") && de("level")?.value });
}
const livres = (l) => el("p", {}, l.length ? ["Books shared by the DM: ", el("b", {}, l.map((b) => b.name).join(", ")), "."] : "The DM has not shared any book yet: SRD and Fate’s Hand only.");

/* ── la fiche ── */
/* Les 339 sorts du SRD ne se chargent que pour qui en a besoin : un druide, un clerc, un magicien qui préparent dans toute
   leur liste, ou un sort appris que la bibliothèque de la page n'a pas. */
async function bibliotheque(f) {
  const sp = f?.spells; if (!sp) return; Object.assign(SORTS, f.textes?.sorts);
  const siens = [...sp.cantrips, ...sp.known, ...(sp.only || []), ...(sp.livre || [])], liste = sp.day && (f.mag.slots.length > 3 || (sp.jour || ["Druid"]).some((c) => c !== "Druid"));
  if (!liste && siens.every((n) => SORTS[n])) return;
  for (const [n, e] of Object.entries((await import("./sorts-srd.js")).default)) { if (SORTS[n]) SORTS[n].de_ ||= e.de_; else SORTS[n] = e; }
}
/* né au builder : la fiche qu'on tire de son document, avec les capacités de sa classe, que le builder ne liste pas */
async function dessine(doc) { const f = ficheDe(doc); return f && (await import("./monte.js")).acquis(f); }
async function montrer(s) {
  /* Recopié de Beyond, le document porte son dessin ; né au builder, la fiche se dessine de ce qu'il a calculé. */
  const dessin = s.build.fiche || await dessine(s.build); souvenir(s, dessin);
  if (!dessin) return pasFinie(s.build);
  reprendra(s.local ? { local: s.build.id } : { ...moi, ouvre: vu.role === "dm" ? s.name : null });
  if (demarree) return location.reload();
  await bibliotheque(dessin); fiche.start({ ...s.build, fiche: dessin }, s.play); demarree = true;
  ouverte = { name: s.name, doc: s.build, brev: s.buildRevision, rev: s.playRevision, texte: null, local: s.local };
  ouverte.texte = JSON.stringify(fiche.etat());
  document.documentElement.classList.remove("seuil"); close(); scrollTo(0, 0); garde("Saved");
}
let demarree = false;
/* sans classe ni scores, il n'y a pas de fiche à montrer : on ramène là où il s'est arrêté */
function pasFinie(doc) {
  if (dehorsEncore()) accueil(); const mj = vu?.role === "dm";
  card({ title: doc.name, sub: ditDe(doc, null), body: [el("p", {}, `This character is not finished. ${mj ? "Its sheet" : "The sheet"} appears once the builder has a class and the six ability scores.`)],
    acts: [...(mj ? [btn("All sheets", "", relireMJ)] : [btn("Continue in the builder", "ok", () => { close(); aller("#open=" + encodeURIComponent(doc.id)); }), btn("Close", "", close)])] });
}

/* ── l'enregistrement : un envoi groupé, deux secondes après le dernier geste ── */
let attente = 0, envoi = null, dernier = "";
const garde = (mot, ton = "") => { $("garde").textContent = mot; $("garde").dataset.ton = ton; };
setInterval(() => {
  if (!ouverte || envoi || ouverte.arret) return;
  const t = JSON.stringify(fiche.etat());
  if (t === ouverte.texte) return;
  if (t !== dernier) { dernier = t; clearTimeout(attente); garde("Saving…"); attente = setTimeout(enregistrer, 2000); }
}, 500);
function enregistrer() {
  if (!ouverte || envoi || ouverte.arret) return envoi;
  clearTimeout(attente);
  const o = ouverte, etat = fiche.etat(), t = JSON.stringify(etat);
  if (t === o.texte) return null;
  if (o.local) { try { localStorage.setItem(JEU(o.doc.id), t); o.texte = t; garde("Saved"); } catch { garde("Not saved", "ko"); } return null; }
  envoi = appel(moi, "PUT", `/sheets/${encodeURIComponent(o.name)}/play`, { play: etat, revision: o.rev }).then((r) => {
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
  const envoi = () => appel(moi, "PUT", `/sheets/${encodeURIComponent(o.name)}/build`, { document: { ...o.doc, portrait }, revision: o.brev });
  try {
    let r = await envoi();
    if (r.status === 409 && r.body.current) { o.doc = r.body.current.build; o.brev = r.body.current.buildRevision; r = await envoi(); }
    if (r.ok) { o.doc = { ...o.doc, portrait }; o.brev = r.body.buildRevision; souvenir({ name: o.name, build: o.doc, play: { S } }, o.doc.fiche); }
    return r.ok ? portrait : null;
  } catch { return null; }
}

/* ── Manage : un niveau de plus (manage.js), chargé quand on le demande ── */
export async function gerer() {
  const { ecranManage } = await import("./manage.js"); if (!ouverte) return;
  ecranManage({ fiche: await deLui(), builder: ouverte.doc.fiche ? null : () => { close(); aller("#open=" + encodeURIComponent(ouverte.doc.id)); }, livres: vu?.books || [], etagere: (chemin) => appel(moi, "GET", "/books" + chemin), ecrire });
}
/* Né au builder, il n'avait pas de bloc `fiche` : le premier niveau gagné ici l'écrit, avec tous ses textes. */
async function deLui() {
  if (ouverte.doc.fiche) return ouverte.doc.fiche;
  const f = await dessine(ouverte.doc), sp = f.spells, pris = (o, l) => Object.fromEntries(l.filter((n) => o[n]).map((n) => [n, o[n]]));
  return { ...f, textes: { sorts: pris(SORTS, sp ? [...sp.cantrips, ...sp.known] : []), traits: pris(TRAITS, f.traits.flatMap(([, l]) => l.map(([n, , o]) => o?.x || n))) } };
}
/** Écrit la fiche neuve, puis l'état de jeu qui va avec, et rouvre. Rend un mot quand rien n'a été écrit.
    `nu` : revenu au niveau où le builder l'a laissé, il redevient le document du builder, sans bloc `fiche`. */
async function ecrire(neuve, jeu, nu) {
  const o = ouverte; await enregistrer(); if (o.arret) return "This sheet changed on another screen. Close this one and open it again.";
  if (o.local) { try { nu ? localStorage.removeItem(MONTE(o.doc.id)) : localStorage.setItem(MONTE(o.doc.id), JSON.stringify(neuve)); } catch { return "This browser has no room left. Nothing was changed."; } }
  else {
    const choices = o.doc.build.choices.map((c) => (c.path === "level" ? { ...c, value: neuve.lvl, ...(c.label ? { label: `Level ${neuve.lvl}` } : {}) } : c));
    let r; try { r = await appel(moi, "PUT", `/sheets/${encodeURIComponent(o.name)}/build`, { document: { ...o.doc, build: { ...o.doc.build, choices }, fiche: nu ? undefined : neuve }, revision: o.brev }); } catch { return "The campaign server did not answer. Nothing was changed; try again."; }
    if (r.status === 409) return "This character changed on another screen since you opened it. Close it and open it again; nothing was changed.";
    if (!r.ok) return r.body.error;
    o.brev = r.body.buildRevision;
  }
  jeu(S); await enregistrer(); location.reload(); return null;
}

/** Le bouton Campaign de la fiche. */
export function carteCampagne() {
  card({ title: vu?.campaign.title || F.nom, sub: `${vu ? `Campaign ${vu.campaign.code}` : "On this device, in no campaign"}, ${$("garde").textContent.toLowerCase()}`, body: [vu && livres(vu.books || []), el("div", { cls: "ln" }, el("span", {}, "Rolls and spells go to the game log"), el("button", { cls: "btn", role: "switch", "aria-checked": String(S.auto), on: () => { S.auto = !S.auto; carteCampagne(); } }, S.auto ? "On" : "Off")),
      el("p", {}, "Any card can also be sent by hand, with its Send to game log button.", DEMO && " In this demo the log stays in this browser; on the site it is the AboveVTT log of the table.")].filter(Boolean),
    acts: [vu?.role === "dm" && btn("All sheets", "info", relireMJ), DEMO && btn("See the game log", "info", DEMO.voir), lien("Rules", REGLES), btn("My characters", "", sortir), btn("Close", "", close)].filter(Boolean) });
}

/* ── le DM ── */
async function uneFiche(n) { if (ouverte?.name === n) return close(); const r = await appel(moi, "GET", `/sheets/${encodeURIComponent(n)}`); return r.ok ? montrer(r.body) : ecranMJ(r.body.error); }
async function relireMJ() { await enregistrer(); const r = await appel(moi, "GET", ""); if (r.ok) { vu = r.body; ecranMJ(); } }
async function ecranMJ(faute = "") {
  /* Seuls les noms de cette liste entrent : le DM ajoute un personnage avant que son joueur ne vienne. */
  const noms = async (names) => { const r = await appel(moi, "PUT", "", { code: vu.campaign.code, names }); return r.ok ? relireMJ() : ecranMJ(r.body.error); };
  const [neuf, ln] = champ("Expect another character", { maxlength: 60 });
  const ajout = el("form", { cls: "ajout" }, ln, el("button", { cls: "btn", type: "submit" }, "Add"));
  ajout.addEventListener("submit", (e) => { e.preventDefault(); if (neuf.value.trim()) noms([...vu.campaign.names, neuf.value.trim()]); });
  const bascule = async (b) => { const ids = vu.available.filter((x) => (x.id === b.id ? !x.open : x.open)).map((x) => x.id); const r = await appel(moi, "PUT", "/books", { books: ids }); if (r.ok) { Object.assign(vu, r.body); ecranMJ(); } };
  const nouveau = () => card({ title: "Draw a new code?", sub: "Every player will need it", body: [el("p", {}, "The current code stops working at once. Sheets and books do not change.")], acts: [btn("Keep this code", "", () => ecranMJ()), btn("Draw a new one", "ko", async () => { const r = await appel(moi, "PUT", "", { code: vu.campaign.code, newJoinCode: true }); if (r.ok) { moi.code = r.body.campaign.joinCode; relireMJ(); } })] });
  open(el("h3", {}, vu.campaign.title), el("div", { cls: "st" }, `${moi.name}, Dungeon Master`),
    el("div", { cls: "codes" }, "Players’ code", el("code", {}, vu.campaign.joinCode), el("button", { on: nouveau }, "Change")), el("hr"),
    el("h4", {}, "Sheets"), el("ul", { cls: "liste" }, vu.sheets.map((s) => el("li", {}, el("span", {}, el("b", {}, s.name), el("small", {}, qui(s))), el("button", { cls: "btn info", "aria-label": `Open ${s.name}`, on: () => uneFiche(s.name) }, "Open"))),
      vu.waiting.map((n) => el("li", {}, el("span", {}, el("b", {}, n), el("small", {}, "Expected, no sheet yet")), el("button", { cls: "btn", "aria-label": `Remove ${n}`, on: () => noms(vu.campaign.names.filter((x) => x !== n)) }, "Remove")))),
    ajout, faute && el("p", { cls: "faute", role: "alert" }, faute),
    el("h4", {}, "Books shared with the players"), el("ul", { cls: "liste" }, vu.available.map((b) => el("li", {}, el("span", {}, el("b", {}, b.name), el("small", {}, b.open ? "Players can pick from it" : "Only you can see it")), el("button", { cls: "btn", role: "switch", "aria-checked": String(b.open), "aria-label": `Share ${b.name}`, on: () => bascule(b) }, b.open ? "Shared" : "Closed")))),
    el("div", { cls: "row" }, btn("My characters", "", sortir)));
}

/** Appelée par la fiche une fois prête : elle attend derrière la porte. */
export function porte(f) {
  fiche = f;
  const repris = aReprendre();
  accueil(); if (repris) repris.local ? ouvrirIci(repris.local) : entrer(repris);
  relireIci();
  /* le builder écrit d'une autre fenêtre : au retour ici, ses personnages ont pu changer */
  addEventListener("focus", relireIci);
  addEventListener("pageshow", (e) => { if (e.persisted) relireIci(); });
}
let peint = "";
async function relireIci() {
  if (!dehorsEncore()) return;
  ici = await persosIci(); const t = JSON.stringify([lignes(), ici]);
  if (t === peint || !dehorsEncore() || [...$("accueil").querySelectorAll("input")].some((i) => i.value)) return; // rien de neuf, ou quelqu'un écrit
  if (peint || ici.length) accueil(); peint = t;
}
