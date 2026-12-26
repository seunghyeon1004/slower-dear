"""Packs drawings and sounds into assets/. A new delivery is one command: python3.11 tools/pack.py

A sister joins the game as soon as her folder holds an anim.json and every drawing it names in NEEDED.
What the game must know about her (which drawing after which, and for how long) is read from that file.
"""
import json
import re
import shutil
from itertools import groupby
from pathlib import Path

from PIL import Image

HOME = Path(__file__).resolve().parents[1]
ART = HOME.parent / 'animation'
SOUND = HOME.parent / 'direction' / 'sound'
OUT = HOME / 'assets'
SISTERS = ['tiny', 'laugh', 'champion', 'queen']
NEEDED = ['Peel', 'Away', 'Back', 'Let go', 'Strike', 'Reach']
CLEAR = (0, 0, 0, 0)


def key(n):
    """3 -> 03, '16b' -> 16b, '3b' -> 03b: the way the files are named."""
    digits = ''.join(c for c in str(n) if c.isdigit())
    return digits.zfill(2) + str(n)[len(digits):]


def pack(pictures, name, width=1024):
    """Cuts the empty edges off, lays the rest out in rows, and remembers where each piece belongs in the picture."""
    pieces = {}
    for k, im in pictures.items():
        box = im.getbbox() or (0, 0, 1, 1)
        pieces[k] = (im.crop(box), box)
    places, seen, x, y, row = {}, {}, 0, 0, 0
    for k, (im, box) in sorted(pieces.items(), key=lambda p: -p[1][0].height):
        same = (im.size, im.tobytes())
        if same not in seen:
            if x + im.width > width:
                x, y, row = 0, y + row + 1, 0
            seen[same] = (x, y, im)
            x, row = x + im.width + 1, max(row, im.height)
        u, v, _ = seen[same]
        places[k] = [u, v, im.width, im.height, box[0], box[1]]
    sheet = Image.new('RGBA', (width, y + row), CLEAR)
    for u, v, im in seen.values():
        sheet.paste(im, (u, v))
    sheet.save(OUT / f'{name}.png', optimize=True)
    return places


def save(name, data):
    (OUT / f'{name}.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')


def runs(names):
    return [[k, len(list(g))] for k, g in groupby(names)]


def ticks(anim):
    """Her demonstration film as one name for each twelfth of a second."""
    if 'frames' in anim:
        return [next(layer[0] for layer in frame if layer[0] not in ('stage_back', 'wall')) for frame in anim['frames']]
    names, since = [], 0
    for i, n in enumerate(anim['shot']):
        since = since + 1 if i and anim['shot'][i - 1] == n else 0
        chewing = since in anim['drawings'][str(n)].get('chewTicks', [])
        names.append(key(n) + ('_chew' if chewing else ''))
    return names


