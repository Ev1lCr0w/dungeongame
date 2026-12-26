# Third-party assets

The MIT license in [LICENSE](LICENSE) covers this project's own code, text and art. These parts come from others and keep their own terms:

| Asset | Used in | Terms |
|---|---|---|
| `tiles.png`: [Dungeon Tileset II](https://0x72.itch.io/dungeontileset-ii) by 0x72 | Original version | CC0 1.0 (public domain) |
| `v2/fonts/`: Alegreya, Alegreya SC, Grenze Gotisch | v2 | SIL Open Font License 1.1 (texts in that folder) |
| `v2/audio/`: recordings, layered and re-levelled by `tools/build-sounds.py` | v2 | see below |
| Cinzel, Crimson Text | Original version, loaded from Google Fonts and not included here | SIL Open Font License 1.1 |

## Recordings in `v2/audio/`

Every file was trimmed, re-levelled and saved as MP3; most effects layer or re-pitch several recordings. `tools/build-sounds.py` lists exactly which source goes into which file, by the letter in front of its name.

| Letter | Source | Terms |
|---|---|---|
| `f`, `m` | [Flare](https://flarerpg.org) (fantasycore): sounds by Brandon Morris, Justin Jacobs and rubberduck, voices by Brandon Morris and Holly Daniel, music by Brandon Morris and remaxim. © Clint Bellanger and others | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `i`, `r`, `u` | [Kenney](https://kenney.nl): Impact, RPG and Interface sounds, and dice from Casino Audio | CC0 1.0 |
| `o`, `s` | Authors on [OpenGameArt](https://opengameart.org) and [Freesound](https://freesound.org) (via FSD50K), collected in [game-sound-effects](https://www.npmjs.com/package/game-sound-effects) | CC0 1.0 |
| `p` | [Sonic Pi](https://sonic-pi.net) samples by Exsomniel, EcoDTR, kaligari and AlaskaRobotics | CC0 1.0 |
| `d` | [Freedoom](https://freedoom.github.io), © 2001-2024 Contributors to the Freedoom project | BSD 3-Clause, below |
| `x` | "Battle Theme A" by cynicmusic, slowed (`music-lich.mp3`) | CC0 1.0 |

**Files in `v2/audio/` that contain a Flare recording are adaptations of it and are offered under CC BY-SA 3.0.** That covers those files only, not the game's code or art.

<details><summary>Freedoom licence (BSD 3-Clause)</summary>

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

  * Redistributions of source code must retain the above copyright
    notice, this list of conditions and the following disclaimer.
  * Redistributions in binary form must reproduce the above copyright
    notice, this list of conditions and the following disclaimer in the
    documentation and/or other materials provided with the distribution.
  * Neither the name of the Freedoom project nor the names of its
    contributors may be used to endorse or promote products derived from
    this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS “AS
IS” AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED
TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A
PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER
OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

For a list of contributors to the Freedoom project, see the file
CREDITS.

</details>

Not affiliated with, endorsed by, or sponsored by Wizards of the Coast or Hasbro. The rules are inspired by the d20 system.
