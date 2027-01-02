/* La fiche : à gauche l'écran principal (Skills), à droite un écran du builder qu'on ajoute ou qu'on retire.
   Elle dessine le personnage du document qu'on lui tend (etat.js) : aucun nom, aucun chiffre n'est écrit ici. */
import { pickerImage } from "./dice3d.js";
import { $, el, encre, sg, rnd, show, open, close, card, btn, prose, journal } from "./ui.js";
import SRD from "./srd.js";
import TRAITS from "./traits.js";
import SORTS from "./sorts.js";
import { F, S, duree, finir, left, mods, uses, spent, ouvre, malus } from "./etat.js";
import { D, initDestiny, paintDestiny, restDestiny, restCourt, twiceBorn, parRepos, vibrate } from "./destiny.js";
import { gearScreen, paintGear } from "./gear.js";
import { releverLaBourse } from "./bourse.js";
import { table } from "./transport.js";
import { initGear, boutique, porteur, chez, duPersonnage, duPorteur } from "./coffre.js";
import { N, initNotes, pageNotes, sidekicks } from "./notes.js";
import { pageFormes, fermeLaForme } from "./formes-ecran.js";
import { modeleObjet, modeleFrappe, modeleAction } from "./cartes-fiche.js";
import { initHP, fermer } from "./hitpoints.js";
import { porte, carteCampagne, gardePortrait, enclume, mesPersos, gererLesSorts, detailDuScore } from "./campagne.js";
import { initDice, fermer as fermerDes } from "./dice.js";
import { initInspiration, jet } from "./inspiration.js";
import { d20, damage, fmt, num, dit, token, optTest, optAttaque, optDegats, office, enMots } from "./jets.js";
import { avec } from "./menu.js";
import { NOMS, AB, groupesDe } from "./calcul.js";
import { EMBLEMES } from "./familles.js";
import { pageSorts, carteSort } from "./page-sorts.js";
import { actif, arrete as acheve, brancher, commence, durables, pageTraits, liste, parAction, opportunite, tous } from "./page-traits.js";
import { choisir, sure } from "./portrait.js";
import { bandeau, brancherCiel, aube, veilleur } from "./ciel.js";
import { APP, arrete, glisse, place, repliee } from "./volet.js";

const srd = () => F.rules === "srd", GROUPES = () => groupesDe(F.rules), PASSIFS = () => (srd() ? ["Perception", "Insight", "Investigation"] : ["Vigilance", "Delve", "Survival", "Insight", "Investigation"]);
const COMBAT = ["Attack", "Dash", "Disengage", "Dodge", "Grapple", "Help", "Hide", "Improvise", "Influence", "Magic", "Ready", "Search", "Shove", "Study", "Utilize"];
const TABS = ["Spells", "Gear", "Skills", "Traits", "Actions", "Notes"], FILTERS = ["All", "Attack", "Action", "Bonus Action", "Reaction", "Limited Use"];
/** Une compétence telle que le personnage l'a : [nom, caractéristique, bonus, maîtrise]. */
const skill = ([n, ab]) => { const [m, t, a] = F.sk[n] || []; return [n, a || ab, m ?? mods()[AB.indexOf(ab)], t]; };
const groupe = (i) => (GROUPES()[i][1] ? GROUPES()[i][1].map(skill) : outils());
/* « Proficiencies exclu de tools & trainings » (Eric, 01/01) : l'armure et l'arme maîtrisées ne se lisent que dans leur cadre ; une autre formation reste ici */
const outils = () => F.tools.filter((t) => t.length > 2 || !`${F.train[0]}, ${F.train[1]}`.split(", ").includes(t[0]));
const GLYPH = { slashing: "M4 20C10 16 16 10 20 3M3 13C7 11 11 7 13 3M11 21c4-2 8-6 10-10", bludgeoning: "M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8M12 10.2a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 0 0 0-3.6", piercing: "M3 21L20 4M20 4l-7 2M20 4l-2 7M4 15l5 5", radiant: "M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" };
const glyph = (t) => glyphe(GLYPH[t] || GLYPH.radiant), glyphe = (d) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", d); s.append(p); return s; };

/* `lune` : les rangs de Fate's Hand, dessinés par Eric (28/12) en phases de lune : croissant Novice, lune gibbeuse Adept, pleine lune
   Expert ; « le pointillé de l'absence de skill » reste (gestion.css les montre déjà ainsi dans Manage). Une sauvegarde, une ligne
   « Trained » et une fiche au SRD gardent les marques de D&D : là, on maîtrise ou non. */
const LUNES = { "½": "Novice", "1": "Adept", "2": "Expert" };
const dot = (t, lune = false) => el("span", { cls: lune ? "rd rg-fh" : "rd", "data-t": t || "0", role: "img", "aria-label": lune ? LUNES[t] || "Untrained" : t === "½" ? "Half proficiency" : t === "2" ? "Expertise" : t ? "Proficient" : "Not proficient" });

