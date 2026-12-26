"""The packed hands against the masters of the animators, pixel by pixel. python3.11 test/test_hands.py"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import hands  # noqa: E402
import pack  # noqa: E402

MASTERS = {'tiny': 20, 'laugh': 40, 'champion': 60, 'queen': 80}
BARE = {20, 22, 23, 72, 73, 74}  # palms: nothing is drawn on them, on purpose


def solid(image):
    return np.array(image)[..., 3] > 0


@unittest.skipUnless(hands.TRACE.exists(), 'the drawings are not here')
class Hands(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pictures, cls.book = hands.ours()

    def test_the_left_hand_is_the_master(self):
        for sister, master in MASTERS.items():
            ours, theirs = np.array(self.pictures[f'{sister} 2']), np.array(Image.open(hands.TRACE.parent / 'pixel' / 'c' / f'hands_{master}.png').convert('RGBA'))
            inside = ours[..., 3] > 0
            self.assertEqual(int((ours[inside] != theirs[inside]).any(-1).sum()), 0, sister)

    def test_the_little_finger_is_exchanged_and_not_laid_on_top(self):
        flat, (x0, y0, x1, y1) = np.array(self.pictures['tiny 29']), hands.QUIVER
        for n in (30, 31):
            whole, piece = np.array(self.pictures[f'tiny {n}']), np.array(Image.open(hands.TRACE / f'P{n}.png').convert('RGBA'))
            self.assertTrue((whole[y0:y1, x0:x1] == piece[y0:y1, x0:x1]).all(), n)
            whole[y0:y1, x0:x1] = flat[y0:y1, x0:x1]
            self.assertTrue((whole == flat).all(), n)

    def test_a_shadow_for_every_hand_and_never_under_its_own(self):
        for n in hands.files().keys() - set(hands.DROP):
            if n > hands.LAST:
                continue
            shadow = self.pictures[f'shadow {n}']
            self.assertTrue(solid(shadow).any(), n)
            self.assertFalse((solid(shadow) & solid(self.pictures[f'tiny {n}'])).any(), n)

    def test_what_is_packed_comes_out_as_it_went_in(self):
        with tempfile.TemporaryDirectory() as folder:
            pack.hands_into(Path(folder))
            book, sheet = pack.json.loads((Path(folder) / 'hands.json').read_text()), Image.open(Path(folder) / 'hands.png').convert('RGBA')
            for name, picture in self.pictures.items():
                u, v, w, h, x, y = book['sprites'][name]
                again = Image.new('RGBA', picture.size)
                again.paste(sheet.crop((u, v, u + w, v + h)), (x, y))
                self.assertTrue((np.array(again)[solid(picture)] == np.array(picture)[solid(picture)]).all() and (solid(again) == solid(picture)).all(), name)

    def test_every_sound_is_the_directors_to_the_last_sample(self):
        packed, theirs = pack.OUT / 'sounds', {f.stem: f for f in pack.found()}
        self.assertEqual({f.name for f in packed.iterdir()}, {f'{name}.flac' for name in json.loads((pack.OUT / 'sounds.json').read_text())['files']})
        for f in packed.iterdir():
            self.assertEqual(pack.inside(f), pack.heard(theirs[f.stem]), f.name)

    def test_the_page_begins_with_the_first_picture_of_the_opening(self):
        first = json.loads((pack.OUT / 'opening.json').read_text())['frames'][1]
        x, y = first % 10 * 320, first // 10 * 180
        self.assertEqual(*(im.convert('RGB').tobytes() for im in (Image.open(pack.OUT / 'cord.png'), Image.open(pack.OUT / 'opening.png').crop((x, y, x + 320, y + 180)))))

    def test_a_palette_changes_no_pixel(self):
        im = Image.effect_mandelbrot((64, 64), (-2, -1.5, 1, 1.5), 40).convert('RGBA').quantize(200).convert('RGBA')
        im.paste((9, 9, 9, 0), (0, 0, 20, 20))
        with tempfile.TemporaryDirectory() as folder:
            pack.picture(Path(folder) / 'a.png', im)
            back = np.array(Image.open(Path(folder) / 'a.png').convert('RGBA'))
        seen = np.array(im)[..., 3] > 0
        self.assertTrue((back[seen] == np.array(im)[seen]).all() and not back[~seen].any())

    def test_whoever_reads_while_we_pack_gets_a_whole_file(self):
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)

            def write(size):
                pack.save('a', pack.pack({'a': Image.new('RGBA', (size, size), 'red')}, 'a', out=out), out)
                return {f.name: f.read_bytes() for f in out.iterdir()}
            old = write(5)
            with open(out / 'a.png', 'rb') as sheet, open(out / 'a.json', 'rb') as book:
                new = write(50)
                self.assertEqual({'a.png': sheet.read(), 'a.json': book.read()}, old)
            self.assertNotEqual(new, old)

    def test_the_years_lie_on_skin_and_nowhere_else(self):
        for n in hands.files().keys() - set(hands.DROP):
            if n > hands.LAST:
                continue
            young, drawn = np.array(self.pictures[f'tiny {n}']), {s: np.array(self.pictures[f'{s} {n}']) for s in MASTERS}
            skin = hands.where(young, *hands.SKIN)
            for sister, old in drawn.items():
                self.assertTrue((solid(old) == solid(young)).all(), f'{sister} {n}: another outline')
                other = (old != young).any(-1) & ~skin
                self.assertLessEqual(int(other.sum()), 5 if sister == 'queen' else 0, f'{sister} {n}: more than the stitch')

    def test_the_last_sister_sees_no_hand_without_its_years(self):
        def drawings(part):
            if isinstance(part, dict):
                return set().union(*(drawings(part[side]) for side in ('right', 'left') if side in part))
            return set().union(*(drawings(p) if isinstance(p, dict) else {p[0] if isinstance(p, list) else p} for p in part)) - {0}

        habits = self.book['against']['queen']
        acts = {k: part for k, part in self.book.items() if isinstance(part, (dict, list)) and k not in ('deck', 'next', 'dark', 'against', 'shade', 'drop', 'stay', 'up')}  # nobody is asked to stay after her
        acts['fist'], acts['wait'] = acts['fist'] if habits['fists'] else [], [acts['wait'][i] for i in habits['waits']]
        shown, plain = drawings(list(set().union(*map(drawings, acts.values())))), set()
        for n in shown:
            young, old = self.pictures[f'tiny {n}'], np.array(self.pictures[f'queen {n}'])
            skin = hands.where(np.array(young), *hands.SKIN)
            if not (old != np.array(hands.swap(young, hands.tones()[0]['queen']))).any(-1)[skin].any():
                plain.add(n)
        self.assertGreater(len(shown), 60)
        self.assertEqual(plain, BARE)

    def test_nothing_of_hers_lies_over_our_left_hand_or_the_deck(self):
        for sister in MASTERS:
            packed, sheet = json.loads((pack.OUT / f'{sister}.json').read_text()), Image.open(pack.OUT / f'{sister}.png').convert('RGBA')
            states = json.loads((pack.ART / 'models' / sister / 'anim' / 'anim.json').read_text())['states']
            self.assertEqual(set(packed['book']['under']), {pack.key(n) for n in states['Strike'][:4] + (states['Reach'] if sister == 'champion' else [])} - {pack.key(n) for n in states['Peel']}, sister)
            ours = np.any([solid(self.pictures[p]) for p in ('deck', 'deck_clean', *(f'{sister} {n}' for n in self.book['deck']))], axis=0)
            for n, cut in packed['book']['under'].items():
                if f'{n}_over' in packed['sprites']:
                    x, y, w, h, left, top = packed['sprites'][f'{n}_over']
                    drawn = Image.new('RGBA', (320, 180))
                    drawn.paste(sheet.crop((x, y, x + w, y + h)), (left, top))
                    self.assertFalse((solid(drawn) & ours)[:, cut:].any(), f'{sister} {n}')

    def test_every_sister_sees_the_same_large_hand_in_another_age(self):
        for number in ('104', '105', '106'):
            young, *older = [np.array(hands.close(number, sister)[1]) for sister in MASTERS]
            skin = hands.where(np.array(Image.open(hands.TRACE / 'close' / f'{number}_hand.png').convert('RGBA')), *hands.SKIN)
            for sister, old in zip(list(MASTERS)[1:], older):
                changed = (old != young).any(-1)
                self.assertTrue(changed[skin].any(), f'{number} {sister}')
                self.assertLessEqual(int((changed & ~skin).sum()), 20 if sister == 'queen' else 0, f'{number} {sister}: more than the stitch')

    def test_she_reaches_in_behind_our_arms(self):
        for sister in MASTERS:
            sprites, sheet = json.loads((pack.OUT / f'{sister}.json').read_text())['sprites'], Image.open(pack.OUT / f'{sister}.png').convert('RGBA')
            table, arms = [np.array(part) for part in hands.close('106', sister)]
            for n in range(1, 5):
                x, y, w, h, left, top = sprites[f'up{n}']
                drawn = Image.new('RGBA', (320, 180))
                drawn.paste(sheet.crop((x, y, x + w, y + h)), (left, top))
                drawn, ours = np.array(drawn), arms[..., 3] == 255
                self.assertTrue((drawn[ours] == arms[ours]).all(), f'{sister} up{n}: something lies over our hands')
                self.assertGreater(int((drawn != table)[~ours].any(-1).sum()), 500, f'{sister} up{n}: where is she?')

    def test_all_drawings_are_there(self):
        self.assertEqual(hands.waits(), [])

    def test_all_lines_are_there(self):
        if missing := hands.missing():
            self.skipTest(f'tones only, for these lines are not drawn yet: {missing}')


if __name__ == '__main__':
    unittest.main()
