/* ══ LE COMPTE ══════════════════════════════════════════════════════════════════
   Eric, 27/12, 13:40 : « Il doit y avoir une Table. Le DM a accès à tout sur la table. Il y a les codes d'accès et noms
   modifiables par le DM. Il partage ses livres ou pas avec sa table. Il peut créer, modifier les persos, les déplacer
   d'une campagne à l'autre. Chaque joueur a jusqu'à 10 persos. Le joueur peut déplacer ou sortir un perso d'une campagne. »
   13:43 : « le DM décide du nom du joueur et du code perso ».
   Une porte, deux maisons : le joueur trouve ses personnages, le DM trouve la table. Qui a droit à quoi, c'est le serveur
   qui le sait (comptes.js) : chaque geste lui est envoyé, et l'écran se repeint de ce qu'il répond. */
import { $, el, open, close, btn, card, occupe } from "./ui.js";
import { appel } from "./transport.js";
import { sure } from "./portrait.js";
import { compte, connecte, deconnecte } from "./carnet.js";
import { dit as ditDuLivre, ouvreLeLivre } from "./livre.js";
import { FATE, codeDuSien, courtDe } from "./sources.js";
import { A_SA_CAMPAGNE, AVEC_LES_REGLES, LIVRE_FATE, SANS_LES_REGLES, ligneDuLivre, monstresDe, rayon } from "./livres.js";

