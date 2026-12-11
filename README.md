# lakshsre.github.io

Personal site of Laksh Sreepathy, live at https://lakshsre.github.io.

Plain HTML and CSS with no build step:

- `index.html` holds all the content
- `styles.css` holds the design; its colors and sizes are named at the top
- `DESIGN.md` explains the design decisions, so future changes stay consistent
- `og.png` is the preview image shown when the link is shared on LinkedIn or Slack

The world map is inline SVG generated from Natural Earth data (110m land), one dot per land cell.

To preview locally, open the folder in VS Code and choose "Open with Live Server" on `index.html`.
To publish a change, commit and push to `main`. GitHub Pages updates the site within a minute or two.