/* ══ LES PARCHEMINS ════════════════════════════════════════════════════════ */
/* la Rage ajoute 2 aux dégâts des attaques de Force, puis 3 et 4 avec les niveaux */
const enrage = () => F.rage || 2, rage = (a, d) => (S.rage && a.str ? [d[0], d[1], d[2] + enrage()] : d), plat = (a) => a.flat + (S.rage && a.str ? enrage() : 0);
/** La carte d'une attaque : l'arme telle que les règles la décrivent, et les jets du personnage dans ses boutons. `o` : l'objet, quand il est à lui. */
function weaponCard(a, o) {
  const jet = (mot, cls, f, opt) => avec(btn(mot, cls, () => { close(); f(); }), opt), dm = (a.dmg || []).map((d) => rage(a, d)), dit = (nom, x) => el("p", {}, el("b", {}, nom + "."), ` ${x}`);
  return { m: a.rules ? modeleObjet({ nom: a.name, qte: 1, attuned: porte_(a.name)?.attuned, ...o }, { attaque: a }) : modeleFrappe(a, a.dmg ? dm.map(fmt).join(" or ") : plat(a)), log: true,
    apres: [...(a.plus || []).map((r) => dit(r, TRAITS[r].x)), ...(a.en || []).map((e) => dit(e.de, `${enMots(e)} damage${e.quand ? " " + e.quand : ""}. ${e.office ? "Rolled with the damage; hold a damage box to leave it out." : "Hold a damage box to add it."}`)),
      a.heavy && dit("Great Weapon Master", `On your turn, each hit deals +${a.heavy} damage. Hold a damage box to add it.`), S.rage && a.str && dit("Rage", `+${enrage()} damage, counted in the damage button.`)].filter(Boolean),
    acts: [jet(`Attack ${sg(a.hit)}`, "info", () => d20(a.name, a.hit), () => optAttaque(a)), ...dm.map((d, i) => jet((dm.length > 1 ? (i ? "Two hands " : "One hand ") : "Damage ") + fmt(d) + (office(a).length ? "+" : ""), "ko", () => damage(a.name, d, "damage", a.gwf ? 3 : 0, office(a)), () => optDegats(a.name, d, a))), !dm.length && jet(`Damage ${plat(a)}`, "ko", () => show(a.name, a.type + " damage", plat(a), []))].filter(Boolean) };
}
const porte_ = (nom) => Object.values(duPersonnage().boites).find((o) => o?.nom === nom);
/* un sort qui attaque garde sa carte de sort ; le prix et le poids d'une arme se lisent dans la boutique, qu'on charge une fois */
const carteAttaque = (a) => { if (a.spell && F.spells && SORTS[a.name]) return carteSort(a.name); const f = () => card(weaponCard(a)); boutique().then(f, f); };
function action(n) {
  const us = (k) => SRD.unarmed.split(/\n+/).find((p) => p.startsWith(k + ".")).slice(k.length + 2), u = n === "Grapple" || n === "Shove";
  card({ m: modeleAction(n, n === "Improvise" ? "Anything the other actions don’t cover. Describe what you try; your GM says whether it can work and what to roll." : u ? us(n) : SRD.actions[n], u ? "Unarmed Strike option" : ""), log: true });
}
/* le barème maison, chapitre Fate's Hand 5.1 */
const FATIGUE = "Each level gives −1 to every d20 test: ability checks, attacks and saving throws. That is the whole penalty in Fate’s Hand.\n\nLevel 6 is death.\n\nA Long Rest removes one level. Once per Long Rest, a Short Rest removes one more.";
const epuise = () => (srd() ? SRD.conditions.Exhaustion.split("\n\n").slice(1).join("\n\n") : FATIGUE);
let shown = null;
function conditions() {
  open(el("h3", {}, "Conditions"), el("div", { cls: "st" }, "Tap to add or remove. Exhaustion climbs one level per tap and lowers every d20."), el("hr"),
    durables().map((t) => { const [n, , o] = t, on = actif(t), fait = (f) => () => { f(t); redessiner(); conditions(); };
      return el("div", { cls: "ln" }, el("span", {}, n, on && duree(t) ? `: ${duree(t)[1]}` : on ? ": on" : `, ${left(o.res)} left`), on ? btn("End it", "", fait(acheve)) : btn("Start", "ok", fait(commence), left(o.res) < (o.cout || 1))); }),
    S.etats.filter((n) => SORTS[n]).map((n) => el("div", { cls: "ln" }, el("span", {}, `${n}, ${SORTS[n].d}`), btn("End it", "", () => { S.etats = S.etats.filter((x) => x !== n); redessiner(); conditions(); }))),
    S.conc && el("div", { cls: "ln" }, el("span", {}, `Concentrating on ${S.conc}`), btn("End it", "", () => { S.conc = null; paint(); page(); conditions(); })),
    el("div", { cls: "toks" }, Object.keys(SRD.conditions).map((n) => {
      const ex = n === "Exhaustion", on = ex ? S.exh > 0 : S.cond.includes(n);
      return el("button", { cls: n === "Invisible" ? "bon" : null, "aria-pressed": String(on), on: () => { if (ex) S.exh = (S.exh + 1) % 7; else S.cond = on ? S.cond.filter((c) => c !== n) : [...S.cond, n]; shown = n; paint(); conditions(); } }, ex && S.exh ? `Exhaustion ${S.exh}` : n);
    })), shown && el("div", { cls: "long", style: "max-height:24vh;margin-top:12px" }, el("p", {}, el("b", {}, shown)), shown === "Exhaustion" ? prose(epuise()) : prose(SRD.conditions[shown]).slice(1)),
    el("div", { cls: "row" }, shown && journal.bouton({ title: shown === "Exhaustion" && S.exh ? `Exhaustion ${S.exh}` : shown, sub: "Condition", body: prose(shown === "Exhaustion" ? epuise() : SRD.conditions[shown]) })));
}
const PAS = "ready", PLUS = "used until a Long Rest";
/* ce que chaque repos rend : les compteurs disent eux-mêmes combien (sr), l'emplacement du Pacte revient entier */
function repos(court) {
  const dit = [];
  for (const r of F.res) { const n = court ? Math.min(r.sr || 0, spent(r.k)) : r.dawn ? 0 : spent(r.k); if (n) { S.used[r.k] -= n; dit.push(`+${n} ${r.n}`); } }
  if (S.pact && !(court && F.mag.pactLong)) { S.pact = 0; dit.push(F.mag.pactLong ? "Rigged slots" : "Pact slots"); }
  return dit;
}
function shortRest() {
  const con = mods()[2], fini = () => {
    const dit = repos(true); finir(true);
    if (!srd() && S.exh && !S.sr) { S.exh--; S.sr = true; dit.push("−1 Exhaustion"); }
    const g = srd() ? null : restCourt(F.esp); if (g?.got) dit.push("+1 Destiny Point"); if (g?.back.length) dit.push(g.back.join(", ") + " back");
    paint(); page(); close(); show("Short Rest", dit.join(", ") || "Nothing more to recover", S.hp, [], "", () => g && vibrate(g));
  };
  const rend = F.res.filter((r) => r.sr).map((r) => (r.sr >= r.max ? `all ${r.n}` : `one use of ${r.n}`)), pieces = F.hd.map(([f, n], i) => [f, n, i]);
  if (F.mag?.pact && !F.mag.pactLong) rend.push("your Pact slots");
  open(encre("ico-short-rest-t", "enc art"), el("h3", {}, "Short Rest"), el("div", { cls: "st" }, "One hour by the fire"),
    el("p", {}, `Spend Hit Dice one at a time: the die ${sg(con).replace(/(.)/, "$1 ")} Hit Points each. ${pieces.map(([f, n, i]) => `${S.hd[i]} of ${n} d${f}`).join(", ")} left, ${S.hp} of ${F.max} Hit Points.${rend.length ? ` Finishing the rest gives back ${rend.join(" and ")}.` : ""}`),
    !srd() && el("div", { cls: "facts" }, el("div", {}, el("span", {}, "One level of Exhaustion"), " ", el("b", {}, S.sr ? PLUS : S.exh ? PAS : "none to remove")),
      F.esp === "Human" && el("div", {}, el("span", {}, "Twice-Born, 1 Destiny Point"), " ", el("b", {}, twiceBorn(F.esp) ? PAS : PLUS))), el("hr"),
    el("div", { cls: "row" }, pieces.map(([f, , i]) => btn(`Spend a d${f}`, "ok", () => { S.hd[i]--; S.hp = Math.min(F.max, S.hp + damage("Hit Die", [1, f, con], "healing")); paint(); shortRest(); }, !S.hd[i] || S.hp >= F.max)), btn("Finish the rest", "info", fini)));
}
function longRest() {
  const las = S.exh > 0, insp = srd() && F.insp && !S.insp, ciel = aube(); repos(false); if (insp) S.insp = true; Object.assign(S, { hp: F.max, temp: 0, hd: F.hd.map(([, n]) => n), exh: Math.max(0, S.exh - 1), slots: S.slots.map(() => 0), sr: false, conc: null }); finir();
  const g = srd() ? { got: 0 } : restDestiny(); paint(); page();
  show("Long Rest", `Hit Points, Hit Dice${F.mag ? ", spell slots" : ""} and limited uses are back${insp ? ", +Heroic Inspiration" : ""}${las ? ", −1 Exhaustion" : ""}${g.got ? `, +${g.got} Destiny Point${g.got > 1 ? "s" : ""} (Potency ${parRepos()})` : ""}${ciel ? ", a new sky to roll" : ""}`, F.max, [], "", () => g.vibs && vibrate(g));
}
const RULES = "https://noirchicot.github.io/fh-phb/";
const link = (t, h, c = "info") => el("a", { cls: "btn " + c, href: h, target: "_blank", rel: "noopener" }, t);

