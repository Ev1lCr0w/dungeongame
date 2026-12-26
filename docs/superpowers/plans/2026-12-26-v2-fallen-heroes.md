# v2 Fallen Heroes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A hero who dies waits, risen, on the floor where they fell, and the death screen sends the player back for them in one tap.

**Architecture:** One new file, `v2/fallen.js`, owns the record of the dead, the risen foe and its seven tricks, its room and the spoils. The rest of the game calls into it from the places where mini-bosses and deep monsters already hook in. The death screen stays in `doom()`.

**Tech Stack:** Plain browser JavaScript with shared globals, `localStorage`, Playwright checks. No dependencies.

**Spec:** `docs/superpowers/specs/2026-12-26-v2-fallen-heroes-design.md`

## Global Constraints
- `Main.html` is not touched. An existing function that v2 changes must be named in `CHANGED` in `tests/v2-smoke.js`.
- Dailies never contain a risen hero, and their dungeon does not change by a single tile.
- One risen hero to a floor, floors 1–9. A death on floor 10 waits on 9.
- The risen hero's strength comes from the current run's floor, difficulty and New Game+ level, never from the old hero.
- Every trick shows on screen a turn before it lands.
- Names typed by players go through `plain()` before they reach `innerHTML`.
- Every new script goes in both `v2.html` and `ASSETS` in `sw.js`, and `CACHE` is raised once, in Task 5.
- Checks are added to `checks` in `tests/v2-smoke.js` with names starting `fallen:`. Run them with `node tests/v2-smoke.js fallen`.

## Review Focus
- The page closes between the win and the choice of gear: the choice is offered again on return. (Task 4)
- The fallen list in storage is damaged or half-written: the game starts and plays as if there were none. (Task 1)
- The run was taken over by another tab and dies here: no risen copy of a hero who is still alive. (Task 1)
- The final blow also levels the hero up: both panels appear, one after the other. (Task 4)
- A floor with no space for the side room: the hero is still there, and the stairs can still be reached. (Task 2)

### Task 1: Remembering the dead
**Files:** Create `v2/fallen.js` (loaded after `runs.js`); modify `v2.html`, `sw.js`, `v2/game.js` (`doom`); test `tests/v2-smoke.js`

**Interfaces — produces:**
- `FALLEN_KEY = 'dreadlich_v2_fallen'`, holding `{[floor]: Fallen}`
- `Fallen = {id, name, race, cls, sex, diff, floor, by, look:{weapon,shield,armor,helm,cloak,boots}, prizes:[names, at most 3], items:{name: definition}}`. `race` and `cls` are ids, `by` is what killed them, `look` has the shape `heroFigure` takes, `items` defines each prize for later runs.
- `rememberFallen() -> Fallen|null`: called by `doom()` before `clearSave()`. Null if `STALE` or the save is refused.
- `fallenOn(floor) -> Fallen|null`, `layToRest(id)`

Prizes are worn gear except the class's starting weapon, ordered legendary, rare, common, then by `+N`. When a floor already holds someone, prizes are the best three of both.

- [ ] **Step 1: Failing checks**
  - `fallen: a death is kept with its gear`: on floor 4 with `Iron Helm` and a legendary `Tower Shield` worn, call `doom()`. `fallenOn(4)` has the hero's name, class and look; `prizes[0]` is the shield; `items` defines both.
  - `fallen: floor 10 waits on 9`: `fallenOn(9)` is set, `fallenOn(10)` is null.
  - `fallen: a newer death takes over`: two deaths on floor 3 with two prizes each. The second name is kept, with three prizes, best first.
  - `fallen: bad records do no harm`: for each stored value `'{'`, `'[]'`, `'{"3":{}}'` and `'{"3":{"cls":"nobody"}}'`, `fallenOn(3)` is null and a new game starts.
  - `fallen: not from an overtaken tab`: with `STALE={name:'x'}`, `doom()` keeps nothing.
- [ ] **Step 2:** Run `node tests/v2-smoke.js fallen`. All fail: `fallenOn is not defined`.
- [ ] **Step 3:** Implement. `fallenOn` checks the race, class, name and prize list before returning a record.
- [ ] **Step 4:** Run again. All pass.
- [ ] **Step 5:** Commit `Remember where heroes fall, and what they wore`.

### Task 2: The risen hero waits
**Files:** Modify `v2/fallen.js`, `v2/puzzles.js` (`LAYOUT`, `SIZE`, door marks, the entry message), `v2/game.js` (`loadFloor`), `v2/combat.js` (`noticeCheck`), `v2/render.js` (`monArt`, `figureOf`, `drawEnemy`), `v2/voices.js`; test `tests/v2-smoke.js`

