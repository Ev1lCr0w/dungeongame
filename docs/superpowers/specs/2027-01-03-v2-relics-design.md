# v2: relics, something to save for in New Game+

**Why:** a New Game+ hero already owns the best gear, so gold piles up. Test runs ended with about 6,000 to spend and nothing to buy.

**Approaches:** relics that change how you play (picked); gear past +3 (only bigger numbers); trophies (nothing to play with).

**Design**
- Eight relics, sold only in New Game+, on their own tab at the merchant. Three are on offer, the same three all run, at 1,500, 2,500 and 4,000 gold. Most runs can afford two.
- Two can be worn at once, changed in the pack between fights. They are kept from one New Game+ to the next, and each run offers ones you do not own.
- They cost gold even under the Blood Price curse.
- A relic that needs a tool is only offered to a hero who has that tool.

| Relic | What it does |
|---|---|
| Long Chain | The Hookshot reaches twice as far, and you strike the foe at the end of it |
| Ember Heart | Fire never harms you, and a turn begun in it mends 6% of your health |
| Miser's Crown | 2 more damage for each 500 gold carried, up to 20 |
| Grave Bell | What you kill bursts: 4d8 and your level to every foe beside it |
| Wayfarer's Boots | First turn of a fight: twice the movement, through foes, no free hits against you |
| Bottomless Satchel | Bombs come back at the start of each fight, and blasts never hurt you |
| Mirror Shield | The first spell or breath to hit you each fight does half damage and is sent back in full |
| Drowned Hourglass | Once a floor, in a fight, take back your last turn and all that followed |

**The hourglass** keeps the last two turns in memory as they began, packed the way a save is (`packGame`, `takeUp`). They are not written to the save, so a reload in the middle of a fight leaves nothing to take back until the next turn.

**Balance:** the aim was no more than 75% of New Game+ runs won by the test players. They won 174 of 273 without relics, and 127 of 208 with relics bought or given.

**Files:** `relics.js`, with hooks in `combat.js`, `game.js`, `puzzles.js`, `powers.js`, `shop.js`, `pack.js`, `sheet.js` and `battlefield.js`.

**Not in scope:** harder foes in later New Game+ runs, `Main.html`.
