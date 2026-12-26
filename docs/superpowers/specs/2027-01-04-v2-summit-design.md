# v2: a climb through New Game+

**Why:** the fourth New Game+ was won as often as the first (63% and 64% by the test players). Foes did grow by 45% health a run, but levels, relics and curses' rewards kept pace, and there was nothing new to meet.

**Approaches:** a gentle slope with one new threat a run (picked); numbers only (longer, not more interesting); random modifiers (hard to balance, and the curses already do that).

**Design**
- Each run past the first adds 6% health, 3 damage and 1 to hit, on top of what was there. All growth stops at New Game+5.
- `G.rules` holds the climb a run was begun with, so a run already under way does not change.

| Run | Threat | Reward |
|---|---|---|
| 2 | Your Shade guards the stairs on floor 8, with your face and what you won with | A relic you do not own, or 2,500 gold |
| 3 | A fight that reaches its fourth round draws the nearest group, heard a turn before it arrives. Once a fight, floors 6 to 9, never while a guardian fights | Those who join carry double gold |
| 4 | Vol'tharix steals a worn relic as his fight begins, if a soul jar is whole. Breaking a jar returns it, and so does the last jar going dark | Three relics worn at once |
| 5 | Nothing new | The deed Unbroken Circle |

**The Shade** is measured against you as it is met: 1.2 times your health, two blows a turn, and one trick by class every third turn, shown a turn ahead. It uses up to two of the relics you wore. The Grave Bell is left out, as it would do nothing for it.

**Balance** (test players, heroes not selected by earlier wins, Shade tuned along the way): run 2 won 94 of 142, run 3 16 of 30, run 4 98 of 243, run 5 61 of 144.

**Not in scope:** the first New Game+, the normal game, `Main.html`.
