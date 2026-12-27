/* ══ CHEAT : CHANGER LA FICHE À LA MAIN ═════════════════════════════════════════
   Eric, 27/12, 14:30 : « Level up ou modify », « Expert ou modify idem non ? » : un seul écran, où tout nombre se reprend.
   15:28 : « Alors le modify, c'est un cheat (faut l'appeler comme ça), mets-le côté DM uniquement, dégage-le de chez les
   joueurs. » Le bouton n'est qu'au DM (campagne.js), et le serveur garde S.main pour lui (campaign.js, savePlay).
   Ce qu'on change ici est un ÉCART avec le document, rangé à part (S.main) : le document reste entier, celui du builder se
   rouvre au builder, et Reset rend la fiche d'origine. Le calcul (attaques, sauvegardes, points de vie) suit les écarts. */
import { el, open, close, btn, sg } from "./ui.js";
import { AB, NOMS, RANGS, evolue, groupesDe, mod } from "./calcul.js";
import { N } from "./regles-jeu.js";
import ARCANES from "./arcanes.js";

const RANG = ["", "½", "1", "2"], idx = (r) => RANG.indexOf(r || "");
const LIBRES = [["max", "Hit Points", "The maximum"], ["ac", "Armor Class", "On top of what you wear"], ["init", "Initiative", ""], ["speed", "Speed", "In feet"], ["dc", "Spell save DC", ""], ["hit", "Spell attack", ""]];
const vide = (d) => !d || !Object.values(d).some((v) => (typeof v === "object" ? Object.values(v).some(Boolean) : v));

/** La fiche avec ses écarts : { abil: {STR: 2}, max, ac, init, speed, score, arc: "XVIII" ou "none", dc, hit, save: {STR: ±1}, sk: {nom: rangs}, tools, langues: {nom: ±1} }
    @returns {object} un bloc `fiche` neuf ; sans écart, celui qu'on donne */
export function applique(f0, d) {
  if (vide(d)) return f0;
  const f = structuredClone(evolue(f0, { abil: f0.abil.map((s, i) => Math.max(1, Math.min(30, s + (d.abil?.[AB[i]] || 0)))) })), m = f.abil.map(mod);
  if (d.arc) { const pese = () => ARCANES[f.arc]?.impact || 0, avant = pese(); f.arc = d.arc === "none" ? null : d.arc; f.score += pese() - avant; } // le Score suit l'Impact de la carte
  for (const k of ["max", "ac", "init", "speed", "score"]) f[k] = Math.max(k === "init" ? -20 : k === "speed" ? 0 : 1, f[k] + (d[k] || 0));
  if (f.mag) { f.mag.dc += d.dc || 0; f.mag.hit += d.hit || 0; f.att = f.att.map((a) => (a.spell ? { ...a, hit: a.hit + (d.hit || 0) } : a)); }
  for (const [n, v] of Object.entries(d.save || {})) { const i = AB.indexOf(n), a = f.prof.includes(i); if (v > 0 && !a) { f.prof.push(i); f.save[i] += f.pb; } if (v < 0 && a) { f.prof = f.prof.filter((x) => x !== i); f.save[i] -= f.pb; } }
  const vaut = (r) => RANGS[r]?.(f.pb) || 0, neuf = (r, plus) => RANG[Math.max(0, Math.min(3, idx(r) + plus))];
  for (const [n, plus] of Object.entries(d.sk || {})) if (plus) { const ab = f.sk[n]?.[2] || groupesDe(f.rules).flatMap(([, l]) => l || []).find(([x]) => x === n)?.[1]; if (!ab) continue; const [b = m[AB.indexOf(ab)], r] = f.sk[n] || [], x = neuf(r, plus); f.sk[n] = [b + vaut(x) - vaut(r), x || undefined, ab]; }
  for (const [n, plus] of Object.entries(d.tools || {})) if (plus) {
    const t = f.tools.find((t) => t[0] === n && t.length > 2), ab = t?.[1] || N.outils[n], x = neuf(t?.[3], plus), l = [n, ab, (t?.[2] ?? m[AB.indexOf(ab)]) + vaut(x) - vaut(t?.[3]), x]; if (!ab) continue;
    f.tools = x ? (t ? f.tools.map((y) => (y === t ? l : y)) : [l, ...f.tools]) : f.tools.filter((y) => y !== t); if (Boolean(t) !== Boolean(x)) f.train[2] = mots(f.train[2], n, x);
  }
  for (const [n, v] of Object.entries(d.langues || {})) if (v) f.train[3] = mots(f.train[3], n, v > 0);
  return f;
}
const mots = (t, n, avec) => { const l = (t === "None" ? [] : t.split(", ")).filter((x) => x !== n); return (avec ? [...l, n] : l).join(", ") || "None"; };