**Interfaces:**
- Consumes: `fallenOn`, `layToRest`
- Produces: `MONSTERS.risen`; `spawnRisen(f: Fallen, x, y) -> enemy`; `layFallen(floor)`; `wakeRisen(e)`. The enemy carries `risen: Fallen`, `boss: true`, `undead: true`, `kneel: true`, and `name` as `Risen <name>`.

Decisions:
- `layFallen` runs in `loadFloor` after `layPuzzles` and before pits, and returns at once if `G.daily`. It also registers `items` in `ITEMS`, so that saves carry them.
- The room is a new `addRoom` kind, `'risen'`, size `[5,5]`, then `[4,4]`. It never locks or seals. Its door mark is a kneeling figure in pale green, `#8dffb8`.
- With no space, they kneel in the room farthest from both the hero and the stairs, on a tile that does not cut the floor in two (as `layPits` checks).
- Kneeling uses `asleep` with `sleepTurns=1e9`. They wake when the hero is within 2 tiles and in line of sight, or when damaged. Waking starts an ordinary fight, with no surprise on either side.
- Starting numbers for floors 1–9: health `[22,34,48,66,88,115,150,180,215]`, armour `12+floor/2`, attack `3+floor`, experience and gold as `spawnMini`. Damage dice: `1d6` on floors 1–3, `1d10` on 4–6, `2d8` on 7–9, plus the usual `bonusDmg`. Health times 1.2 on Hardcore and `1+.45*ng` in New Game+. Task 5 tunes these.
- They are drawn with `heroFigure`, at normal size, with a pale green glow. They use the zombie's voice.

- [ ] **Step 1: Failing checks**
  - `fallen: waits on the right floor`: with a record on floor 4, floors 3 and 5 have nobody `risen` and floor 4 has exactly one, over 20 layouts of each.
  - `fallen: never in a daily`: with records on all nine floors, `MAP`, `ENEMIES`, `ITEMS_ON` and `DOORS` for daily floors 1–9 match those with no records.
  - `fallen: always there, never in the way`: over 40 layouts of each floor 1–9, and again with `carveRoom` returning null, one risen hero is present and the stairs can be reached without passing them.
  - `fallen: strength is this run's`: records of a level 1 and a level 17 hero on the same floor give the same health, armour and attack.
  - `fallen: kneels until you come close`: at 3 tiles, asleep and no `FIGHT`; at 2 tiles, awake and in a fight; damaged from 6 tiles, awake.
  - `fallen: survives a save`: save and load on that floor. They still kneel, their look is the same, and every prize is in `ITEMS`.
- [ ] **Step 2:** Run. They fail.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again, with `node tests/v2-smoke.js daily` alongside. All pass. Look at a screenshot of the door, the kneeling hero and the fight.
- [ ] **Step 5:** Commit `The fallen wait where they died`.

### Task 3: Seven tricks
**Files:** Modify `v2/fallen.js`, `v2/combat.js` (`planFor`, `planTag0`, `foeTurn`, `refreshView`, `provoke`, `areaAttack` words), `v2/deep.js` (`gone`), `v2/game.js` (`damageEnemy`); test `tests/v2-smoke.js`

**Interfaces:**
- Consumes: enemies with `risen`
- Produces: `risenPlan(e) -> plan|null`; `risenAct(e, plan, cb) -> boolean`, true if handled, called beside `miniAct`

A trick comes every second turn when its condition holds. Otherwise they fight plainly: Ranger and Wizard use the `shoot` plan at a distance, the rest walk up and strike.

| Class | Plan | When | What happens |
|---|---|---|---|
| fighter | `{k:'twice'}` | beside you | Does not move. Two attacks if you are still beside them |
| barbarian | `{k:'sweep',tiles}` | beside you | Hits the ring around them |
| rogue | `{k:'vanish'}`, then `{k:'ambush',tiles}` | in sight | `veiled`: cannot be seen or targeted for a turn. Then hits a 3×3 marked around you, and reappears next to it |
| ranger | `{k:'volley',tiles}` | in sight, 2+ tiles away | Hits a line of 8 tiles through where you stood |
| wizard | `{k:'blaze',el:'fire',tiles}` | in sight | Hits a 3×3 around where you stood, and leaves fire |
| cleric | `{k:'pray'}` | below 60% health, at most every third turn | Heals 20% of full health. Any damage first breaks it, and the turn is lost |
| paladin | `{k:'smite'}` | beside you | Does not move. One attack for double damage if you are still beside them |

While `twice`, `sweep` or `smite` is planned, leaving does not provoke a free hit. Otherwise stepping away would not be the answer the spec promises.

