"""Packs drawings and sounds into assets/. A new delivery is one command: python3.11 tools/pack.py
They come from two folders beside this one, animation/ and direction/, which are our workshop and not part of the repository. The game does not need them.
Only our new hands, as far as they are drawn, into another folder: python3.11 tools/pack.py hands FOLDER

A sister joins the game as soon as her folder holds an anim.json and every drawing of the states the rules put her in.
What the game must know about her (which drawing after which, and for how long) is read from that file.
"""
import hashlib
import json
import re
import shutil
import subprocess
import sys
import wave
from fnmatch import fnmatch
from functools import partial
from itertools import groupby, takewhile
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw

sys.dont_write_bytecode = True
import hands  # noqa: E402

HOME = Path(__file__).resolve().parents[1]
ART = HOME.parent / 'animation'
SOUND = HOME.parent / 'direction' / 'sound'
OUT = HOME / 'assets'
SISTERS = ['tiny', 'laugh', 'champion', 'queen']
EVERY = ['Peel', 'Back', 'Let go', 'Strike', 'Reach', 'Joy', 'Stand up']
STATES = {'tiny': ['Away'], 'laugh': ['Laugh', 'Follow'], 'champion': ['Away', 'Lie', 'Cheat'], 'queen': ['Away', 'Cheat']}  # laugh never turns away
STORY = {'door': {'1': 'after-tiny'}, 'photo': {'2': 'after-laugh', '3': 'after-champion'}}
CLEAR = (0, 0, 0, 0)
BESIDE = ['champion']  # while she reaches, her other hand rests beside our left one. The others reach across the deck


def key(n):
    """3 -> 03, '16b' -> 16b, '3b' -> 03b: the way the files are named."""
    digits, rest = re.match(r'(\d*)(.*)', str(n)).groups()
    return (digits.zfill(2) if digits else '') + rest


def put(path, write):
    """Written beside its place and then moved there: whoever reads meanwhile gets the old file or the new one, never half of one."""
    new = path.with_name('.' + path.name)
    write(new)
    new.replace(path)


def picture(path, image):
    """With a palette, for a sheet has some thirty colours: the same pixels, half the weight."""
    pixels = np.array(image)
    pixels[pixels[..., 3] == 0] = 0
    colours, index = np.unique(pixels.view(np.uint32)[..., 0], return_inverse=True)
    colours = colours.view(np.uint8).reshape(-1, 4)
    flat = Image.fromarray(index.reshape(pixels.shape[:2]).astype(np.uint8))
    flat.putpalette(colours[:, :3].tobytes())
    put(path, lambda new: flat.save(new, optimize=True, transparency=colours[:, 3].tobytes()))


def pack(pictures, name, width=1024, out=OUT):
    """Cuts the empty edges off, lays the rest out in rows, and remembers where each piece belongs in the picture."""
    pieces = {}
    for k, im in pictures.items():
        box = im.getbbox() or (0, 0, 1, 1)
        pieces[k] = (im.crop(box), box)
    places, seen, x, y, row = {}, {}, 0, 0, 0
    for k, (im, box) in sorted(pieces.items(), key=lambda p: (-p[1][0].height, p[0])):  # by name too, or two runs give two files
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
    picture(out / f'{name}.png', sheet)
    return places


def save(name, data, out=OUT):
    put(out / f'{name}.json', lambda new: new.write_text(json.dumps(data, separators=(',', ':')) + '\n'))


def runs(names):
    return [[k, len(list(g))] for k, g in groupby(names)]


def ticks(anim):
    """Her demonstration film as one name for each twelfth of a second."""
    if 'frames' in anim:
        return [next(layer[0] for layer in frame if layer[0] not in ('stage_back', 'wall')) for frame in anim['frames']]
    names, since = [], 0
    chews = {*anim.get('peelJawTicks', []), *(i for i, j in enumerate(anim.get('jawTrack', [])) if type(j) is int)}
    for i, n in enumerate(anim['shot']):
        since = since + 1 if i and anim['shot'][i - 1] == n else 0
        chewing = since in anim['drawings'][str(n)].get('chewTicks', [])
        names.append(key(n) + ('_chew' if chewing else '_jaw' if i in chews and n in anim['states']['Peel'] else ''))
    return names