/* ══ L'ÉCRAN PRINCIPAL ═════════════════════════════════════════════════════ */
/* Eric, 31/12 : « les rolls = base, les inheritance bonus, les + associés aux feats, les + associés aux évènements exceptionnels ou objets
   magiques, et bien sûr le total final, cela doit être consultable dans la fiche ». Toucher un score montre comment il est fait. */
function leScore(i) {
  const d = detailDuScore(i, duPersonnage().boites), s = F.abil[i], plus = (n) => (n ? sg(n) : "–"), tot = (l) => l.reduce((t, x) => t + x.n, 0);
  if (!d || d.total !== s) return card({ title: `${NOMS[i]} ${s}`, sub: `Modifier ${sg(mods()[i])}`, body: [el("p", {}, "This sheet does not keep how this score was made.")] });
  card({ title: `${d.nom} ${d.total}`, sub: `Modifier ${sg(d.mod)}`, facts: [[d.base.mot, String(d.base.n)], ["Inheritance", plus(d.heritage)], ["Feats", plus(tot(d.dons))], ["Events & items", plus(tot(d.autres))], ["Total", String(d.total)]],
    body: d.dons.length || d.autres.length ? [...d.dons, ...d.autres].map((x) => el("p", {}, el("b", {}, `${sg(x.n)} ${x.mot}`), x.sous ? ` · ${x.sous}` : "")) : [el("p", {}, d.base.mot === "Rolls" ? "Nothing but its rolls and its Inheritance." : "Nothing changed it since the sheet was copied.")] });
}
function caracs() {
  $("abil").replaceChildren(...NOMS.map((n, i) => {
    const s = F.abil[i], sv = F.save[i], p = F.prof.includes(i), a = F.adv?.[i], m = mods()[i], force = () => (S.rage && !i ? ", Advantage while raging" : ""), note = () => (a ? `, Advantage ${a}` : force());
    return el("div", { cls: "p ab" }, el("span", { cls: "lb" }, n), el("div", { cls: "duel" }, token(n + " check", m, { note: force }), el("button", { type: "button", cls: "sc", title: n + " score: how it is made", "aria-label": `Score ${s}: how it is made`, on: () => leScore(i) }, String(s))),
      avec(el("button", { cls: "sv" + (p ? " on" : ""), "aria-label": `Roll ${n} save, ${dit(sv)}${p ? ", proficient" : ""}${a ? `, Advantage ${a}` : ""}`, on: () => d20(n + " save", sv, note()) },
        a ? el("span", { cls: "adv", title: `Advantage ${a}` }, "A") : dot(p && "1"), el("span", {}, "Save"), el("b", {}, sg(sv))), () => optTest(n + " save", sv)));
  }));
  $("prof").replaceChildren(...MAITRISES.map(([h, i, d, court]) => el("span", { cls: "pf", role: "img", "aria-label": `${h}: ${F.train[i]}`, title: `${h}: ${F.train[i]}` }, trait(d), el("span", { cls: F.train[i] === "None" ? "no" : null }, court(F.train[i])))));
}
/* Les maîtrises (Eric, 01/01) : un dessin au lieu du mot, et l'essentiel : « All » quand rien ne manque, « Medium », « Simple » sans « Armor » ni « Weapons ».
   L'arme et l'armure sont les emblèmes des cartes. Le cadre se touche : tout y est en entier. */
