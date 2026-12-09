# Design System: Gabriel Kirmelashvili, UGC Portfolio · "Glass Reel"

Source of truth for every design decision. Chosen by Gabriel on 2026-12-09 from the moodboard
(directions A/B/C). Built with the design-master skill: Gabriel's design library recordings
(liquid glass tab bar, gooey text morph), component prompt 01 (Glass Folder Cards), the UI/UX Pro Max
engine (style match: Liquid Glass) and the Vercel interface rules.

## Direction
Dark and cinematic. His own videos are the background of everything; every control is a piece of
liquid glass floating on top. Video-first because brands open the link from Instagram on a phone.

## Colour tokens (editable in Admin → Site settings → Design)
| Token | Default | Use |
| --- | --- | --- |
| `--bg` | `#0A0A0C` | page background |
| `--surface` | `#16161A` | card fallback when glass is unsupported |
| `--text` | `#F4F1EA` | text |
| `--gold` | `#E8B04B` | surname, buttons, prices, highlights |
| `--rec` | `#FF4D3D` | the pulsing "Open for projects" dot |

## Type
| Role | Font |
| --- | --- |
| Display | Instrument Serif (italic for the gold accent words) |
| UI and body | Inter Tight 400–700 |

## Glass
- `.glass`: 8 % white, `blur(22px) saturate(1.7)`, 1px white rim, inner top highlight, soft drop shadow.
- `.lens`: real refraction (`backdrop-filter: url(#lg-refract)`, an SVG displacement map) in Chromium; frosted elsewhere; solid under `prefers-reduced-transparency`.
- Glass only sits over something with depth: video, photos, or the soft gold/teal light behind Rates and Reviews.

## Moments
| Moment | Where | Source |
| --- | --- | --- |
| 0–100 % loader, GK mark docks into the nav | first visit per session | Planet Jumping idea |
| Silent montage of his clips | hero | his own videos |
| Gooey word morph ("UGC Creator for Fashion → Tech → …") | hero | recording 04 |
| Liquid glass lens on a spring | video filters, phone tab bar | recording 01 |
| Glass Folder Cards (React island) | photos | component prompt 01, code unchanged |

## Motion rules
- Spring lens: stiffness 380, damping 28, stretches up to 8 % while moving; lands instantly when frames stall.
- Gooey morph: 1 s morph, 1.4 s hold; pauses off-screen and in hidden tabs; skips to crisp words when frames stall.
- Reduced motion: no loader, no montage (posters stay), fades instead of morph and spring.
- Phones load only two hero clips; data-saver loads none.
