/* ══ LA CRÉATION, DEMANDÉE AU BUILDER ═══════════════════════════════════════════════════════════════════════════════
   Eric, 29/12, devant le Manage en ligne : « On doit pouvoir changer la species dans modify » ; « Le builder n'est utile que pour la
   découverte au lvl 1 ». Ce qui sait changer une espèce (les couches de règles, ce qui reste à choisir, la fiche recalculée) vit dans
   le builder ; cette page n'en recopie rien. Elle ouvre en coulisse une page du builder qui n'a pas d'écran (fhpc,
   ui/builder/creation-pont.html) et lui parle par messages, comme le builder le fait avec elle pour les niveaux (niveaux-pont.js) :
   aucun des deux n'importe l'autre.

   d'ici      : { fh: "creation", n, doc, gestes?, livres?, lignes?, avec?, ouverts?, sans? }   (ouverts : les livres de campagne ouverts à ce
                personnage, qu'il les déclare ou non ; plus bas, `lesOuverts`)
                doc : le document entier, à chaque fois ; gestes : { quoi: "espece", id }, { quoi: "fond", id },
                { quoi: "pose", path, id }, { quoi: "ote", path } ; livres : les noms d'un livre ouvert ; lignes : une ligne prise
                avec : ["classe", "caracs"] (Eric, 31/12) : la vue dit en plus la première classe et les caractéristiques ; gestes
                { quoi: "classe", id } et { quoi: "caracs", methode, valeurs, tardif }
                { fh: "creation", n, des: { doc, livres?, lignes? } } : l'écran des dés du builder, montré dans son cadre (plus bas, `des`)
                { fh: "creation", n, range: { doc, revision } } : le Save d'un personnage que ce navigateur garde seul (plus bas, `range`)
   du builder : { fh: "creation", n, doc?, vue?, mot?, refus?, livres?, manque?, range? }
                n: 0, pret : la page est prête ; refus : ce personnage ne se change pas là

   Le second appareil (trouvé à l'essai avec le vrai serveur, 29/12) : le livre de campagne se déclare dans tout personnage né au
   builder, et l'iPad où le builder n'a jamais ouvert ce personnage ne l'a pas. Le builder nomme alors ce qui lui manque (`livres` : des
   livres de la table ; `manque` : des lignes prises), et cette page, qui lit déjà les livres ouverts à ce personnage, les lui apporte
   puis repose la même question. Seuls les livres ouverts à CE personnage se demandent au serveur, comme pour un niveau.

   Même origine seulement : sur une page d'ailleurs (la démo), il n'y a pas de pont, et le Manage le dit. */
const ATTENTE = 25000;

/** @param {string} adresse la page du builder
 *  @param {{ livres?: {id:string, name:string, version?:string|null}[], etagere?: (chemin: string) => Promise<{ok:boolean, body:object}> }} [porte] les livres ouverts à ce personnage
 *  @returns {{ demande: (doc: object, gestes?: object[]) => Promise<object>, existe: () => Promise<boolean>, ferme: () => void } | null} */
