# DESIGN.md: lakshsre.github.io

Personal site for Lakshmikanth Sreepathy, an engineer turned product manager.
Audience: tech recruiters and PM hiring managers who give the page about a minute.

## Idea

Lakshmikanth worked on location data as an engineer at Mastercard, so the site's visual
signature is location data: a dot-matrix map of his route from Thiruvananthapuram to Ann Arbor,
ending on a dotted globe. Every later section has one crafted moment of its own on the same
dotted night background (project demos, the tool stack, the route, the chess puzzle), and
everything around those moments stays quiet.

Content rule: the site is not a resume. No metrics, no detailed accounts of past work;
past roles are mentioned in a sentence. The tone is professional and measured.

Deliberately avoided: the dark-navy, Inter, sticky-sidebar engineer portfolio that many
sites copy; rows of identical feature cards; gradients and glass effects; a resume reflowed
onto a web page.

## Color

| Token | Value | Role |
|---|---|---|
| `--night` | `#18234D` | Indigo: hero, journey and contact bands. Michigan blue, by way of indigo dye. |
| `--night-2` | `#24336B` | Panels on the night background |
| `--dot` | `#33427A` | Map dots on night |
| `--maize` | `#F5B400` | The one accent (token name kept from version 1): route, pins, key result marks, focus ring. Never body text on paper. |
| `--paper` | `#F6F5F0` | Rice white page background |
| `--card` | `#FFFFFF` | Diagram panels |
| `--ink` | `#161B2E` | Body text and headings on paper (15.6:1) |
| `--muted` | `#5A6072` | Supporting text on paper (5.7:1) |
| `--rule` | `#DDDBD2` | Hairlines and borders |
| `--link` | `#2A3A80` | Links on paper (9.6:1) |
| `--on-night` | `#ECEEF6` | Body text on indigo (13.1:1) |
| `--on-night-muted` | `#AAB3D1` | Supporting text on indigo (7.3:1) |

No dark mode: the page already has dark bands and a light body, and a second scheme would
double the review work for little gain.

## Typography

- **Bricolage Grotesque** (700, 800) for headings: characterful ink traps at display sizes.
  The contact title uses 800; other headings 700. The hero name is 700 with almost normal
  letter-spacing (-0.01em) so the long name stays easy to read, and the surname is marigold.
- **Familjen Grotesk** (400, 500, 700) for text and small labels (labels use even-width figures).
  No monospace face is loaded.

## Kolam (version 11)

The palette and motif come from Chennai: indigo and marigold read as Michigan blue and gold, and the
dotted map becomes a kolam's dots, and each timeline dot is a filled dot inside a ring. (A kolam
drawn behind the portrait was tried in version 11 and removed at Lakshmikanth's request.)

Scale (rem, line-height): 0.8125/1.4 caption, 0.9375/1.5 small, 1.0625/1.65 body,
1.25/1.4 lead, 1.5/1.25 h3, 2/1.15 h2, 3.25/1.02 to 4.5/1 hero (fluid). Text measure 62 to 68ch.
Headings use letter-spacing -0.02 to -0.035em. Sentence case everywhere, no all-caps labels.

## Spacing and layout

8px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. Content width 1120px, side gutter
clamp(16px, 4vw, 40px). Sections are separated by 96 to 128px. Text is left aligned throughout.
Section heads sit in a narrow left column on desktop and stack on phones.

## Shape and depth

Radius: 4px (tags), 14px (diagram panels), 999px (buttons). No shadows. Depth comes from
the dark bands against the paper.

## Components

- **Buttons:** primary is marigold on night, or night on paper; secondary is outlined. Hover darkens;
  focus shows a 3px marigold ring with a 3px offset.