const BULLE = "M4 6.5Q4 4.5 6 4.5H26Q28 4.5 28 6.5V20Q28 22 26 22H15L8.5 28V22H6Q4 22 4 20Z M9.5 10.5H22.5 M9.5 16H18.5";
const courtArmure = (t) => (["Light Armor", "Medium Armor", "Heavy Armor", "Shields"].every((a) => t.split(", ").includes(a)) ? "All" : t.replace(/ Armor/g, "").replace("Shields", "Shield"));
const MAITRISES = [["Weapons", 1, EMBLEMES.weapon, (t) => t.replace(/ Weapons/g, "")], ["Armor", 0, EMBLEMES.armor, courtArmure], ["Languages", 3, BULLE, (t) => t]];
const trait = (d) => { const s = glyphe(d); s.setAttribute("viewBox", "0 0 32 32"); return s; };
const lignes = (l) => l.map(([n, v]) => el("div", { cls: "ln" }, el("span", {}, n), el("b", {}, v)));
$("profs").onclick = () => card({ title: "Proficiencies", sub: "What you are trained with", log: true, body: lignes(MAITRISES.map(([h, i]) => [h, F.train[i]])) });

const skillRow = ([n, ab, m, t]) => m == null ? el("div", { cls: "sk tr on" }, dot("1"), el("span", { cls: "n", title: n }, n), el("em", {}, "Trained"))
  : avec(el("button", { cls: "sk" + (t ? " on" : "") + (F.skAv?.[n] ? " av" : ""), "aria-label": `Roll ${n}, ${dit(m)}${avSur(n) ? `, Advantage with ${avSur(n)}` : ""}`, on: () => d20(n, m, avSur(n) ? `, Advantage with ${avSur(n)}: hold to roll it` : "") }, dot(t, !srd()), el("small", {}, ab), el("span", { cls: n.length > 20 ? "n lg" : "n" }, n, F.skAv?.[n] ? el("i", { cls: "avm", "aria-hidden": "true", title: `Advantage with ${avSur(n)}` }, "A") : null), el("span", { cls: "r" }, num(m))), () => optTest(n, m, F.skAv?.[n] ? [{ mot: `${F.skAv[n][0]}, Advantage`, pente: 1, actif: !F.skAv[n][1] }] : []));
/* l'Avantage qu'un objet porté donne sur une compétence (calcul.js, `skAv`) : son nom, et quand il vaut */
const avSur = (n) => (F.skAv?.[n] ? F.skAv[n][0] + (F.skAv[n][1] ? " " + F.skAv[n][1] : "") : "");
const skh = () => el("div", { cls: "skh", "aria-hidden": "true" }, el("span"), el("span", {}, "Mod"), el("span", {}, "Skill"), el("span", {}, "Bonus"));
const passives = () => el("div", { cls: "pas" }, el("span", { cls: "lb" }, "Passive"), PASSIFS().map((n) => { const [, , m] = skill(GROUPES().flatMap((g) => g[1] || []).find((x) => x[0] === n)); return el("span", F.skAv?.[n] && !F.skAv[n][1] ? { title: `+5, Advantage with ${F.skAv[n][0]}` } : {}, n, el("b", {}, String(10 + m + (F.skAv?.[n] && !F.skAv[n][1] ? 5 : 0)))); }));
function skills() {
  const l = groupe(S.grp), n = Math.max(4, Math.ceil(l.length / 2)), rangs = [...Array(n).keys()], a = l.slice(0, n), b = l.slice(n), cell = (x) => (x ? skillRow(x) : el("span")); // quatre lignes au moins, plus quand les outils débordent
  $("skills").replaceChildren(passives(),
    el("div", { cls: "grp", role: "tablist", "aria-label": "Skill groups" }, GROUPES().map(([g], i) => el("button", { role: "tab", "aria-selected": String(i === S.grp), on: () => { S.grp = i; skills(); } }, g))),
    el("div", { cls: "sks", style: `--n:${n}` }, l.length ? skh() : el("p", { cls: "note" }, "No tool or training yet."), rangs.map((i) => cell(a[i])), b.length ? skh() : el("span"), rangs.map((i) => cell(b[i]))));
}

const beads = (n, spent) => Array.from({ length: n }, (_, i) => el("i", { cls: i >= n - spent ? "no" : null }));
function reserves() {
  const m = F.mag, bloc = (t, ...k) => el("span", {}, el("span", { cls: "lb" }, t), ...k);
  $("res").replaceChildren(...[m && bloc("Spell DC", el("b", {}, String(m.dc))), m && bloc("Attack", el("b", {}, sg(m.hit))),
    m && bloc("Slots", m.slots.map((n, i) => el("span", { cls: "sl" }, el("b", {}, String(i + 1)), beads(n, S.slots[i]))), m.pact && el("span", { cls: "sl" }, el("b", {}, "P"), beads(m.pact, S.pact))),
    ...F.res.filter((r) => r.strip).map((r) => bloc(r.strip, r.max < 7 ? el("span", { cls: "sl" }, beads(r.max, spent(r.k))) : el("b", {}, `${r.max - spent(r.k)}/${r.max}`)))].filter(Boolean));
  /* ce que la bande ne tient pas se lit en la touchant : tout y est */
  const b = $("res"), large = () => [...b.children].reduce((t, x) => t + x.offsetWidth + 14, 0); while (b.offsetWidth && large() > b.clientWidth && b.children.length > (m ? 3 : 1)) b.lastChild.remove();
}
function reservesCard() {
  const m = F.mag, l = (nom, ...k) => el("div", {}, el("span", {}, nom), ...k), de = (r) => (r.max < 5 ? pips(r.max, spent(r.k), (v) => { S.used[r.k] = v; reservesCard(); }, r.n) : [el("b", {}, `${r.max - spent(r.k)}/${r.max}`), el("button", { cls: "tch", "aria-label": `Spend one of ${r.n}`, on: () => { S.used[r.k] = Math.min(r.max, spent(r.k) + 1); page(); reservesCard(); } }, "−"), el("button", { cls: "tch", "aria-label": `Give back one of ${r.n}`, on: () => { S.used[r.k] = Math.max(0, spent(r.k) - 1); page(); reservesCard(); } }, "+")]);
  open(el("h3", {}, m ? "Spells and uses" : "Limited uses"), el("div", { cls: "st" }, "Tap a diamond to spend it or give it back"), el("hr"),
    el("div", { cls: "slots long" }, m && m.slots.map((n, i) => l(`Level ${i + 1} slots`, pips(n, S.slots[i], (v) => { S.slots[i] = v; reservesCard(); }, `Level ${i + 1} slot`))), m?.pact && l(m.pactLong ? "Rigged slots" : "Pact slots", pips(m.pact, S.pact, (v) => { S.pact = v; reservesCard(); }, m.pactLong ? "Rigged slot" : "Pact slot")), F.res.map((r) => l(r.dawn ? `${r.n}, ${r.dawn}` : r.n, de(r)))),
    el("div", { cls: "row" }, m && btn(`Spell attack ${sg(m.hit)}`, "info", () => { close(); d20("Spell attack", m.hit); })));
}
$("res").onclick = reservesCard;

