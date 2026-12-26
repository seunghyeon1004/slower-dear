# Slower, dear.

Four sisters play the same card game every holiday, and nobody beats them. Sit down across from them, one after the other, and pull the nine from under your deck while they look away.

A visit takes about a minute and a half and hardly ever more than two, for a mouse, a finger or a keyboard. Plain ES modules on one canvas of 320 x 180 pixels, no engine, no dependency, and nothing leaves your browser. It runs from any plain web server, also in a sub-folder, and draws the same pixels in Chromium, Firefox and WebKit.

    node tools/serve.mjs      then open http://127.0.0.1:5180/
    npm test                  the rules, the picture, and whether the numbers still do what they are for
    npm run reader            bots that see only the picture, beside the same bots who are told the rules
    npm run pack              drawings and sounds into assets/ (Python 3 with Pillow and numpy, and ffmpeg)

## Playing

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Pull the nine | press on the deck and move | one finger | right arrow, held |
| Hold still | stop moving | stop moving | let go of the key |
| Let go | release the button | lift the finger | left arrow |
| Flick a tangerine, her eyes go after it | click your pile, or the other button | tap your pile, or a second finger | space |
| Point at a sister who cheats | click her | tap her | up arrow |

The first two never cheat. The last two do, but every second time a hand of theirs goes away for nothing. Look for the card in it before you point: accuse a clean hand and she shows it to you, and the round is hers. The third sister also scratches herself in every hand, sometimes before her trick and sometimes after it, so the first thing she does tells you nothing. Her very first trick cannot wait: she breaks off a stare for it. And as long as she still has something in mind, she does not reach for your card.

## At the booth

Start the server, open the game in one window and `today.html` (Alt+T) on the second monitor. Both must run in the same browser on the same machine: the ranking lives in that browser and starts anew at midnight.

    chrome --kiosk --autoplay-policy=no-user-gesture-required http://127.0.0.1:5180/

The first press pulls the lamp cord, and it also allows the page to make sound until it is loaded again. The flag allows sound without that press. If a version of the browser ignores it, nothing is lost but the sound before the first press.

| Key | |
|---|---|
| Alt+N | a clean table: back to the opening, nothing is written down |
| Alt+M | sound off or on |
| Alt+H | hold to play: down pulls, up holds still, leaving the card lets go. For hands that cannot move and hold at once |
| Alt+R | reduced motion. It is on from the start if the system asks for it |
| Alt+T | today's ranking in a second window |
| Alt+Shift+X | clears today's ranking |

A table that nobody touches for twenty seconds in the middle of a game clears itself. The switches are kept for the next start, and `?mute=1`, `?hold=1` and `?calm=1` in the address go before them.

## Licence

MIT, see `LICENSE`, for the code, the drawings and the sounds. All drawings and sounds were made for this game with AI tools under our direction.