- [ ] **Step 1: Failing checks**
  - `fallen: every trick shows first`: for all seven classes, the plan is set and `planTag` names it on the player's turn before it lands. Tiled plans fill `VIEW.tele`.
  - `fallen: every trick can be beaten`: with attack rolls forced to hit, stepping away, off the tiles, or striking the praying Cleric means no damage from the trick and no healing. Standing still takes the damage, or lets the Cleric heal.
  - `fallen: stepping away from a wind-up is free`: no blow on leaving `twice`, `sweep` or `smite`; one blow on leaving a plain `melee`.
  - `fallen: the rogue comes back`: while `veiled`, clicks and spells cannot target the Rogue. After the ambush the Rogue stands on a free floor tile, also when every tile around the hero is blocked.
- [ ] **Step 2:** Run. They fail.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again, with `node tests/v2-smoke.js` for the full set in the background. All pass.
- [ ] **Step 5:** Commit `Give each risen hero a trick of their class`.

### Task 4: Spoils and the death screen
**Files:** Modify `v2/fallen.js`, `v2/game.js` (`killEnemy`, `loadGame`, `doom`, `startGame`), `v2/style.css`; test `tests/v2-smoke.js`

**Interfaces:**
- Consumes: `layToRest`, `rememberFallen`, `askFirst(key, go, what)`, `QUICK_NAMES`
- Produces: `risenDown(e)`, called by `killEnemy`; `offerSpoils()`; `goAfter(f: Fallen)`

Decisions:
- `risenDown` clears the record and sets `G.spoils = Fallen`, which is saved with the run. `offerSpoils` waits for other panels to close, as `askOwed` does, and runs again from `loadGame` while `G.spoils` is set.
- One card per prize, each with its description. With no prizes, one Rare piece from `ELITE_GEAR` goes straight to the pack. A fall into a pit counts as a win.
- `goAfter` starts an ordinary run with the same class, lineage, sex and difficulty, a name from `QUICK_NAMES` other than the fallen one's, and new rolls. It goes through `askFirst(SAVE_KEY, …)`.
- Death screen text, after the "slain by" line: `<name> will not lie still. They wait on floor <n>, wearing your <best prize>.` With no prizes, it ends after the floor. Buttons: `Go after <name>`, `Someone new` (straight to hero creation), `Share`.
- If `rememberFallen()` returned null, that line is left out and the first button reads `Go again`.

- [ ] **Step 1: Failing checks**
  - `fallen: a win gives one piece, once`: choose the second of three prizes. The pack has it and not the others, `fallenOn` is null, and a reload brings back neither the foe nor the offer.
  - `fallen: the choice survives a closed page`: save and reload after the kill, before choosing. The offer returns.
  - `fallen: level-up and spoils both appear`: give enough experience to level on the kill. Both panels show in turn, and `busy` ends false.
  - `fallen: nothing worn leaves something rare`: the pack gains one item of rarity `rare`.
  - `fallen: one tap to go after them`: from the death screen, one click gives a level 1 hero on floor 1 with the same class, lineage, sex and difficulty, another name, and `G.daily` false. After a daily death with an ordinary run saved, it asks first and that run is intact.
  - `fallen: no promise without saving`: with `localStorage.setItem` throwing, the screen has no "will not lie still" and offers `Go again`.
  - `fallen: the death screen fits`: iPhone SE and iPhone 13, both ways up, with a 16-letter name and the longest legendary item name. All three buttons are on screen without scrolling.
  - `fallen: names are not markup`: a hero called `<img src=x>` adds no `img` to the death screen, the spoils or the messages.
- [ ] **Step 2:** Run. They fail.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. All pass. Look at screenshots of the death screen and the spoils on a phone.
- [ ] **Step 5:** Commit `A death leaves something to go back for`.

### Task 5: Fair fights, and finishing
**Files:** Create `tests/v2-fallen-odds.js`; modify `v2/fallen.js` (numbers only), `README.md`, `sw.js`

**Interfaces:** `node tests/v2-fallen-odds.js [fights per pairing]` prints win rates by floor and by risen class.

The script plays real fights in Chromium with timers shortened, four pages at a time, in about a minute. The hero is rested, on Normal, wearing class gear plus one Rare piece from floor 4, with two healing potions and no Vial of Revive. Their level comes from the experience on the floors before. The bot steps out of tricks when it can, strikes the praying Cleric, and drinks below 35% health.

- [ ] **Step 1:** Write the script. Run it with the starting numbers and keep the output.
- [ ] **Step 2:** Tune the floor numbers and trick damage until each floor and each risen class sits at 75–85%, and no hero class falls below 60%. Confirm with a longer run of at least 200 fights per floor.
- [ ] **Step 3:** Run `node tests/v2-smoke.js` in full. All pass.
- [ ] **Step 4:** Add a short "When you fall" section to the README, and raise `CACHE` to `dreadlich-v34`.
- [ ] **Step 5:** Commit `Tune the risen, and say so in the README`. Push.