/* ══ LES AUTRES PAGES ══════════════════════════════════════════════════════ */
const attack = (a) => { const dm = a.dmg?.map((d) => rage(a, d)); return avec(el("div", { cls: "at" },
  el("button", { cls: "ic", "aria-label": a.name + " details", on: () => carteAttaque(a) }, encre("ico-" + a.ico)),
  el("button", { cls: "nm", on: () => carteAttaque(a) }, a.magic || a.spell ? el(a.magic ? "em" : "i", {}, a.name + (a.magic ? "*" : "")) : a.name, el("small", {}, a.notes)),
  el("div", { cls: "rg" }, a.rg, el("small", {}, a.rs)), token(a.name, a.hit, { note: () => (a.spell && S.etats.includes("Innate Sorcery") ? ", Advantage with Innate Sorcery: hold to roll it" : ""), options: () => optAttaque(a) }),
  el("div", { cls: "dm" }, dm ? dm.map((d, i) => avec(el("button", { cls: "r" + (i ? " alt" : ""), "aria-label": `Roll ${fmt(d)} ${a.type} damage${office(a).map((e) => ` ${enMots(e)}`).join("")}`, title: (i ? "Two hands" : a.type) + office(a).map((e) => ` ${enMots(e)}`).join(""), on: () => damage(a.name, d, "damage", a.gwf ? 3 : 0, office(a)) }, el("span", {}, fmt(d) + (office(a).length ? "+" : "")), !i && glyph(a.type)), () => optDegats(a.name, d, a)))
    : el("button", { cls: "r", "aria-label": `${plat(a)} ${a.type} damage`, title: a.type, on: () => show(a.name, a.type + " damage", plat(a), []) }, String(plat(a)), glyph(a.type)))), () => carteAttaque(a)); };
const pips = (n, spent, set, what) => Array.from({ length: n }, (_, i) => el("button", { cls: "pip", "aria-pressed": String(i >= n - spent), "aria-label": `${what} ${i + 1}, ${i >= n - spent ? "spent" : "ready"}`, on: () => { set(i >= n - spent ? spent - 1 : spent + 1); page(); } }));
const PAGES = {
  Spells: () => pageSorts({ glyph, pips, redessiner, gerer: gererLesSorts }),
  Skills: () => { const col = (...g) => el("div", {}, g.map((i) => [el("h2", {}, GROUPES()[i][0]), groupe(i).map(skillRow)])); return [passives(), el("div", { cls: "tout" }, col(0, 1), col(2, 3, 4))]; },
  Traits: pageTraits,
  Notes: pageNotes,
  Actions: () => {
    const f = FILTERS[S.fil], at = el("div", { cls: "ats" }, F.att.map(attack)), ac = parAction("Action"), co = [el("h2", {}, "Actions in combat"), el("div", { cls: "ch" }, COMBAT.map((n) => avec(el("button", { cls: "ln-b", on: () => action(n) }, n), () => action(n)))), ac.length ? liste(ac) : null];
    const bo = parAction("Bonus Action"), ba = bo.length ? [el("h2", {}, "Bonus actions"), liste(bo)] : [f === "Bonus Action" ? el("p", { cls: "note" }, "No trait gives a bonus action yet.") : null], re = [el("h2", {}, "Reactions"), opportunite(), liste(parAction("Reaction"))];
    return [el("div", { cls: "fil" }, FILTERS.map((x, i) => el("button", { "aria-pressed": String(i === S.fil), on: () => { S.fil = i; page(); } }, x))),
      ...(f === "All" ? [at, ...co, ...ba, ...re] : f === "Attack" ? [at] : f === "Action" ? co : f === "Bonus Action" ? ba : f === "Limited Use" ? [liste(tous().filter(([, , o]) => o?.res))] : re)].filter(Boolean);
  }
};
const cur = () => (dbl ? S.side : S.tab);
/* Le Gear d'un sidekick (Eric, 31/12) : celui de la fiche, qu'on lui prête. Ce qu'il possède se garde dans ses notes. */
const gearDe = (id) => chez(id ? sidekicks().find((s) => s.id === id) || null : null);
const notesAJour = () => { const p = porteur(), c = p && N.side.find((x) => x.id === p.id); if (c) c.G = duPorteur(); return N; };
/* Ce que la campagne garde s'ouvre aussi avec la fiche d'avant, si on y revenait : elle ne connaît que cinq onglets. L'onglet Notes
   se garde donc à part, dans les notes (`ici` : à gauche, à droite), et S garde le dernier onglet qu'elle connaît. */
const NOTES = TABS.indexOf("Notes"), connu = (i) => Math.min(i, NOTES - 1);
const etatGarde = () => { const n = notesAJour(), ici = [S.tab === NOTES, S.side === NOTES]; return { S: ici[0] || ici[1] ? { ...S, tab: connu(S.tab), side: connu(S.side) } : S, D, G: duPersonnage(), N: { ...n, ici } }; };
function page() {
  reserves(); bandeau();
  const p = $("page"), t = TABS[cur()], keep = p.dataset.t === t ? p.querySelector(".rouleau")?.scrollTop : 0;
  if (t !== "Gear" && porteur()) { gearDe(null); rail(); } // on quitte Gear : il redevient celui du personnage
  p.dataset.t = t; if (!dbl && t === "Skills") return p.replaceChildren();
  if (t === "Gear") {
    const { droite, gauche } = gearScreen({ attaque: (n) => F.att.find((x) => x.name === n), carte: weaponCard, redessiner, chiffres, grand, surVoisine: (v) => { S.sat = v; arrange(); }, sidekicks, chezQui: (id) => { gearDe(id); arrange(); } });
    p.replaceChildren(droite); $("sat").replaceChildren(gauche); return paintGear();
  }
  /* ce qu'une page marque `data-tete` reste au-dessus de ce qui défile (les raccourcis des niveaux de sorts) */
  const tout = PAGES[t]().flat(9).filter((x) => x != null && x !== false), tete = tout.filter((x) => x.dataset?.tete);
  p.replaceChildren(el("section", { cls: "p pan" }, tete, el("div", { cls: "rouleau" }, tout.filter((x) => !tete.includes(x)))));
  if (keep) p.querySelector(".rouleau").scrollTop = keep;
}

