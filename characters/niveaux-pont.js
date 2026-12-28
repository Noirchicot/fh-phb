/* ══ LES NIVEAUX, POUR LES ÉCRANS DU BUILDER ════════════════════════════════════
   Eric, 27/12, 15:28 : « Je voudrais qu'on utilise le builder pour faire monter le perso en niveau. T'as tous les outils dans le
   builder pour le faire. » Le builder (fhpc, ui/builder/niveaux.mjs) ouvre cette page en coulisse et dessine ; les règles, les livres
   et les personnages restent ici. Ils se parlent par messages, jamais par un import : aucun des deux ne dépend du code de l'autre.

   du builder : { fh: "niveaux", n, doc?, gestes?, lis?, identite? }    doc : son document, pour un personnage qu'il tient, à chaque changement ;
                                                          gestes : ceux de rejoue.js (montee) ; lis : { id, nom }, le texte d'une option ;
                                                          identite : { name, gender, alignment } d'un personnage recopié
   d'ici      : { fh: "niveaux", n, vue, choix?, mot?, texte? }   choix : les lignes levels… à écrire dans son document */
import { montee } from "./rejoue.js";
import { lisJournal, choixDuJournal } from "./journal.js";
import { G, initGear } from "./coffre.js";
import { S, ouvre } from "./etat.js";
import { journal } from "./ui.js";
import { AB, NOMS } from "./calcul.js";

/** Ce que la création a donné : le builder le montre à un personnage recopié, qu'il ne peut pas ouvrir, et en rappel sur Evolution. */
function creation(doc, f) {
  const parSource = (mots) => f.traits.filter(([t]) => mots.some((m) => t.toLowerCase().includes(m.toLowerCase()))).flatMap(([, l]) => l.map(([n]) => n)).join(", "), l = (...x) => x.filter(([, v]) => v);
  const hausses = (doc.build?.choices || []).filter((c) => /^background\.boost\./.test(c.path) && c.value).map((c) => `${NOMS[AB.indexOf(c.path.slice(17).toUpperCase())]} +${c.value}`).join(", ");
  const classes = f.cls.split(", ").map((c) => c.replace(/ \d+$/, ""));
  return { concept: l(["Name", doc.name], ["Gender", doc.gender], ["Alignment", doc.alignment]), species: l(["Species", f.esp], ["Traits", parSource([f.esp.split(" ").pop()])]), background: l(["Background", (doc.build?.choices || []).find((c) => c.path === "background")?.label], ["Ability boosts", hausses], ["Languages", f.train[3]], ["Feats", parSource(["feat"])]), destiny: l(["Destiny Score", f.score], ["Major Arcana", f.arc]),
    class: l(["Class", f.cls], ["Subclass", f.sub], ["Features", parSource(classes)]), abilities: ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"].map((n, i) => [n, String(f.abil[i])]),
    skills: Object.entries(f.sk).filter(([, x]) => x[1]).map(([n, x]) => [n, { "½": "Novice", "1": f.rules === "srd" ? "Proficient" : "Adept", "2": f.rules === "srd" ? "Expertise" : "Expert" }[x[1]]]), equipment: [["Gear", "Worn, carried and bought on the sheet"]] };
}

export function sert({ id, faute, s, livres, etagere, dessine, ecrireDoc, dit }) {
  let M = null, doc = null, base = null, attente = 0, file = Promise.resolve();
  const copie = Boolean(s?.build.fiche);
  /** Le document change (la création, ou un autre écran) : les niveaux se rejouent dessus. */
  async function prend(neuf) {
    const b = neuf.fiche || await dessine(neuf); doc = neuf; if (!b) { M = base = null; return; }
    const meme = M && JSON.stringify(choixDuJournal(lisJournal(neuf))) === JSON.stringify(M.choix()); base = b;
    if (meme) return M.change(neuf, b);
    ouvre({ ...neuf, fiche: b }, s?.play?.S); initGear(s?.play?.G);
    M = await montee({ doc: neuf, base: b, livres, etagere, garde: s?.play?.S?.livres, boites: G.boites, jet: (x) => S.auto && journal.jet?.(x) });
  }
  /* un personnage recopié n'est tenu que par le serveur : ses choix y partent d'ici, les brouillons en paquet */
  let ecrit = "";
  const range = async (vite) => { clearTimeout(attente); const t = JSON.stringify(M.choix()); if (t === ecrit) return null; if (!vite) { attente = setTimeout(() => range(true).then((mot) => mot && dit("niveaux", { n: 0, mot })), 1500); return null; } const m = await ecrireDoc(M.doc()); if (!m) ecrit = t; return m; };
  async function repond({ n, doc: neuf, gestes = [], lis, identite }) {
    const r = { n }; if (faute && !s && !neuf) return dit("niveaux", { ...r, mot: faute, vue: null });
    if (neuf && !copie) await prend(neuf); else if (!M && s) { await prend(s.build); ecrit = JSON.stringify(M?.choix() || []); }
    if (!M) return dit("niveaux", { ...r, vue: null });
    const avant = JSON.stringify(M.choix()); let grave = false;
    for (const g of gestes) { const mot = await M.geste(g); if (mot) r.mot = mot; grave ||= ["confirme", "rouvre", "defait", "retire", "evenement", "efface", "arcane", "eveils", "referme", "lache"].includes(g.quoi) || g.pv === "die"; }
    /* Eric, 27/12 : « Identity, l'alignement peut changer, le sexe aussi, le nom aussi » ; à tout niveau, sans rien attendre du reste */
    if (identite && copie) { const neuf = { ...doc }; for (const q of ["name", "gender", "alignment"]) if (typeof identite[q] === "string") neuf[q] = identite[q].trim().slice(0, 200); if (!neuf.name) neuf.name = doc.name; const mot = await ecrireDoc({ ...M.doc(), name: neuf.name, gender: neuf.gender, alignment: neuf.alignment }); if (mot) r.mot = mot; else { doc = neuf; M.change(doc, base); } }
    if (lis) r.texte = await M.texte(lis);
    if (JSON.stringify(M.choix()) !== avant) { r.choix = M.choix(); if (copie) { const mot = await range(grave); if (mot) r.mot = mot; } }
    if (!lis) r.vue = { ...M.vue(), copie, identite: { name: doc.name, gender: doc.gender || "", alignment: doc.alignment || "" }, creation: creation(doc, base) };
    dit("niveaux", r);
  }
  addEventListener("message", (e) => { if (e.source === parent && e.origin === location.origin && e.data?.fh === "niveaux") file = file.then(() => repond(e.data)).catch((x) => dit("niveaux", { n: e.data.n, mot: `This did not work: ${x.message}` })); });
  addEventListener("pagehide", () => { if (copie && M) range(true); });
  dit("niveaux-prets", { id, copie });
}
