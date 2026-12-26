# v2: a dungeon worth looking at

**Why:** next to the new characters, the rooms looked flat. One brick floor in every room, thin plain walls, even light, the same grey furniture on ten floors, and nothing moving but dust.

**Approaches:** compose rooms out of carved pieces in the game's own paint code (picked); drawn picture files (a big download, and they would not match the figures); a 3D floor (a new engine, heavy on phones).

**Design**
- Four kinds of stone, one for each part of the dungeon: flagstones, rounded cobbles, six-sided basalt, chequered marble. Each room gets a border, and often a rug or a large piece in the middle.
- Walls stand almost two tiles high where the floor behind is unknown, and go short where it is known, so they never hide anyone. About 30 pieces hang or stand on them. A wall with a secret behind it is dressed like any other, so nothing gives it away.
- Every prop, door, trap and stair is carved with the same brush as the figures.
- Lamps, lava, fungus and windows light the stone. Lamps cast shadows. Mist, drips, grit, moths and fireflies come from `Math.random`, never the dungeon's dice.
- Things to read at a glance (hero, foes, traps, items, stairs) stay brighter than the scene.
- Speed: the still parts of a floor are kept in squares of 6 by 6 tiles and copied. The rest of a floor's art is carved a piece at a time while you play. Low effects drops mist, shafts and small life.

**Files:** `ground.js` stone, `halls.js` walls and squares, `masonry.js` wall and floor pieces, `props.js` furniture, doors, traps, `air.js` everything that drifts.

**Not in scope:** rules, balance, saves, `Main.html`.
