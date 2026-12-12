# Design System: Gabriel Kirmelashvili, UGC Portfolio · "Silk"

Replaces "Glass Reel" (rejected 2026-12-11). Built 2026-12-12 with design-master, led by
Gabriel's own Pinterest board (`parts/pinterest-board`), which is the strongest evidence of his taste.

## FINAL moodboard

### Approved direction
A bright, calm, premium page: pale-grey and white canvas, big black sans headlines with one
serif-italic accent phrase, and one living thing: a silky orange → pink → blue ribbon that slowly
flows behind his phone, with his own reel playing on the screen. Clean like a product launch,
warm like a creator.

### Sources (all from his board)
| Source | Taken from it |
| --- | --- |
| Pin 03, Framer app landing ("Work Smarter, Not Harder") | Structure: small serif-italic line over a big sans headline, outline pill CTA, phone over a soft gradient glow, then a big sans + serif-italic statement with side text and three columns, then a full-bleed gradient band |
| Pins 01, flowing gradient ribbons (white and black versions) | The hero effect: silky ribbons, red-orange into blue, slow bending motion; the black version for the closing band |
| Pin 06, Moonsight "Everything in one place for you" | Pale grey studio canvas, calm large type, orange as the one hot accent, thin rule lines with small labels |

### Colour palette (final)
| Role | Hex | Usage |
| --- | --- | --- |
| Primary | #0E0E10 | headlines, dark buttons, closing band |
| Accent | #FF5A1F | ribbon core, highlights, prices, focus ring |
| Secondary | #3557F6 | ribbon edge, small links on dark |
| Background | #F4F4F2 | page canvas |
| Surface | #FFFFFF | cards, phone frame bezel highlights |
| Text Secondary | #67676E | body, meta (passes 4.5:1 on both backgrounds) |

### Typography (final)
- Headlines and UI: **Geist** 500–600, tight tracking (−0.035em on display sizes)
- Accent phrase: **Instrument Serif** italic, one phrase per heading at most

### Key patterns
1. **Phone hero:** a CSS phone frame (no hand photo) playing his best clip, centred over the WebGL silk ribbon; two smaller clips sit behind it, offset (no tilt).
2. **Statement block:** big two-tone headline left, short paragraph right, three plain columns under a thin rule.
3. **Pill buttons:** dark solid + light outline. No glass on flat backgrounds (rule from `00-WHEN-TO-USE-LIQUID-GLASS.md`).

### Mood keywords
fluid | clean | premium | warm

### What to avoid
Dark-everything, gold, glass on white, scrapbook textures, more than one effect, emoji icons, violet.

## Effect
One effect: the silk ribbon (hand-written WebGL fragment shader, ~2 KB). Light version in the hero,
dark version in the closing band (same effect, two canvases, max 2 contexts). Pauses off-screen and
in hidden tabs, DPR capped at 1.5, static frame under `prefers-reduced-motion`.

## Motion
Hero entrance: fade-rise, 700 ms, ease-out, 80 ms stagger, once. Hover: buttons step 2px and press,
reel cards lift 4px, photos zoom 1.03 in frame. No scroll fade-ins on every card; no tilt.