export const champ = (nom, attrs, aide) => { const i = el("input", { autocomplete: "off", spellcheck: "false", ...attrs }); return [i, el("label", { cls: "champ" }, nom, i, aide && el("small", {}, aide))]; };
const mots = (slug) => slug && slug.split("-").map((m) => m[0].toUpperCase() + m.slice(1)).join(" ");
/** « Firbolg, Druid 6 » */
const qui = (s) => [mots(s.species), s.classes || [mots(s.class), s.class && s.level].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "Just created";
/** Les règles d'une campagne et d'un personnage. Eric, 27/12, 14:27 : « une section rules dans campagne : Fate's Hand / SRD, puis books ». */
export const REGLES = { fh: "Fate’s Hand", srd: "SRD" };
/* Eric, 30/12, 04:28 : « Je ne vois pas le livre FHD dans le choix des livres », « Et sur ma table de dm ! ». Fate's Hand se lit donc
   aussi parmi les livres, en tête, par son code. ⛔ Ce n'est pas un livre de l'étagère : il ne part jamais dans la liste `books` envoyée
   au serveur ni au builder. Eric, 31/12, 03:07 : « Quand on allume le moteur FH logiquement FHD doit s'allumer aussi et être
   verrouillé » : Rules décide, Books le montre ouvert et verrouillé (livres.js). */
const FH = "fh", sienDAbord = (l) => [...l.filter((b) => b.own), ...l.filter((b) => !b.own)], codes = (regles, l) => [regles === FH && FATE[0], ...sienDAbord(l).map(courtDe)].filter(Boolean).join(", ");
const pluriel = (n, mot) => `${n} ${mot}${n === 1 ? "" : "s"}`;
const HORS = "The campaign server did not answer. Nothing was changed; try again.";

let o = null;                     // ce que campagne.js nous tend : tete, libre, ouvre, builder…
let chez = null;                  // la dernière réponse du serveur : { role, name, campaigns, sheets, players?, available? }
let onglet = "Characters";        // la table du DM
const demande = async (method, path, body) => { try { return await appel(compte(), method, path, body); } catch { return { ok: false, status: 0, body: { error: HORS } }; } };

/* ── la porte ── */
let brouillon = "";
export function seConnecter(outils, faute = "") {
  o = outils; outils.entre = entre; outils.nouveau = nouveau;
  const [nom, ln] = champ("Your name", { value: brouillon, maxlength: 60, autocomplete: "username", autocapitalize: "words" });
  const [code, lc] = champ("Your code", { type: "password", maxlength: 200, autocomplete: "current-password" });
  const voir = el("button", { type: "button", cls: "voir", on: () => { const clair = code.type === "text"; code.type = clair ? "password" : "text"; voir.textContent = clair ? "Show" : "Hide"; } }, "Show"); lc.append(voir);
  const f = el("form", { cls: "p rejoindre" }, el("h2", {}, "Sign in"), el("p", {}, "Your DM chose your name and your code: ask them. The DM signs in here too, with the DM key."),
    el("div", { cls: "champs" }, ln, lc, el("button", { cls: "btn ok", type: "submit" }, "Sign in")), faute && el("p", { cls: "faute", role: "alert" }, faute));
  f.addEventListener("submit", (e) => { e.preventDefault(); brouillon = nom.value; if (!nom.value.trim() || !code.value.trim()) return o.accueil("", "Both the name and the code are needed."); entre({ player: nom.value, code: code.value }); });
  if (faute) setTimeout(() => (nom.value ? code : nom).focus({ preventScroll: true }));
  return f;
}
async function entre({ player, code }) {
  const moi = { player: player.trim(), code: code.trim() }; let r;
  try { r = await appel(moi, "GET", ""); } catch { return o.accueil("", HORS); }
  if (!r.ok) return o.accueil("", r.status === 401 ? "This name and this code do not go together. Check both, or ask your DM." : r.body.error);
  chez = r.body; brouillon = ""; connecte({ player: chez.name, code: moi.code, role: chez.role }); o.vue = null; close(); peins();
}

/* ── chez soi ── */
export async function chezSoi(outils) {
  o = outils; outils.entre = entre;
  if (chez) peins(outils.faute); else $("accueil").replaceChildren(o.tete(compte().role === "dm" ? "The table" : "My characters", "Opening…"));
  const r = await demande("GET", ""); if (!compte() || !o.peint()) return;
  if (r.ok) { chez = r.body; return !occupe() && peins(outils.faute); }
  if (r.status === 401) { chez = null; deconnecte(); return o.accueil("", "Your name or your code has changed. Ask your DM for the new one."); }
  $("accueil").replaceChildren(o.tete(compte().role === "dm" ? "The table" : "My characters", `Signed in as ${compte().player}`), el("div", { cls: "p rejoindre" }, el("p", { cls: "faute", role: "alert" }, r.body.error), el("div", { cls: "champs" }, btn("Try again", "ok", () => chezSoi(o)))), ...lesIci());
}
/* un geste : envoyé, puis l'écran se repeint de la réponse ; un refus s'affiche là où l'on est */
async function geste(method, path, body, rate) {
  const r = await demande(method, path, body);
  if (r.ok) { chez = r.body; close(); peins(); return true; }
  rate ? rate(r.body.error) : peins(r.body.error); return false;
}
const campagne = (code) => chez.campaigns.find((c) => c.code === code), joueur = (id) => chez.players?.find((p) => p.id === id);
const vivants = () => chez.sheets.filter((s) => !s.deletedAt), alui = (id) => vivants().filter((s) => s.player === id);

function peins(faute = "") {
  if (o.vue) return o.vue(faute);
  const mj = chez.role === "dm", n = vivants().length;
  const ONGLETS = { Characters: persosDuMJ, Campaigns: campagnes, Players: joueurs, Books: livres };
  const attend = mj ? chez.campaigns.reduce((t, c) => t + (c.book?.asked || 0), 0) : 0;
  const barre = mj && el("div", { cls: "onglets", role: "tablist", "aria-label": "The table" }, Object.keys(ONGLETS).map((t) => el("button", { role: "tab", "aria-selected": String(t === onglet), on: () => { onglet = t; peins(); } }, t, t === "Books" && attend > 0 && el("i", { cls: "pastille", "aria-label": `${attend} waiting for you` }, String(attend)))));
  $("accueil").replaceChildren(...[mj ? o.tete("The table", `${chez.name}, Dungeon Master`, barre) : o.tete("My characters", `${chez.name}, ${n} of ${chez.max}`),
    faute && el("p", { cls: "faute seule", role: "alert" }, faute), ...(mj ? ONGLETS[onglet]() : mesPersos()), ...(mj ? [] : lesIci()), !mj && o.libre(), o.fenetre()].flat().filter(Boolean));
}

/* ── les personnages ── */
/** Un personnage va dans une campagne qui joue ses règles. Ce qui l'en empêche, ou rien. */
const refus = (s, code) => { const c = code && campagne(code); return c && c.rules !== s.rules ? `Plays ${REGLES[c.rules]}` : null; };
function tuile(s) {
  const face = sure(s.portrait), j = joueur(s.player), sous = chez.role === "dm" ? (j ? j.name : "No player yet") : null;
  return el("div", { cls: "p perso", style: `--ton:${fhTon.couleur(s.tone || "Bronze")}` },
    el("button", { cls: "va", "aria-label": `Open ${s.name}`, on: () => o.ouvre(s.id) }, el("span", { cls: "im" }, face ? el("img", { src: face, alt: "" }) : el("b", { cls: "mono" }, s.name[0])), el("b", { cls: "nom" }, s.name), el("span", { cls: "quoi" }, qui(s)), sous && el("span", { cls: "table" + (j ? "" : " sans") }, sous), !s.campaign && el("span", { cls: "table" }, REGLES[s.rules]), refus(s, s.campaign) && el("span", { cls: "table non" }, `Does not fit: ${REGLES[s.rules]} character`)),
    el("button", { cls: "oter plus", "aria-label": `Move or delete ${s.name}`, on: () => reglages(s) }, "⋯"));
}
const neuf = (code) => el("button", { cls: "perso neuf", on: () => nouveau(code) }, el("span", { cls: "im" }, el("i", {}, "+")), el("b", { cls: "nom" }, "New character"), el("span", { cls: "quoi" }, code ? `In ${campagne(code).title}` : "On its own"));
const groupe = (titre, sous, ...kids) => el("section", { cls: "groupe" }, el("h2", {}, titre, sous && el("small", {}, sous)), kids);
const partages = (c) => `Rules: ${REGLES[c.rules]}. Books: ${codes(c.rules, c.books) || "none beyond the rules"}`;
/* Le livre de la campagne (livre.js) : ses lignes, ce qui attend le DM. Sans `book`, le serveur ne le connaît pas encore. */
const auLivre = (c) => ouvreLeLivre(c, { mj: chez.role === "dm", tete: o.tete, demande, la: () => o.vue === retiens, pose: (l) => { o.vue = retiens; $("accueil").replaceChildren(...l); }, retour: () => { finie(); scrollTo(0, 0); }, recoit: (h) => { chez = h; return campagne(c.code); } });
const retiens = () => {};
const porteDuLivre = (c) => el("div", { cls: "au-livre" }, btn(codeDuSien(c.code), "", () => { auLivre(c); scrollTo(0, 0); }), el("span", {}, `The campaign book: what comes from elsewhere. ${ditDuLivre(c.book, false)}.`));
function parCampagne(plein) {
  const seuls = vivants().filter((s) => !s.campaign);
  return [...chez.campaigns.map((c) => groupe(c.title, partages(c), el("div", { cls: "persos" }, vivants().filter((s) => s.campaign === c.code).map(tuile), !plein && neuf(c.code)), chez.role !== "dm" && c.book && porteDuLivre(c))),
    groupe("On their own", "In no campaign", el("div", { cls: "persos" }, seuls.map(tuile), !plein && neuf(null)))];
}
function mesPersos() {
  const plein = vivants().length >= chez.max;
  return [plein && el("p", { cls: "libre" }, `You have ${chez.max} characters, the most a player can keep here. Delete one to make room.`), !chez.campaigns.length && el("p", { cls: "libre" }, "You are in no campaign yet. Your DM adds you to one."), ...parCampagne(plein)];
}
function persosDuMJ() {
  const bac = chez.sheets.filter((s) => s.deletedAt);
  return [...parCampagne(false), bac.length > 0 && groupe("Deleted", "Only you see them. Restoring puts them on their own.", el("ul", { cls: "p lignes" }, bac.map((s) => el("li", {}, el("span", {}, el("b", {}, s.name), el("small", {}, [qui(s), joueur(s.player)?.name].filter(Boolean).join(" · "))), btn("Restore", "", () => geste("POST", `/sheets/${s.id}/restore`, {}))))))];
}
/* Où il joue, à qui il est : un toucher suffit, un autre le remet. */
const choix = (liste, pris, on) => el("div", { cls: "voies" }, liste.map(([v, mot, non]) => el("button", { type: "button", cls: "lc-o", "aria-pressed": String(pris(v)), disabled: Boolean(non) && !pris(v), on: () => on(v) }, mot, non && el("small", {}, non))));
/* les livres d'un choix (livres.js) ; celui d'une campagne se nomme par elle quand il sert hors d'elle */
const sienDe = (c) => c?.book && { id: `campaign-${c.code.toLowerCase()}`, titre: chez.campaigns.length > 1 ? `Campaign book, ${c.title}` : "Campaign book" }, etagere = (p) => rayon({ demande, ...p, liste: p.liste.map((b) => (b.own ? { ...b, titre: chez.campaigns.map((c) => sienDe(c)).find((x) => x?.id === b.id)?.titre } : b)) });
function reglages(s, faute = "") {
  const place = (b) => geste("PUT", `/sheets/${s.id}/place`, b, (e) => reglages(s, e)), mj = chez.role === "dm", siens = s.campaign ? [] : ouvertsA(s.player ?? null), la = campagne(s.campaign);
  open(el("h3", {}, s.name), el("div", { cls: "st" }, `${qui(s)}. Rules: ${REGLES[s.rules]}`), el("hr"), faute && el("p", { cls: "faute", role: "alert" }, faute),
    refus(s, s.campaign) && el("p", { cls: "faute" }, `${la.title} plays ${REGLES[la.rules]}, this character ${REGLES[s.rules]}: it no longer fits. It stays here until someone moves it.`),
    el("h4", {}, "Plays in"), choix([...chez.campaigns.map((c) => [c.code, c.title, refus(s, c.code)]), [null, "On its own"]], (v) => v === s.campaign, (v) => v !== s.campaign && place({ campaign: v })),
    (siens.length > 0 || (!s.campaign && s.rules === FH)) && [el("h4", {}, "Books"), ...etagere({ liste: siens, regles: s.rules, pris: s.books, prend: (v) => livreDe(s, siens, v) })],
    mj && [el("h4", {}, "Belongs to"), choix([...chez.players.map((p) => [p.id, p.name]), [null, "No player"]], (v) => v === s.player, (v) => v !== s.player && place({ player: v }))],
    el("p", { cls: "aide" }, mj ? "The sheet moves as it is: hit points, gear and levels follow. Its player joins the campaign with it." : "The sheet moves as it is: hit points, gear and levels follow. A campaign brings its books; on its own, it has no party storage and no game log."),
    el("div", { cls: "row" }, btn("Open", "ok", () => { close(); o.ouvre(s.id); }), btn("Duplicate", "", () => double(s)), btn("Delete", "ko", () => efface(s))));
}
/* un livre pris ou rendu : la fenêtre reste ouverte, on en choisit souvent deux */
async function livreDe(s, siens, v) {
  const r = await demande("PUT", `/sheets/${s.id}/place`, { books: bascule(siens.map((b) => b.id).filter((x) => s.books.includes(x)), v) });
  if (!r.ok) return reglages(s, r.body.error); chez = r.body; peins(); reglages(chez.sheets.find((x) => x.id === s.id));
}
/* Eric, 27/12, 15:28 : « Possibilité de dupliquer un perso si on veut tweaker, c'est bien. » La copie est hors campagne : on y essaie
   tout sans que la table le voie. */
const double = (s) => card({ title: `Duplicate ${s.name}?`, sub: qui(s), body: [el("p", {}, `The copy is another character, with the same sheet, gear and levels. It starts on its own, in no campaign: try anything on it, ${s.name} does not move.`)], acts: [btn("Duplicate", "ok", () => geste("POST", `/sheets/${s.id}/copy`, {}, (e) => reglages(s, e))), btn("Back", "", () => reglages(s))] });
const efface = (s) => card({ title: `Delete ${s.name}?`, sub: qui(s), body: [el("p", {}, chez.role === "dm" ? "It leaves the campaign and waits at the bottom of the Characters page, where you can restore it." : "It leaves your characters. Your DM can still bring it back.")], acts: [btn("Keep", "", close), btn("Delete", "ko", () => geste("DELETE", `/sheets/${s.id}`))] });

/* ── un nouveau personnage ──
   Eric, 27/12, 14:27 : « New character doit m'emmener à un menu de création. Le joueur peut choisir une campagne (dans ce cas
   livres et règles imposés). Choisir les règles, les livres et créer un perso hors campagne. Une fois cela validé on va dans
   le builder. » Une page ; ce que la campagne impose se lit au même endroit que ce qu'on choisit. */
function nouveau(code) { const d = { campaign: code, rules: "fh", books: [], player: null, nom: "" }; o.vue = (faute) => creation(d, faute); o.vue(); scrollTo(0, 0); }
const finie = () => { o.vue = null; chez ? peins() : o.accueil(); };
/** Les livres d'un personnage hors campagne : ceux que son joueur a déjà dans une campagne ; sans joueur, ceux du DM. */
function ouvertsA(id) {
  if (!chez) return [];
  if (chez.role === "dm" && id === null) return chez.available;
  const l = chez.role === "dm" ? chez.campaigns.filter((c) => c.players.includes(id)) : chez.campaigns; return [...new Map(l.flatMap((c) => c.books.map((b) => (b.own ? { ...b, name: courtDe(b) } : b))).map((b) => [b.id, b])).values()];
}
function creation(d, faute = "") {
  const c = d.campaign && chez && campagne(d.campaign), mj = chez?.role === "dm", ouverts = ouvertsA(d.player), encore = (plus) => { const y = scrollY; Object.assign(d, plus); creation(d); scrollTo(0, y); };
  if (!c) d.campaign = null;
  d.books = d.books.filter((b) => ouverts.some((x) => x.id === b));
  const lieu = (v, titre, sous) => el("button", { type: "button", cls: "p lieu", "aria-pressed": String(d.campaign === v), on: () => encore({ campaign: v }) }, el("b", {}, titre), el("span", {}, sous));
  const partie = (titre, sous, ...kids) => el("section", { cls: "groupe" }, el("h2", {}, titre, sous && el("small", {}, sous)), kids), impose = c && "Set by the campaign";
  const nom = o.DEMO && el("input", { maxlength: 60, value: d.nom, autocomplete: "off", spellcheck: "false" }); nom && nom.addEventListener("input", () => { d.nom = nom.value; });
  const face = (b) => ({ id: b.id, name: b.own ? courtDe(b) : b.name }), livres = c ? c.books : ouverts.filter((b) => d.books.includes(b.id)), rules = c ? c.rules : d.rules, player = mj ? d.player : null;
  const cree = async () => {
    const r = await demande("POST", "/sheets", { document: await o.DEMO.document(d.nom.trim(), rules), campaign: d.campaign, ...(c ? {} : { books: d.books }), ...(player ? { player } : {}) });
    if (r.ok) { chez = r.body; return finie(); } creation(d, r.body.error);
  };
  /* Eric, 1/1/2027 : « Je devrais théoriquement être capable de créer un perso avec l'expert (Modify) à partir du lvl 1 ». Le personnage
     naît vide, se range tout de suite là où il joue, et s'ouvre dans Manage, où tout se choisit sur une seule liste. */
  const la = el("input", { maxlength: 60, value: d.nom, autocomplete: "off", spellcheck: "false" }); la.addEventListener("input", () => { d.nom = la.value; });
  const naitLa = async (b) => {
    if (!d.nom.trim()) { creation(d, "Give this character a name first."); return; }
    b.disabled = true; b.textContent = "Making it…"; const r = await o.nait({ nom: d.nom.trim(), regles: rules, campagne: d.campaign }); if (!r.doc) return creation(d, r.mot);
    const e = await demande("POST", "/sheets", { document: r.doc, campaign: d.campaign, ...(c ? {} : { books: d.books }), ...(player ? { player } : {}) }); if (!e.ok) return creation(d, e.body.error);
    chez = e.body; o.vue = null; peins(); const neuf = chez.sheets.find((s) => s.doc === r.doc.id); if (neuf) o.ouvre(neuf.id);
  };
  const part = () => { o.builder({ campaign: d.campaign, title: c ? c.title : null, rules, books: livres.map(face), player }); finie(); };
  $("accueil").replaceChildren(...[o.tete("New character", "Choose where they play, then how to make them"),
    el("div", { cls: "retour" }, btn(mj ? "Back to the table" : "Back to my characters", "", finie)),
    partie("Campaign", chez ? "It sets the rules and the books" : "Sign in first to play in your DM’s campaign", el("div", { cls: "lieux" }, (chez?.campaigns || []).map((x) => lieu(x.code, x.title, x.rules === FH ? codes(x.rules, x.books) : [REGLES[x.rules], ...sienDAbord(x.books).map(courtDe)].join(", "))), lieu(null, "On its own", "In no campaign: you choose the rules and the books"))),
    mj && partie("Player", "You can give it to someone later", choix([[null, "No player yet"], ...chez.players.filter((p) => !c || p.campaigns.includes(c.code)).map((p) => [p.id, p.name])], (v) => v === d.player, (v) => encore({ player: v }))),
    el("div", { cls: "p regles" }, partie("Rules", impose, c ? el("p", { cls: "fixe" }, REGLES[c.rules]) : choix(Object.entries(REGLES), (v) => v === d.rules, (v) => encore({ rules: v })),
      el("p", { cls: "aide" }, rules === "fh" ? "The SRD with Fate’s Hand on top: its species, its 26 skills, Destiny and Soulforging." : "The free core rules, as published, and nothing else.", !c && ` This character will fit the campaigns that play ${rules === "fh" ? "Fate’s Hand" : "the SRD"}.`)),
    el("div", { cls: "tous" }, partie("Books", impose, c ? etagere({ liste: c.books, regles: c.rules, sien: sienDe(c) }) : etagere({ liste: ouverts, regles: d.rules, pris: d.books, prend: (v) => encore({ books: bascule(d.books, v) }) }),
      !c && !ouverts.length && el("p", { cls: "aide" }, chez ? "Your DM has not shared another book with you yet." : "The other books come from your DM: sign in to find them."),
      !c && ouverts.length > 0 && el("p", { cls: "aide" }, mj && !d.player ? "Your whole shelf." : mj ? "The books this player has in their campaigns." : "The books your DM shares with you in a campaign.")))),
    faute && el("p", { cls: "faute seule", role: "alert" }, faute),
    el("div", { cls: "p depart" }, nom ? el("label", { cls: "champ" }, "Name (the builder asks for it, this demo does not open it)", nom) : el("p", {}, el("b", {}, "Step by step"), "The builder opens with these choices. At the end of its menu, Sheet is this character’s sheet."),
      nom ? btn("Create it, as the builder would", "ok", () => (d.nom.trim() ? cree() : creation(d, "Give this character a name first."))) : btn("Open the builder", "ok", part)),
    !nom && (chez ? el("div", { cls: "p depart tout" }, el("p", {}, el("b", {}, "All at once"), "Expert mode opens on an empty character: every choice on one list, in any order, and the first levels too if you wish."), el("label", { cls: "champ" }, "Name", la), (() => { const b = btn("Make it in Expert mode", "ok", () => naitLa(b)); return b; })())
      : el("div", { cls: "p depart tout" }, el("p", {}, el("b", {}, "All at once"), "Once you are signed in, a character can also be made in Expert mode, with every choice on one list."))),
  ].flat().filter(Boolean));
}
/* ce que le builder garde dans ce navigateur, et qui n'est pas encore dans le compte */
function lesIci() {
  const reste = o.local().filter((p) => !chez?.sheets.some((s) => s.doc === p.doc.id)); if (!reste.length) return [];
  return [groupe("Only on this device", "Save one to find it on every screen.", el("ul", { cls: "p lignes" }, reste.map(({ doc }) => el("li", {}, el("span", {}, el("b", {}, doc.name), el("small", {}, o.dit(doc))), btn("Open", "", () => o.ouvreIci(doc.id)), chez && btn("Save", "ok", () => geste("POST", "/sheets", { document: o.document(doc), campaign: null }))))))];
}

/* ── la table du DM : campagnes, joueurs, livres ── */
const fiche = (titre, code, lignes, acte) => el("section", { cls: "p fichet" }, el("h3", {}, titre), code && el("code", {}, code), el("dl", {}, lignes.map(([k, v]) => [el("dt", {}, k), el("dd", {}, v)])), acte);
function campagnes() {
  return [el("div", { cls: "fichets" }, chez.campaigns.map((c) => fiche(c.title, c.joinCode, [["Rules", REGLES[c.rules]], ["Books", codes(c.rules, c.books) || "None beyond the rules"], ["Players", c.players.map((id) => joueur(id)?.name).join(", ") || "None yet"], ["Characters", vivants().filter((s) => s.campaign === c.code).map((s) => s.name + (refus(s, c.code) ? ` (${REGLES[s.rules]}, does not fit)` : "")).join(", ") || "None yet"]], btn("Change", "", () => regleCampagne(c)))),
    el("button", { cls: "fichet neuf", on: () => regleCampagne(null) }, el("i", {}, "+"), el("b", {}, "New campaign")))];
}
function joueurs() {
  return [el("div", { cls: "fichets" }, chez.players.map((p) => fiche(p.name, p.code, [["Campaigns", p.campaigns.map((c) => campagne(c)?.title).join(", ") || "None yet"], ["Characters", `${alui(p.id).length} of ${chez.max}${alui(p.id).length ? ": " + alui(p.id).map((s) => s.name).join(", ") : ""}`]], btn("Change", "", () => regleJoueur(p)))),
    el("button", { cls: "fichet neuf", on: () => regleJoueur(null) }, el("i", {}, "+"), el("b", {}, "New player")))];
}
/* Eric, 28/12 : « il faut attribuer les livres à la table. Et attribuer des livres à la campagne. » La table, c'est toutes ses
   campagnes d'un geste ; dessous, chaque campagne à part. La première ligne fait la même chose pour tous les livres. */
const tient = (c, ids) => ids.every((id) => c.books.some((x) => x.id === id));
/* l'un après l'autre : deux touchers rapides ne se répondent pas l'un à l'autre */
/* Les monstres de Fate's Hand (Eric, 31/12 : « Les 19 proposés ») : le DM seul les lit, un par un, et les emporte dans AboveVTT. */
async function bestiaire() {
  const pose = (...l) => { o.vue = retiens; $("accueil").replaceChildren(o.tete("Monsters", "Fate’s Hand, for the DM only"), el("div", { cls: "retour" }, btn("Back to the table", "", () => { finie(); scrollTo(0, 0); })), ...l); };
  pose(el("p", { cls: "libre" }, "Reading them…")); scrollTo(0, 0); const ici = o.vue, repere = $("accueil").lastChild, l = await monstresDe(demande);
  if (o.vue !== ici || !repere.isConnected) return; // parti entre-temps
  if (!l) return pose(el("p", { cls: "libre" }, "They could not be read just now. Go back and try again."));
  const { voirLeMonstre } = await import("./monstres.js");
  pose(...[...new Set(l.map((m) => m.group))].map((g) => groupe(g, null, el("ul", { cls: "p lignes livres" }, l.filter((m) => m.group === g).map((m) => {
    const b = btn("View", "", () => voirLeMonstre(m)); b.setAttribute("aria-label", `View ${m.name}`);
    return el("li", {}, el("span", {}, el("b", {}, m.name), el("small", {}, `CR ${m.cr}, ${m.type}`)), el("div", { cls: "gestes" }, b));
  })))));
}
let enCours = Promise.resolve();
const donne = (ids, codes) => { enCours = enCours.then(async () => {
  const ouvre = !codes.every((code) => tient(campagne(code), ids));
  for (const code of codes) if (!ouvre || !tient(campagne(code), ids)) {
    const siens = campagne(code).books.map((x) => x.id).filter((id) => !ids.includes(id)), r = await demande("PUT", `/campaigns/${encodeURIComponent(code)}`, { books: ouvre ? [...siens, ...ids] : siens });
    if (!r.ok) return peins(r.body.error); chez = r.body;
  }
  peins();
}); };
function livres() {
  const tous = chez.available.map((b) => b.id), cs = chez.campaigns, seule = cs.length === 1 && cs[0];
  if (!cs.length) return [el("p", { cls: "libre" }, "Create a campaign first, on the Campaigns page: a book opens to the players of a campaign.")];
  /* le livre de chaque campagne, à part : il est à elle, toujours ouvert ; on y entre pour l'écrire */
  const siens = cs.filter((c) => c.book), aPart = siens.length > 0 && groupe(siens.length > 1 ? "Campaign books" : "Campaign book", "Yours to write, always open to its players", el("ul", { cls: "p lignes livres a-part" }, siens.map((c) => ligneDuLivre({ ...sienDe(c), own: true }, { demande, sous: ditDuLivre(c.book, true), verrou: A_SA_CAMPAGNE, etat: "Always open", actes: btn("Read and write", c.book.asked ? "ok" : "", () => { auLivre(c); scrollTo(0, 0); }) }))));
  /* Fate's Hand suit les règles de chaque campagne : dit, pas touché. Les règles se choisissent dans Campaigns. */
  const avec = cs.filter((c) => c.rules === FH), sans = cs.filter((c) => c.rules !== FH), noms = (l) => l.map((c) => c.title).join(", ");
  const fate = ligneDuLivre({ ...LIVRE_FATE, mj: true }, { actes: btn("Monsters", "", bestiaire), demande, sous: !sans.length ? "Goes with the Fate’s Hand rules" : !avec.length ? "Closed: the SRD rules leave it out" : `Open in ${noms(avec)}. Closed in ${noms(sans)}, which plays the SRD`, verrou: avec.length ? AVEC_LES_REGLES : SANS_LES_REGLES, etat: !sans.length ? "Always open" : !avec.length ? "Closed" : null });
  if (!tous.length) return [aPart, groupe("Books", null, el("ul", { cls: "p lignes livres" }, fate)), el("p", { cls: "libre" }, "The book shelf does not answer for now. Nothing changed for your players.")];
  /* une seule campagne : View et Select. Plusieurs : View, puis à qui on l'ouvre, toute la table ou chacune */
  const porte = (mot, dit, ids, chezQui, cls = "") => { const mis = chezQui.every((c) => tient(c, ids)); return el("button", { cls: "lc-o" + cls, role: "switch", "aria-checked": String(mis), "aria-pressed": String(mis), "aria-label": dit, on: () => donne(ids, chezQui.map((c) => c.code)) }, mot); };
  const voies = (ids, dit) => el("div", { cls: "voies" }, porte("Whole table", `Share ${dit} with the whole table`, ids, cs, " or"), cs.map((c) => porte(c.title, `Share ${dit} with ${c.title}`, ids, [c])));
  const ou = (n) => (n === 0 ? "Closed: only you can see it" : n === cs.length ? (n > 1 ? "Open to the whole table" : "Open to its players") : `Open in ${pluriel(n, "campaign")} of ${cs.length}`);
  const ouverts = chez.available.filter((b) => cs.some((c) => tient(c, [b.id]))).length, tout = seule && tient(seule, tous), prends = (ids) => donne(ids, [seule.code]);
  return [aPart, groupe("Books", seule ? `What the players of ${seule.title} can choose from, on top of the SRD` : "What your players can choose from, on top of the SRD", el("ul", { cls: "p lignes livres" }, fate,
    tous.length > 1 && el("li", { cls: "tous" }, el("span", {}, el("b", {}, "All your books"), el("small", {}, `${ouverts} of ${tous.length} open${seule ? "" : " somewhere"}`)), seule ? el("div", { cls: "gestes" }, btn(tout ? "Close them all" : "Select them all", tout ? "" : "ok", () => prends(tous))) : voies(tous, "all your books")),
    chez.available.map((b) => { const n = cs.filter((c) => tient(c, [b.id])).length; return ligneDuLivre(b, { demande, sous: ou(n), ...(seule ? { pris: n === 1, on: () => prends([b.id]) } : { actes: voies([b.id], b.name) }) }); })))];
}

/* Les fenêtres du DM : rien ne part avant Save. `d` est le brouillon, repris tel quel quand le serveur refuse. */
const bascule = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
function regleCampagne(c, d = c ? { title: c.title, joinCode: c.joinCode, rules: c.rules, players: c.players, books: c.books.map((b) => b.id), byName: c.byName } : { title: "", joinCode: "", rules: "fh", players: [], books: chez.campaigns.length ? chez.available.map((b) => b.id).filter((id) => chez.campaigns.every((x) => tient(x, [id]))) : [] }, faute = "") {
  const [nom, ln] = champ("Name", { maxlength: 60, value: d.title }), [code, lc] = champ("Campaign code", { maxlength: 24, value: d.joinCode, autocapitalize: "characters" }, "Letters, digits and dashes. The builder asks for it.");
  const garde = (plus) => ({ ...d, title: nom.value, joinCode: code.value, ...plus }), encore = (plus, mot) => regleCampagne(c, garde(plus), mot);
  const hors = c ? vivants().filter((s) => s.campaign === c.code && s.rules !== d.rules).map((s) => s.name) : [];
  const livres = [el("h4", {}, "Books"), etagere({ liste: chez.available, regles: d.rules, pris: d.books, prend: (v) => encore({ books: bascule(d.books, v) }), sien: sienDe(c) })];
  const f = el("form", {}, ln, lc, el("h4", {}, "Rules"), choix(Object.entries(REGLES), (v) => v === d.rules, (v) => encore({ rules: v })), el("p", { cls: "aide" }, hors.length ? `Made with other rules: ${hors.join(", ")}. They stay in the campaign, marked as not fitting.` : "Only characters made with these rules can join."), livres, el("h4", {}, "Players"), chez.players.length ? choix(chez.players.map((p) => [p.id, p.name]), (v) => d.players.includes(v), (v) => encore({ players: bascule(d.players, v) })) : el("p", { cls: "aide" }, "Create your players first, on the Players page."),
    c?.byName && [el("h4", {}, "Characters with no player"), choix([[true, "Open with the campaign code and their name"], [false, "Only you"]], (v) => v === d.byName, (v) => encore({ byName: v }))],
    faute && el("p", { cls: "faute", role: "alert" }, faute), el("div", { cls: "row" }, el("button", { cls: "btn ok", type: "submit" }, c ? "Save" : "Create"), c && btn("Delete", "ko", () => effaceCampagne(c)), btn("Cancel", "", close)));
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); const v = garde(); let r = c ? { ok: true, body: chez } : await demande("POST", "/campaigns", { title: v.title, code: v.joinCode, rules: v.rules });
    if (!r.ok) return encore({}, r.body.error);
    const ici = c || r.body.campaigns.find((x) => x.joinCode === v.joinCode.trim().toUpperCase()), sur = `/campaigns/${encodeURIComponent(ici.code)}`; chez = r.body; c = ici;
    r = await demande("PUT", sur, { title: v.title, joinCode: v.joinCode, rules: v.rules, books: v.books, ...(v.byName === undefined ? {} : { byName: v.byName }) }); if (!r.ok) return encore({}, r.body.error);
    for (const p of r.body.players) if (p.campaigns.includes(ici.code) !== v.players.includes(p.id)) { const s = await demande("PUT", `/players/${p.id}`, { campaigns: bascule(p.campaigns, ici.code) }); if (!s.ok) return encore({}, s.body.error); r = s; }
    chez = r.body; close(); peins();
  });
  open(el("h3", {}, c ? c.title : "New campaign"), c && c.code !== c.joinCode && el("div", { cls: "st" }, `Table ${c.code} in AboveVTT`), el("hr"), f, c && el("p", { cls: "aide" }, "Taking a player out takes their characters out with them. Nothing is deleted."));
}
const effaceCampagne = (c) => card({ title: `Delete ${c.title}?`, sub: "The campaign only", body: [el("p", {}, "Its characters and its players stay: the characters go on their own, with their player.")], acts: [btn("Keep", "", () => regleCampagne(c)), btn("Delete", "ko", () => geste("DELETE", `/campaigns/${encodeURIComponent(c.code)}`, undefined, (e) => regleCampagne(c, undefined, e)))] });