/** Le texte que porte la ligne d'un livre ouvert, pour le bouton « i » : sa description, puis ses traits un à un. */
export function texteDeLigne(d) {
  d ||= {}; const dit = (x) => (Array.isArray(x) ? x.join(", ") : typeof x === "string" ? x : "");
  return [dit(d.description), ...(Array.isArray(d.traits) ? d.traits : []).filter((x) => x?.text).map((x) => `${x.name}. ${x.text}`),
    ...(d.description ? [] : [["Ability Scores", dit(d.ability_scores)], ["Skill Proficiencies", dit(d.skill_proficiencies)]].filter(([, x]) => x).map(([titre, x]) => `${titre}. ${x}`))].filter(Boolean).join("\n\n");
}
export function pontDeCreation(adresse, { livres = [], etagere = null } = {}) {
  let ici; try { ici = new URL(adresse, location.href).origin === location.origin; } catch { ici = false; }
  if (!ici) return null;
  let cadre = null, pret = null, n = 0, ecoute = null; const attente = new Map();
  /* On ne reconnaît pas le builder à `e.source` : sous WebKit (Safari, l'iPad), la source d'un message posté depuis la suite d'une
     promesse est parfois la fenêtre du destinataire, et la réponse était écartée (trouvé au moteur de Safari, 29/12). On se reconnaît
     à la même origine, à la marque `fh: "creation"` et à ce jeton, mis dans l'adresse du cadre et porté par chaque message. */
  const jeton = (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`).replace(/[^a-z0-9-]/gi, "");
  const ferme = () => { if (ecoute) removeEventListener("message", ecoute); cadre?.remove(); cadre = pret = ecoute = null; for (const [, f] of attente) f({ mot: "The builder was closed before it answered." }); attente.clear(); };
  /* la page du builder n'est pas (encore) en ligne : on le sait tout de suite, sans attendre un cadre qui ne dira rien */
  let presente = null;
  const la = () => (presente ||= fetch(adresse, { method: "HEAD" }).catch(() => null).then((r) => { if (!r?.ok) throw Object.assign(new Error("The builder has no page for this yet."), { absent: true }); }));
  const ouvre = () => (pret ||= la().then(() => new Promise((oui, non) => {
    const delai = setTimeout(() => { ferme(); non(new Error("The builder did not answer. Check your connection and try again.")); }, ATTENTE);
    ecoute = (e) => {
      if (!cadre || e.origin !== location.origin || e.data?.fh !== "creation" || e.data.jeton !== jeton) return;
      if (e.data.n === 0) { clearTimeout(delai); if (e.data.pret) return oui(); ferme(); return non(new Error(e.data.refus || "The builder did not open.")); }
      const f = attente.get(e.data.n); attente.delete(e.data.n); f?.(e.data);
    };
    addEventListener("message", ecoute);
    cadre = Object.assign(document.createElement("iframe"), { src: `${adresse}#${jeton}`, hidden: true, title: "Builder rules" }); cadre.setAttribute("aria-hidden", "true"); cadre.tabIndex = -1;
    document.body.append(cadre);
  })).catch((e) => { pret = null; throw e; }));
  const pose = async (message) => {
    await ouvre(); const k = ++n;
    return new Promise((oui) => {
      const delai = setTimeout(() => { attente.delete(k); oui({ mot: "The builder did not answer. Try again." }); }, ATTENTE);
      attente.set(k, (r) => { clearTimeout(delai); oui(r); });
      cadre.contentWindow.postMessage({ fh: "creation", jeton, n: k, ...message }, location.origin);
    });
  };
  const lis = (chemin) => (etagere ? etagere(chemin).then((r) => (r?.ok ? r.body : null), () => null) : Promise.resolve(null)), enc = encodeURIComponent;
  /* les noms d'un livre : seulement s'il est ouvert à ce personnage */
  /* tous les livres ouverts à ce personnage, ceux qui se lisent : pour qui n'en déclare aucun (plus bas, `tous`) */
  const tousLesNoms = async () => (await Promise.all(livres.map(async (b) => { const r = await lis(`/${enc(b.id)}`); return Array.isArray(r?.lines) ? { id: b.id, name: r.name || b.name, version: b.version || null, lines: r.lines } : null; }))).filter(Boolean);
  let apportes = null, pile = null, dernier = {}, auxDes = 0;
  /* Eric, 31/12 : « Serait bien de pouvoir retirer les dés si besoin : interface builder parfaite pour le refaire ». L'écran des dés
     n'est pas redessiné ici : le cadre du builder se montre sur place, par-dessus tout (jamais déplacé dans la page : il se
     rechargerait), le temps que le joueur y fasse ses scores. */
  const montre = (oui) => { if (!cadre) return; cadre.hidden = !oui; cadre.tabIndex = oui ? 0 : -1; cadre.title = oui ? "Ability scores" : "Builder rules";
    if (oui) { cadre.removeAttribute("aria-hidden"); cadre.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:#14181d"; cadre.focus(); } else { cadre.setAttribute("aria-hidden", "true"); cadre.style.cssText = ""; } };
  /* Le builder monte ÉTEINTS les livres de la table : c'est le personnage qui les allume, en les déclarant. Le personnage d'emprunt
     déclare donc la pile que le builder donne à qui n'en déclare aucune, plus chaque livre ouvert qui porte une espèce (lui seul a
     quelque chose à offrir ici, et il a forcément sa couche). `table.` est le nom que le builder donne à la couche d'un livre de la
     table (fhpc, interrupteurs.mjs, `coucheDuLivre`) ; il la recale lui-même sur ce qu'il a monté (trouvé à l'essai, 30/12). */
  const DE_LA_TABLE = "table.";
  const laPile = async (doc, noms) => {
    const r = await pose({ doc: { ...doc, build: { ...doc.build, layers: [] } }, gestes: [], livres: noms }), montee = r.doc?.build?.layers;
    if (!Array.isArray(montee)) { pile = null; return []; }
    return [...montee, ...noms.filter((l) => l.lines.some((x) => x?.kind === "species")).map((l) => ({ id: DE_LA_TABLE + l.id }))];
  };
  const lesNoms = async (ids) => {
    const noms = [];
    for (const id of ids) { const b = livres.find((x) => x.id === id), r = b && await lis(`/${enc(id)}`); if (!Array.isArray(r?.lines)) return null; noms.push({ id, name: r.name || b.name, version: b.version || null, lines: r.lines }); }
    return noms;
  };
  /* Eric, 31/12 : « Le livre de campagne est attaché à une campagne. Donc il est verrouillé ouvert dans ma campagne », « L'artificier
     est dans FH2 ». Le livre de la campagne s'offre donc à TOUS ses personnages, même à celui qui a été créé avant lui et ne le déclare
     pas : son identifiant part dans `ouverts` avec chaque question (jamais avec les dés), et ses noms dans `livres`. Le builder
     (lot 431) l'ouvre le temps de répondre, et ne l'inscrit au personnage que si la création y prend quelque chose. Un builder plus
     ancien ignore `ouverts` et monte ces noms éteints : rien ne change. */
  const DE_CAMPAGNE = "campaign-", idsOuverts = livres.filter((b) => String(b.id).startsWith(DE_CAMPAGNE)).map((b) => b.id);
  let deCampagne = null;
  const lesOuverts = () => (deCampagne ||= Promise.all(idsOuverts.map(async (id) => (await lesNoms([id]))?.[0] || null)).then((l) => l.filter(Boolean), () => []));
  const lesLignes = async (manque) => {
    const lues = [];
    for (const m of manque) { const r = livres.some((x) => x.id === m.livre) ? await lis(`/${enc(m.livre)}/${enc(m.id)}`) : null; if (!r?.data) return null; lues.push({ id: m.id, data: r.data }); }
    return lues;
  };
  return {
    /* `tous` : Eric, 29/12 au soir, « les races accessibles ici ». Un personnage recopié n'a pas de création : la fiche demande alors ce
       qu'une espèce donne avec un personnage d'emprunt, qui ne déclare aucun livre (le builder lui donne sa pile montée). Les livres
       ouverts à ce personnage partent donc avec la première question, pour que leurs espèces soient dans la liste. */
    async demande(doc, gestes = [], { tous = false, avec = null, ouvre = false, neuf = null } = {}) {
      /* `ouvre` : un personnage en création (naissance.js). Tous les livres ouverts s'offrent ; le builder n'inscrit que ceux où il prend quelque chose. */
      const miens = ouvre ? await (apportes ||= tousLesNoms()) : idsOuverts.length ? await lesOuverts() : [];
      let plus = { ...(tous ? { livres: await (apportes ||= tousLesNoms()) } : miens.length ? { livres: miens } : {}), ...(miens.length ? { ouverts: miens.map((l) => l.id) } : {}), ...(avec ? { avec } : {}) }, r = null;
      if (tous) doc = { ...doc, build: { ...doc.build, layers: await (pile ||= laPile(doc, plus.livres)) } };
      for (let tour = 0; tour < 7; tour++) {
        r = await pose({ ...(neuf ? { neuf } : { doc }), gestes, ...plus });
        if (r.manque?.length) {
          /* la marchandise d'un livre se lit avant ce que le personnage y a pris : il peut manquer une ligne deux fois de suite, jamais la même */
          const tenues = new Set((plus.lignes || []).map((l) => l.id)), lues = r.manque.some((m) => tenues.has(m.id)) ? null : await lesLignes(r.manque);
          if (lues) { plus = { ...plus, lignes: [...(plus.lignes || []), ...lues] }; continue; }
          /* un geste qui prend une ligne illisible ne se fait pas, et rien d'autre ne bouge ; à la lecture, c'est le personnage qui est refusé */
          return gestes.length ? { mot: "This comes from a book whose line could not be read just now. Nothing was changed." } : { refus: r.refus };
        }
        /* le builder nomme les livres qui lui manquent : ceux qui ne sont pas déjà partis s'ajoutent, une fois */
        if (r.refus && r.livres?.length) { const partis = new Set((plus.livres || []).map((l) => l.id)), faut = r.livres.filter((id) => !partis.has(id)), noms = faut.length ? await lesNoms(faut) : null; if (noms) { plus = { ...plus, livres: [...(plus.livres || []), ...noms] }; continue; }
          /* un livre que le MJ a refermé ne s'apporte plus : le builder répond sans lui si ce personnage n'y a rien pris */
          const fermes = faut.filter((id) => !livres.some((b) => b.id === id)); if (fermes.length && !plus.sans) { plus = { ...plus, sans: fermes }; continue; } }
        break;
      }
      if (r?.vue) dernier = { ...(plus.livres ? { livres: plus.livres } : {}), ...(plus.lignes ? { lignes: plus.lignes } : {}), ...(plus.sans ? { sans: plus.sans } : {}) };
      return r;
    },
    /** Un document neuf, sans espèce ni classe (fhpc, lot 438) : { doc, vue }. Un builder plus ancien répond qu'il ne connaît pas ce personnage. */
    naissance(neuf) { return this.demande(null, [], { neuf, ouvre: true, avec: ["classe", "caracs", "points", "depart"] }); },
    /** L'écran des dés du builder, pour refaire les six caractéristiques : son cadre se montre, le joueur y lance ou y pose ses scores,
        et le geste revient ({ geste: { quoi: "caracs", … } }, à tendre à `demande`), ou { annule: true }, ou { raison }. Sans limite de
        temps : c'est le joueur qui finit. Les livres et les lignes que la dernière question a dû apporter repartent avec. */
    async des(doc) {
      if (auxDes) return { annule: true };
      try { await ouvre(); } catch (e) { return { raison: e?.message || "The builder did not open." }; }
      const k = ++n; auxDes = k; montre(true);
      const r = await new Promise((oui) => { attente.set(k, oui); cadre.contentWindow.postMessage({ fh: "creation", jeton, n: k, des: { doc, ...dernier } }, location.origin); });
      auxDes = 0; montre(false);
      return r?.des || { raison: r?.mot || r?.refus || "The builder on this site has no dice screen yet." };
    },
    /** Referme l'écran des dés depuis la fiche (on quitte Manage) : la demande en cours reçoit { annule }. */
    fermeLesDes() { if (auxDes && cadre) cadre.contentWindow.postMessage({ fh: "creation", jeton, n: ++n, des: { ferme: true } }, location.origin); },
    /** Le texte d'une option d'un livre ouvert, avant de la prendre (le bouton « i ») : sa ligne, lue au serveur. Rien n'est gardé, rien ne bouge. */
    async texte({ id, livre }) {
      return texteDeLigne((livres.some((x) => x.id === livre) ? await lis(`/${enc(livre)}/${enc(id)}`) : null)?.data);
    },
    texteDe: texteDeLigne,
    /** La ligne d'une option d'un livre ouvert, telle que le serveur la donne : ce qu'elle porte et que le builder ne lit pas. */
    async ligne({ id, livre }) { return (livres.some((x) => x.id === livre) ? (await lis(`/${enc(livre)}/${enc(id)}`))?.data : null) || null; },
    /** Eric, 30/12 : les niveaux quittent le builder, « pour monter plus haut en niveau il faut aller dans l'expert ». Le personnage
        créé sans table ni compte ne vit que dans la mémoire du builder, sur cet appareil : son Save passe par là. Cette page n'écrit
        jamais elle-même dans cette mémoire (révisions, texte canonique, versions datées sont l'affaire du builder) ; elle lui tend le
        document et la révision lue en ouvrant. Rend { ok: true, revision } ou { ok: false, raison, conflit? } : rien n'est écrit alors. */
    async range(doc, revision) {
      let r; try { r = await pose({ range: { doc, revision } }); } catch (e) { return { ok: false, raison: e?.message || "The builder did not open." }; }
      if (r?.range && typeof r.range.ok === "boolean") return r.range;
      return { ok: false, raison: r?.mot || "The builder on this site cannot store a character yet. Nothing was changed." };
    },
    /** La page du builder est-elle en ligne ? Une demande d'en-tête, rien d'autre : ses règles ne se chargent qu'à la première question. */
    existe: () => la().then(() => true, () => false),
    /** Eric, 31/12 : « toujours très lente ». La page du builder et ses règles se chargent d'avance, en coulisse, pour que la première
        question n'attende plus que son calcul. Avec `doc` (le personnage d'emprunt d'une fiche recopiée), la pile des livres qu'il
        déclare se prépare aussi. Rien ne s'affiche. */
    chauffe(doc = null) {
      if (idsOuverts.length) lesOuverts();
      ouvre().then(async () => { if (!doc) return; const noms = await (apportes ||= tousLesNoms()); await (pile ||= laPile(doc, noms)); }).catch(() => {});
    },
    ferme
  };
}