/* ══ UN OU DEUX ÉCRANS ═════════════════════════════════════════════════════ */
/* grand : la fenêtre a la place de deux écrans. prete : le second n'est là que pour la page ouverte à côté de Gear (S.sat) ;
   en quittant Gear, la fiche redevient comme avant. */
let dbl = null, grand = false, prete = false;
const root = document.documentElement;
function rail() {
  $("tabs").replaceChildren(...TABS.map((t, i) => el("button", { role: "tab", "aria-selected": String(i === cur()), "aria-controls": "page", on: () => { S[dbl ? "side" : "tab"] = i; if (D.open && !dbl) { D.open = false; paintDestiny(); } arrange(); } }, t, t === "Gear" && porteur() ? el("small", {}, porteur().nom) : null)));
}
const arrange = () => layout(true);
function pose() {
  fermer(); fermerDes();
  const t = TABS[S.tab], m = $("main"), cote = dbl && aCote(), seul = cote || (!dbl && t !== "Skills"), gear = !dbl && t === "Gear";
  root.classList.toggle("dbl", dbl); root.classList.toggle("dopen", D.open && !srd() && !cote); root.classList.toggle("gear1", gear);
  if (dbl) $("side").append($("rail"), $("page")); else { m.prepend($("rail")); m.append($("page")); }
  m.querySelector(".head").hidden = gear; $("abil").hidden = seul; m.querySelector(".vital").hidden = gear || cote; m.querySelector(".duo").hidden = seul; $("dest").hidden = gear || cote || srd(); $("dpan").hidden = gear || cote || srd() || !D.open; $("skills").hidden = seul; $("page").hidden = !dbl && !seul; $("sat").hidden = !cote;
  m.classList.toggle("seul", seul); $("res").hidden = cote || (seul && t !== "Actions"); $("ciel").hidden = !veilleur() || gear || cote || (seul && t === "Traits");
  $("lune").firstChild.textContent = dbl ? "Single screen" : "Double screen";
  rail(); page();
}
/* Au toucher (Eric, 27/12) : la fiche suit la taille de la fenêtre, pas les doigts. Elle ne défile pas et ne se pince pas ;
   seuls ses défilements internes bougent (sheet.css). Safari pince par ses propres événements, que `touch-action` ne couvre pas partout. */
const TACTILE = matchMedia("(pointer: coarse)").matches;
for (const geste of ["gesturestart", "gesturechange"]) addEventListener(geste, (e) => e.preventDefault(), { passive: false });
/* `volet` : la fenêtre de l'app est dépliée ; `fige` : la largeur où la fiche tient sa forme pendant que la fenêtre glisse */
let volet = Boolean(APP?.deplie), fige = 0, bouge = false;
const aCote = () => grand && Boolean(S.sat) && TABS[cur()] === "Gear";
function layout(refaire) {
  /* dans l'app, la fenêtre se déplie avec le volet : c'est elle qui fait la place, pas l'inverse */
  const w = fige || root.clientWidth, h = innerHeight, etait = grand, ouvert = volet && w >= 700; grand = ouvert || w >= 820;
  const voulu = ouvert || (grand && (S.mode ? S.mode === "double" : w > h * 1.05)), d = voulu || aCote(), W = d ? 1132 : 560;
  let H = 836 + (veilleur() ? (d ? 6 : 38) : 0), k = Math.min((w - 16) / W, (h - 16) / H);
  if (w < 700) { k = (w - 8) / W; H = Math.max(H, Math.min(940, (h - 16) / k)); }
  else k = Math.min(1.9, Math.max(k, Math.min(d ? 0.8 : 0.9, (w - 16) / W)));
  /* au toucher la fiche ne défile pas : elle tient toujours entière dans la fenêtre, quitte à rapetisser */
  if (TACTILE) k = Math.min(k, (h - 16) / H);
  root.style.setProperty("--k", k.toFixed(4)); root.style.setProperty("--H", H.toFixed(1) + "px"); root.style.setProperty("--kv", Math.max(1, Math.min(1.4, 0.95 / k)).toFixed(3)); root.style.setProperty("--kp", Math.max(0.9, Math.min(k, 1.4)).toFixed(3));
  $("lune").hidden = !grand && !APP?.peut;
  /* une fenêtre qui bouge avant qu'une fiche soit ouverte (un clavier, un écran qu'on tourne) ne dessine rien */
  if (!F.nom || (d === dbl && grand === etait && !refaire)) return;
  if (d !== dbl && d && !voulu) S.side = S.tab; else if (d !== dbl && prete) S.tab = S.side; // l'onglet ouvert suit d'un écran à l'autre
  prete = d && !voulu; dbl = d; pose();
}
/* la lune : le second écran se déplie, ou se replie (volet.js) */
$("lune").onclick = async () => {
  if (bouge) return; bouge = true;
  const ouvre = !dbl, large = APP?.cible(ouvre); fermer(); fermerDes();
  if (!ouvre && S.sat) { S.sat = null; arrange(); } // la page à côté de Gear se referme d'abord : la moitié qui reste est la fiche
  if (large) {
    /* la fiche prend d'abord sa forme à deux écrans, calée à gauche ; la fenêtre l'emporte en glissant, et le bord droit la découvre */
    volet = true; fige = ouvre ? large : root.clientWidth; root.classList.add("glisse"); layout();
    const suit = await APP.volet(ouvre); volet = suit === ouvre; fige = 0; root.classList.remove("glisse"); if (!suit && !ouvre) S.mode = "single";
  } else if (ouvre) { const de = place(); volet = Boolean(APP); S.mode = "double"; layout(); await glisse(de); }
  else { if (dbl) await glisse(repliee(), true); volet = false; S.mode = "single"; layout(); arrete(); }
  layout(); bouge = false;
};
addEventListener("resize", () => fige || layout());

