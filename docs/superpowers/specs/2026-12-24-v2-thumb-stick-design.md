# v2 floating thumb stick

**Why:** the fixed touch keypad moves one tile per tap, drops taps made mid-turn, covers the map and has to be looked at to be used.

**Approaches:** floating stick (picked: nothing on screen until touched, no aiming for it); stick fixed in a corner (easier to spot, still covers the map); keep the keypad and add hold-to-repeat (still covers the map).

**Design**
- Exploring on touch: put a thumb down anywhere on the map and drag. A ring and knob appear under it.
- Hold to keep walking; slide to turn; lift to stop. Four directions, tile by tile.
- Small dead zone in the centre; near-diagonal drags keep the current direction.
- A quick tap still walks or interacts as before.
- Walking stops when a foe appears, on damage, and when dialogue or a panel opens. Doors, chests and foes trigger once per push.
- Fights keep tap-to-preview, tap-to-confirm; no stick.
- The keypad goes, with its wait button (End turn does the same).
- A brief "drag to move" hint is shown the first time.

**Not in scope:** `Main.html`, mouse and keyboard controls.