- **Links:** `--link` with an underline 3px below the text.
- **Showcase stage (Projects):** a night panel with project tabs (left on desktop, a sideways-scrolling
  row on phones, WAI-ARIA tabs) and a 16:9 screen (1:1 on phones) that plays the selected project's demo.
  Every demo carries the label "Illustrative demo, sample data" and a Replay button. Sample people and
  companies are fictional and generic. A real screenshot or video replaces a demo by putting
  `<img class="demo-media">` or `<video class="demo-media">` in the panel's `.screen`.
- **Product stack (Tools):** a white card of five layers (Product, Front end, Back end, Data, Ship and run),
  each with a tint bar on its left edge, plus a night "Working with AI" rail and a quiet "Also" line.
  Logos are full colour at 22px, drawn from one inline SVG sprite (`tools/logos.json`), icon marks only,
  with light versions in the dark AI panel. Tools with no usable mark (text-only wordmarks included)
  show a 22px initials tile. Core tools come first in bold. Collapsed layers show 8.
  The list lives in `js/data/tools.js` and is written into the HTML by `tools/render-tools.py`.
- **Route (How I work):** four numbered 44px nodes on a marigold line, horizontal on desktop and vertical on
  phones. One stop is open at a time and shows a white example card with a marigold top edge.
- **Chess tile:** a mate-in-one board in night blues, marigold selection ring, marigold checkmate square,
  with Show me and Reset buttons. The position comes from `tools/pick-chess.py`, which checks that
  exactly one move mates.
- **Scenes:** night tiles with a small SVG loop (trail to a summit flag, bubbles above a dive line,
  a shuttle over a net) beside a title and one-line caption.
- **Tags:** 4px radius, muted text on a `--rule` outline, for role and tools.

## Imagery

No stock photos. Imagery is drawn for this site:
- **Journey map:** dot-matrix world map (Natural Earth 110m) plus a finer India layer
  (Natural Earth 50m, India highlighted), with a marigold route between stops.
- **Project demos and scenes:** hand-built HTML/SVG on the dotted night background, animated with GSAP or CSS.
- **Tool logos:** Iconify "logos" (CC0), VS Code icons (MIT) and Simple Icons (CC0), copied unchanged
  into an inline sprite by `tools/build-logos.py`; never redrawn.
- **Icons:** Lucide (ISC license), inlined as an SVG sprite; 2px stroke, rounded.
  Journey stops: baby (born), house (grew up), graduation cap (NIT Trichy),
  briefcase (Mastercard), landmark (Ross).
- **Portrait:** a round photo beside the name in the hero, 360px on desktop and 180px above the name on
  phones, with a 3px night gap and a 3px marigold ring. The photo is lightly enhanced (softer background,
  gentle sharpening), never retouched.

## Motion

Built with GSAP and ScrollTrigger plus d3-geo for the globe, bundled in `js/vendor/`, no CDN for scripts.
- **Hero:** name, role and buttons rise in once on load.
- **Journey:** scroll-linked, never scroll-jacked. A marigold traveler moves along the route in proportion
  to scroll; the camera (the SVG viewBox) follows it, stops light up as it reaches them, and a timeline
  bar fills. On the Pune to Ann Arbor leg the flat map cross-fades into a dotted orthographic globe that
  turns from India to Michigan. Scrolling back rewinds everything.
- **Projects:** only the selected demo plays, only while the stage is on screen, looping with a pause.
- **How I work:** the route line draws once when it scrolls into view.
- **Beyond work:** scene loops run only while each tile is on screen; a wrong chess move shakes the board.
- **Sections:** each block fades up once as it enters the screen.
With reduced motion turned on, every change happens instantly, demos and scenes show a still final frame, and nothing loops. Without
JavaScript, the page shows all content and a static map.

## Version 13 additions
- Demos: `.demo` inside `.screen` (container units), three beats in `.demo-steps`, `.tap` ring, `.demo-pause`. Builders in js/stage.js return `{ tl, beats }`.
- Motion: `Site.motionOff` (localStorage `motion-off`) adds `html.motion-off`; scripts listen for `motion:change`.
- Accessibility guide: `<dialog id="help">`, opened by `.help-open` in the header.
