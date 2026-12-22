# Kingdom 3601 website

Public static website of Rise of Kingdoms kingdom 3601, in English, French, Spanish and Russian.
Live at https://rok-3601-kingdom.github.io/, served by GitHub Pages from the `main` branch.

## Publishing

- Pushing to `main` publishes the site. Never commit, push or merge without the owner's explicit approval.
- Show changes locally first. The game loads many modules at once, so `python3 -m http.server` may drop some: reload if the page stays dark.
- Stage files one by one, never with `git add -A`. Commit messages follow `<type>(<scope>): <description>`.
- The repository is public: no secrets or private information, in any file.

## Building the pages

- Run `python3 build.py` after any change in `_src/`, `css/`, `js/` or `audio/`, and commit the generated pages with their sources.
- Never edit the generated pages by hand: `*.html` at the root and in `fr/`, `es/`, `ru/`.
- `_src/layout.html` holds the shared layout, `_src/pages/` the content of each page, `_src/data/stats.json` the KvK figures.
- `_src/i18n/{en,fr,es,ru}.json` hold every text. The four files must have the same keys, or the build fails.
- To add a page, create it in `_src/pages/`, then list it in `PAGES` (and `NAV_PAGES` for the menu) in `build.py`.
- Every page needs its own `title_*` and `description_*` in the four languages: search engines and shared links show them.
- `sitemap.xml` and `robots.txt` are generated too. `social.jpg` is the preview image of shared links.
- The build adds a content hash to the CSS and game script URLs, so browsers never keep an old version.
- Files and folders starting with `_` are not published.

## The game

- "The Siege of 3601" lives in `js/game/` and `css/game.css`: plain JavaScript modules and canvas, no dependency.
- `config.js` holds the difficulty settings. The rules (`rules.js`, `waves.js`, `duel.js`, `soul.js`, `lucifer.js`) never touch the page, the drawing or the sound.
- The music and sound effects are files in `audio/`, recorded from the scores in `_audio/` with `node _audio/record.mjs` (macOS and Chrome). Never compute them in the browser: Safari kept that memory until the page crashed.
- In-game texts are in `_src/pages/game.html` and the translation files, not in the scripts.
- Run the tests with `node --test "_tests/*.test.mjs"`.
- After a visual change, look at the game on a desktop and on a phone-sized screen.

## Content

- Never invent rules, figures or player information: ask the owner.
- Avoid pronouns and gendered wording for real players: use their names.
- Update the four languages together. French and Spanish address the reader informally ("tu", "tú").
- Use no official Rise of Kingdoms art, logo or music.
- Keep the look: dark blue tones, light text, gold accents, medieval mood. Check that no page scrolls sideways on a phone.

## Code

- Code and comments in English. Comments are short and explain why, not what.
- Prefer the simplest solution, small functions with one responsibility, and no duplication.
