---
hide:
  - navigation
  - toc
---

<!-- ⛔ PAS d'attribut `markdown` sur ce bloc, et c'est la correction du 2026-09-04.
     Avec `markdown`, l'image écrite en syntaxe Markdown est enveloppée dans un `<p>`,
     et le `<p>` porte la mesure de lisibilité de la PROSE — `.md-typeset p { max-width: 65ch }`,
     soit 639 px à 17 px. Le bandeau sortait donc à 639 px dans 1188 disponibles, collé à
     gauche. Une image n'est pas de la prose : elle n'a rien à faire dans la mesure du texte.
     🔴 C'est exactement le défaut du LOT 113 (le bouton de reprise, 639 px pour 1188), même
     cause et même remède — l'attribut `markdown` retiré, l'élément redevient lui-même. -->
<div class="fh-cover">
  <img class="fh-banner" src="assets/img/cover-fates-hand.jpg"
       alt="Fate's Hand — a hand of fate over the Demon Forest">
  <h1 class="fh-cover-title">Fate's Hand — Player's Handbook</h1>
</div>

<!-- ⭐ « What makes Fate's Hand different? » EN HAUT, à la place du paragraphe
     d'intro — Eric, 2026-09-04 : « House rules for the fate's hand system…
     enlève tout ça » puis « met what makes FH different en haut à la place ».
     📌 Ça remet la page sur son propre croquis : `croquis/2026-08-31-home-page-portes.jpg`
     plaçait déjà ce bloc AU-DESSUS des six portes. La page avait dérivé, pas le plan.
     ⛔ La classe `fh-home-intro` reste dans la feuille : `docs/dm.md` s'en sert. -->
<!-- ⭐ LA NUIT DU TAROT ET DU SOULFORGE — Eric, 2026-12-09 : « refait cette page avec
     les boutons de taille équivalente et avec la typo et design de “draw a tarot card”
     ou “soulforging”. Fait un gros effort sur l'esthétique. »
     • Les six portes ont TOUTES la même taille : fini `--big` (PHB) et `--gold` (Create).
     • Habillage : `stylesheets/fh-home-night.css`, accroché à `.fhn` — rien hors de
       l'accueil ne change. Couleurs, Cinzel Decorative et Palatino repris à l'identique
       de `tarot.html` / `soulforge-workshop.html`. -->
<div class="fhn">

<section class="fhn-diff" aria-labelledby="fh-difference-title">
  <p class="fhn-kicker">The 5+ layer</p>
  <h2 id="fh-difference-title">What makes Fate's Hand different?</h2>
  <div class="fhn-diff-grid">
    <div><b>More ways to be skilled</b><span>Expanded skills, tools, expertise and synergies.</span></div>
    <div><b>Destiny matters</b><span>Spend, recover and risk Destiny when the moment turns.</span></div>
    <div><b>Arcana shape characters</b><span>A Major Arcana gives every hero a distinct thread of fate.</span></div>
    <div><b>Monsters become gear</b><span>Identify, harvest, prepare and Soulforge what you defeat.</span></div>
  </div>
</section>

<div class="fhn-rule" aria-hidden="true"><span></span><i></i><span></span></div>

<nav class="fhn-doors" aria-label="Where to go">

<a class="fhn-door" href="https://noirchicot.github.io/fhpc/ui/builder/" data-fh-widget>
  <span class="fhn-sigil"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6l3.2 12.8L40 22l-12.8 3.2L24 38l-3.2-12.8L8 22l12.8-3.2z"/><path d="M37 7l1 3.5 3.5 1-3.5 1-1 3.5-1-3.5-3.5-1 3.5-1z" class="f"/><circle cx="11" cy="38" r="1.6" class="f"/></svg></span>
  <b>Create a character</b>
  <small>Guided level 1 builder</small>
</a>

<a class="fhn-door" href="rules/">
  <span class="fhn-sigil"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 13c-4-3-10-4-16-3v25c6-1 12 0 16 3 4-3 10-4 16-3V10c-6-1-12 0-16 3z"/><path d="M24 13v25"/><path d="M12 17c3-.4 6 0 8 1M12 22c3-.4 6 0 8 1M12 27c3-.4 6 0 8 1M28 18c2-1 5-1.4 8-1M28 23c2-1 5-1.4 8-1M28 28c2-1 5-1.4 8-1" class="t"/></svg></span>
  <b>Fate's Hand PHB</b>
  <small>Every rule, by the question it answers</small>
</a>

<a class="fhn-door" href="chapters/primordial-forces/">
  <span class="fhn-sigil"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15"/><path d="M24 9l13 22.5H11z"/><circle cx="24" cy="24" r="4.5" class="f"/><path d="M24 4v3M24 41v3M4 24h3M41 24h3" class="t"/></svg></span>
  <b>The lore of the world</b>
  <small>Primordial forces · cosmology</small>
</a>

<a class="fhn-door" href="tarot.html">
  <span class="fhn-sigil"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="14" y="6" width="20" height="36" rx="2.5"/><rect x="17" y="9" width="14" height="30" rx="1" class="t"/><path d="M24 15l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z" class="f"/></svg></span>
  <b>Draw a tarot card</b>
  <small>Arcane Awakening · Major Arcana or full deck</small>
</a>

<a class="fhn-door" href="https://noirchicot.github.io/fh-srd/" target="_blank" rel="noopener">
  <span class="fhn-sigil"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 7v33M15 41h18M10 13h28"/><circle cx="24" cy="9" r="2" class="f"/><path d="M10 13l-5 12h10zM38 13l-5 12h10z"/><path d="M5 25c0 3 2.2 5 5 5s5-2 5-5M33 25c0 3 2.2 5 5 5s5-2 5-5"/></svg></span>
  <b>SRD rules</b>
  <small>The base layer, EN &amp; FR</small>
</a>

<a class="fhn-door" href="soulforge-workshop.html">
  <span class="fhn-sigil"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 26h28c0 4-3 6-7 7v3h4v4H15v-4h4v-3c-6-1-11-3-11-7z"/><path d="M36 26c2-2 5-2 7-2-1 2-3 4-7 4"/><path d="M27 9l-8 11M21 6l9 6" /><path d="M14 17c-1-3 1-5 1-7 2 2 3 4 2 7" class="f"/></svg></span>
  <b>Soulforge workshop</b>
  <small>Creature index · forge a piece step by step</small>
</a>

</nav>

</div>

<!-- ⛔ LA SECONDE RANGÉE A ÉTÉ RETIRÉE — Eric, 2026-12-07 : « Finish building your
     character » et « The Interface Bible » barrés sur le croquis. Depuis le 2026-12-10
     (Eric) les Bibles ne sont plus publiées du tout. -->