def under(numbers, has):
    """Drawings that lie under our left hand and the deck, but over our right hand: from which column on they are over it.

    That is the edge of the deck, or the nearest column before it that runs through nothing of hers."""
    edge, cuts = Image.open(hands.TRACE / 'deck.png').getbbox()[2], {}
    for n in numbers:
        over = has.get(f'{key(n)}_over')
        free = (x for x in range(edge, edge - 16, -1) if not over.crop((x - 1, 0, x, over.height)).getbbox()) if over else ()
        cuts[key(n)] = next(iter(free), edge)
    return cuts


def book(anim, has, rhythm, beside):
    """Her drawings in the order the rules ask for them. Every pair is a drawing and how many twelfths it stays."""
    states = anim['states']
    holds = anim.get('holds') or {n: d['hold'] for n, d in anim['drawings'].items()}

    def held(n, nth=0):
        h = holds.get(str(n), 2)
        h = h[min(nth, len(h) - 1)] if isinstance(h, list) else h
        return [key(n), h if isinstance(h, int) else 2]

    def line(numbers):
        pairs = []
        for i, n in enumerate(numbers):
            patches = anim.get('drawings', {}).get(str(n), {}).get('patches')  # tiny's eyes cross behind her glasses in four steps
            pairs += [[Path(p).stem, h] for p, h in zip(patches, holds[str(n)])] if patches else [held(n, numbers[:i].count(n))]
        return pairs

    film = ticks(anim)
    laughs = 'Laugh' in states  # she does not turn away, she laughs with her eyes shut, and stops dead
    away, back, let_go = states['Laugh' if laughs else 'Away'], states['Back'], states['Let go']
    *warn, one, step, two, elbow, grip, three = back
    turned = warn[0] if laughs else away[2]
    enter = away[:away.index(turned)]
    leaving = [n for n in let_go if n not in back and n != turned]
    off = leaving if leaving[-1] == enter[-1] else enter
    tell = line(warn)[-2::-1] if 'reverseTell' in anim.get('variants', {}) else []  # and back the same way
    branches, variants = anim.get('branches', {}), anim.get('variants', {})
    # Let go of the card and she goes on watching: no drawing on the way home may show her eyes leaving you.
    home = branches.get('Let go after drop') or [grip, elbow, *variants['cardDropped']]
    drop = [n for n in home[:-1] if n not in away and n != leaving[0]]
    settle = [n for n in drop if n not in (grip, elbow)]
    jaw = anim['jaw']
    chew = anim.get('chew', {})
    cheat = states.get('Cheat', [])
    rub = cheat[1:-1] if len(cheat) > 4 else cheat[1:2]
    bite = jaw.get('away') or jaw.get('Away')
    return {
        'lies': bool(states.get('Lie')), 'stare': rhythm,
        'peel': runs(takewhile(lambda n: n not in (key(away[0]), key(states.get('Follow', [0])[0])), film)),
        'toAway': line(enter), 'away': key(turned), 'bite': key(bite) if bite else '',
        'laugh': [[key(n), h] for n, h in zip(away, anim['stateHolds']['Laugh'])][len(enter):] if laughs else None,
        'follow': key(states['Follow'][0]) if 'Follow' in states else None, 'slap': key(away[-1]) if laughs else None,
        'gaps': jaw.get('awayGaps') or jaw['gaps'],
        'strips': [s for s in ('', '_2', '_3') if key(turned) + s in has],
        'back': line(warn), 'home': line([warn[0], enter[-1]]),
        'stops': [{'at': key(n), 'chew': chew.get(str(n), key(n)), 'doubt': s.get('doubt', 0)}
                  for n, s in zip((one, two, three), anim['stops'])],
        'between': [line([step]), line([elbow, grip])],
        'off': [[*line(branches['Let go from one'][:-1] if branches else leaving), *tell], [*line(leaving), *tell], [*line([grip, elbow, *leaving]), *tell]],
        'snatch': line([off[0], enter[-1]]),
        'drop': [line([step, *[n for n in settle if n != step]]), line(settle), line([grip, elbow, *settle])],
        'contact': key(states['Strike'][2]),
        'portrait': [key(n) + s for n in states['Strike'][-2:] for s in ('', '_chew') if key(n) + s in has],
        'reach': line(states['Reach'][:1]), 'reaching': key(states['Reach'][1]),
        'cheat': {'in': line(cheat[:1]), 'rub': [held(n, rub[:i].count(n)) for i, n in enumerate(rub)], 'out': [held(cheat[1 + len(rub)])]} if cheat else None,
        'joy': line(states.get('Joy', [])),
        'stand': [['up1', 1], ['up2', 1], ['up3', 1], ['up4', 17]],
        'under': under([n for n in [*states['Strike'][:4], *(states['Reach'] if beside else [])] if n not in states['Peel'] and n not in back], has),
        'front': [key(n) for n in dict.fromkeys(states['Reach']) if n not in states['Peel'] and n not in back and not beside],
    }


