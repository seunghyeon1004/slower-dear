"""Our hands, from the single drawings in animation/hands/trace: R, L, P or B and a number. No number comes twice, so the letter goes no further than this file.

What the hands do and when is in acting.json. Against every sister they have tones of their own: the colours of the hand are swapped,
then those of its lines, then the lines are laid over it, then what else ages.json says. Shadows are made here, from the finished hand, one set for all.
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
QUIVER = (199, 124, 212, 142)  # 30 and 31 are 29 with another little finger: this box is exchanged, empty pixels as well
DROP = (35, 36, 37)
SKIN = ('ffbb7e', 'f59a62', 'cd6946')
# The same hands as large as the screen, in animation/hands/trace/close: which lines lie on them, and where the stitch is, twice as large
CLOSE = {'60': {107: '105', 109: '106'}, '80': {108: '105'}}
STITCH = {'104': (247, 141), '105': (247, 141)}
AGES = {'tiny': '20', 'laugh': '40', 'champion': '60', 'queen': '80'}


def files():
    return {int(found[1]): file for file in sorted(TRACE.glob('*.png')) if (found := re.fullmatch(r'[RLPB](\d+)', file.stem))}


def ages():
    return json.loads((TRACE.parent / 'ages.json').read_text())


def waits():
    """The drawings that are not there. The game cannot do without them."""
    return sorted(set(range(1, LAST + 1)) - files().keys())


def missing():
    """The lines that are not there. Without them a hand has the tones of its age and nothing else."""
    return sorted({int(n) for patches in (*ages()['lines'].values(), *CLOSE.values()) for n in patches} - files().keys())


def rgb(colour):
    return list(bytes.fromhex(colour))


def where(pixels, *colours):
    return np.any([(pixels[..., :3] == rgb(c)).all(-1) for c in colours], axis=0) & (pixels[..., 3] > 0)


def swap(image, colours):
    old = np.array(image)
    new = old.copy()
    for a, b in colours.items():
        new[where(old, a), :3] = rgb(b)
    return Image.fromarray(new)


def moved(image, at):
    there = Image.new('RGBA', image.size)
    there.paste(image, tuple(at))
    return there


def grow(n, hand, young, age, lines, data):
    """What the years have drawn on a hand: young is the same drawing at 20, for lines and spots lie on skin and nowhere else."""
    pixels, skin, like = np.array(hand), where(np.array(young), *SKIN), 29 if n in (30, 31) else n
    names = {str(like), f'L{like}'}
    for patch, places in data['lines'].get(age, {}).items():
        for name in names & places.keys():
            if int(patch) in lines:
                line = np.array(moved(lines[int(patch)], places[name]))
                on = skin & (line[..., 3] > 0)
                pixels[on] = line[on]
    spots, stitch = data['spots'], data['stitch']
    if age == str(spots['age']):
        for side, shapes in (('right', ('first', 'second and all left')), ('left', ('second and all left',) * 9)):
            for name in names & spots[f'{side} hand, top left corners'].keys():
                for (x, y), shape in zip(spots[f'{side} hand, top left corners'][name], shapes):
                    for dx, dy in spots[shape]:
                        if skin[y + dy, x + dx]:
                            pixels[y + dy, x + dx, :3] = rgb(spots['colour'])
    if age == str(stitch['age']):
        for name in names & stitch['right hand, centre'].keys():
            x, y = stitch['right hand, centre'][name]
            for colour, places in stitch['shape'].items():
                for dx, dy in places:
                    if y + dy < pixels.shape[0]:
                        pixels[y + dy, x + dx] = [*rgb(colour), 255]
    return Image.fromarray(pixels)


def tones():
    """The colours of the hand for each sister, and those of the lines."""
    layers = json.loads((TRACE / 'measure_F.json').read_text())['layers']
    skin = layers['base_rgb']
    return {'tiny': {}, 'laugh': {'f59a62': skin['f59a62']}, 'champion': skin, 'queen': skin}, layers['patch_rgb']


def close(number, sister):
    """A large picture as she sees it: the table, the hand in its age, and what lies over it."""
    colours, line = tones()
    layers = {part: Image.open(file).convert('RGBA') for part in ('back', 'hand', 'front')
              if (file := next((f for f in (TRACE / 'close' / f'{number}_{part}_{sister}.png', TRACE / 'close' / f'{number}_{part}.png') if f.exists()), None))}
    young, found, stitch = layers['hand'], files(), ages()['stitch']
    pixels, skin = np.array(swap(young, colours[sister])), where(np.array(young), *SKIN)
    for patch, on in CLOSE.get(AGES[sister], {}).items():
        if on == number and patch in found:
            lines = np.array(swap(Image.open(found[patch]).convert('RGBA'), line))
            there = skin & (lines[..., 3] > 0)
            pixels[there] = lines[there]
    whole = Image.new('RGBA', young.size)
    for layer in (layers['back'], Image.fromarray(pixels), layers['front']):
        whole.alpha_composite(layer)
    if AGES[sister] == str(stitch['age']) and number in STITCH:
        x, y = STITCH[number]
        for colour, places in stitch['shape'].items():
            for dx, dy in places:
                whole.paste(f'#{colour}', (x + 2 * dx, y + 2 * dy, x + 2 * dx + 2, y + 2 * dy + 2))
    return whole


def ours():
    """Every picture by name, `tiny 16` or `shadow 16`, and the book for hands.json."""
    found, data = files(), ages()
    drawn = {n: Image.open(file).convert('RGBA') for n, file in found.items()}
    lines = {n: drawn.pop(n) for n in list(drawn) if n > LAST}
    for n in {30, 31} & drawn.keys():
        piece = drawn[n].crop(QUIVER)
        drawn[n] = drawn[29].copy()
        drawn[n].paste(piece, QUIVER[:2])

    swaps, line = tones()
    lines = {n: swap(image, line) for n, image in lines.items()}
    shading = runpy.run_path(str(TRACE / 'shadow.py'))
    pictures = {}
    for sister, colours in swaps.items():
        for n, hand in drawn.items():
            pictures[f'{sister} {n}'] = hand if n in DROP else grow(n, swap(hand, colours), hand, AGES[sister], lines, data)
    for n, hand in drawn.items():
        if n not in DROP:
            pictures[f'shadow {n}'] = shading['shadow'](hand)

    cards = {name: Image.open(TRACE / f'{name}.png').convert('RGBA') for name in ('deck', 'deck_clean', 'nine')}
    book = {**json.loads((HOME / 'tools' / 'acting.json').read_text()), 'shade': shading['COLOURS']}
    return {**pictures, **cards}, book