/* ══ L'ÉTAT ════════════════════════════════════════════════════════════════ */
/* autant de noms entiers que le cadre en tient, puis le reste en nombre : mesuré, et mesuré de nouveau quand le cadre change de taille */
let etats = [];
function pastilles() {
  const b = $("defs").querySelector(".cds"); if (!b) return;
  const met = (n) => b.replaceChildren(...etats.slice(0, n).map((x) => el("span", { cls: `pill ${x[1]}` }, x[0])), n < etats.length ? el("span", { cls: "pill on" }, `+${etats.length - n}`) : "", el("span", { cls: "pill" }, etats.length ? "+" : "+ Condition"));
  let n = etats.length; met(n); while (b.clientHeight && n && b.scrollHeight > b.clientHeight + 1) met(--n);
}
new ResizeObserver(pastilles).observe($("defs"));
const IMMOBILE = ["Grappled", "Restrained", "Paralyzed", "Petrified", "Unconscious"], WEAPONS = ["Bludgeoning", "Piercing", "Slashing"];
function paint() {
  $("hp").textContent = S.hp; $("bar").style.width = $("grip").style.left = (S.hp / F.max) * 100 + "%"; for (const n of ["bar", "hp"]) $(n).classList.toggle("low", S.hp <= F.max / 4);
  $("hd").textContent = `${S.hd.reduce((a, b) => a + b, 0)}/${F.lvl}`; $("temp").textContent = S.temp || "0"; $("temp").classList.toggle("on", !!S.temp);
  $("insp").hidden = !srd(); $("insp").setAttribute("aria-pressed", String(S.insp));
  $("speed").textContent = S.cond.some((c) => IMMOBILE.includes(c)) ? 0 : Math.max(0, F.speed - (srd() ? 5 * S.exh : 0));
  const marche = $("speed").closest(".stat"), plus = Boolean(F.aussi?.length); marche.classList.toggle("plus", plus); marche.querySelector(".cap").textContent = plus ? "Speed +" : "Speed";
  if (plus) { marche.setAttribute("role", "button"); marche.tabIndex = 0; marche.setAttribute("aria-label", `Speed ${$("speed").textContent} feet, and ${F.aussi.map(([m]) => m).join(", ")}: see`); marche.onclick = carteVitesses; marche.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); carteVitesses(); } }; }
  else { marche.removeAttribute("role"); marche.removeAttribute("tabindex"); marche.removeAttribute("aria-label"); marche.onclick = marche.onkeydown = null; }
  const all = [...(S.exh ? [`Exhaustion ${S.exh}`] : []), ...(S.rage ? ["Rage"] : []), ...S.etats, ...(S.conc ? [S.conc] : []), ...S.cond];
  /* « on ne marque que ce qui est » (Eric, 01/01) : « Resist Fire », et rien pour ce qui manque ; la place va aux conditions */
  const def = [["Resist", "Resistances", [...new Set([...(F.def?.r || []), ...(S.rage ? WEAPONS : [])])]], ["Immune", "Immunities", F.def?.i || []], ["Vulnerable", "Vulnerabilities", F.def?.v || []]].filter(([, , l]) => l.length);
  const court = (l) => (WEAPONS.every((w) => l.includes(w)) ? [...l.filter((w) => !WEAPONS.includes(w)), "B, P, S"] : l).join(", ");
  /* « états positifs en vert, négatifs en rouge » (Eric, 01/01) : ses capacités, le sort qu'il tient et Invisible aident ; l'épuisement et les autres conditions gênent */
  const bons = [...(S.rage ? ["Rage"] : []), ...S.etats, S.conc, "Invisible"]; etats = all.map((n) => [n, bons.includes(n) ? "bon" : "on"]);
  $("defs").replaceChildren(...(def.length ? [el("button", { cls: "dfs", "aria-label": def.map(([, n, l]) => `${n}: ${l.join(", ")}`).join(". "), on: () => card({ title: "Defenses", log: true, body: lignes(def.map(([, n, l]) => [n, l.join(", ")])) }) }, def.map(([mot, , l]) => el("span", {}, el("b", { cls: mot === "Vulnerable" ? "ko" : "ok" }, mot), " ", court(l))))] : []),
    el("button", { cls: "cds", "aria-label": all.length ? `Conditions: ${all.join(", ")}` : "Add a condition", on: () => { shown = S.cond[0] || (S.exh ? "Exhaustion" : null); conditions(); } }));
  pastilles();
}
const redessiner = () => { paint(); page(); };
/* un objet mis ou retiré : tout ce qui porte un nombre se relit, l'écran Gear se redessine lui-même */
const chiffres = () => { identite(); caracs(); skills(); reserves(); paint(); };
/** D'où vient la classe d'armure, terme par terme. */
/* Ce que les objets portés ajoutent à la marche : vol, nage, escalade, et ce qu'ils font voir (calcul.js, `aussi`). */
function carteVitesses() {
  card({ title: `Speed ${$("speed").textContent} ft.`, sub: "And what your items add", log: true, body: [el("div", { cls: "ln" }, el("span", {}, "Walking"), el("b", {}, `${$("speed").textContent} ft.`)), ...(F.aussi || []).map(([mot, v, de]) => el("div", { cls: "ln" }, el("span", {}, `${mot}, ${de}`), el("b", {}, v)))] });
}
function carteArmure() {
  card({ title: `Armor Class ${F.ac}`, sub: "What you wear, counted now", log: true, body: [...F.detail.map(([n, v], i) => el("div", { cls: "ln" }, el("span", {}, n), el("b", {}, i ? sg(v) : String(v)))), ...F.alertes.map((a) => el("p", {}, a))],
    acts: [btn("Open Gear", "ok", () => { close(); S[dbl ? "side" : "tab"] = TABS.indexOf("Gear"); arrange(); })] });
}
/* Avec l'Avantage (War Caster, Eldritch Mind) : deux d20, le plus haut compte. */
function concentration(dc) {
  const pen = malus(), sv = F.save[2], tenue = S.conc, quoi = tenue || "Concentration", dit = (t) => { $("rl").textContent = `${quoi} ${t >= dc ? "holds" : "is lost"}`; redessiner(); };
  jet(`Concentration, DC ${dc}`, F.conc ? [20, 20] : [20], (r) => { const k = Math.max(...r), t = k + sv - pen; S.conc = t >= dc ? tenue : null; return [`${F.conc ? "2d20 with Advantage, the higher" : "d20"} + ${sv}${pen ? ` − ${pen} exhaustion` : ""}`, t, r.map((x, i) => ({ sides: 20, result: x, material: "ivory", perdu: x !== k || (i && r[0] === r[1]) })), t >= dc ? "crit" : "fumble", () => dit(t)]; });
}
$("insp").onclick = () => { S.insp = !S.insp; paint(); };
$("astre").onclick = () => { fhLum.flip(); S.lum = fhLum.get(); };
$("short").onclick = shortRest; $("long").onclick = longRest;
$("ecu").onclick = carteArmure;
$("init").onclick = () => d20("Initiative", F.init, F.initAv ? `, Advantage with ${F.initAv}: hold to roll it` : ""); avec($("init"), () => optTest("Initiative", F.init, F.initAv ? [{ mot: `${F.initAv}, Advantage`, pente: 1, actif: true }] : []));
/* le portrait en grand, avec ce qu'on peut en faire ; la teinte du cadre se choisit au même endroit */
const facePetit = () => sure(F.portrait?.face), faceGrand = () => sure(F.portrait?.grand) || facePetit(), initiale = () => el("b", { cls: "mono" }, F.nom[0]);
const metier = () => `${F.cls}${F.sub ? `, ${F.sub}` : ""}`;
function portrait() {
  const g = faceGrand();
  open(el("div", { cls: "tableau" }, g ? el("img", { src: g, alt: `Portrait of ${F.nom}` }) : initiale()), el("h3", {}, F.nom), el("div", { cls: "st" }, `${F.esp}, ${metier()}`),
    el("div", { cls: "tons", role: "group", "aria-label": "Frame colour" }, el("span", {}, "Frame colour"), fhTon.liste.map((t) => el("button", { style: "--t:" + fhTon.couleur(t), title: t, "aria-label": t, "aria-pressed": String(t === fhTon.get()), on: () => { fhTon.set(t); S.ton = t; portrait(); } }))),
    el("div", { cls: "row" }, btn(g ? "Change the portrait" : "Add a portrait", "ok", () => choisir(async (p, leger) => { const pris = await gardePortrait(p, leger); if (!pris) return false; F.portrait = pris; identite(); return true; }, portrait)),
      journal.bouton({ kind: "power", title: F.nom, sub: `${F.esp}, ${metier()}, level ${F.lvl}`, facts: [["Armor Class", F.ac], ["Hit Points", `${S.hp}/${F.max}`]], text: "", img: g })));
}
function identite() {
  const f = facePetit(); $("face").setAttribute("aria-label", `${F.nom}, open the portrait`); $("face").replaceChildren(f ? el("img", { src: f, alt: "" }) : initiale());
  $("nom").textContent = F.nom; $("nom").style.fontSize = ""; for (let t = 26; $("nom").scrollWidth > $("nom").clientWidth && t > 16; t--) $("nom").style.fontSize = `${t}px`; // un long nom rapetisse : cinq tuiles à sa droite
  $("esp").replaceChildren(...(F.cls.includes(",") ? [] : [F.esp, el("i")])); $("cls").replaceChildren(...F.cls.split(", ").flatMap((x, i) => [i ? ", " : "", el("span", {}, x)]));
  document.title = `${F.nom}, Sowlreach`;
  $("pb").textContent = F.pb; $("ac").textContent = F.ac; $("ecu").setAttribute("aria-label", `Armor Class ${F.ac}, see what makes it`); $("max").textContent = F.max; $("vinit").replaceChildren(num(F.init)); $("init").setAttribute("aria-label", `Roll initiative, ${dit(F.init)}`);
}
$("face").onclick = portrait;
$("camp").onclick = carteCampagne; $("manage").onclick = enclume; $("persos").onclick = mesPersos;
let ico = null; try { ico = pickerImage(20, "ivory", 42); } catch { /* repli : le mot */ }
$("d20").append(ico ? el("img", { src: ico, alt: "" }) : el("b", {}, "d20"));