def jump(anim, has):
    """The bowl for nine twelfths after the hit: every tangerine in the air, each landing in its own time."""
    frames = anim.get('frames') or anim.get('layers')
    if frames:
        hit = ticks(anim).index(key(anim['states']['Strike'][2]))
        flight = [[[*layer, 0, 0][:3] for layer in frames[hit + t] if str(layer[0]).startswith(('fruit', 'rim', 'stage_bowl', 'stage_flight'))] for t in range(9)]
        return [layers or None for layers in flight]
    flight = []
    for t in range(1, 9):
        layers = [['stage_flight', 0, 0]]
        for f in anim['fruit']:
            if t < f['land'] and 'air' in f:
                image, x, y = f['air'][t - 1]
                layers.append([Path(image).stem, x, y])
                continue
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
    missing = [n or f'the state {s}' for s in EVERY + STATES[name] for n in anim['states'].get(s, [None]) if n is None or not (folder / f'{key(n)}.png').exists()]
    if missing:
        print(name, 'stays out, missing', missing)
        return False
    pictures = {p.stem: Image.open(p).convert('RGBA') for p in sorted(folder.glob('*.png')) if p.stem not in ('player', 'point', 'point_in', 'stage_sleeves')}
    pictures['standup_back'], arms = hands.close('106', name)
    for n, d in anim.get('drawings', {}).items():
        if isinstance(d, dict) and 'browsFrom' in d:  # one drawing wears the brows of another
            strip = pictures[key(d['browsFrom'])].crop((144, 34, 183, 41))
            pictures[key(n)].alpha_composite(strip, (144, 34))
    # Cheeks that move while she peels lie over whatever her hands are doing
    if 'jaw04' in pictures:
        cheeks = pictures['jaw04']
    else:
        cheeks = Image.new('RGBA', pictures['01'].size, CLEAR)
        cheeks.paste(pictures['05'], mask=ImageChops.difference(pictures['05'], pictures['01']).convert('RGB').convert('L').point(lambda v: 255 if v else 0))
    for n in {n for n in ticks(anim) if n.endswith('_jaw')} - pictures.keys():
        pictures[n] = Image.alpha_composite(pictures[n[:2]], cheeks)
    for i, layers in enumerate(frame for n in anim['states']['Stand up'] for frame in anim['standUpLayers'][str(n)]):
        full = Image.new('RGBA', pictures['01'].size, CLEAR)
        for layer in layers:
            if Path(layer).stem != 'standup_ours':
                full.alpha_composite(pictures[Path(layer).stem])
        pictures[f'up{i + 1}'] = Image.alpha_composite(full, arms)  # she reaches in behind our arms
    pictures = {k: im for k, im in pictures.items() if not k.startswith('standup')}
    # The loop of her chewing in a stare is cut to this beat: down so many drawings, up so many
    beat = json.loads((SOUND / 'play' / 'play.json').read_text())['events']['chew']['in a stare']['jaw'].get(name, 'for 1, up for 0')  # laugh holds her grin open
    rhythm = [int(n) for n in re.search(r'for (\d+), up for (\d+)', beat).groups()]
    steam = sorted((k for k in pictures if k.startswith('steam')), key=lambda k: int(k[5:]))
    save(name, {'sprites': pack(pictures, name), 'book': book(anim, pictures, rhythm, name in BESIDE), 'steam': steam, 'jump': jump(anim, pictures)})
    print(name, len(pictures), 'drawings')
    return True


