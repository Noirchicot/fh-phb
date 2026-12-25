# Tarot draw page (`docs/tarot.html`)

Standalone page, detached from the builder: draw 1 or 3 cards from the 22 Major
Arcana or the full 78-card deck, optional reversed cards.

- `tarot.template.html` — the page source. Edit this, not `docs/tarot.html`.
- `minors.json` — one-line meanings for the 56 Minor Arcana.
- `themes.json` — the theme of each of the 78 cards in five sentences (majors by
  numeral, minors by suit). Also read by `tools/destiny/build_data.py`: rebuild both.
- `build_tarot.py` — writes `docs/tarot.html` (`site` mode: relative asset URLs,
  Major Arcana data from `docs/javascripts/arcana.js`).
- `compose_minors.py` — composes the placeholder Minor Arcana into the FH frame.

```bash
python3 tools/tarot/build_tarot.py tools/tarot/tarot.template.html tools/tarot/minors.json docs site docs/tarot.html
python3 tools/tarot/compose_minors.py "<vault>/Cadre de carte.png" "<vault>/Dos de carte.PNG" <rws-dir> CinzelDecorative-Regular.ttf docs/assets/img/tarot/minor
```

When the FH Minor Arcana exist, drop 56 files with the same names into
`docs/assets/img/tarot/minor/`: the page needs no change.
