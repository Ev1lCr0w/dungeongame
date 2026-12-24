# v2: dark painted graphics

**Why:** the game plays better than it looks. v2 replaces every visual and leaves the rules alone.

**Goals**
- Own page (`v2.html`); the current game (`Main.html`) stays untouched and playable. Own save slot.
- Tiles drawn at double size (52 units), a little less on phones. Sharp on high-density screens.
- Every hero class, monster, item and prop drawn fresh. No emoji on the map. Weapon, shield, armor, helm, cloak and boots show on the hero.
- Each dragon type has its own look. Vol'tharix is a towering robed boss who changes with his three phases.
- Real torchlight: walls and closed doors cast shadows; fire, spells and lava light the room.
- Four biomes with their own floors, walls and dressing.
- Stronger spell, hit and death effects. Title, hero creation, side panel and icons match.
- Works offline; smooth on phones; "low effects" setting.

**Non-goals:** changes to rules, balance, controls or sound.

**Approaches**
- *Dark painted* (chosen): smooth gothic figures with rim light. Biggest change; loses the retro feel.
- *Detailed pixel art*: keeps the charm, less dramatically new.

**How (my calls):** all art is painted by code on Canvas 2D: no image files, no libraries, no build step.
Figures are baked once into cached canvases, then lit each frame by a low-resolution light map.
Avoid `ctx.filter` (missing in older Safari) and per-frame `shadowBlur` (slow on phones).
Visual effects use `Math.random`, never the seeded `RAND`, so drawing cannot disturb the Daily Challenge.
