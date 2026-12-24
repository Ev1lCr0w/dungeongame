# v2 Painted Graphics Implementation Plan

**Goal:** ship `v2.html`, the same game with entirely new painted visuals.
**Spec:** `docs/superpowers/specs/2026-12-24-v2-painted-graphics-design.md`

| File | Responsibility |
|---|---|
| `v2.html` | markup only |
| `v2/game.js` | game rules, copied from `Main.html` with drawing code removed |
| `v2/paint.js` | brush toolkit: shaded parts, finishing pass, bake cache, noise |
| `v2/figures.js` | humanoid rig: heroes, gear, humanoid monsters, lich |
| `v2/beasts.js` | dragons, rat, bat, wraith, mimic, wolf |
| `v2/things.js` | items, props, doors, UI icons; emoji-to-icon replacement |
| `v2/world.js` | biome textures, tiles, wall dressing, light map |
| `v2/render.js` | frame loop, entities, effects, minimap, title scene |
| `v2/style.css`, `v2/fonts/` | interface |
| `tests/v2-smoke.js` | Playwright checks |

- [ ] Extract rules into `v2/game.js`; test that rule functions are byte-identical to `Main.html`
- [ ] Brush toolkit and figures; review in a contact sheet
- [ ] Items, props, icons
- [ ] World textures, lighting, renderer
- [ ] Interface, title, settings, offline cache, README

**Review focus (each has a check in `tests/v2-smoke.js`):** every floor 1-10 renders without errors;
save and continue; phone-sized screen; every monster, item and prop has a painting; clicks hit the right tile when zoomed;
v2 and v1 saves do not touch each other; no emoji left in the interface.
