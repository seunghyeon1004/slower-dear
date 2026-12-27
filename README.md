# Slower, dear.

![The second sister laughs with her eyes shut, and our hand pulls a nine out from under the deck](docs/table.png)

    node tools/serve.mjs      and open http://127.0.0.1:5180/ (Node 22 or newer, nothing to install)

Four sisters play the same card game every holiday, and nobody beats them. Sit down across from them, one after the other, and pull the nine from under your deck while they look away.

Cheating is the game here. You do it, and sooner or later so do they. It is played for tangerines and nothing else: no money, no bets, nothing to buy. What you practise is keeping your hand still when everything in you wants to move, and reading one face before you act.

It was made in Korea, where tangerines in winter and cards on a holiday belong together. The four sisters are invented.

## Playing

The higher card wins the hand. Your own cards are poor, and there is a nine under your deck.

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Pull the nine | press on the deck and move | one finger | right arrow, held |
| Hold still | stop moving | stop moving | let go of the key |
| Let go | release the button | lift the finger | left arrow |
| Flick a tangerine, her eyes go after it | click your pile, or the other button | tap your pile, or a second finger | space |
| Point at a sister who cheats | click her | tap her | up arrow |

The first two hands teach you, and they wait until your hand is on the card. When her eyes come back, do not move. As long as she chews she is only passing the time; when her mouth goes still, let go.

After each sister you choose: stand up and keep your tangerines, or stay and play for more. If she catches you, or if your card is the lower one, your whole pile is gone, and the second time you are out. Nobody leaves with nothing, though: whoever is thrown out is given a tangerine for every time they cheated, and one if they never did.

The first two sisters never cheat. The last two do, but every second time a hand of theirs goes away for nothing. Look for the card in it before you point: accuse a clean hand and she shows it to you, and the round is hers.

A visit takes one to two minutes.

## At a booth, with two screens

Start the server and open the game on the screen in front of the visitor. Alt+T opens today's ranking in a second window, for the other screen. The ranking can carry the name of the event:

    http://127.0.0.1:5180/today.html?at=NAME

If the game itself is opened with `?at=NAME`, Alt+T passes the name on. Both windows must run in the same browser on the same machine: the ranking lives in that browser and starts anew at midnight. It shows the five best and, below them, who has kept still under her eyes for longest.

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

## How it is made

Plain ES modules on one canvas of 320 x 180 pixels, no engine, no dependency, and nothing leaves your browser. It runs from any plain web server, also in a sub-folder, and in our test runs Chromium, Firefox and WebKit drew the same pixels.

The source files were changed through the MCP server of IntelliJ IDEA and went through its lint after every step. What helped most was a rule of our own that the IDE now watches over: `inspections/PureStaysPure.inspection.kts` marks every line in which a file that calls itself pure touches the page, a clock or chance. The bots that test the game play through these same files, so their results count only as long as that holds. The search for what no test had ever reached, with Node's coverage, found a whole way of playing, "hold to play", whose words no test had seen. What each tool found, and which ones we did not use and why, is in the [diary](AI_SHOWCASE.md). The diary gives away the ending, so play first.

    npm test                                 the rules, the picture, and whether the numbers still do what they are for
    npm run reader                           bots that see only the picture, beside the same bots who are told the rules
    node tools/replay.mjs 76 statue 2        one visit again, line by line: seed, player, hand
    npm run pack                             drawings and sounds into assets/ (Python 3 with Pillow and numpy, and ffmpeg)

## Licence

MIT, see `LICENSE`, for the code, the drawings and the sounds. All drawings and sounds were made for this game with AI tools under our direction.
