"""The packed music of the opening has no hole where its two files meet, and the sound of her hand tells nothing before the picture does. python3.11 test/test_sounds.py"""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

import numpy as np

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
RATE = 48000


def heard(name):
    """The loudest of both sides, sample by sample"""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', ASSETS / 'sounds' / f'{name}.flac', '-f', 's16le', '-ac', '2', '-ar', str(RATE), '-'], stdout=subprocess.PIPE, check=True).stdout
    return np.abs(np.frombuffer(raw, dtype='<i2').reshape(-1, 2).astype(int)).max(axis=1)


@unittest.skipUnless(shutil.which('ffmpeg'), 'ffmpeg is not here')
class Seam(unittest.TestCase):
    def test_once_ends_where_the_tune_begins(self):
        opening = json.loads((ASSETS / 'sounds.json').read_text())['opening']
        for name, seconds in (('once', opening['music_starts']), ('loop', opening['loop_seconds'])):
            self.assertAlmostEqual(len(heard(name)) / RATE, seconds, delta=0.001, msg=name)

    def test_nothing_is_silent_at_the_seam(self):
        once, loop = heard('once'), heard('loop')
        for name, seam in (('once and loop', np.r_[once[-RATE // 10:], loop[:RATE // 10]]), ('loop and loop', np.r_[loop[-RATE // 10:], loop[:RATE // 10]])):
            quiet = seam.reshape(-1, RATE // 100).max(axis=1)  # hundredths of a second
            self.assertGreater(quiet.min(), 0, f'{name}: {quiet.tolist()}')


@unittest.skipUnless(shutil.which('ffmpeg'), 'ffmpeg is not here')
class HerHand(unittest.TestCase):
    def test_a_trick_and_a_scratch_sound_the_same_until_one_sees_which_it_is(self):
        act = json.loads((ASSETS / 'sounds.json').read_text())['play']['events']['act']
        for who, kind in (('queen', 1), ('champion', 2)):
            scratch, trick = ({**act[f'kind {k}'][0]} for k in (0, kind))
            names = [entry.pop('play').replace('{who}', who) for entry in (scratch, trick)]
            trick.pop('only', None)  # a note for people
            self.assertEqual(scratch, trick, f'{who}: as loud, as late and as important')
            inside = sum(beats for _, beats in json.loads((ASSETS / f'{who}.json').read_text())['book']['cheat']['in']) / 12
            one, other = (heard(name)[:round(inside * RATE)] for name in names)
            self.assertEqual(np.abs(one - other).max(), 0, f'{who}: the first {inside:.2f} seconds')


if __name__ == '__main__':
    unittest.main()