/** Le document de la campagne, puis l'état de jeu que le serveur garde. */
const start = (doc, garde) => {
  ouvre(doc, garde?.S); initGear(garde?.G);
  initNotes(garde?.N, { page, porteur, formes: { page: pageFormes, ferme: fermeLaForme }, gear: (id) => { gearDe(id); if (id) S[dbl ? "side" : "tab"] = TABS.indexOf("Gear"); arrange(); } });
  if (garde?.N?.ici?.[0] === true) S.tab = NOTES; if (garde?.N?.ici?.[1] === true) S.side = NOTES;
  if (S.lum) fhLum.set(S.lum); fhTon.set(S.ton || F.ton || "Bronze");
  brancher({ pips, redessiner }); brancherCiel(redessiner);
  initDestiny({ garde: garde?.D, saves: () => AB.map((n, i) => [n, F.save[i]]), exhaust: (n) => { S.exh = Math.max(0, Math.min(6, S.exh + n)); paint(); }, onToggle: arrange });
  initHP({ S, get MAX() { return F.max; }, paint, concentration: F.mag ? concentration : null }); initDice({ S, paint: redessiner }); initInspiration(redessiner);
  identite(); caracs(); skills(); paint(); layout();
};
/* les pièces qu'un autre joueur lui envoie arrivent d'elles-mêmes, à l'ouverture, au retour sur la page, puis chaque minute ; le MJ qui regarde une fiche ne les prend qu'en ouvrant sa bourse */
const pieces = () => { if (!document.hidden && !table.mj && !document.documentElement.classList.contains("seuil")) releverLaBourse(); };
addEventListener("fh-ouverte", pieces); addEventListener("visibilitychange", pieces); setInterval(pieces, 60000);
/* La porte de la campagne tend l'état gardé par le serveur, puis relit celui-ci pour l'enregistrer. */
porte({ start, etat: etatGarde });
