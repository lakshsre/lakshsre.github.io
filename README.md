# lakshsre.github.io

Personal site of Lakshmikanth Sreepathy, live at https://lakshsre.github.io.

HTML, CSS and a little JavaScript, with no build step:

- `index.html` holds all the content
- `styles.css` holds the design; its colors (indigo and marigold) and sizes are named at the top
- `DESIGN.md` explains the design decisions, so future changes stay consistent
- `js/util.js` shared helpers (reduced motion, "is this on screen")
- `js/journey.js` and `js/globe.js` run the Experience section: the timeline entries (each names its city with data-stop), the scroll-linked map that flies between cities, the marigold line that fills as you read, and click-to-travel from the bar, the pins and the timeline dots; then the globe finale
- `js/stage.js` runs the Projects rows (each row's demo plays while it is on screen) and the "More product work" scroller
- `tools/recolor.py` moved the palette from navy and maize to indigo and marigold (version 11); keep it for reference
- `js/stack.js` runs the Tools dock: "Show all" toggles, the rows rising in, and tiles magnifying under the pointer
- `images/portrait.webp` is the hero photo (720×720)
- `js/arcade.js` opens the games from the Games card in Projects in a full-screen dialog; `js/chess.js` and `js/scenes.js` run Beyond work
- `games/` holds the three games, each its own repository (lakshsre/minesweeper, lakshsre/space-shooter, lakshsre/snake) with GitHub Pages turned on, so each is served at lakshsre.github.io/<name>/. This repository ignores the folder (see .gitignore); the Games card links to the live games. After changing a game, commit and push it from its own folder.
- `js/main.js` runs the hero entrance and the section fade-ins
- `js/analytics.js` adds Google Analytics once a Measurement ID is set (off by default)
- `decks/` holds the project decks as PDFs, linked from the Projects rows and "More product work" (covers in `images/decks/`)
- `resume/Lakshmikanth_Sreepathy_Resume.pdf` is the résumé the hero and Contact buttons download; replace the file to update it (keep the name)
- Backup: the branch and tag `version1` hold the site as it was on 11 Dec 2026, before version 9
- `js/data/` holds generated data: globe dots, the tool list and the chess puzzle
- `js/vendor/` holds bundled copies of GSAP, ScrollTrigger, d3-array and d3-geo
- `tools/` holds the small scripts that generate `js/data/` and the tool names in `index.html`
- `tests/` holds browser checks (run with `node tests/check-<name>.js`, needs Playwright)
- `og.png` is the preview image shown when the link is shared on LinkedIn or Slack

## Common edits

**Swap a project demo for a real screenshot or video.** In `index.html`, find the project's panel
(`id="panel-chats"`, `panel-learn`, `panel-site` or `panel-games`). Inside its `.screen`, replace the
`<div class="demo ...">...</div>` with:

    <img class="demo-media" src="images/my-screenshot.png" alt="What the screenshot shows">

or `<video class="demo-media" src="images/demo.mp4" muted loop playsinline></video>`. Delete the
"Illustrative demo, sample data" label when the material is real.

**Change the tools.** Edit `js/data/tools.js`, then run `python3 tools/render-tools.py` to rewrite the
names and logos in `index.html`. A tool's `icon` is a logo name from `tools/logos.json` (made by
`python3 tools/build-logos.py <folder with the unpacked icon packages>`, which lists every logo and where it
comes from); leave it out to
show initials.

**Change the chess puzzle.** Add a position to `CANDIDATES` in `tools/pick-chess.py`, then run it
(`pip install chess` first). It only accepts a position with exactly one mating move.

**Turn on Google Analytics (free).** Create a property at https://analytics.google.com, add a Web data
stream for `https://lakshsre.github.io`, and copy its Measurement ID (it starts with `G-`). Put it in
`index.html`: `<meta name="ga-id" content="G-XXXXXXXXXX">`, then commit and push. Until then nothing loads.
Besides page views and scrolling, `js/analytics.js` sends: section_view, hero_click, journey_jump, project_view,
game_play, deck_open, resume_download, tools_expand, chess_solved, chess_show_me and contact_click (see Reports, then Engagement, then Events).

**Leave your own visits out.** Open https://lakshsre.github.io/?notrack=1 once on each phone and browser you use.
That browser is then never counted. Open the site with `?notrack=0` to be counted again.

When you change `styles.css` or a file in `js/`, raise the `?v=` number where `index.html` links to
it, so browsers fetch the new version.

To preview locally, open the folder in VS Code and choose "Open with Live Server" on `index.html`.
To publish a change, commit and push to `main`. GitHub Pages updates the site within a minute or two.

**Change the photo.** Replace `images/portrait.webp` with a square image (720×720 works well) and keep
the file name. Then regenerate `og.png`, the 1200×630 preview shown when the link is shared, from a
screenshot of the top of the page.

Credits: map data from Natural Earth (public domain), icons from Lucide (ISC), tool logos from the
Iconify "logos" set (CC0), VS Code icons (MIT) and Simple Icons (CC0); each logo is a trademark of its
owner and is shown only to name the tool. Animation with GSAP and d3-geo.