# The cut-ins that show our own hand, one for each sister: hands/acting.md, section 9
LARGE = {'1.png': '104', '2.png': '105'}
# Top left corners on the grid, hands/acting.md, section 6. Cards never move
PLACES = {'own': [196, 134], 'hers': [160, 114], 'next': [100, 119]}


def things():
    """What lies on the table: cards, tangerines."""
    former = json.loads((ART / 'hands' / 'hands.json').read_text())
    atlas = Image.open(ART / 'hands' / 'hands.png').convert('RGBA')

    def cut(i):
        x, y, w, h = former['sprites'][i]
        return atlas.crop((x, y, x + w, y + h))

    def layer(pose, name):
        return next((la for la in former['drawings'][pose]['layers'] if la[0] == name), None)

    parts = {}
    nine = cut(layer('pull8', 'tableCards')[1]).crop((38, 6, 70, 46))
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
    # And their back, as one sees it when the next sister looks out from under her card: the same frame, the same lozenge, the tangerine of the nine.
    back, pip, line = nine.copy(), nine.crop((13, 16, 20, 25)), '#a85f39'
    pip.putdata([(*c[:3], 0) if c == paper else c for c in pip.get_flattened_data()])
    d = ImageDraw.Draw(back)
    d.rectangle((1, 1, 30, 38), '#351b2a')
    d.rectangle((2, 2, 29, 37), None, line)
    d.polygon([(16, 5), (27, 20), (16, 34), (5, 20)], '#590c28', line)
    back.alpha_composite(pip, (13, 15))
    parts['back'] = back
    rolls = ['flick2', 'flick3', 'flick4', 'flick5', 'pull-4', 'pull-3', 'pull-2', 'pull-1', 'pull0']
    path = [[f'fruit{la[1]}', la[2], la[3]] for la in (layer(p, 'bait') for p in rolls)]
    parts |= {name: cut(int(name[5:])) for name, *_ in path}
    save('things', {'sprites': pack(parts, 'things'), 'places': PLACES, 'path': path, 'fruit': list(dict.fromkeys(p[0] for p in [path[-1], *path]))})


def hands_into(out):
    """Our hands, in four ages."""
    pictures, book = hands.ours()
    save('hands', {**book, 'sprites': pack(pictures, 'hands', out=out)}, out)
    print(len(pictures), 'pictures of our hands')