const LETTRES = "23456789ABCDEFGHJKMNPQRSTVWXYZ", tire = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => LETTRES[n % 30]).join("");
function regleJoueur(p, d = p ? { name: p.name, code: p.code, campaigns: p.campaigns } : { name: "", code: tire(), campaigns: chez.campaigns.length === 1 ? [chez.campaigns[0].code] : [] }, faute = "") {
  const [nom, ln] = champ("Player’s name", { maxlength: 60, value: d.name }), [code, lc] = champ("Personal code", { maxlength: 24, value: d.code, autocapitalize: "characters" });
  const garde = (plus) => ({ ...d, name: nom.value, code: code.value, ...plus }), encore = (plus, mot) => regleJoueur(p, garde(plus), mot);
  const f = el("form", {}, ln, el("div", { cls: "ajout" }, lc, btn("Draw one", "", () => { code.value = tire(); })), el("p", { cls: "aide" }, "4 characters or more. You can read it here again, so never use a real password."), el("h4", {}, "Campaigns"), choix(chez.campaigns.map((c) => [c.code, c.title]), (v) => d.campaigns.includes(v), (v) => encore({ campaigns: bascule(d.campaigns, v) })),
    faute && el("p", { cls: "faute", role: "alert" }, faute), el("div", { cls: "row" }, el("button", { cls: "btn ok", type: "submit" }, p ? "Save" : "Create"), p && btn("Remove", "ko", () => oteJoueur(p)), btn("Cancel", "", close)));
  f.querySelectorAll(".ajout .btn").forEach((b) => { b.type = "button"; });
  f.addEventListener("submit", (e) => { e.preventDefault(); const v = garde(); geste(p ? "PUT" : "POST", p ? `/players/${p.id}` : "/players", v, (mot) => encore({}, mot)); });
  open(el("h3", {}, p ? p.name : "New player"), p && el("div", { cls: "st" }, pluriel(alui(p.id).length, "character")), el("hr"), f);
}
const oteJoueur = (p) => card({ title: `Remove ${p.name}?`, sub: pluriel(alui(p.id).length, "character"), body: [el("p", {}, "Their name and code stop working. Their characters stay where they are, with no player, until you give them to someone.")], acts: [btn("Keep", "", () => regleJoueur(p)), btn("Remove", "ko", () => geste("DELETE", `/players/${p.id}`))] });
