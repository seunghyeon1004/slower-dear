"""The packed music of the opening has no hole where its two files meet. python3.11 test/test_sounds.py"""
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


if __name__ == '__main__':
    unittest.main()