def films():
    """The films between the rules. What stands on the table is drawn live, so that heap, pile and room are the player's own; the rest are pieces."""
    play, pieces = json.loads((SOUND / 'play' / 'play.json').read_text()), {}
    cues = {**play['cutins'], **play['story'], **play['endings']}

    def piece(file, at):
        ours = file.parent.name == 'close'
        name = f'close/{file.name}' if ours else file.resolve().relative_to(ART.resolve()).as_posix().replace('layers/', '')[:-4]
        if name not in pieces:
            pieces[name] = Image.alpha_composite(*hands.close(*file.name.split())) if ours else Image.open(file).convert('RGBA')
        return [name, *at]

    def pile(folder, d):
        return [piece(folder / file, at) for file, at in zip(d['layers'], d.get('positions') or [[0, 0]] * len(d['layers']))]

    def shot(folder, d):
        """One exposure: a sister at the table with her drawing, or nothing of the table, and what lies over it."""
        her, over = {}, []
        if 'her' in d:  # a drawing of hers that needs no file of its own
            who, _, drawing = d['her'].partition('-')
            her = {'who': who, 'draw': drawing}
        for file, laid in zip(d['layers'], pile(folder, d)):
            who, _, drawing = Path(file).stem.partition('-')
            if who not in SISTERS or 'layers/dark.png' in d['layers']:
                over.append(laid)
            elif drawing.startswith('fall'):  # her tangerines in the air, so many twelfths after the hit
                her = {'who': who, 'hit': int(drawing[4:])}
            elif drawing == 'before':  # whatever she was doing
                her = {'who': who}
            elif drawing != 'wall':
                her = {'who': who, 'draw': drawing}
        return {'hold': d['hold'], 'act': d.get('action', 'story'), **her, 'over': over, **({'say': d['say']} if 'say' in d else {})}

    def film(folder, exposures, name):
        sound, holds = cues.get(name, {}), [d['hold'] for d in exposures]
        if sound.get('holds', holds) != holds or abs(sound.get('seconds', sum(holds) / 12) - sum(holds) / 12) > 0.01:
            print(name, 'has sounds that were made for other holds')
        return {'shots': [shot(folder, d) for d in exposures], 'cues': sound.get('play', []), 'beds': sound.get('beds', {})}

    def seen_by(who, d):
        return {**d, 'layers': [f'close/{LARGE[file]} {who}' if file in LARGE else file for file in d['layers']]}

    folder = ART / 'cutins'
    made = {name: film(folder, [seen_by(name.partition('-')[2], d) for d in scene['exposures']], name) for name, scene in json.loads((folder / 'cutins.json').read_text())['sequences'].items()}
    cards = {}
    for part in STORY:
        folder = ART / 'story' / part
        told = json.loads((ART / 'story' / 'pauses' / f'{part}.json').read_text())  # its pictures are named from the folder of the part
        for n, scene in told['scenes'].items():
            if n not in STORY[part]:
                continue
            whole = scene['exposures']
            ends = scene.get('endings', {'': whole[-1:]})  # the last picture comes in several ways, by turns
            for end, last in ends.items():
                name = STORY[part][n] + ('-' + end if end else '')
                made[name] = film(folder, whole[:-1] + last, name)
        for who, looks in told.get('card', {}).get('states', {}).items():
            cards[who] = {look: pile(folder, d) for look, d in looks.items()}
    # The end. The list is ours, the drawings and the sounds are theirs
    for name, scene in json.loads((HOME / 'tools' / 'endings.json').read_text()).items():
        made[name] = film(ART, scene['exposures'], name)
    del made['under-table']  # it is part of the end now
    used = {name for f in made.values() for s in f['shots'] for name, *_ in s['over']} | {name for c in cards.values() for look in c.values() for name, *_ in look}
    save('films', {'sprites': pack({k: im for k, im in pieces.items() if k in used}, 'films'), 'films': made, 'cards': cards})
    print(len(made), 'films,', len(used), 'pieces')


LAUGH = [56, 56, 57, 57, 58, 58, 62, 63]  # was 56 to 63, a drawing each: with every grin she flashed more than three times in a second


