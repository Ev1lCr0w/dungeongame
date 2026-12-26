#!/usr/bin/env python3
"""Measures every file in v2/audio: does it decode, is it loud enough, does it clip, does it start late or cut off."""
import glob, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'v2', 'audio')
def look(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], capture_output=True)
    a = np.frombuffer(r.stdout, np.float32); n = os.path.basename(f)[:-4]; bad = []
    if len(a) < 1000: return n, 0, 0, 0, ['does not decode']
    loop = n.startswith(('bed-', 'music-')); pk = np.abs(a).max(); w = 1102; e = np.sqrt((a[:len(a) // w * w].reshape(-1, w) ** 2).mean(1) + 1e-12)
    if pk >= 1: bad.append('clips %.2f' % pk)
    if e.max() < 10 ** (-40 / 20): bad.append('nearly silent')
    on = np.argmax(np.abs(a) > pk * .1) / 22050
    if not loop and on > .25: bad.append('starts %.2fs late' % on)
    if not loop and np.abs(a[-200:]).max() > pk * .1: bad.append('cuts off')
    if not loop and len(a) / 22050 > 5.5: bad.append('long')
    gap = 0; run = 0
    for x in e: run = run + 1 if x < e.max() * .003 else 0; gap = max(gap, run)
    if gap * .05 > (3 if loop else .5): bad.append('%.1fs hole' % (gap * .05))
    return n, len(a) / 22050, 20 * np.log10(pk), 20 * np.log10(e.max()), bad
with ThreadPoolExecutor(6) as ex: R = list(ex.map(look, sorted(glob.glob(D + '/*.mp3'))))
if '-v' in sys.argv:
    for r in R: print('%-20s %6.2fs peak %6.1f loud %6.1f %s' % (*r[:4], ', '.join(r[4])))
B = [r for r in R if r[4]]
for r in B: print(r[0], '|', ', '.join(r[4]))
print(len(R), 'files,', len(B), 'to look at,', round(sum(os.path.getsize(f) for f in glob.glob(D + '/*.mp3')) / 1e6, 1), 'MB'); sys.exit(bool(B))
