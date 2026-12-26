"""The packed hands against the masters of the animators, pixel by pixel. python3.11 test/test_hands.py"""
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


def solid(image):
    return np.array(image)[..., 3] > 0


@unittest.skipUnless(hands.TRACE.exists(), 'the drawings are not here')
class Hands(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pictures, _ = hands.ours()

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

    def test_the_game_has_none_of_them_before_all_are_approved(self):
        self.assertEqual((pack.OUT / 'hands.png').exists(), not hands.waits())


if __name__ == '__main__':
    unittest.main()
