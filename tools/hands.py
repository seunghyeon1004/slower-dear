"""Our hands, from the single drawings in animation/hands/trace: R, L, P or B and a number. No number comes twice, so the letter goes no further than this file.

What the hands do and when is in acting.json. Against every sister they have tones of their own: the colours of the hand are swapped,
then those of its lines, then the lines are laid over it. Shadows are made here, from the finished hand, one set for all.
"""
import json
import re
import runpy
from pathlib import Path

import numpy as np
from PIL import Image

HOME = Path(__file__).resolve().parents[1]
TRACE = HOME.parent / 'animation' / 'hands' / 'trace'
LAST = 88  # from here on: lines, and nothing that the table of acting.json asks for
OPEN = {5, 6, 7, 8, 22, 23, 24, 25, 26, 60, 61, 62, 64, 66, 67, 68, 69, 72, 73, 74, 81, 82, 85, 86, 88}  # drawn, but not approved. The game waits for them too
QUIVER = (199, 124, 212, 142)  # 30 and 31 are 29 with another little finger: this box is exchanged, empty pixels as well
DROP = (35, 36, 37)
LINES = {'champion': {2: 94, 83: 95}, 'queen': {2: 100, 83: 95}}


def files():
    return {int(found[1]): file for file in sorted(TRACE.glob('*.png')) if (found := re.fullmatch(r'[RLPB](\d+)', file.stem))}


def waits():
    """The numbers the game waits for: not drawn, or not approved."""
    return sorted(OPEN | (set(range(1, LAST + 1)) - files().keys()))


def swap(image, colours):
    old = np.array(image)
    new = old.copy()
    for a, b in colours.items():
        new[(old[..., :3] == list(bytes.fromhex(a))).all(-1) & (old[..., 3] > 0), :3] = list(bytes.fromhex(b))
    return Image.fromarray(new)


def ours():
    """Every picture by name, `tiny 16` or `shadow 16`, and the book for hands.json."""
    found = files()
    drawn = {n: Image.open(file).convert('RGBA') for n, file in found.items()}
    lines = {n: drawn.pop(n) for n in list(drawn) if n > LAST}
    for n in {30, 31} & drawn.keys():
        piece = drawn[n].crop(QUIVER)
        drawn[n] = drawn[29].copy()
        drawn[n].paste(piece, QUIVER[:2])

    tones = json.loads((TRACE / 'measure_F.json').read_text())['layers']
    skin, line = tones['base_rgb'], tones['patch_rgb']
    swaps = {'tiny': {}, 'laugh': {'f59a62': skin['f59a62']}, 'champion': skin, 'queen': skin}
    shading = runpy.run_path(str(TRACE / 'shadow.py'))
    pictures = {}
    for sister, colours in swaps.items():
        for n, hand in drawn.items():
            pictures[f'{sister} {n}'] = hand = hand if n in DROP else swap(hand, colours)
            if (over := LINES.get(sister, {}).get(n)) in lines:
                hand.alpha_composite(swap(lines[over], line))
    for n, hand in drawn.items():
        if n not in DROP:
            pictures[f'shadow {n}'] = shading['shadow'](hand)

    cards = {name: Image.open(TRACE / f'{name}.png').convert('RGBA') for name in ('deck', 'nine')}
    book = {**json.loads((HOME / 'tools' / 'acting.json').read_text()), 'shade': shading['COLOURS']}
    return {**pictures, **cards}, book