def book(anim, has, rhythm):
    """Her drawings in the order the rules ask for them. Every pair is a drawing and how many twelfths it stays."""
    states = anim['states']
    holds = anim.get('holds') or {n: d['hold'] for n, d in anim['drawings'].items()}

    def held(n, nth=0):
        h = holds.get(str(n), 2)
        h = h[min(nth, len(h) - 1)] if isinstance(h, list) else h
        return [key(n), h if isinstance(h, int) else 2]

    def line(numbers):
        return [held(n, numbers[:i].count(n)) for i, n in enumerate(numbers)]

    film = ticks(anim)
    away, back, let_go = states['Away'], states['Back'], states['Let go']
    warn, half, one, step, two, elbow, grip, three = back
    leaving = [n for n in let_go if n not in back and n != away[2]]
    off = leaving if leaving[-1] == away[1] else away[:2]
    branches, variants = anim.get('branches', {}), anim.get('variants', {})
    # Let go of the card and she goes on watching: no drawing on the way home may show her eyes leaving you.
    home = branches.get('Let go after drop') or [grip, elbow, *variants['cardDropped']]
    drop = [n for n in home[:-1] if n not in away and n != leaving[0]]
    settle = [n for n in drop if n not in (grip, elbow)]
    first = film.index(key(states['Strike'][0]))
    strike = film[first:first + 35]
    jaw = anim['jaw']
    chew = anim.get('chew', {})
    cheat = states.get('Cheat', [])
    rub = cheat[1:-1] if len(cheat) > 4 else cheat[1:2]
    return {
        'lies': bool(states.get('Lie')), 'stare': rhythm,
        'peel': runs(film[:film.index(key(away[0]))]),
        'toAway': line(away[:2]), 'away': key(away[2]), 'bite': key(jaw.get('away') or jaw['Away']),
        'gaps': jaw.get('awayGaps') or jaw['gaps'],
        'strips': [s for s in ('', '_2', '_3') if key(away[2]) + s in has],
        'back': line([warn, half]), 'home': line([warn, away[1]]),
        'stops': [{'at': key(n), 'chew': chew.get(str(n), key(n)), 'doubt': s.get('doubt', 0)}
                  for n, s in zip((one, two, three), anim['stops'])],
        'between': [line([step]), line([elbow, grip])],
        'off': [line(branches['Let go from one'][:-1] if branches else leaving), line(leaving), line([grip, elbow, *leaving])],
        'snatch': line([off[0], away[1]]),
        'drop': [line([step, *[n for n in settle if n != step]]), line(settle), line([grip, elbow, *settle])],
        'strike': runs(strike), 'contact': strike.index(key(states['Strike'][2])),
        'portrait': [key(n) + s for n in states['Strike'][-2:] for s in ('', '_chew') if key(n) + s in has],
        'reach': line(states['Reach'][:1]), 'reaching': key(states['Reach'][1]),
        'cheat': {'in': line(cheat[:1]), 'rub': [held(n, rub[:i].count(n)) for i, n in enumerate(rub)], 'out': [held(cheat[1 + len(rub)])]} if cheat else None,
        'joy': line(states.get('Joy', [])),
        'sit': [['40', 1], ['40_shut', 1], ['41', 4]] if '40_shut' in has else [],
        'stand': line(states.get('Stand up', [])),
        'front': [key(n) for n in [*states['Strike'][:4], *states['Reach'], *states.get('Stand up', [])] if n not in states['Peel']],
    }


def jump(anim, has):
    """The bowl for nine twelfths after the hit: every tangerine in the air, each landing in its own time."""
    if 'frames' in anim:
        hit = ticks(anim).index(key(anim['states']['Strike'][2]))
        return [[layer for layer in anim['frames'][hit + t] if str(layer[0]).startswith(('fruit', 'rim', 'stage_bowl'))] for t in range(9)]
    flight = []
    for t in range(1, 9):
        layers = [['stage_flight', 0, 0]]
        for f in anim['fruit']:
            u = min(1, t / f['land'])
            arc = 4 * u * (1 - u)
            layers.append([f['image'], f['x'] + round(f['drift'] * arc), f['y'] - round(f['height'] * arc)])
        flight.append([*layers, ['rim', 23, 108]])
    return [None, *flight]


def sister(name):
    folder = ART / 'models' / name / 'anim'
    file = folder / 'anim.json'
    if not file.exists():
        return False
    anim = json.loads(file.read_text())
    missing = [n or f'the state {s}' for s in NEEDED for n in anim['states'].get(s, [None]) if n is None or not (folder / f'{key(n)}.png').exists()]
    if missing:
        print(name, 'stays out, missing', missing)
        return False
    pictures = {p.stem: Image.open(p).convert('RGBA') for p in sorted(folder.glob('*.png')) if p.stem not in ('player', 'point', 'point_in')}
    for n, d in anim.get('drawings', {}).items():
        if isinstance(d, dict) and 'browsFrom' in d:  # one drawing wears the brows of another
            strip = pictures[key(d['browsFrom'])].crop((144, 34, 183, 41))
            pictures[key(n)].alpha_composite(strip, (144, 34))
    # The loop of her chewing in a stare is cut to this beat: down so many drawings, up so many
    beat = json.loads((SOUND / 'play' / 'play.json').read_text())['events']['chew']['in a stare']['jaw'].get(name, 'for 2, up for 3')
    rhythm = [int(n) for n in re.search(r'for (\d+), up for (\d+)', beat).groups()]
    steam = sorted((k for k in pictures if k.startswith('steam')), key=lambda k: int(k[5:]))
    save(name, {'sprites': pack(pictures, name), 'book': book(anim, pictures, rhythm), 'steam': steam, 'jump': jump(anim, pictures)})
    print(name, len(pictures), 'drawings')
    return True


