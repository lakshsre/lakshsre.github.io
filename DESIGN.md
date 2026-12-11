# DESIGN.md: lakshsre.github.io

Personal site for Laksh Sreepathy, an engineer turned product manager.
Audience: tech recruiters and PM hiring managers who give the page about a minute.

## Idea

Laksh worked on location data as an engineer at Mastercard, so the site's visual
signature is location data: a dot-matrix world map with his route from Chennai to Ann Arbor.
Each project gets a small abstract artwork built in CSS on the same dotted night background.
Everything else stays quiet, so the map and the project art carry the craft.

Content rule: the site is not a resume. No metrics, no detailed accounts of past work;
past roles are mentioned in a sentence. The tone is professional and measured.

Deliberately avoided: the dark-navy, Inter, sticky-sidebar engineer portfolio that many
sites copy; rows of identical feature cards; gradients and glass effects; a resume reflowed
onto a web page.

## Color

| Token | Value | Role |
|---|---|---|
| `--night` | `#0E2238` | Hero and contact bands. A Michigan-adjacent navy, not black. |
| `--night-2` | `#1A3554` | Panels on the night background |
| `--dot` | `#33557A` | Map dots on night |
| `--maize` | `#FFCB05` | The one accent: route, pins, key result marks, focus ring. Never body text on paper. |
| `--paper` | `#F5F6F3` | Page background |
| `--card` | `#FFFFFF` | Diagram panels |
| `--ink` | `#142033` | Body text and headings on paper (16:1) |
| `--muted` | `#566273` | Supporting text on paper (5.9:1) |
| `--rule` | `#D9DEE2` | Hairlines and borders |
| `--link` | `#164A80` | Links on paper (8:1) |
| `--on-night` | `#E7EDF3` | Body text on night (13:1) |
| `--on-night-muted` | `#A9B8C7` | Supporting text on night (7.6:1) |

No dark mode: the page already has dark bands and a light body, and a second scheme would
double the review work for little gain.

## Typography

- **Familjen Grotesk** (400, 500, 700) for everything: a grotesk with some character in
  its `g`, `a` and `t`, unlike the default system and Inter looks.
- **JetBrains Mono** (400) for map coordinates and diagram axis labels only, where the content
  really is data.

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

- **Buttons:** primary is maize on night, or night on paper; secondary is outlined. Hover darkens;
  focus shows a 3px maize ring with a 3px offset.
- **Links:** `--link` with an underline 3px below the text.
- **Project:** a 16:9 artwork panel, title, two-sentence description and tags.
- **Tags:** 4px radius, muted text on a `--rule` outline, for role and tools.

## Imagery

No stock photos. Imagery is drawn for this site:
- **Journey map:** dot-matrix world map (Natural Earth 110m) plus a finer India layer
  (Natural Earth 50m, India highlighted), with a maize route between stops.
- **Project art:** hand-built SVG illustrations on the dotted night background, one per project.
- **Icons:** Lucide (ISC license), inlined as an SVG sprite; 2px stroke, rounded.
  Journey stops: baby (born), house (grew up), graduation cap (NIT Trichy),
  briefcase (Mastercard), landmark (Ross).
If a portrait is added later, it sits in the About block at 1:1 with a 14px radius.

## Motion

Built with GSAP and ScrollTrigger, bundled in `js/`, no CDN.
- **Hero:** name, role and buttons rise in once on load.
- **Journey:** the map panel sticks while the story steps scroll past. Each step moves the
  camera (the SVG viewBox), lights up the next stop and draws the next route segment. The last
  step zooms out to the world and draws the arc to Ann Arbor.
- **Sections:** each block fades up once as it enters the screen.
- **Ambient:** the scroll cue line, the LearnSphere orbit and the falling Tetris piece loop gently.
With reduced motion turned on, every change happens instantly and nothing loops. Without
JavaScript, the page shows all content and a static map.
