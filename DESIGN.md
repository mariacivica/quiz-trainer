# DESIGN.md — Iterum

Direction: **colourful and friendly**, like a learning app but with its own identity: warm cream background, teal as the action colour, yellow for highlights and "pressable" buttons with a solid bottom edge.

## Colour

| Token            | Light     | Dark      | Role                                              |
| ---------------- | --------- | --------- | ------------------------------------------------- |
| `--bg`           | `#FFF8EE` | `#17141F` | Page background (warm cream)                      |
| `--surface`      | `#FFFFFF` | `#221E2C` | Cards, questions                                  |
| `--surface-2`    | `#FFF2E0` | `#2B2638` | Options, chips, inputs                            |
| `--border`       | `#EEDFC9` | `#3A3449` | 2px borders                                       |
| `--text`         | `#2B2733` | `#F5F1EA` | Main text                                         |
| `--text-muted`   | `#6F6878` | `#B3ABBE` | Secondary text                                    |
| `--primary`      | `#077468` | `#2CC9B2` | Primary buttons, links, selection                 |
| `--primary-deep` | `#054E45` | `#1A9A87` | Button "floor" (raised effect)                    |
| `--on-accent`    | `#FFFFFF` | `#0F2A26` | Text on action colours (buttons, selected letter) |
| `--sun`          | `#FFC23D` | `#FFC23D` | Focus ring, flagged doubts, highlights            |
| `--success`      | `#1F7A1D` | `#58D455` | Correct                                           |
| `--danger`       | `#BE2F38` | `#FF6B72` | Wrong                                             |
| `--warning`      | `#8A5200` | `#FFB648` | Warnings, due for review                          |

Subjects (assigned in order, then repeated): coral `#FF6B57`, sky `#2E9CEB`, sun `#F0A21A`, raspberry `#E2457A`.

Contrast: all text meets WCAG AA (≥ 4.5:1) in light and dark themes, checked with axe-core. In dark mode, text on action colours is dark (`--on-accent`) because white does not reach the minimum.

## Typography

- Family: **Nunito** (rounded and friendly), falling back to `ui-rounded`/`system-ui` when offline.
- Scale: 12 · 14 · 16 (body) · 18 (question text) · 22 · 28 · 36 px.
- Weights: 600 for body and secondary buttons, 800 for headings and primary buttons, 900 for big numbers.

## Spacing and shape

- 4px scale: 4 · 8 · 12 · 16 · 24 · 32 · 48. Content width: 1120px.
- Radii: 12px (controls), 20px (cards), 999px (pills).
- Depth: no blurry shadows; a solid `0 4px 0` edge on buttons and interactive cards that sinks when pressed.

## Components

- **Primary button**: `--primary` background, white 800 text, `--primary-deep` edge; hover lifts 1px, active sinks; yellow focus ring.
- **Secondary button**: white, 2px border, `--border` edge.
- **Answer option**: card with a 2px border and the letter in a "key"; green with a green edge when correct, red when wrong.
- **Subject card**: top stripe and icon tile in the subject colour.
- **Badges**: soft background in the colour of their role, 700 text.
- **Language switch (ES / EN)**: segmented pill in the header; the active language uses `--primary`.

## Icons

A single set of line SVG icons (2px stroke, Lucide style) for subjects. No emoji in the interface.

## Accessibility

- Real controls: chips and mode cards are `<button>` elements with `aria-pressed`; groups have `role="group"` and a label.
- Yellow (`--sun`) focus ring on every interactive element, plus a "Skip to content" link.
- Focus moves to the new view or question stem when they change; after answering in study mode it moves to "Next".
- An `aria-live` region announces marking, the final mark and flagged doubts.
- `<html lang>` follows the selected language; each language button declares its own `lang`.
- `prefers-reduced-motion`: no animations or transitions.