def things():
    """What belongs to the player: hands, cards, one tangerine."""
    hands = json.loads((ART / 'hands' / 'hands.json').read_text())
    atlas = Image.open(ART / 'hands' / 'hands.png').convert('RGBA')

    def cut(i):
        x, y, w, h = hands['sprites'][i]
        return atlas.crop((x, y, x + w, y + h))

    parts, poses = {}, {}
    for pose, d in hands['drawings'].items():
        poses[pose] = {}
        for part, i, x, y in d['layers']:
            if part == 'tableCards':
                poses[pose]['lift'] = 126 - y
            elif part != 'scratcher':
                parts[f'h{i}'] = cut(i)
                poses[pose][part] = [f'h{i}', x, y]
    deck = next(la for la in hands['drawings']['rest0']['layers'] if la[0] == 'tableCards')
    out = next(la for la in hands['drawings']['pull8']['layers'] if la[0] == 'tableCards')
    parts['deck'] = cut(deck[1])
    nine = cut(out[1]).crop((38, 6, 70, 46))
    paper = nine.getpixel((16, 14))
    # The faces of all cards come from the one drawn nine: take tangerines away, never draw new ones.
    faces = {1: '4', 2: '26', 3: '246', 4: '0268', 5: '02468', 6: '023568', 7: '0234568', 8: '01235678', 9: '012345678'}
    for n, places in faces.items():
        card = nine.copy()
        for p in range(9):
            if str(p) not in places:
                x, y = 4 + p % 3 * 9, 5 + p // 3 * 11
                card.paste(paper, (x, y, x + 7, y + 9))
        parts[f'card{n}'] = card
    point = ART / 'models' / 'queen' / 'anim'
    for n in ('point_in', 'point'):
        if (point / f'{n}.png').exists():
            parts[n] = Image.open(point / f'{n}.png').convert('RGBA')
    rolls = ['flick2', 'flick3', 'flick4', 'flick5', 'pull-4', 'pull-3', 'pull-2', 'pull-1', 'pull0']
    path = [[f'h{la[1]}', la[2], la[3]] for p in rolls for la in hands['drawings'][p]['layers'] if la[0] == 'bait']
    save('things', {'sprites': pack(parts, 'things'), 'poses': poses, 'path': path, 'fruit': list(dict.fromkeys(p[0] for p in [path[-1], *path]))})


def opening():
    page = (ART / 'opening' / 'index.html').read_text()
    read = json.JSONDecoder().raw_decode
    frames = read(page, page.index('frames=[') + 7)[0]
    cues = read(page, page.index('cues={') + 5)[0]
    shutil.copy(ART / 'opening' / 'opening.png', OUT / 'opening.png')
    again = int(re.search(r'cues\.title\+2 \? (\d+)', page).group(1))
    save('opening', {'frames': frames, 'cues': cues, 'again': again})


def sounds():
    """Files keep the names of the sound director; play.json is the only place where they are chosen."""
    out = OUT / 'sounds'
    out.mkdir(exist_ok=True)
    play = json.loads((SOUND / 'play' / 'play.json').read_text())
    found = [*sorted((SOUND / 'play' / 'sounds').glob('*.wav')), *sorted((SOUND / 'sounds').glob('*.wav')),
             SOUND / 'opening' / 'once.wav', SOUND / 'opening' / 'loop.wav']
    for f in found:
        shutil.copy(f, out / f.name)
    beats = json.loads((SOUND / 'music_beats.json').read_text())
    marks = json.loads((SOUND / 'opening' / 'opening.json').read_text())
    save('sounds', {'files': [f.stem for f in found], 'play': play, 'bars': beats['bar_starts'], 'loop': beats['loop_seconds'],
                    'opening': {k: marks[k] for k in ('music_starts', 'loop_seconds')}})


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    ready = [n for n in SISTERS if sister(n)]
    things()
    opening()
    sounds()
    save('sisters', ready)
    print('at the table:', ', '.join(ready))