/* ── l'écran ── */
let p = null, d = null, nom = "", onglet = 0;
/** @param {{fiche:object, main:object|null, nom:string, builder:Function|null, ecrire:(d:object|null, nom:string)=>Promise<string|null>, retour:Function}} porte */
export function ecranModifie(porte) { p = porte; d = structuredClone(p.main || {}); nom = p.nom; onglet = 0; peins(); }
const sous = (k) => (d[k] ||= {});
/** une ligne : ce que ça vaut, d'où ça part, et deux boutons */
function ligne(titre, note, avant, valeur, moins, plus) {
  const b = (mot, dit, f) => el("button", { type: "button", cls: "tch", "aria-label": `${dit} in ${titre}`, disabled: !f, on: () => { f(); peins(); } }, mot);
  return el("div", { cls: "ln" }, el("span", {}, el("b", {}, titre), el("small", {}, avant === null ? note : `was ${avant}`)), el("span", { cls: "pas-a-pas" }, b("−", "One less", moins), el("b", { cls: avant === null ? null : "mg-on" }, valeur), b("+", "One more", plus)));
}
const PAGES = {
  Scores: (f, f0) => NOMS.map((n, i) => { const a = AB[i], s = f.abil[i], prof = f.prof.includes(i), dit = f0.prof.includes(i);
    return [ligne(n, `Modifier ${sg(mod(s))}`, s === f0.abil[i] ? null : f0.abil[i], String(s), s > 1 && (() => { sous("abil")[a] = (d.abil[a] || 0) - 1; }), s < 30 && (() => { sous("abil")[a] = (d.abil[a] || 0) + 1; })),
      el("button", { type: "button", cls: "ln pk mg-sv", role: "switch", "aria-checked": String(prof), on: () => { sous("save")[a] = prof === dit ? (dit ? -1 : 1) : 0; peins(); } }, el("span", {}, `${n} save ${sg(f.save[i])}`), el("b", { cls: prof === dit ? null : "mg-on" }, prof ? "Proficient" : "Not proficient"))]; }),
  Combat: (f, f0) => LIBRES.filter(([k]) => (k === "dc" || k === "hit" ? f0.mag : true)).map(([k, titre, note]) => { const vu = (x) => (k === "dc" || k === "hit" ? x.mag[k] : x[k]), pas = k === "speed" ? 5 : 1, signe = k === "init" || k === "hit" ? sg : String, sans = vu(applique(p.fiche, { ...d, [k]: 0 }));
    return ligne(titre, note, d[k] ? signe(sans) : null, signe(vu(f)), (k === "init" || vu(f) > pas) && (() => { d[k] = (d[k] || 0) - pas; }), () => { d[k] = (d[k] || 0) + pas; }); }),
  /* « un mauvais tirage de carte » (Eric, 27/12) : la carte se change ici ; les compteurs du jeu, dans Correct (corrige.js) */
  Destiny: (f, f0) => { const carte = (n, nom, sous) => { const on = (f.arc || "none") === n; return el("button", { type: "button", cls: "opt" + (on ? " pris" : ""), "aria-pressed": String(on), on: () => { d.arc = n === (f0.arc || "none") ? "" : n; peins(); } }, el("b", {}, nom), el("span", {}, sous), el("i", {}, n === (f0.arc || "none") ? "On the sheet" : "")); };
    return [ligne("Destiny Score", "A Major Arcana drawn on an Awakening adds 1", f.score === f0.score ? null : String(f0.score), String(f.score), f.score > 1 && (() => { d.score = (d.score || 0) - 1; }), () => { d.score = (d.score || 0) + 1; }),
      el("p", { cls: "note" }, "Points, dice and Vibrations are on the sheet: Destiny, then Correct."), el("h4", {}, `Major Arcana: ${ARCANES[f.arc]?.name || "none"}`), carte("none", "No Major Arcana", "Points and dice only"), Object.values(ARCANES).map((a) => carte(a.n, a.name, `${a.n}, ${a.ability}, Destiny Impact ${sg(a.impact)}`))]; },
  Skills: (f, f0) => groupesDe(f0.rules).filter(([, l]) => l).map(([t, l]) => [el("h4", {}, t), l.map(([n, ab]) => rangs("sk", n, f.sk[n]?.[2] || ab, f.sk[n]?.[1], f0.sk[n]?.[1], f0.rules))]),
  Tools: (f, f0) => [...new Set([...f.tools.filter((t) => t.length > 2).map((t) => t[0]), ...Object.keys(N.outils)])].map((n) => { const de = (x) => x.tools.find((t) => t[0] === n && t.length > 2); return rangs("tools", n, de(f)?.[1] || N.outils[n], de(f)?.[3], de(f0)?.[3], f0.rules); }),
  Languages: (f, f0) => [...new Set([...f0.train[3].split(", ").filter((x) => x !== "None"), ...N.langues])].map((n) => { const de = (x) => x.train[3].split(", ").includes(n), a = de(f), b = de(f0); return el("button", { type: "button", cls: "ln pk", role: "switch", "aria-checked": String(a), on: () => { sous("langues")[n] = a === b ? (b ? -1 : 1) : 0; peins(); } }, el("b", {}, n), el("b", { cls: a === b ? null : "mg-on" }, a ? "Known" : "Not known")); }),
};
function rangs(k, n, ab, r, r0, rules) {
  const DIT = rules === "srd" ? { "": "Untrained", "½": "Half", "1": "Proficient", "2": "Expertise" } : { "": "Untrained", "½": "Novice", "1": "Adept", "2": "Expert" }, i = idx(r), saut = rules === "srd" ? 2 : 1, va = (v) => () => { sous(k)[n] = v - idx(r0); };
  return ligne(n, ab, i === idx(r0) ? null : DIT[r0 || ""], DIT[r || ""], i > 0 && va(i === 3 ? 2 : i - Math.min(i, saut)), i < 3 && va(i === 0 ? saut : i + 1));
}
function peins(faute = "") {
  const f0 = p.fiche, f = applique(f0, d), noms = Object.keys(PAGES).filter((n) => n !== "Destiny" || f0.rules !== "srd"), haut = document.querySelector("#pop .long")?.scrollTop || 0, titre = el("input", { maxlength: 60, value: nom, autocomplete: "off", spellcheck: "false" }); titre.addEventListener("input", () => { nom = titre.value; });
  const garde = btn("Save", "ok", async () => { if (!nom.trim()) return peins("Give this character a name first."); garde.disabled = true; garde.textContent = "Saving…"; const m = await p.ecrire(vide(d) ? null : d, nom.trim()); if (m) peins(m); });
  open(el("h3", {}, "Cheat"), el("div", { cls: "st" }, "The DM’s hand. The rest of the sheet follows, and Reset undoes it all."), p.builder && el("button", { cls: "ln pk mg-ou", on: p.builder }, el("b", {}, p.dedans ? "Back to the steps" : "Open in the builder"), el("span", {}, "Species, class, background, spells")),
    el("label", { cls: "champ" }, "Name", titre), el("div", { cls: "voies" }, noms.map((t, i) => el("button", { type: "button", cls: "lc-o", "aria-pressed": String(i === onglet), on: () => { onglet = i; peins(); document.querySelector("#pop .long").scrollTop = 0; } }, t))),
    el("div", { cls: "long mod" }, PAGES[noms[onglet]](f, f0)), faute && el("p", { cls: "faute", role: "alert" }, faute),
    el("div", { cls: "row" }, garde, btn("Reset", "ko", () => { d = {}; nom = p.nom; peins(); }, vide(d) && nom === p.nom), btn("Back", "", p.retour)));
  document.querySelector("#pop .long").scrollTop = haut;
}
