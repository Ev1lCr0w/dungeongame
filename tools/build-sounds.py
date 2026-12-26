#!/usr/bin/env python3
"""Casts, layers and levels the recordings in v2/audio, and writes v2/sounds.js.

  python3 tools/build-sounds.py SOURCES [only-this-prefix]

SOURCES holds: flare/ (mods/fantasycore from Debian's flare-game), gse/ (public/sounds from the npm
package game-sound-effects), fdoom/ (the DS* lumps of freedoom2.wad as .wav), pi/ (sonic-pi-samples)
and battle_theme_a.mp3 (cynicmusic, from the npm package @netforge/asset-library-files).
Needs numpy, scipy and ffmpeg. Credits are in THIRD-PARTY.md."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
SRC = sys.argv[1]; ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'v2')

def path(s):
    k, n = s.split(':')
    return {'f': f'{SRC}/flare/soundfx/{n}.ogg', 'o': f'{SRC}/gse/opengameart/{n}.mp3', 's': f'{SRC}/gse/freesound/{n}.mp3',
            'r': f'{SRC}/gse/rpg-audio/{n}.mp3', 'i': f'{SRC}/gse/impact-sounds/{n}.mp3', 'u': f'{SRC}/gse/interface-sounds/{n}.mp3',
            'd': f'{SRC}/fdoom/DS{n}.wav', 'p': f'{SRC}/pi/{n}.flac', 'm': f'{SRC}/flare/music/{n}.ogg', 'x': f'{SRC}/{n}'}[k]

@lru_cache(None)
def load(s, ch=1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path(s), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).reshape(-1, ch).astype(np.float64)
    return a / (np.abs(a).max() + 1e-9)

def db(x): return 10 ** (x / 20)
def cut(a, kind, f): return sosfilt(butter(2, f, kind, fs=SR, output='sos'), a, axis=0)
def trim(a):
    e = np.abs(a).max(axis=1); on = np.where(e > db(-42) * e.max())[0]
    return a[max(0, on[0] - 60):on[-1] + 600]

# one layer: 'source' or ('source', {pitch in semitones, g in dB, at, start, dur, lp, hp, rev, fade in, out})
def layer(l):
    s, o = (l, {}) if isinstance(l, str) else l
    a = trim(load(s))
    a = a[int(o.get('start', 0) * SR):]
    if 'dur' in o: a = a[:int(o['dur'] * SR)]
    if 'pitch' in o:
        r = 2 ** (o['pitch'] / 12); t = np.arange(0, len(a) - 1, r); a = np.interp(t, np.arange(len(a)), a[:, 0])[:, None]
    if o.get('rev'): a = a[::-1]
    if 'lp' in o: a = cut(a, 'low', o['lp'])
    if 'hp' in o: a = cut(a, 'high', o['hp'])
    a = a / (np.abs(a).max() + 1e-9)
    n = len(a); fi = min(n, int(o.get('fade', .002) * SR)); fo = min(n, int(o.get('out', .03) * SR))
    a = a.copy(); a[:fi] *= np.linspace(0, 1, fi)[:, None]; a[n - fo:] *= np.linspace(1, 0, fo)[:, None]
    return int(o.get('at', 0) * SR), a * db(o.get('g', 0))

def mix(layers):
    L = [layer(l) for l in layers]; out = np.zeros((max(at + len(a) for at, a in L), 1))
    for at, a in L: out[at:at + len(a)] += a
    return out

# loudness of the loudest tenth of a second, so short and long sounds sit together
def level(a, want):
    w = min(len(a), SR // 10); p = np.convolve((a ** 2).mean(axis=1), np.ones(w) / w, 'valid').max()
    a = a * db(want) / (np.sqrt(p) + 1e-9)
    return np.where(np.abs(a) > .5, np.sign(a) * (.5 + .24 * np.tanh((np.abs(a) - .5) / .24)), a)   # soft, and leaves room for the encoder

def save(a, name, *args):
    f = os.path.join(OUT, 'audio', name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(a.shape[1]), '-i', '-', '-map_metadata', '-1', *args, f],
                   input=a.astype(np.float32).tobytes(), check=True)

L = lambda s, **o: (s, o)
def nums(s, *ns): return [s % n for n in ns]

# id: (loudness, [variant, variant…]); a variant is a list of layers
def each(srcs, *rest): return [[s, *rest] for s in srcs]
FX = {
  # weapons
  'swing-light': (-27, [[L('o:whoosh-5')], [L('o:whoosh-2')], [L('f:melee_attack')]]),
  'swing-heavy': (-24, [[L('o:whoosh-5', pitch=-6)], [L('f:melee_attack', pitch=-7)], [L('o:whoosh-2', pitch=-8)]]),
  'blade': (-17, [[L('r:knifeSlice', dur=.35), L('i:impactPunch_medium_000', g=-3), L('i:impactMetal_light_001', g=-12)],
                  [L('r:knifeSlice2', dur=.35), L('i:impactPunch_medium_002', g=-3), L('i:impactMetal_light_003', g=-12)],
                  [L('r:drawKnife2', pitch=2, dur=.25), L('i:impactPunch_medium_004', g=-2), L('o:squish-2', g=-10)],
                  [L('r:knifeSlice', pitch=-2, dur=.35), L('i:impactPunch_medium_001', g=-3), L('o:squish-3', g=-10)]]),
  'axe': (-15, [[L('r:chop', pitch=-3), L('i:impactSoft_heavy_000', pitch=-3), L('i:impactMetal_heavy_001', g=-11, pitch=-4)],
                [L('r:chop', pitch=-5), L('i:impactSoft_heavy_002', pitch=-3), L('i:impactMetal_heavy_003', g=-11, pitch=-4)],
                [L('o:wood_chop-2', pitch=-4), L('i:impactSoft_heavy_004', pitch=-4), L('o:squish-1', g=-8)]]),
  'blunt': (-16, [[L('i:impactPunch_heavy_00%d' % a), L('i:impactPlank_medium_00%d' % b, pitch=-3, g=-6)] for a, b in ((0, 1), (2, 3), (4, 0))]),
  'fist': (-19, each(nums('i:impactPunch_medium_00%d', 0, 2, 3))),
  'bow': (-20, [[L('f:powers/shoot')], [L('f:powers/shoot', pitch=1.2)], [L('f:powers/shoot', pitch=-1.2)]]),
  'arrow-hit': (-18, [[L('r:chop', pitch=5), L('i:impactPunch_medium_00%d' % n, g=-3)] for n in (1, 3)]),
  'claw': (-18, [[L('d:CLAW', lp=6000), L('o:squish-%d' % n, g=-5)] for n in (1, 4, 5)]),
  'bite': (-18, [[L('i:impactGeneric_light_00%d' % n, pitch=-5), L('o:squish-%d' % m, g=-2)] for n, m in ((0, 2), (3, 3))]),
  'crit': (-11, [[L('o:ground_slam-1', pitch=-4), L('o:clang-%d' % n, g=-9, dur=.9, out=.6), L('r:knifeSlice2', g=-6), L('o:squish-%d' % m, g=-7, at=.03)] for n, m in ((1, 1), (3, 2))]),
  'kill': (-14, [[L('i:impactSoft_heavy_00%d' % n, pitch=-6), L('o:squish-%d' % m, g=-6, at=.02), L('i:impactSoft_medium_00%d' % n, g=-6, at=.28, pitch=-3)] for n, m in ((1, 3), (3, 5))]),
  'parry': (-19, [[L('f:powers/block')], [L('i:impactMetal_medium_002'), L('o:clang-4', g=-6)], [L('i:impactMetal_medium_004'), L('o:clang-4', g=-8, pitch=2)]]),
  'miss': (-28, [[L('o:whoosh-5', pitch=1)], [L('o:whoosh-2', pitch=-3)], [L('f:melee_attack', pitch=2, lp=5000)]]),
  # the hero
  'hero-m-hurt': (-20, [[L('f:male_hit')], [L('f:male_hit', pitch=-1.3)], [L('d:OOF', lp=7000)]]),
  'hero-f-hurt': (-20, [[L('f:female_hit')], [L('f:female_hit', pitch=-1.2)], [L('f:female_hit', pitch=1)]]),
  'hero-m-die': (-17, [[L('f:male_die')]]), 'hero-f-die': (-17, [[L('f:female_die')]]),
  'warcry': (-15, [[L('f:powers/warcry')]]),
  # monsters: notice, attack, hurt, die
  'rat-notice': (-23, [[L('s:monkey-1', pitch=7, dur=.6, out=.2)]]), 'rat-attack': (-23, [[L('s:pig-2', pitch=12, dur=.35)], [L('s:pig-3', pitch=13, dur=.3)]]),
  'rat-hurt': (-23, [[L('s:pig-4', pitch=14, dur=.22, out=.1)], [L('s:pig-2', pitch=15, dur=.2, out=.1)]]), 'rat-die': (-22, [[L('s:pig-3', pitch=10, dur=.7, out=.3)]]),
  'bat-notice': (-22, [[L('o:wing_flap-1', pitch=4), L('d:BSPSIT', pitch=7, g=-8, lp=8000)]]), 'bat-attack': (-22, [[L('d:BSPACT', pitch=8, lp=8000), L('o:wing_flap-2', g=-4)]]),
  'bat-hurt': (-22, [[L('f:enemies/wyvern_hit', pitch=9)]]), 'bat-die': (-22, [[L('f:enemies/wyvern_die', pitch=8), L('o:wing_flap-2', at=.15, g=-4)]]),
  'goblin-notice': (-20, [[L('f:enemies/goblin_ment')]]), 'goblin-attack': (-21, [[L('f:enemies/goblin_phys')], [L('f:enemies/goblin_phys', pitch=2)]]),
  'goblin-hurt': (-21, [[L('f:enemies/goblin_hit')], [L('f:enemies/goblin_hit', pitch=-2)]]), 'goblin-die': (-19, [[L('f:enemies/goblin_die')], [L('f:enemies/goblin_die', pitch=-2)]]),
  'skeleton-notice': (-21, [[L('f:enemies/skeleton_phys', pitch=-3), L('d:SKEACT', pitch=-2, g=-8, dur=1.2, out=.5)]]), 'skeleton-attack': (-22, [[L('f:enemies/skeleton_phys')], [L('f:enemies/skeleton_phys', pitch=2)]]),
  'skeleton-hurt': (-20, [[L('f:enemies/skeleton_hit')], [L('i:impactWood_light_001', pitch=4), L('i:impactWood_light_003', pitch=6, at=.07, g=-4)]]),
  'skeleton-die': (-18, [[L('f:enemies/skeleton_die'), L('i:impactWood_medium_002', pitch=4, g=-5), L('i:impactWood_light_000', pitch=5, at=.22, g=-6), L('i:impactWood_light_004', pitch=7, at=.37, g=-9)]]),
  'zombie-notice': (-20, [[L('o:zombie-1')], [L('f:enemies/zombie_ment')]]), 'zombie-attack': (-20, [[L('o:zombie-3')], [L('f:enemies/zombie_phys')]]),
  'zombie-hurt': (-21, [[L('o:zombie-5')], [L('f:enemies/zombie_hit')]]), 'zombie-die': (-18, [[L('f:enemies/zombie_die')], [L('o:zombie-2', pitch=-2)]]),
  'orc-notice': (-18, [[L('d:POSIT2', pitch=-3, lp=6500)], [L('d:POSIT3', pitch=-3, lp=6500)]]), 'orc-attack': (-19, [[L('f:enemies/minotaur_phys', pitch=4, dur=.6, out=.2)], [L('d:POPAIN', pitch=-2)]]),
  'orc-hurt': (-20, [[L('d:DMPAIN', dur=.5, out=.2)], [L('d:POPAIN', pitch=-4)]]), 'orc-die': (-17, [[L('d:PODTH2', pitch=-3, lp=6500)], [L('d:PODTH3', pitch=-3, lp=6500)]]),
  'ogre-notice': (-16, [[L('f:enemies/minotaur_phys', pitch=-3), L('o:ground_slam-2', g=-8, at=.1)]]), 'ogre-attack': (-17, [[L('f:enemies/minotaur_phys', pitch=-1)], [L('o:roar-4', pitch=-2)]]),
  'ogre-hurt': (-18, [[L('f:enemies/minotaur_hit', pitch=-2, dur=.8, out=.3)]]), 'ogre-die': (-15, [[L('f:enemies/minotaur_die', pitch=-4), L('o:ground_slam-1', at=.9, pitch=-5)]]),
  'troll-notice': (-16, [[L('d:KNTSIT', pitch=-3, lp=5000), L('o:roar-5', pitch=-4, g=-4)]]), 'troll-attack': (-17, [[L('o:roar-5', pitch=-3)], [L('d:SGTATK', pitch=-4, lp=6000)]]),
  'troll-hurt': (-18, [[L('d:VIPAIN', pitch=-4, lp=6000)]]), 'troll-die': (-15, [[L('d:KNTDTH', pitch=-4, lp=5000), L('o:ground_slam-3', at=1.1, pitch=-5)]]),
  'wraith-notice': (-20, [[L('o:breath-3', pitch=-3, rev=1), L('p:ambi_haunted_hum', pitch=2, dur=2.2, out=1, g=-6), L('o:hiss-2', pitch=-4, g=-9, at=.5)]]), 'wraith-attack': (-20, [[L('o:hiss-1', pitch=-5), L('d:SKLATK', pitch=-5, lp=3500, g=-6)], [L('o:hiss-4', pitch=-6), L('d:SKLATK', pitch=-3, lp=3500, g=-6)]]),
  'wraith-hurt': (-21, [[L('d:PEPAIN', pitch=2, lp=4500, hp=300, dur=.8, out=.4)]]), 'wraith-die': (-18, [[L('o:scream-1', pitch=-7, lp=4000), L('p:ambi_dark_woosh', g=-6, dur=2, out=1)]]),
  'horror-notice': (-19, [[L('d:VILSIT', pitch=-5, lp=5000), L('o:bubbles-1', dur=1.5, g=-10, out=.6)]]), 'horror-attack': (-19, [[L('d:VILACT', pitch=-3, lp=5000), L('o:squish-2', pitch=-5)]]),
  'horror-hurt': (-20, [[L('d:MNPAIN', pitch=-4, lp=5000, dur=.9, out=.4), L('o:squish-5', pitch=-4)]]), 'horror-die': (-16, [[L('d:VILDTH', pitch=-6, lp=5000), L('o:squish-3', at=.7, pitch=-6)]]),
  'vampire-notice': (-18, [[L('o:laugh-1', pitch=-4), L('o:hiss-3', g=-9, at=1.1)]]), 'vampire-attack': (-19, [[L('o:hiss-3', pitch=-2), L('d:SGTATK', pitch=2, g=-8, lp=6000)], [L('o:hiss-2', pitch=-1)]]),
  'vampire-hurt': (-20, [[L('o:hiss-4', pitch=1, dur=.5, out=.2), L('f:male_hit', pitch=-3, g=-3)]]), 'vampire-die': (-16, [[L('f:male_die', pitch=-5), L('o:hiss-1', pitch=-6, at=.5, g=-4), L('p:ambi_dark_woosh', at=.4, g=-8, dur=2, out=1)]]),
  'dragon-notice': (-13, [[L('o:roar-1', pitch=-4), L('d:BOSSIT', pitch=-3, g=-7, dur=2.6, out=1.2, lp=4000)]]), 'dragon-attack': (-15, [[L('o:roar-4', pitch=-6)], [L('o:roar-5', pitch=-7)]]),
  'dragon-hurt': (-16, [[L('o:roar-3', pitch=-3, dur=.9, out=.4)], [L('o:roar-2', pitch=-2, dur=.9, out=.4)]]), 'dragon-die': (-12, [[L('o:roar-2', pitch=-8), L('o:ground_slam-1', pitch=-8, at=2.6)]]),
  'dragon-inhale': (-17, [[L('o:breath-3', pitch=-9, lp=3500), L('o:wind-3', pitch=-5, rev=1, g=-5)]]), 'dragon-wings': (-17, [[L('o:wing_flap-1', pitch=-9)]]),
  'wyrmling-notice': (-19, [[L('f:enemies/wyvern_ment')]]), 'wyrmling-attack': (-20, [[L('f:enemies/wyvern_phys')], [L('f:enemies/wyvern_phys', pitch=-2)]]),
  'wyrmling-hurt': (-20, [[L('f:enemies/wyvern_hit')], [L('f:enemies/wyvern_hit', pitch=-2)]]), 'wyrmling-die': (-18, [[L('f:enemies/wyvern_die', pitch=-2)]]),
  'mimic-notice': (-16, [[L('r:creak2', pitch=-2), L('d:SGTSIT', pitch=-2, lp=6000, at=.35), L('i:impactPlank_medium_002', at=.32)]]), 'mimic-attack': (-18, [[L('d:SGTATK', lp=6500), L('i:impactPlank_medium_004', at=.2)]]),
  'mimic-hurt': (-19, [[L('i:impactPlank_medium_001'), L('d:DMPAIN', pitch=-2, g=-4, dur=.6, out=.3)]]), 'mimic-die': (-16, [[L('d:SGTDTH', pitch=-2, lp=6000), L('i:impactWood_heavy_001', at=.5)]]),
  'lich-notice': (-13, [[L('o:laugh-2', pitch=-8), L('p:ambi_haunted_hum', pitch=-5, dur=3, out=1.5, g=-4)]]), 'lich-attack': (-17, [[L('d:MANATK', pitch=-6, lp=4500), L('p:ambi_dark_woosh', g=-6, dur=1.5, out=.8)], [L('o:laugh-1', pitch=-9, dur=1.4, out=.5)]]),
  'lich-hurt': (-18, [[L('d:PEPAIN', pitch=-5, lp=4000, dur=1.2, out=.5)]]), 'lich-die': (-11, [[L('o:scream-1', pitch=-10), L('d:BOSDTH', pitch=-3, g=-5, lp=4000), L('o:thunder-1', g=-6, at=.8)]]),
  'wolf-notice': (-19, [[L('s:wolf_howl-1', start=.55, dur=3.2, out=1)]]), 'wolf-attack': (-19, each(nums('o:dog-%d', 2, 4))), 'wolf-hurt': (-21, [[L('o:dog-5', pitch=5)]]), 'wolf-die': (-20, [[L('o:dog-3', pitch=4), L('o:dog-5', pitch=2, at=.3, g=-5)]]),
  # magic
  'fire-cast': (-17, [[L('f:powers/fireball')], [L('d:FIRSHT', lp=7000, dur=1, out=.4)]]), 'fire-hit': (-13, [[L('f:powers/burn'), L('o:ground_slam-2', pitch=-4, g=-3)], [L('d:FIRXPL', lp=6000), L('f:powers/burn', g=-4)]]),
  'frost-cast': (-19, [[L('o:wind-3', pitch=5, dur=.8, out=.3), L('o:ice-4', g=-6)]]), 'frost-hit': (-16, [[L('f:powers/freeze'), L('i:impactGlass_heavy_001', g=-6)], [L('o:ice-3'), L('i:impactGlass_medium_003', g=-6)]]),
  'lightning-cast': (-18, [[L('o:electric-1', dur=.6, out=.2)], [L('f:powers/shock')]]), 'lightning-hit': (-13, [[L('f:powers/thunder', dur=2.4, out=1.2), L('o:electric-1', start=1, dur=.4, g=-5)]]),
  'holy-cast': (-19, [[L('p:ambi_choir', dur=1.4, out=.8), L('o:chime-2', g=-9)]]), 'holy-hit': (-17, [[L('i:impactBell_heavy_002', pitch=-3, dur=1.6, out=.9), L('p:ambi_choir', g=-6, pitch=5, dur=1.2, out=.7)]]),
  'necrotic-cast': (-18, [[L('p:ambi_dark_woosh', start=.25, dur=1.5, out=.6)], [L('o:magic-4', pitch=-7)]]), 'necrotic-hit': (-16, [[L('p:ambi_haunted_hum', pitch=-3, dur=1.6, out=.9), L('i:impactSoft_heavy_001', pitch=-7), L('i:impactBell_heavy_004', pitch=-12, g=-7, dur=1.5, out=.8)]]),
  'arcane-cast': (-20, [[L('o:magic-2')], [L('o:magic-3')]]), 'arcane-hit': (-18, [[L('o:magic-5'), L('i:impactSoft_medium_002', g=-4)], [L('o:magic-1', dur=1.2, out=.5), L('i:impactSoft_medium_004', g=-4)]]),
  'acid-cast': (-21, [[L('o:bubbles-5'), L('o:whoosh-5', g=-4)]]), 'acid-hit': (-18, [[L('s:frying_sizzle-2', dur=1.5, out=.8), L('o:splash-4', g=-1)]]),
  'poison-cast': (-21, [[L('o:hiss-2', lp=5000), L('o:whoosh-4', g=-8)]]), 'poison-hit': (-19, [[L('o:hiss-1', pitch=-3, lp=4500), L('o:bubbles-4', dur=1, g=-6, out=.4)]]),
  'heal': (-21, [[L('f:powers/heal')]]), 'shield': (-20, [[L('f:powers/shield'), L('i:impactBell_heavy_000', g=-10, dur=1, out=.6)]]), 'teleport': (-20, [[L('f:powers/teleport')]]),
  # the dungeon
  'step-stone': (-34, each(nums('i:footstep_concrete_00%d', 0, 1, 2, 3, 4))), 'step-moss': (-35, each(nums('i:footstep_grass_00%d', 0, 1, 2, 3, 4))),
  'step-water': (-31, [[L('o:splash-%d' % n, g=0, dur=.4, out=.2), L('i:footstep_concrete_00%d' % n, g=-6)] for n in (1, 2, 4)]), 'step-ice': (-33, each(nums('i:footstep_snow_00%d', 0, 2, 4))),
  'door': (-19, [[L('f:door_open'), L('r:creak1', g=-3)], [L('r:doorOpen_1')], [L('r:doorOpen_2')]]), 'gate': (-17, [[L('s:gate-2')]]), 'unlock': (-21, [[L('o:unlock-2')], [L('o:unlock-3')]]),
  'stairs': (-20, [[L('f:environment/stairs')]]), 'chest': (-20, [[L('f:wood_open')]]), 'smash': (-15, [[L('i:impactWood_heavy_00%d' % n), L('i:impactPlank_medium_00%d' % n, g=-4, at=.05)] for n in (0, 2, 4)]),
  'glass': (-17, each(nums('i:impactGlass_heavy_00%d', 0, 2, 4))), 'stone-slide': (-18, [[L('f:environment/stone_open')]]), 'quake': (-12, [[L('f:powers/quake')]]), 'spikes': (-18, [[L('f:powers/spikes'), L('i:impactMetal_medium_001', g=-6)]]),
  'explosion': (-10, [[L('d:BAREXP', lp=6000), L('o:ground_slam-1', pitch=-6), L('f:powers/burn', g=-6)], [L('d:RXPLOD', lp=5000, dur=2.5, out=1.2), L('o:ground_slam-3', pitch=-6)]]),
  'fuse': (-24, [[L('s:lighter-3')]]), 'ignite': (-21, [[L('f:powers/fireball', pitch=2), L('o:campfire-3', g=-7, dur=1.2, out=.7)]]), 'splash': (-20, [[L('o:splash-3', dur=1.4, out=.6)], [L('o:splash-5')]]),
  'lever': (-20, [[L('o:lever-1', pitch=-3), L('r:metalLatch', at=.12)]]), 'chain': (-19, [[L('o:chain-1', dur=1.1, out=.3)], [L('o:chain-3')]]), 'boulder': (-13, [[L('i:impactMining_002', pitch=-7), L('o:ground_slam-4', pitch=-5)]]),
  'drink': (-22, [[L('o:drink-1', dur=1.2, out=.2)]]), 'gold': (-23, [[L('r:handleCoins')], [L('r:handleCoins2')], [L('f:inventory/inventory_coins')]]), 'pickup': (-24, [[L('f:inventory/inventory_leather', dur=.6, out=.2)], [L('f:inventory/inventory_cloth')]]),
  'equip': (-22, [[L('f:inventory/inventory_maille')], [L('f:inventory/inventory_metal')], [L('f:inventory/inventory_heavy')]]), 'anvil': (-19, [[L('o:hammer-1'), L('o:clang-2', g=-5, dur=1.2, out=.7), L('o:clang-2', g=-8, at=.45, dur=1.2, out=.7)]]),
  # signals
  'click': (-31, [[L('r:metalClick', pitch=2, dur=.15)]]), 'page': (-27, [[L('f:inventory/inventory_page')], [L('f:inventory/inventory_book', dur=.5, out=.2)]]), 'refuse': (-26, [[L('i:impactSoft_medium_001', pitch=-2)]]),
  'dice': (-24, [[L('x:gse/casino-audio/dice-throw-1.mp3')], [L('x:gse/casino-audio/dice-throw-2.mp3')]]), 'levelup': (-18, [[L('f:level_up')]]), 'heartbeat': (-22, [[L('f:heartbeat', dur=1, out=.3)]]),
  'alarm': (-17, [[L('o:drum-5', pitch=-5), L('o:drum-5', pitch=-6, at=.32)]]), 'boss': (-12, [[L('o:sting-1', pitch=-4), L('i:impactBell_heavy_001', pitch=-12, dur=2.5, out=1.5, g=-4), L('o:drum-5', pitch=-7)]]),
  'toll': (-17, [[L('i:impactBell_heavy_003', pitch=-10), L('p:perc_bell', pitch=-8, g=-8, dur=3, out=2)]]), 'death': (-15, [[L('o:sting-3', pitch=-5), L('i:impactBell_heavy_003', pitch=-14, g=-3)]]),
}

def loop(layers, secs, ch=2):
    out = np.zeros((secs * SR, ch))
    for s, o in layers:
        a = load(s, ch); a = trim(a); x = min(len(a) // 4, SR)            # tile each layer over itself
        a = a / np.sqrt((a ** 2).mean() + 1e-12)
        if 'lp' in o: a = cut(a, 'low', o['lp'])
        w = np.ones(len(a)); w[:x] = np.sin(np.linspace(0, np.pi / 2, x)); w[-x:] = np.cos(np.linspace(0, np.pi / 2, x))
        t = int(o.get('at', 0) * SR); gap = int(o.get('gap', 0) * SR)
        while t < len(out):
            n = min(len(a), len(out) - t); out[t:t + n] += (a * w[:, None])[:n] * db(o.get('g', 0)); t += len(a) - (0 if gap else x) + gap
    return out

# the engine overlaps the two ends of a loop by three seconds
BEDS = {
  'stone': [L('f:environment/cave_wind_loop'), L('f:environment/cave_droplets_loop', g=-3), L('s:drip-2', g=-9, gap=6, at=3)],
  'fungal': [L('f:environment/cave_droplets_loop'), L('f:environment/cave_wind_loop', g=-6, lp=900), L('o:bubbles-4', g=-14, gap=9, at=4), L('o:water_flow-2', g=-15, lp=1800)],
  'ember': [L('f:environment/open_fire_loop', g=-3), L('o:campfire-1', g=-6), L('f:environment/wind_loop', g=-4, lp=350)],
  'sanctum': [L('f:environment/wind_loop', lp=800), L('p:ambi_haunted_hum', g=-7, lp=700, gap=5, at=2), L('f:environment/cave_wind_loop', g=-5)],
}
# theme: (track, start, seconds, speed)
MUSIC = {
  'title': ('m:title_theme', 0, 76, 1), 'stone': ('m:dungeon_theme', 0, 105, 1), 'fungal': ('m:cave_theme', 0, 105, 1), 'ember': ('m:unrest_theme', 0, 105, 1),
  'sanctum': ('m:magical_theme', 0, 100, .94), 'combat': ('m:battle_theme', 0, 100, 1), 'boss': ('m:boss_theme', 0, 105, 1),
  'lich': ('x:battle_theme_a.mp3', 0, 100, .89), 'shop': ('m:safe_room_theme', 0, 90, 1),
}

def do_fx(id):
    want, vs = FX[id]
    for i, v in enumerate(vs): save(level(mix(v), -16 + (want + 16) * .8), f'{id}-{i}', '-c:a', 'libmp3lame', '-q:a', '6')
def do_bed(id):
    a = loop(BEDS[id], 30); a = a * db(-26) / np.sqrt((a ** 2).mean()); save(np.where(np.abs(a) > .5, np.sign(a) * (.5 + .25 * np.tanh((np.abs(a) - .5) / .25)), a), 'bed-' + id, '-c:a', 'libmp3lame', '-b:a', '56k', '-ar', '32000')
def do_music(id):
    s, t, d, r = MUSIC[id]; a = load(s, 2)[int(t * SR):int((t + d * r) * SR)]
    if r != 1:
        k = np.arange(0, len(a) - 1, r); a = np.stack([np.interp(k, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
    a = a * db(-20) / np.sqrt((a ** 2).mean()); a = np.where(np.abs(a) > .5, np.sign(a) * (.5 + .2 * np.tanh((np.abs(a) - .5) / .2)), a)
    save(a, 'music-' + id, '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '32000')

if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'audio'), exist_ok=True)
    jobs = [(f, k) for f, T in ((do_fx, FX), (do_bed, BEDS), (do_music, MUSIC)) for k in T if (k if f is do_fx else ('bed-' if f is do_bed else 'music-') + k).startswith(ONLY)]
    with ThreadPoolExecutor(6) as ex: list(ex.map(lambda j: j[0](j[1]), jobs))
    with open(os.path.join(OUT, 'sounds.js'), 'w') as f:
        f.write('// Made by tools/build-sounds.py: how many recordings each sound has, and the names of the loops.\n')
        f.write('const SOUNDS=' + json.dumps({'fx': {k: len(v[1]) for k, v in FX.items()}, 'beds': list(BEDS), 'music': list(MUSIC)}, separators=(',', ':')) + ';\n')