def opening():
    page = (ART / 'opening' / 'index.html').read_text()
    read = json.JSONDecoder().raw_decode
    frames = read(page, page.index('frames=[') + 7)[0]
    cues = read(page, page.index('cues={') + 5)[0]
    frames[77:85] = LAUGH
    sheet = ART / 'opening' / 'opening.png'
    put(OUT / 'opening.png', lambda new: shutil.copy(sheet, new))
    x, y = frames[1] % 10 * 320, frames[1] // 10 * 180  # what hangs there until somebody pulls it: the page shows it before anything else is here
    put(OUT / 'cord.png', lambda new: Image.open(sheet).crop((x, y, x + 320, y + 180)).save(new, optimize=True))
    again = int(re.search(r'cues\.title\+2 \? (\d+)', page).group(1))
    save('opening', {'frames': frames, 'cues': cues, 'again': again})


def found():
    """The sounds that play.json speaks of and the two of the opening, in the order in which a visitor needs them."""
    named = {name.replace('{who}', '*') for name in re.findall(r'[\w{}\[\]-]+', (SOUND / 'play' / 'play.json').read_text())}
    files = [*(SOUND / 'play' / 'sounds').glob('*.wav'), *(SOUND / 'sounds').glob('*.wav')]
    later = ['loop$', '(cut|story)_', 'laugh_', 'champion_', 'queen_', 'end_']  # before them what every table needs, and the first sister. Small ones first, so that most are soon there

    def turn(file):
        return next((i for i, start in enumerate(later, 1) if re.match(start, file.stem)), 0), file.stat().st_size, file.stem
    opening_once, opening_loop = (SOUND / 'opening' / f'{name}.wav' for name in ('once', 'loop'))
    return [opening_once, *sorted([opening_loop, *(f for f in files if any(fnmatch(f.stem, name) for name in named))], key=turn)]


def heard(wav):
    """The MD5 of the bare samples."""
    with wave.open(str(wav)) as file:
        return hashlib.md5(file.readframes(file.getnframes())).digest()


def inside(flac):
    """The same number as the maker of a flac has written it into its head."""
    return flac.read_bytes()[26:42] if flac.exists() else None


def encode(wav, new):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-compression_level', '12', new], check=True)


def sounds():
    """Files keep the names of the sound director; play.json is the only place where they are chosen. They travel as flac: half the weight, the same samples."""
    out = OUT / 'sounds'
    out.mkdir(exist_ok=True)
    play = json.loads((SOUND / 'play' / 'play.json').read_text())
    del play['cutins'], play['endings']  # they travel with their films, and so do those of the story, but for the card: it stays as long as you wait
    play['card'] = play.pop('story')['card']['play']
    files = found()
    for f in files:
        flac = out / f'{f.stem}.flac'
        if inside(flac) != heard(f):
            put(flac, partial(encode, f))
        if inside(flac) != heard(f):
            sys.exit(f'{f.name} has changed on its way')
    for f in out.iterdir():  # what the director has taken back
        if f.name not in {f'{g.stem}.flac' for g in files}:
            f.unlink()
    beats = json.loads((SOUND / 'music_beats.json').read_text())
    marks = json.loads((SOUND / 'opening' / 'opening.json').read_text())
    save('sounds', {'files': [f.stem for f in files], 'play': play, 'bars': beats['bar_starts'], 'loop': beats['loop_seconds'],
                    'opening': {k: marks[k] for k in ('music_starts', 'loop_seconds')}})


if __name__ == '__main__':
    if not (ART.is_dir() and SOUND.is_dir()):
        sys.exit('Nothing to pack: the single drawings and sounds are not in this repository. Everything the game needs is in assets/ already.')
    if waits := hands.waits():
        sys.exit(f'our hands are not all drawn: {waits}')
    if missing := hands.missing():
        print('our hands: tones without lines, for these are not drawn yet:', *missing)
    if sys.argv[1:2] == ['hands']:
        hands_into(Path(sys.argv[2]))
        sys.exit()
    OUT.mkdir(exist_ok=True)
    ready = [n for n in SISTERS if sister(n)]
    things()
    hands_into(OUT)
    opening()
    films()
    sounds()
    save('sisters', ready)
    print('at the table:', ', '.join(ready))
