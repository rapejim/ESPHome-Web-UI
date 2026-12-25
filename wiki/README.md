# Wiki sources

This folder holds the pages of the [project Wiki](https://github.com/rapejim/ESPHome-Web-UI/wiki), in Spanish and English. They are reviewed through pull requests like any other change, and the `Publish Wiki` workflow (`.github/workflows/publish-wiki.yml`) copies them to the Wiki when they are merged into `main`. This README is not published.

The Wiki is generated from here: edits made directly on GitHub are replaced on the next publication.

## Conventions

- One file per page; the file name is the page title with hyphens instead of spaces (`Instalación-rápida.md` → "Instalación rápida").
- Every page has a Spanish and an English version, linked to each other on the first line. `_Sidebar.md` lists both languages and `_Footer.md` is shared.
- Links between pages use the Wiki syntax: `[[Page title]]` or `[[Link text|Page title]]`. Links to a heading use the full URL of the page.
- Avoid apostrophes and other punctuation in page titles: the title is also the file name and the URL.
- Images live in `images/<lang>/` and are referenced with their published URL, `https://raw.githubusercontent.com/wiki/rapejim/ESPHome-Web-UI/images/<lang>/<file>.png`, so they work on every page, Home included.
- The Wiki explains how to use the interface. Technical details stay in `docs/` and are linked from here.
- `tests/wiki.test.js` checks that links point to existing pages and images and that every page has its translation.

## Screenshots

The screenshots come from the simulated device of `scripts/dev-server.js`:

```bash
node scripts/wiki-screenshots.js            # wiki/images/es/
node scripts/wiki-screenshots.js --lang en  # wiki/images/en/
```

They need Chromium and the Inter font, like the visual tests. Spanish pages use `images/es/` and English pages `images/en/`. The demo device's entity names stay in Spanish in both, because they come from its YAML.
