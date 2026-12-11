# lakshsre.github.io

Personal site of Laksh Sreepathy, live at https://lakshsre.github.io.

HTML, CSS and a little JavaScript, with no build step:

- `index.html` holds all the content
- `styles.css` holds the design; its colors and sizes are named at the top
- `DESIGN.md` explains the design decisions, so future changes stay consistent
- `js/main.js` runs the journey map and the scroll animations
- `js/gsap.min.js` and `js/ScrollTrigger.min.js` are the GSAP animation library (bundled copy)
- `og.png` is the preview image shown when the link is shared on LinkedIn or Slack

The maps are inline SVG generated from Natural Earth data (world at 110m, India at 50m), one dot per land cell. Icons are from Lucide.

When you change `styles.css` or `js/main.js`, raise the `?v=` number where `index.html` links to them, so browsers fetch the new version.

To preview locally, open the folder in VS Code and choose "Open with Live Server" on `index.html`.
To publish a change, commit and push to `main`. GitHub Pages updates the site within a minute or two.
