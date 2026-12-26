# v2 sound: realistic and dark

**Why:** the painted version still plays the pixel game's 22 synthesized beeps. The sound should match the art.

**Agreed:** realistic and dark, made from recordings rather than synthesized. The pixel classic (`Main.html`) stays as it is. Every sound can be heard on a page of its own before any of it goes into the game.

## What the player hears
- **Combat:** blades, axes, blunt weapons, bows and claws differ, and no two hits in a row are the same. Crits and kills land harder.
- **Monsters:** each family has a voice for noticing you, attacking, being hurt and dying. Dragons draw breath a turn before they breathe.
- **Magic:** fire, frost, lightning, holy, necrotic, arcane, acid, poison and healing are told apart by ear.
- **Place:** rooms echo by biome, sounds come from where they happen, footsteps follow the floor, and each biome has a constant background.
- **Music:** one theme per biome, crossfading into combat and back to where it left off; separate themes for bosses, Vol'tharix, the merchant and the title.
- **Controls:** music, effects and background sliders; mute is remembered.

## Constraints
- Works offline and never waits for a sound: until the recordings have loaded, the old synthesized effect plays.
- About 10 MB in total. MP3, because every browser decodes it.
- Sound never touches the seeded random numbers, so daily runs stay the same for everybody.
- Only CC0, BSD, MIT or CC BY-SA recordings, credited in `THIRD-PARTY.md`. CC BY-SA applies to those recordings and our edits of them, not to the game's code.

## Approaches
1. **Recordings, one small file per sound (picked).** Closest to the art, and one sound can be swapped without touching the rest. Costs the download.
2. **Better synthesis.** Nearly free to download, but never sounds like steel or a throat.
3. **Recorded effects, synthesized music.** Smaller, but the music would be the weakest part of the game.

Music is existing composed tracks, not something new generated for the game. Claude cannot judge sound by ear, so taste is settled on the listening page.
