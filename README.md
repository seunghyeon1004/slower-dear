# Slower, dear.

![The second sister laughs with her eyes shut, and our hand pulls a nine out from under the deck](docs/table.png)

    node tools/serve.mjs

Open http://127.0.0.1:5180/ and press anywhere. You need Node 22 or newer, and there is nothing to install.

Four sisters play the same card game every holiday, and nobody beats them. You play them one at a time. Your cards are bad, but there is a nine under your deck. Pull it out while she looks away. If her eyes come back when the card is half out, don't move.

You have to cheat. Play fair and the first sister beats you every time. The first two play fair themselves. Watch the other two. You all play for tangerines, and there is no money in it.

If you have ever held an angle in a shooter, you know the feeling. Your hand wants to move, and moving is what gives you away.

We made this in Korea, where a bowl of tangerines stands on the table all winter and somebody gets the cards out on holidays.

## How to play

The higher card wins.

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Pull the nine | press on the deck and move | one finger | right arrow, held |
| Hold still | stop moving | stop moving | let go of the key |
| Let go | release the button | lift the finger | left arrow |
| Flick a tangerine, her eyes go after it | click your pile, or the other button | tap your pile, or a second finger | space |
| Point at a sister who cheats | click her | tap her | up arrow |

When she looks at you, watch her mouth. As long as she chews, she is only passing the time. When it stops, let go. The card slips back under the deck and you can try again. The first two hands teach you this, and they wait until your hand is on the card.

After each sister you choose. Go home and your tangerines are yours. Stay, and the next sister plays you for twice as many. If you lose a hand, your whole pile is gone, whether she caught you or simply had the higher card. Lose a second one and you are out. She won't send you home with nothing, though. You get a tangerine for every time you cheated (and one if you never did).

The last two sisters hide a card in the lap or up a sleeve. Every second time the hand is empty, so look for the card before you point. Accuse a clean hand and she shows it to you, and the round is hers.

One visit takes one to two minutes.

## At a booth, with two screens

It runs on one machine and needs no Wi-Fi. Start the server and open the game on the screen in front of the visitor. Alt+T opens today's ranking in a second window, which you drag to the other screen. To put the name of your event on it:

    http://127.0.0.1:5180/today.html?at=NAME

You can also open the game itself with `?at=NAME`, and Alt+T passes the name on. Keep both windows in the same browser, because the ranking lives there. It shows the five best of the day and, below them, the guest who kept still under her eyes for longest. At midnight it starts again.

    chrome --kiosk --autoplay-policy=no-user-gesture-required http://127.0.0.1:5180/

Without the flag there is no sound before the first press, and again after every reload. That press pulls the lamp cord, so the sound comes on with the light.

| Key | |
|---|---|
| Alt+N | clears the table and goes back to the opening, nothing is written down |
| Alt+M | sound off or on |
| Alt+H | hold to play: down pulls, up holds still, leaving the card lets go. For hands that cannot move and hold at once |
| Alt+R | reduced motion. It is on from the start if the system asks for it |
| Alt+T | today's ranking in a second window |
| Alt+Shift+X | clears today's ranking |

If a visitor walks off in the middle of a game, the table clears itself after twenty seconds. The switches are remembered for the next start. `?mute=1`, `?hold=1` and `?calm=1` in the address override them.

## How we made it

The game is plain ES modules on one canvas of 320 x 180 pixels. It has no engine and no dependencies, and nothing leaves your browser. It runs from any web server, also in a sub-folder. In our test runs Chromium, Firefox and WebKit drew the same pixels. We have not tried it on a real iPhone or on Windows yet.

We changed the source through the MCP server of IntelliJ IDEA and ran its lint after every step. The part that helped most is an inspection we wrote ourselves, `inspections/PureStaysPure.inspection.kts`. Our bots play thousands of games through the same rules and pictures as you do. Their results only count if those files stay pure, which means that they never touch the page, a clock or chance. The IDE now marks every line that does.

Node's coverage showed us what no test had ever reached. The biggest hole was "hold to play", a whole way of playing whose words no test had seen.

The [diary](AI_SHOWCASE.md) says what each tool found, and which ones we did not use and why. It gives away the ending, so play first.

    npm test                                 the rules, the picture, and whether the numbers still do what they are for
    npm run reader                           bots that see only the picture, beside the same bots who are told the rules
    node tools/replay.mjs 76 statue 2        one visit again, line by line: seed, player, hand
    npm run pack                             drawings and sounds into assets/ (Python 3 with Pillow and numpy, and ffmpeg)

## Licence

MIT, see `LICENSE`, for the code, the drawings and the sounds. All drawings and sounds were made for this game with AI tools, under our direction. The four sisters are invented.
