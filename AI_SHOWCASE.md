# How this was built, and with which JetBrains tools

**This diary gives away how the game ends. Play first, it takes two minutes.**

Who "we" are: one person in Korea, who decides, and a small crew of AI agents. Claude Code wrote the code. One agent directs the animation, another one the sound. The readers and judges in this diary are language models that had never seen the game and were shown pictures from our films. The players, visitors and newcomers in it are bots. No human guest has played the game yet.

A diary, kept while working. Newest entry last. It says what was done in the IDE and what was not.

## Before the IDE (26 December 2026)
Outside JetBrains tools: a grey prototype of the rules in a plain page, played by bots, until a good reader of faces could win and a careless hand could not; the drawings (OpenAI image generation, then reduced and redrawn by our own scripts); the sounds (synthesised by our own scripts). They are brought into this project as they are finished.

## 26 December 2026, the first stone
- IntelliJ IDEA 2026.3.2, new project. The IDE's built-in MCP Server is switched on, and Claude Code works through it: files are created and patched with `create_new_file` and `apply_patch`.
- The rules, their tests and the bots move in. One number had become useless (the chance that a mouth lies: nobody's does any more), so it left the code.
- `lint_files` on the first files: three warnings that 25 green tests had not shown: an assignment inside a condition in `rules.js`, a result nobody read and a parameter nobody used in the tests. All three repaired.

## 26 December 2026, one real table
- The page around the rules: `sister.js` chooses her drawing, `hands.js` yours, `picture.js` puts both into one plain object, `stage.js` draws it, `sound.js`, `input.js`, `film.js` and `main.js` do what their names say, `tools/pack.py` packs the drawings and sounds. All created and changed with `create_new_file` and `apply_patch`; written by Claude Code, not typed in the editor.
- `apply_patch` put a few comment lines two lines too high when a hunk had little context. `lint_files` showed it at once ("described parameter does not appear in the signature"). After that whole files were sent for such changes.
- `lint_files` on all seventeen files: 37 warnings, most of them names from JSON that the IDE could not know. They are gone because the shape of a sister, a pose and a sheet is now written down once as a type, not because a rule was switched off.
- Found outside the IDE: bots in a headless browser showed that a very short key press was lost and that a quick second click was taken for the first. Reading the sound code showed that the end of a run during chewing would have stopped with an error. The IDE's debugger was not used for them.

## 26 December 2026, four sisters
- Tiny and laugh sit down too. The pack script reads their drawings; laugh needed new code, because she does not turn away: she laughs with her eyes shut and stops dead. All files were written with `create_new_file`, and `lint_files` found nothing in them this time.
- Tests first, then the rules: tiny's second lesson is always a serious stare, the champion cheats only in her lap and the queen only in her sleeve, laugh's lids stay shut for a quarter of a second after she stops.
- A bot that sees only the picture did much worse than the same bot told the rules, and that led to a real fault: a hand laid on the deck while the cards were still being dealt was ignored until it was lifted and pressed again. Repaired in the rules, with a test. Found from outside the IDE, not with its debugger.

## 26 December 2026, the films between the rules
- Full-screen drawings now play between the rules: the strike, what falls out of a sleeve, the dark between two sisters with its story, the end. One player (`src/film.js`) runs them all from a list of drawings, holds and sounds; `src/visit.js` makes the rules wait. The pack script reads the lists of the drawing side, so a corrected drawing needs no code. Files were written with `create_new_file`.
- `lint_files` on twenty files: a JSDoc that no longer matched its function, a name that the IDE took for an outdated one of the browser, and a type that was declared in the wrong comment. All three were put right in the code.
- The bots lost an advantage no person has (they saw how far her eyes still had to travel). The numbers in `TUNE` were then set again, measured with bots that see only the picture, and that measurement is now a test. This was done with scripts, not with a tool of the IDE.

## 26 December 2026, the booth
- A second window shows today's ranking, and the people at the booth have keys for a clean table, sound, hold-to-play and reduced motion. The files were written with `create_new_file`, and `lint_files` found nothing in them. While writing the second window it turned out that it scaled its canvas and loaded its drawings with a copy of the code of the first, so both now use `src/screen.js`.
- Two hundred visits were played by bots, one after the other in the real page, three hours of play in half a minute: no error, and the memory stayed level. The count of page elements crept up, because every number that was ever written was kept as a small picture. That store now empties itself; a second round of six hundred visits showed it doing so. Measured with a script, not with the IDE.
- The sounds of the story scenes had been delivered and copied, but no film played them: the pack script read only one of two lists. A test that no film may be silent failed first and passes now. The files were changed with `create_new_file`; the mistake was found by looking at the list of new files before the commit, not by a tool of the IDE.

## 27 December 2026, a new place for every card
- The cards moved to places they keep for the whole game, and the two answers to "stay or stand up" moved to the top. Every place now comes from the data, none stands in the drawing code. Files were written with `create_new_file`; `lint_files` found one call with a missing argument in a test.
- Two tests failed at once, although no number of the rules had changed. The good bot beat the last sister in 30 instead of 40 tries of 100. Moving one place after the other showed why: the way from the deck to her cheating hand had become 40 pixels longer. The numbers were set again, after a test that now says how hard each of the last two sisters has to be. Found with scripts, not with a tool of the IDE.
- The choice of the drawings for new hands was built before the drawings exist: `src/acting.js` gets the state of the game and gives back numbers, and a test holds them against the table of the animators. The test showed that one of two gestures after a blow could never have been seen, because a second blow ends the run. `lint_files` asked for three types that were missing; they are written down now. Files were made with `create_new_file`.

## 27 December 2026, reading against pressing
- A new bot points at the last sister whenever a hand of hers moves, without looking what it holds. It won far more often than the bot that reads her. She now scratches herself for nothing one time in three, and the difficulty was set again. The pointing bot is still not worse than the reading one, so the test that asks for it stays open, marked as `todo`. Measured with scripts; `rules.js` and the tests were changed with `create_new_file` and checked with `lint_files`.

## 27 December 2026, three ends
- The end was built again: one film for whoever has met the last sister and lost, one for whoever has won, a short one for everybody else. Pictures, times, words and silences come from a list, `tools/endings.json`, and one picture in it is a stand-in. `lint_files` found two wrong types, one in `film.js` and one in a test.
- Photographs of every picture of the three ends, taken in the real page by a script, were laid beside the storyboard. That showed a row of times read wrongly and two ends without any sound; both are put right, and a test now holds the silence and the return of the sound.
- Packing the same drawings twice gave two different files, because pieces of the same height came in any order. They are sorted by name too now, and two runs give the same bytes. Found by comparing files, not with a tool of the IDE.

## 27 December 2026, a shadow in the wrong place
- While the shadows of the new hands were prepared, a measurement showed that the present shadow lay on top of our own card, on up to two thirds of it, since the cards had moved. It is drawn before the cards now, in a colour that fits each table. A new test, `test/stage.test.mjs`, fails when the order is turned round; that was tried on a copy. Found with a script and photographs, not with a tool of the IDE.
- One gesture of the new hands covers your card, so the smallest move of the pointer ends it. Its test was written first. `lint_files` then reported two types in an older test that nobody had touched: a name in the new test had confused the guess of the IDE. The name was changed and both reports went away.

## 27 December 2026, a shorter way to the last sister
- The champion needs one won hand instead of two, so that one first-timer in four meets the last sister, who became harder in return. The goals were written as tests first, and they failed on the old numbers: nine rounds in ten must show how the champion cheats, never in the first three seconds.
- Two older tests failed after the change. Taking it apart showed that a flick had not lost its worth: it earns it at the last table now, and those tests stood up before her. They measure the whole road now, with the same bounds. A softer setting for the champion was measured and thrown away, because her still mouth would have been an empty threat.
- All numbers come from scripts. `rules.js` and the tests were written with `create_new_file` and checked with `lint_files`, which found nothing this time.

## 27 December 2026, new hands on trial, and sounds for the ends
- `tools/hands.py` packs the single drawings of the new hands into one sheet, makes their shadows and says which numbers the game still waits for. `test/test_hands.py` holds the result against the masters of the animators, pixel by pixel. Nothing of it is in the game yet: the opening, which is drawn with those hands, was already in and was taken out again.
- `src/acting.js` learnt three things, each with a test before it: a waiting hand is not disturbed by a trembling pointer, only by one that comes to the card or presses; after a stare the hand runs back along the card instead of jumping; and it says which hand lies over the other. The first try of one test forgot the event that starts a pull. `lint_files` found an argument there that nobody used.
- The ends have their final photographs but for one, and sounds of their own. The pack script says so when a sound was made for other lengths than the pictures have.

## Pointing at a clean hand

Until now a wrong accusation cost tangerines, and a bot that points at every movement of her hands beat the one that looks what the hand holds. The new rule was written as tests first, in files created through `create_new_file`: her clean hand is shown, then her eyes, then her laughter, and only then the tangerines go. The tests found two mistakes of the first version. She went on chewing for the length of one drawing, and a stare could begin in the very step in which her own hand moved.

The rule alone was not enough: the bot that points blindly still won more often than the reader, because her real trick always came first. Now an honest movement comes before it or after it by chance, and she does not reach for the card before both are done. In 1200 runs each, the reader who never flicks beats all four sisters in 16 of 100, with flicks in 21, and whoever points at everything in 9. `lint_files` over all changed files: no warning.

## The new hands sit down at the table

All 88 drawings of our hands are in the game, chosen by `src/acting.js` from the table in `tools/acting.json`; the packer (`tools/hands.py`) puts them on one sheet and makes the shadows. The two large pictures of the blow and the one of standing up are built from three layers each. All files were written with `create_new_file` and checked with `lint_files`, which found one unresolved name in a test.

Photographing every drawing the first time the real page shows it found four mistakes that no test had seen: at the blow the nine vanished one step too early, in a lost show it stuck out by one pixel, the hands were missing at the choice between staying and standing up, and the arrow of the first lesson was half hidden. The first two have a test now. 120 visits of bots, one after the other: no message in the console, 2.7 MB of memory.

## She smiles, and she reaches in behind our arms

The won ending closes with two new pictures of the queen in place of her portrait, and the second one stays under the result. The picture of her standing up is now laid in the right order: table, her hand, our hands. None of today's drawings touch each other there, so nothing looks different yet; a test keeps the order for the drawings to come. The files were written with `create_new_file` and checked with `lint_files`.

## Her first trick breaks off a stare

Most of the bots that play like newcomers never saw the third sister cheat, because she was busy staring at them. So the first trick of a run no longer waits for the end of a stare. The hand that sat still keeps its card, its tangerines and its chance.

The first note here said the idea had no effect. That was wrong: it had been read from the wrong column of the table, the one for all rounds and not the one for the first. Then the conditions for taking the idea were written down, and bots that see only the picture played with seeds nobody had used, without the rule and with it. In 100 runs:

| | 1200 runs each | 6000 runs each |
|---|---|---|
| bots like newcomers who see the trick in the first round with her | 47.6, then 60.8 | 46.7, then 61.2 |
| bots like newcomers who meet the last sister | 29.0, then 31.5 | 28.6, then 31.4 |
| all four beaten, by who reads her | 12.5, then 12.2 | 15.1, then 14.7 |
| all four beaten, by who reads her and flicks | 20.2, then 20.1 | 20.1, then 19.6 |
| all four beaten, by who only points at hands | 10.8, then 10.1 | 9.7, then 10.1 |
| the same with quicker eyes | 14.7, then 14.6 | 12.6, then 12.3 |

One condition failed in the 1200 runs: whoever only points at hands must win less often than whoever reads her. It failed without the rule as well, and at that length chance is as large as the difference. The 6000 runs were made after that, so they did not count as a pass. A last test was named beforehand, seeds from 40001, 6000 runs with the rule: reading her wins all four in 14.9 of 100, pointing in 8.9, pointing with quicker eyes in 13.0. The rule went in.

The test that a flick for an opening gains nothing now plays 3000 runs instead of 600, with the same threshold, because 600 were too few to tell. The tests of the numbers moved into `test/numbers.test.mjs` and run beside the others: 46 seconds with the lint instead of 80 without. Files were written with `create_new_file` and checked with `lint_files`, no warning.

## Every pixel of the film

The sisters have new hands, 58 drawings, packed under the same names. For the film every call that draws was written down, the packed pictures were laid together again from that list by a second program, and each frame was held against the result. That found two mistakes nobody had seen by eye. The small hand that says where to point stood on half a pixel and was smeared into stripes. And our own hand flickered on its way to the card: it feints there, back and forth, and a quick pointer drove it through those drawings thirty times a second. Now a feint is only for a pointer that takes its time, and each of its drawings stands a whole beat.

Both have a test that failed before the change. Files were written with `create_new_file` and checked with `lint_files`, no warning.

## What lies over what, once more

Three things the film had shown. When the second sister strikes, her other hand lay on top of ours and hid a finger. First our hand was put in front for her alone; then the measurements showed the same at the champion and, for one drawing, at the smallest sister, so it became one rule for the hit: from the drawing before it to its end nothing of hers lies over our left hand or the deck, while her stick lies over our right hand. Which drawings belong to the hit comes from her own book, not from a list of exceptions. The hand that goes to the sore wrist used to be there at once; now it comes from below in one drawing more, taken from the one that follows, so the gesture is as long as before. And the last words stand where they will stay: the first line no longer jumps up when the second one comes.

The laugh had a flaw that only a slow film shows: a new drawing could begin a few hundredths of a second before she stopped dead, and flash. The rules know when she will stop, so now they tell the one who chooses her drawing, and nobody else. In 600 runs 573 of 1407 stops had come within a beat after a new drawing; now none does, and every stop is in the same step as before.

Every one of these has a test that failed before its change. The one for the hit lays down each of her drawings with each shape of our hands, for all four sisters, and looks at what comes last. `lint_files` found one argument in `src/stage.js` whose type did not fit; the line was rewritten, no warning is left.

When the third sister reaches for the card, her other hand rests beside our left one, and it lay on our knuckles: the fault of the hits once more. The rule of the hit now covers that moment too. `pack.py` writes into each sister's book which drawings lie under our left hand and from which column on they lie over our right one, and it looks for a column that runs through nothing of hers. The others reach across the deck, so they stay in front. Photographs of the running game showed two more things: the shade of the table fell on her fingertips, four pixels of it, and a rolling tangerine passed over them. She is now laid down after both.

A hand had once been packed without the lines that belong to it, and nobody noticed before the film. `test_hands.py` now goes through every drawing that `acting.json` asks for and names those that came out bare; six are bare on purpose. It was tried with entries taken away, and it named exactly those. `lint_files` left no warning.

## The ending gets a question

Three AI readers who knew nothing of the game all stumbled over the same place: a hand puts a nine under our deck, for less than a second, and nobody was sure why. Now four hands do it, one after the other, and before that she asks who gave you the nines. Only whoever reached her and has cheated is asked. The tests came first: the words for no cheat, one and more, how long each pair of lines stands, the holds of the new drawings, and the short ending as it was.

A film of it showed what no test had: the result was cut off after two thirds. The page clears the table when no hand has moved for twenty seconds, and the longer ending had grown past that. Nobody has to move a hand at the end, and the end does end by itself, so the clock now runs only while there is something to play. In the real page, with hands that do not move, the result stands its full six seconds, and a table left in the middle of a hand is still cleared after twenty.

The question also had four and a half seconds of near silence around it, which could be taken for a fault. Now one hears the steam and the pot while she looks at you, until the film begins. A new test runs `src/sound.js` on a machine that makes no sound and only remembers what was started and stopped: it plays through every kind of ending and looks at which sounds are on. The sound director found that the steam had been far too quiet everywhere, because its file is recorded softer than all the others; the number lies in the director's `play.json`, so nothing in the code had to change for it. `lint_files` found one argument in the new test whose type did not fit; no warning is left.

## Whose shoes

The three pauses between the sisters now show our own sneakers: kicked off after the first one, until a toe sets them straight, worn after the second, mended after the third. After the second a hand comes back and leaves half a tangerine at our place, and in the photograph a light slides from the four faces to the card with the nines. The tests came first. Those for the order and the holds of every picture and for which shoes stand after whom, never changing by themselves, failed against the game as it was. `pack.py` now says for every film, not only for the endings, when its sounds were made for other holds.

The steam and the pot used to step back whenever a loud sound came, and jumped forward again after it. Nobody could hear that while the steam was too quiet. They now go past the place where the other sounds are turned down; a test plays three runs and looks where each sound that goes on is connected.

Below the last words one row of the picture was still to be seen, and there her white collar made two short dashes, like a broken underline. The words now stand on the frame, and on the result screen, where there is no frame, on the edge of the screen. A test plays through the endings and measures where the lowest box stops. The packer now writes every file beside its place and then moves it there, because a test had once read half a picture; the IDE's lint had nothing to say about either change.

## Open to everybody

The same six runs in Chromium, Firefox and WebKit gave 15,643 pictures in each, and not one pixel was different. The sound was another matter. We had always tested with a mouse in Chromium, and with the sound lock of the browsers off without knowing it: the test tool's own questions to the page count as a visitor's press. With the lock on, two faults showed. On a touch screen the whole opening was silent until the second tap, because a finger counts only when it is lifted. And in WebKit neither mouse nor key brought any sound, because it can call a waiting sound "interrupted", and we only woke one that was "suspended".

Both are mended, and the sound now stops while the page is hidden. Before, the pot went on boiling while the game stood still. A browser that forbids us to keep anything no longer leaves the page black. The tests for all of this were written first and seen to fail; the files went in through the IDE, whose lint found nothing.

Then we put the game behind a line of 10 megabits. The cord of the lamp was there after 2.3 seconds, and the first sound after 24.7, when half the game would have been over. The sounds now travel as FLAC, which is half the weight and gives back the same samples; the packer compares a checksum of each. The sheets have a palette, half the weight again and the same pixels. And everything comes in the order in which a visitor needs it: the cord after 0.2 seconds, the opening after 0.6, a seat at the table after 1.5, the music of the opening after 2.3 if one pulls the cord at once. We also tried to name all modules in the page so that they load together, as one reads everywhere. It saved 18 milliseconds and delayed the first picture by 130, so we took it out again.

In the IDE the lint twice said that the table might not be laid yet when somebody sits down. It could not know that we ask first, but the line reads better now.

We measured whether anything flashes more than three times in a second (WCAG 2.3.1), first in two films and then in forty visits played in the page. One second of the opening was over the limit, the one in which the second sister laughs; what became of it stands further down. We also looked at play, a stare and the choice with the three usual kinds of colour blindness. Eyes, cards, numbers and the plate one points at are told apart by light and shape in all of them, so nothing was changed.

Then we asked the IDE for more than lint. Its inspections over all 42 files of the project found nothing. Its search showed 49 exports, and two of them nobody imported: they are private now. One function had the same name as a variable in another file, and `rename_refactoring` changed it in four files and left the namesake alone.

The most useful find was that one can give the IDE a rule of one's own. Seven files of this game call themselves pure in their first lines: they may touch neither the page nor a clock nor chance, because the bots play through the same files as the visitor. Until now that was a promise in a comment. `inspections/PureStaysPure.inspection.kts` makes the IDE watch over it, and also over the two doors `localStorage` and `fetch` go through. We tried it on code that breaks the rule: it marks the line, also in the ordinary `lint_files`, and it is not fooled by comments, by text in quotes or by a property of the same name. In the game as it is it found nothing. Two things on the way: the variant of the tool for a whole project reads only Java and Kotlin, so our files went in one by one, and the new file made the IDE ask whether it should be added to Git, in a dialog that kept it from working until somebody had answered.

## The first twenty seconds

Three AI models in the part of a jury, who had never seen the game, looked at our film. All of them stumbled at the start: nobody says that the high card wins, and whoever is thrown out leaves with nothing. So the cord swings now and a small hand pulls at it, HIGH CARD WINS stands beside the open cards, the small hand shows the pull, and the second hand of cards teaches three words in order: DON'T MOVE, LET GO!, SAFE. Whoever loses everything is given as many tangerines as they have cheated times, and a place in the ranking.

To see whether the lessons work we wrote a new player for our bots, a slow one who does what the screen says and nothing else. It won the first hand always and the second never: 0 of 300. Her look had become longer, and the time to pull again was gone. Now no clock runs in the two lessons before the card is in your hand, and she does not eat while she teaches. The slow one wins both hands in 1,000 of 1,000 runs. The next run of the other bots found the mistake in that rule: she also waited for a hand that already had the nine, and the visit never ended. All files were changed through the IDE. Its lint found one thing, the type of a function that had come to answer with more than a number.

## What the IDE did, and what it did not

**Run configurations.** Start, test, bots and "replay one seed" are in `.idea/runConfigurations` now. We wrote the four files by hand, and `get_run_configurations`, which had answered with an empty list until then, named all four. "Replay one seed" is a small new tool, `tools/replay.mjs`: the same seed and the same player give the same visit, written down line by line.

**The debugger.** The question was a real one: in the second lesson the screen says DON'T MOVE and then LET GO!. Whoever does not let go, but lies still for the rest of the look, is meant to come through there as well. So why were 11 of 1,200 players struck who did just that? We set two breakpoints with conditions through `xdebug_set_breakpoints`, at the lines of `src/rules.js` that add doubt for a moving hand and that strike. Starting the session made the IDE ask on the screen whether an outside program may run something. That is for a person to answer, so the question was cancelled and the debugger did not run then. It did later, as the last entry tells. The replay and a count of our own gave the answer instead. In all 11 runs the hand had crept, by 1.5 to 2.5 pixels more than the four that are allowed, and without that creeping her doubt would have been between 0.61 and 0.75 of what it takes. A hand that lies still is not struck in the lesson, so the rule stayed as it is, and the replay now prints how far the hand has crept.

**Coverage.** The IDE's coverage starts a run configuration too and would ask the same question, so we did not call it then. Node's own coverage (`--experimental-test-coverage`) showed what no test had ever reached. Nearly every line was covered, and still a whole way of playing was missing: with "hold to play" the screen says PRESS, DON'T PRESS and MOVE AWAY!, and no test had ever seen one of these words. Neither had any test looked at the films or the opening with reduced motion, or at places like 11TH and 21ST in the ranking. All of them have tests now. The slow beginner wins both lessons in that way of playing too. Nothing in the game was wrong; one expectation in a new test was, and it was corrected.

**A word on our own inspection.** The first time it runs, the IDE downloads its Kotlin compiler into its cache, 192 MB here. Whoever tries `inspections/PureStaysPure.inspection.kts` will see the same.

## The jury's first page

The README is new: a picture of the game, one line to start it, and what one does at this table, with the numbers of the game as it is now. It went in through the IDE like the rest. While writing it we held every sentence against `src/rules.js`, and one was wrong: not only being caught costs the whole pile, but also a hand with the lower card.

## Three things that flashed, and a lesson that punished

The rule for flashes allows more than three in a second only on a small part of the picture: 1,360 of our pixels in one window. The laugh in the opening had three and a half on 1,927. The animation director took one grin out of it, and now it is about 340. A look at films alone had missed two more places. After LAST WARNING our hand trembled too fast, on 1,526 pixels; it now trembles half as often. And a pointer that goes quickly back and forth beside the card made our hand flicker between two drawings, on up to 1,995 pixels; the hand now takes a third of a second to turn round. `test/flash.test.mjs` draws the opening and six visits on a small canvas of its own and fails for each of the three in the old version. A wider run over 432 visits found nothing over the limit after the change.

The other correction is to our own entry above. We had decided that the players struck in the second lesson were struck rightly, because their hands had crept. But the four pixels that were allowed are four of 1,280, and no human hand lies so still for three and a half seconds. In that one look it may creep by twelve now, and none of 1,200 is struck for doubt who keeps still. Commit `444f7be` still shows the old case: `node tools/replay.mjs 76 statue 2`.

Two films made for people who know nothing about the game showed the rest. When the nine is in, the two lessons now show the cards after one second instead of leaving the guest to wonder. DON'T MOVE stays until LET GO! takes its place, so that her jaw is the only thing that stops. The small hand no longer pulls the nine out from under the guest's own hand. LAST WARNING stands longer, the two plates of the choice are higher, and one hears her put down the tangerines that she gives. Each of these has a test. The lint of the IDE stumbled over one of them in a file we had not touched: a function called `look` in the new test made it misread `s.look` in another one. It got another name.

## The debugger, on the case that is solved

This time the start was allowed. The case is only in the old version, so we checked out `444f7be` and ran "replay one seed" (seed 76, the player who never lets go, hand 2) in the IDE's debugger, with two breakpoints with conditions in `src/rules.js`. It stopped at line 292, where the hand first leaves the four pixels that are allowed: her doubt was 0.497 of 1, 2.3 seconds into a look of 3.5. It stopped again at line 294, where doubt becomes a hit: doubt 1.0004. The hand had crept 1.55 pixels too far at most, and that made 0.248 of it; without it her doubt would have been 0.753. The look had run 3.483 of its 3.5 seconds, so the hit came one step, a sixtieth of a second, before she would have looked away. It was no new bug: the replay had already told the reason, and the twelve pixels were already in. New to us was how close it had been. `xdebug_get_frame_values` came back empty at both stops, so each value was asked for by `xdebug_evaluate_expression`.

`coverage_run_configuration` for our run configuration "test" answered at once: "Run configuration 'test' does not support coverage." It is an npm script on Node's own test runner. So the only coverage we have is Node's: of the twelve files in `src` that the tests load, every line is reached but two, 54 and 55 in `stage.js`. The files that only run in a browser are not in that number.

Two of our agents had measured flashing and come to different answers. The wider run had used a window of 114 by 85 of our pixels, which is right for a picture scaled by three; the other a window of 85 by 64, for one scaled by four, with a smaller limit. The smaller one is stricter, and it is the one in the test.

A question from the agent who leads the work found a check that had measured nothing. The bots that never look at the sisters pull by the clock, for 1.65 seconds, and a whole card takes 2.05; one of them never stopped pointing either. So three of the four that cheat had never won a single nine, in any version we ran again, and "who does not look never meets the queen" was true for the wrong reason. They now learn in the two lessons like everybody else, and after that they pull the whole card without looking. All who cheat beat the first sister, and fewer than one in a hundred meets the last. The best such a player can do is to stand up with ten tangerines, where a good reader takes home 47 on average.

## Two AI readers who never saw her mouth

Two AI readers who did not know the game understood it after fifteen seconds, both from the words alone. Neither had noticed that her mouth is what one has to watch. The animation director found out why: of the 114 pixels that move when the first sister chews, only 12 were at her lips. She has a new drawing with an open mouth, and before the second hand a second card shows what it is about. WATCH HER MOUTH stands beside her, she chews for fourteen drawings, one hears it, and then her mouth is still. With reduced motion she chews half as fast, since the usual way of leaving out short drawings would have left out the chewing altogether. In the hand itself her mouth is now still for half a second before LET GO! comes, where it was a quarter.

STAND UP is called GO HOME. The number beside the tangerines on the right is not written while the first sister plays, because nothing can be done with them yet. LAST WARNING stands for fourteen drawings after a lower card too, where it had been six.

The slow beginner of the bots still wins both lessons, 1,000 times out of 1,000, now in 26 seconds instead of 24, and the two bots that play like first-timers lose the second hand as often as before (4.2 and 0.3 in a hundred). The new tests were tried with the old values: with five silent drawings instead of six, a shorter warning, or a card that can be pressed away too early, they fail. The lint of the IDE first reported two names in `src/acting.js`, a file we had not touched. The cause was in a new test: a list of numbers by the names of the sisters, which it took for the shape of another table. The test now uses a plain list.

## Pointing without looking

The bot that points at the sisters all the time turned out to be a poor witness for one more question: does it pay to look what a hand holds before one accuses it? A better one is as quick as our best reader and points at every movement of a hand. On the whole road it beats all four in fewer than 1 of 100 visits, where the one who looks does so in 22, and it beats the queen in 2 against 25. With the champion the answer was less clear than we had thought. Played by the rules alone it beat her in 45 of 100 visits, but with the films in between, as a guest plays it, in 70, against 99. The film gives the hand time to come back to the card, and with two hands to lose, luck is enough. Counted by those who lose no hand to her, it is 46 against 90. The test now asks all of this, and it fails when her empty movements are taken out of the rules. Found with bots outside the IDE.

## A second of nothing, and what a still mouth means

Two more AI readers watched her mouth now, and did not know what was to happen there. So the second card goes on: four drawings after her last bite the words change to IT STOPS? LET GO!, and they can be pressed away only when they have stood for four drawings. The last two readers, AI models as well, both said that they would let go when her mouth stops. One was sure, the other called it a guess. LAST WARNING now stands for fourteen drawings in the third case too, when one has accused an innocent hand. Two tests had the old length in them and failed, as they should, and have the new one now.

The sound director measured our film of the opening and heard nothing for a second after the title had fallen: the first of the two music files had an empty second at its end, so the tune came late and stayed late against the picture. The file was corrected and packed again, without a change in the code. `test/test_sounds.py` now decodes both files and looks at the place where they meet. It fails for the old file and passes for the new one. One drawing of the opening was repaired as well: our right hand had only four fingers in it.

The slow beginner still wins both lessons, 1,000 times out of 1,000, now in 27 seconds. The new files were copied into the project and then checked by the IDE's lint, no warning.

Whoever plays by holding never reads LET GO! in the hand, but MOVE AWAY!, and the new card said LET GO! to them as well. It now takes its word from the same place as the hand. It is too long for one line beside her, so it stands in two. A test plays both ways, also with reduced motion, and compares the card with the hand.

When you find one of the last two sisters out, a short film runs before you can go on. We wrote a test for a guest who puts a finger on the card while that film still runs and keeps it down. It failed: the card was in the hand in 0 of 40 tries, because the rules still remembered the click on her hand and waited for the button to go up first. One line in `src/rules.js` forgets that click, and now it is 40 of 40. The rules and the test were written into the project with the IDE's `create_new_file` and checked with `lint_files`, no warning.

Our animation agent looked at what happens when one points at an innocent hand very early. She first played the rest of her turn, and that used up the third of a second in which she shows her empty sleeve. So a guest could lose everything without seeing why: with the champion the open hand stood for a single step. Now she drops the rest of the turn and shows the hand at once, for a quarter of a second at least. The new test points at both sisters after 0, 1, 2 and 3 drawings. It failed before the change. Changed through the IDE, no warning from its lint.

## She cannot look at you

Pointing at the queen at the right moment was worth nothing: in 1,500 visits our sharp bot beat her in 26 of 100 when it pointed and in 28 when it never did. Now her eyes stay away for three seconds instead of 1.6, and she says I CAN'T LOOK AT YOU. The words stand for eight drawings before the table is free and for ten after. A whole card takes a little over two seconds, so whoever begins while they stand has the nine in time.

The number alone would have made her a liar. She also feels the pull and looks back for it, and in 60 of 93 cases she did so in the middle of the three seconds. This is switched off while she is ashamed, for her only. The tests came first and failed with the old rule. Later we put eight old or wrong values back one by one, and each time at least one test failed. Watching the film of it showed one more mistake that no test had seen: a drop of sweat on the table vanished under her words and came back after them. It has a test now.

The files were changed through the IDE. Its lint found the same lines in two of the new tests; they share one helper now, and no warning is left. The numbers come from our bots, outside the IDE. Whoever catches her now wins the hand, and that helps those who point at everything too: they beat her in 35 of 100 visits, where the sharp bot does in 45. Four tests about the difficulty still hold the old numbers and fail. What becomes of that is not decided yet.

A hand of hers can move twice in one round, once for a trick and once for a mere scratch. Our animation agent found an injustice in it: she cheats, you point a little late, the scratch has just begun, and the game says you were wrong although you saw the nine. So as long as a second movement shows nothing yet, the finger speaks of the first one now. It is late if that one was real, and wrong if it was a scratch, so there is nothing to gain by guessing early. A bot that points a fifth of a second after every second movement does worse with the champion than one that never points, 37 of 100 visits against 59. No other bot's result with her moved by a tenth of a point.

When her sleeve opens depends on where her head was before. The rules know two cases, and a test holds them against the drawings: in nine hands of ten they agree to the very drawing. Written through the IDE, no warning from its lint.

The lead agent decided what to do with those four tests, and with one more number. Whenever the queen cheats she scratches in the same hand now, before it or after it. So her first movement is a real one in a quarter of the cases, where it was in half, and two of three times her hand is empty. Who points at everything beats her in 20 of 100 visits, and the sharp bot, which looks for the card first, in 38. With that, looking is worth almost twice as much as guessing.

Two things we know and left as they are. A bot that lets the first movement pass and points at the second without looking does about 4 of 100 better than one that never points (30.4 against 26.8, over 6,000 visits). To play like that you must know that the first movement is more often the empty one, and nobody learns that in one or two hands. A scratch in every second hand she does not cheat in would have closed that gap. We tried it and refused it, because it takes too much from beginners: our novice bot beat her in 4.7 visits of 100 instead of 8.4.

Bounds in the tests were moved for this, and each has a sentence next to it that says why. The biggest one is about the flick. By the rules alone, who reads her and flicks beat all four about 2.5 times as often as who only reads her. Now it is about 1.1 times. That is a change of the game: pointing at the right moment wins hands that only a flick could win before. We looked at it through the pictures as well, over 6,000 visits for each kind of player:

| beats all four, without and with the flick | before | now |
|---|---|---|
| sharp bot | 21.7, 40.2 | 33.3, 38.2 |
| reader | 15.3, 24.0 | 19.8, 22.5 |
| novice (24,000 visits) | 2.1, 3.2 | 2.4, 2.9 |

At the queen's own table the flick brings the reader 2 of 100 now, and the novice so little that we cannot tell it from chance. It harms neither of them.

One old test failed for a better reason. Its guest pointed in the very first instant of her second movement, when nobody can have seen the card, and by the new rule that finger speaks of the empty hand before it. The guest waits until the sleeve is open now, as a person would. All files were changed through the IDE.

## A cheat nobody could see

Our lead agent read the list of drawings of a film we had made and found one missing. The queen's real movement is fourteen drawings long, and the time her head needs to turn away is part of that. When she comes out of the deepest look of a stare, the turn and the opening of the sleeve take nine of them, and then it was already time to close it. The drawing with the card in it was left out. The rules said that she had cheated, and the picture showed nothing. In 1,050 visits 63 of her 142 real movements could not be seen by anybody. Some of the empty movements were too short as well, a few of the champion's among them.

So the bots that see only the picture had been playing against an invisible cheat all along, and that is in every number about the queen further up in this diary.

A movement lasts longer now by the way her head has to come. The rules ask the picture how long that is, because only the picture knows it to the drawing. A new test watches both sisters, from every look in which a movement can begin: the inside is open at the very step the rules say, and for three drawings at least, with the card if there is one. Before we trusted it we put five wrong values back, and it failed each time. The sound waits for her head too. Otherwise the paper in the cloth would have told you what the picture does not show yet.

The numbers have moved. Over 6,000 visits the sharp bot beats the queen in 27.0 of 100, before in 25.4, the reader in 23.7, before in 21.1, and the novice in 7.0, before in 6.3. One of our own bounds does not hold any more: at most 24 of 100 were to beat all four, and in the runs of that test it is 25 now. The test stands as it was and fails until it is decided what to do about it.

The files were changed through the IDE. Its lint did not like that the rules were made before the picture they ask, so now the picture comes first.

Those are the numbers without her three seconds of shame. With them, and with a scratch in every hand she cheats in, we measured her table once more, 6,000 visits for each bot. The columns are the last two versions, before and after the card could be seen:

| beats the queen, of 100 visits | before | now |
|---|---|---|
| sharp bot | 38.5 | 45.0 |
| never points | 26.8 | 28.7 |
| points at everything | 19.6 | 19.3 |
| points at the second movement only | 30.4 | 32.2 |
| points a fifth of a second after a second movement begins | 25.2 | 26.9 |
| reader | 27.6 | 33.0 |
| novice | 7.1 | 7.5 |

Looking is worth more than before, and guessing is not. The flick brings the reader 4 of 100 now in beating all four (23.8 without it, 27.6 with it), and the novice less than one (2.6 and 3.3). Here too the test for beating all four fails, at 27 of 100 where it allows 26, and waits for a decision.

## A shorter way, not a longer movement

That repair did not last the day. Our animation agent had found the same fault and had the better answer: leave the movement as long as it was and shorten the way. When her hand goes in the middle of a stare, her arm comes down and her head turns in two drawings, three with the champion, instead of up to seven. All of them are drawings we had. So every real movement of a sister is equally long again, and its length tells you nothing. The sound does not have to wait any more either and starts with the movement, as it did before.

The test stayed and asks for the same thing: from every look in which a movement can begin, three drawings at least. The shortest we measured are 3.4 for the queen's card and 4.6 for the champion's empty lap.

The same agent wanted the clean hand to stand longer when you accuse a sister wrongly, eight drawings instead of four, because that one picture has to explain why your tangerines go. If you point while her head still turns, there are seven at least. When we took the line for that case out to see whether a test would notice, none did as long as she came out of a stare. Now guests who pull the card are in that test too, and it fails without the line.

Measured again over 6,000 visits: the sharp bot beats the queen in 25.4 of 100, the reader in 21.5, the novice in 6.5. That is close to what it was before all this, only that now everybody can see her cheat. The test for beating all four still fails, with 25 of 100 where 24 are allowed.

The code was changed through the IDE, and its lint found two calls with the wrong arguments in the new test. Then the IDE stopped at a question of its own: whether to load this diary again from the disk. We do not answer windows on its screen, so this section was written without it.

And with her three seconds of shame and the scratch in every hand she cheats in, again 6,000 visits for each bot. The first column is from before anybody saw the fault:

| beats the queen, of 100 visits | before | now |
|---|---|---|
| sharp bot | 38.5 | 43.7 |
| never points | 26.8 | 27.2 |
| points at everything | 19.6 | 19.4 |
| points at the second movement only | 30.4 | 30.7 |
| points a fifth of a second after a second movement begins | 25.2 | 25.6 |
| reader | 27.6 | 31.4 |
| novice | 7.1 | 7.2 |

So the repair helps those who look, and nobody else. The flick brings the reader 4 of 100 in beating all four (22.2 without it, 25.9 with it) and the novice less than one (2.9 and 3.3). The test for beating all four fails here as well, at 26.3 of 100 where it allows 26, and nobody has decided about it yet.

## The whole way after all

The shorter way is gone again. Our animation agent looked at the film of it and took its own idea back: in the drawings that were left out, the queen puts the last segment of her tangerine into her mouth, and it would have vanished from her hand. The fear behind the short way was wrong as well. A scratch and a real trick get the same extra time when her head comes from far away, so the length of a movement tells you nothing. We restored the version before it, the code and the two packed files of drawings. What the tests had learned in between stays, and the clean hand keeps its eight drawings.

Our sound agent measured the films and found the paper in the cloth a sixth of a second too early: it started with the movement and not with her arm. Now the rules pass on how long her head turns, and the sound waits exactly that long. A new test listens to both sisters, from every look in which a movement can begin, tricks and scratches: her hand is heard at the first drawing of the arm, always the same time before you see inside. With the old waiting time put back it fails, and without any waiting too.

One test is red on this branch and stays red for now: at most 24 of 100 should beat all four sisters, and in the runs of that test it is 25. The queen gets her new rules on another branch, and we would rather decide it once, there, than tune her twice.

The IDE's question about this diary was answered in the meantime. Everything in this step was written with `create_new_file` again, and `lint_files` found nothing.

One gap was left. The recordings of a scratch and of a real trick were different from their first moment, so good ears could have told them apart before the sleeve was open. Our sound agent gave both the same beginning, up to the moment one can see inside, and the same importance in the mix: until now a scratch became quieter while you pulled your card and a trick did not. A test in `test/test_sounds.py` compares the two files sample by sample. It fails with the files from before and passes with these. It was written into the project with `create_new_file`.

### The queen eats faster, and that makes her easier

With her visible card the queen of this branch is too easy: the sharp bot beats her in 45 of 100, and we wanted 43 at most. Our lead agent gave one knob to turn, the time she needs for her tangerine before she reaches for your card, from 5.8 seconds down to 5.0. We turned it, 6,000 visits for each bot and step, and it went the wrong way:

| beats the queen, of 100 visits | 5.8 s | 5.6 s | 5.4 s | 5.2 s | 5.0 s |
|---|---|---|---|---|---|
| sharp bot | 45.0 | 47.4 | 49.6 | 51.3 | 52.1 |
| never points | 28.7 | 31.8 | 34.8 | 36.7 | 37.8 |
| points at everything | 19.3 | 19.3 | 19.3 | 19.4 | 19.4 |
| reader | 33.0 | 35.8 | 37.9 | 38.7 | 39.1 |
| novice | 7.5 | 7.6 | 7.7 | 7.7 | 7.7 |

When she eats faster she reaches for your card sooner. That sounds like pressure and is a gift: her eyes are on the card then, one last grab is allowed, and there are fewer stares before it in which you can lose. The sharp bot gets its nine during that last grab in 13 of 100 hands at 5.8 seconds and in 19 at 5.0 (1,500 visits each). So we changed nothing, wrote it down and asked. The test for beating all four is still red here.

### Why, and the other way round

Before turning the knob the other way we wanted to know the reason. We took away the moment in which she reaches for your card, 1.7 seconds long, and played the same 3,000 visits again. Now her meal could last 5.0, 5.8 or 6.4 seconds, and the sharp bot beat her in 26.1, 26.0 and 25.9 of 100. With that moment it was 53.1, 46.0 and 39.5. So it is the last grab and nothing else. While she reaches, her eyes are on the card and not on you, and a pull still counts: that rule is meant as it is. The bot that never points lives on it almost alone, 29.8 of 100 with it and 2.9 without. The stares we named above hardly matter, 112 or 117 in 100 hands.

Upwards then, 6,000 visits again. The last line is the whole road, all four sisters, by the good reader who also flicks, and it may be 26 at most:

| beats the queen, of 100 visits | 5.8 s | 6.0 s | 6.05 s | 6.2 s | 6.4 s | 6.6 s |
|---|---|---|---|---|---|---|
| sharp bot | 45.0 | 42.5 | 41.8 | 40.5 | 38.4 | 36.4 |
| never points | 28.7 | 25.5 | 24.6 | 22.7 | 19.9 | 17.2 |
| points at everything | 19.3 | 19.2 | 19.2 | 19.2 | 19.2 | 19.2 |
| reader | 33.0 | 30.4 | 29.6 | 28.0 | 26.3 | 24.5 |
| novice | 7.5 | 7.0 | 6.8 | 6.5 | 5.7 | 5.1 |
| all four, reads and flicks | 27.3 | 26.2 | 25.9 | 25.3 | 24.0 | not measured |

Pointing at everything has to stay 5 of 100 worse than never pointing, and from 6.2 seconds on it is not. At 6.0 the whole road is a hair too easy. Between them lies 6.05, and that is what she takes now. Because it is so close we played 24,000 other visits with it: 41.5 for the sharp bot, 24.8 and 18.6 for never pointing and pointing at everything, 25.5 for the whole road. Every bound holds and none was moved, and the test that was red is green. A visit is as long as before, 69 to 82 seconds in the middle, depending on the bot, and the longest was under two minutes.

The number and this text were written with the IDE's `create_new_file`, and `lint_files` found nothing.

## One table again

The person who decides has seen the film of her two movements and the numbers, and said yes. So the queen's branch is part of the game now: when you find her out she cannot look at you for three seconds, whenever she cheats there is an empty movement in the same hand, before it or after it, and she takes 6.05 seconds for her tangerine. The test that had been red on the main branch is green with it, and no bound was moved.

Not everything on this branch was done in the IDE. It took over the main line eight times, and where both had changed the same lines we put them together in the shell. One entry of this diary was written there too.

For the last table we took visits that nobody had tuned on, 6,000 for each bot, the same ones before and after. The first number is how many of 100 beat the queen when they sit down in front of her, the second how many beat all four from the start:

| | before | now |
|---|---|---|
| sharp bot | 24.5 / 21.4 | 41.9 / 35.5 |
| never points | 25.9 / 10.7 | 25.0 / 9.9 |
| points at everything | 1.7 / 1.4 | 18.8 / 9.0 |
| points at the second movement only | 25.7 / 13.8 | 28.7 / 15.4 |
| points a fifth of a second after a second movement begins | 25.9 / 13.9 | 23.4 / 5.9 |
| reader | 20.9 / 14.6 | 28.8 / 20.3 |
| novice | 6.3 / 2.2 | 6.9 / 2.7 |

Before, finding her out was worth nothing: the sharp bot did no better than the same bot that never points. Now a sharp eye gains 17 of 100, and pointing at everything is still worse than never pointing.

Then we measured the whole game once more. 200 bots sat down one after the other in the real page: every visit ended, there was no error, and the memory went from 2.7 megabytes to 3.0 and stayed there. Another 600, all 27 kinds of them, played in three pages side by side. Every visit ended there too, every guest found the table as the first one did, and the opening after each visit was the same picture to the pixel. Eight visits, and a slow beginner in three settings, played in Chromium, Firefox and WebKit, gave 25,648 pictures in each, and all of them were equal. Behind a line of 10 megabits something of ours is on the screen after 0.1 to 0.2 seconds, the cord can be pulled after 0.6 to 0.7, and the first sound comes after 2.2 to 2.3 seconds, or after 3.8 to 3.9 for somebody who presses the opening away. The game weighs 12.5 megabytes.

A copy of the repository on its own showed one small fault: `tools/pack.py` said there that our hands were not drawn yet. The single drawings are simply not part of the repository, and now it says so. That line went in through the IDE like everything else here, and `lint_files` found nothing. From here on only faults are repaired.

## On a phone

The table has an address now, and the first people who will sit down at it have phones. Until then nobody had looked at it on one. The agent who leads the work did, on an emulated Galaxy, and found two faults.

The picture was scaled by whole CSS pixels. On that Galaxy, held sideways, each of them is four and a half pixels of the screen, so the picture stayed at 320 by 180 in a window of 658 by 320, about a quarter of it. `fit()` in `src/screen.js` counts the pixels of the screen now, and the picture is 569 by 320. At the booth, where the two are the same, nothing has changed, and a test holds the old formula against the new one. The page itself shows the first drawing before the script is there, and it counts in the same way: in 20 windows, with ratios from 1 to 4.5, the picture had the same size before and after in Chromium, Firefox and WebKit.

The other fault was in the hand. Outside the lesson her eyes forgive four pixels of 1,280. On that phone these are 1.8 CSS pixels, a third of a millimetre, and no fingertip lies so still. The rules are as they were. In `src/input.js` a finger has the point on a leash of six CSS pixels now: the point stays until the finger is farther away than that, and is then drawn along. Mouse and pen are followed exactly, as before. We gave our bots a fingertip that wanders by about one pixel and let them play 120 visits. The reader was struck 129 times for moving without the leash and 9 times with it, and 22 times with its mouse. A pull takes a tenth or two of a second longer. Back and forth it is up to half a second, and with short or slow strokes it can be more than one. Where a pull stops, though, the leash was taut on one side, and a finger rolls on just there; so once it has rested for 0.15 seconds the slack now lies all round it, and with a finger that wanders by two and a half pixels and rolls on, 3 of 100 looks of the champion end in a strike instead of 15, as many as with a mouse that lies quite still.

Then real touch events went through the first two hands in Chromium, on a Galaxy S9+ and a Pixel 7, upright and sideways. A finger that trembles by three pixels through the whole second look was struck for moving in the old version, and in the new one it came through. A third fault showed itself there: with a thumb resting beside the picture, as one holds a phone, the other hand could not pull at all, because the thumb was taken for the hand at the table. Now a touch that begins beside the picture counts as a press and no more.

Two things we only know in part. Upright, the picture is as wide as the phone and no wider, and a drawn fingertip of 15 millimetres covers the lower line of DON'T MOVE; sideways it covers only our own hand and the cards. And all of this was an emulated phone and a finger made by a script. No human finger has been on it yet.

`lint_files` did not know the size of a screen pixel that the page now hands to its style sheet, so it has a value there from the start. The new test, `test/phone.test.mjs`, was written from the shell, the other changes went in through the IDE.

## A head for one frame

The agent who leads the work looked at our own film frame by frame and saw the second sister's whole head change for a sixtieth of a second, nearly every time she stopped laughing to look: she arrived a step before her stare began and stood there with her mouth shut, though she was still chewing, so now each sister's jaw begins to move when she arrives, and a test holds it for all four. Our strictest bots play by these drawings, so we played the visits of the last table under "One table again" once more: how many beat the queen is the same to the tenth, how many beat all four moved by 0.6 of 100 at most, and these numbers are corrected there.

## The first person at the table

Until now only bots had played. Then the person in our team sat down with a phone, and two things came out in a few minutes that no bot could have told us.

"Only the first grandmother ever comes." After a sister is beaten the screen asks whether you stay or go home. Who did not answer for seven seconds was sent home, and nothing on the screen said so. The bots always answer. Now the seconds are counted on the screen, and who waits stays: the next sister sits down. While the question stands or a film runs, the table is not cleared either.

"I pull the card, but I don't know why that wins." The cards showed tangerines to count and no numbers, and the end of a hand only said YOU WIN. A bot knows the rule before it sits down. Now every card has its number on it, also the nine under your finger, the end of a hand says 9 BEATS 4, and in the first lesson it stands there for more than a second longer.

When these two were repaired came the third: "Her card is only there in the tutorial." Her card is open in the first lesson, and after that we had drawn it only when it was shown. Now it lies on the table from the start of every hand, face down.

We played 1,500 visits with each of four bots, once from the first sister and once at the queen's table, before and after. All eight results are the same to the tenth.

The next two came from the third sister's table. "I was struck once, then I caught her cheating, got my tangerines back, and then the time was up and I was out." The rules did what they said. Who finds her out gets the pile and an opening, and still has to pull the nine. But her eyes stayed away for 1.6 seconds and the nine takes 2.05, so she always looked up in the middle of it, and no word on the screen said that there was anything left to do. We offered to let a found trick win the hand. The person in our team decided for more time instead, because it keeps the hand a game. Now she cannot look for three seconds, as with the last sister, the screen says PULL NOW!, and the last three seconds of every hand are counted.

"I never flicked a tangerine, nothing told me to." There had been a hint: a small hand without a word, for the moment after her mouth stops. An AI agent that the person sent to the table (in a browser in the cloud, with the arrow keys) had missed it as well, and pressed the space bar at the first sister, where one has no tangerines yet and nothing happens. Now the second sister's table says FLICK ONE! SHE LOOKS AWAY. until you have done it once, and the key says WIN SOME TANGERINES FIRST. when there is nothing to flick. Our first version of that line lay across her eyes. We saw it in the pictures, and a test keeps it beside her now.

The same agent wrote four more things down. It could not tell whose card is swapped (the first lesson says 5 BEATS YOUR 3. SWAP IT FOR THE 9! now, with the numbers on the table). It did not know what stops in IT STOPS? (it is HER MOUTH). It did not see that it had been caught (CAUGHT! stands beside the blow). And the arrow key that was still down lit GO HOME when the question came up. The key chose nothing, but the light was wrong, and STAY is lit now. It also took it for a fault that one of two guests with one tangerine each was first and the other second. That is the rule, the shorter visit comes first, and the screen now says 2ND BY TIME.

This time the game did become easier, for everybody a little. In 6,000 visits each, the beginner beats all four in 3.1 of 100 (2.7 before), the good reader in 21.8 (20.3) and the sharpest in 36.7 (35.5). Two limits in the test of the numbers were too tight for that, and we moved them by two and three in a hundred. A third one, for how often one gets to see the third sister cheat, failed by a thousandth, although nothing about it had changed (0.91 in 1,500 visits before and after). It had been set too close to the truth for three hundred visits, and has room now.

Then we asked the person what the phone was like. It was an Android phone, held sideways. "I didn't even know what to press for the tangerines", and the finger lay over the cards. The words said FLICK ONE! and never where. A finger is told TAP YOUR FRUIT! now, the bowl counts as well as the small pile in front of it, and the pile hops under the small hand. And a finger no longer has to lie on the deck. It can pull from the empty table on the right, where the thumb is when you hold a phone, and in the first lesson the small hand shows it there. With a mouse nothing has changed.

The agent in the cloud browser came back to the new version and got as far as the third sister. Its four points were done, and it had three new ones. It had flicked a tangerine and the hand was over at once. The words of the hint give way to CARDS UP IN 3, but the small blinking key beside the pile had stayed, so we had sent it there when it was too late. The key goes with the words now, and if you flick while she reaches for your card the screen says TOO LATE TO FLICK. and takes nothing. It had also read GUEST 2 as the second sister, after a visit that ended at the third. The number of the guest stands in the other corner now, and the first line says how far you came: BEAT 2 OF 4. The third point was a question. A day ends at midnight on the clock of the machine the game runs on, and that is meant so.

It played a third time, and in none of three visits did it get past the first sister. It thought that its keys came too late, and asked for a human to look. It was not the keys. Two things were wrong, and one of them had been there since the keyboard could play.

If you press the right arrow while HIGH CARD WINS is still on the screen, the hand moves to and fro meanwhile, and half of the time it is off the card when the table is free. Then it has hold of nothing, and for the rules it is already down, so no later press counts as a new one. You can hold the key for four seconds, let go and press again, and the card does not move. Only the left arrow set it free, and nobody would guess that. In our measurement (200 visits, the key pressed during the first film) the nine was still not out after 40 seconds in 102 of them. Now the hand lets go for one step and takes the card anew, and in all 200 the nine is out within 4.5 seconds. A mouse that was pressed during the film could lose up to a second in the same way, and is repaired with it. Our bots had never found this. They talk to the rules and do not press keys.

The other fault was two hours old. In the lessons no clock runs until you have the card, but our new CARDS UP IN 3 did not know that and stood there for up to 21 seconds. It is only said now while the clock runs.

We also let a guest with the keyboard play who does everything right and sees it 1.3 seconds late. It gets through both lessons in 300 of 300 visits, so we left the lessons as they are.

On its fourth visit it won the first hand with one long press and reached the third sister, and it wrote that three things were wrong. "I never saw how the second hand ended." "The stakes were the same as before, 20 or 0." "The game went back to the start without a result."

We played the same visit again and got its picture to the tangerine: nothing on our side, 20 on hers. It had lost a hand to the second sister, won the next one, and started again from 10, as the rules say. But SHE WINS had stood there for less than half a second, and when your last tangerine was gone its number went away with it, so nobody who looked up later could see that there had been a loss. Now it says SHE TAKES 10 for almost a second, and a 0 stays on the table where your tangerines were.

The result was our fault too. It could be pressed away after half a second, so whoever still pressed to get through the film before it never saw how far they had come. It holds for two seconds now, and for nine if nobody presses. And a key that is held counts as one press, also where a remote desktop sends it again and again as if it were new. We don't know if that browser does, but the game no longer depends on it.

The bots win as often as before (700 visits each of three of them, before and after), because nobody plays differently, they only see more.

On its fifth visit it got as far as the fourth sister. It flicked a tangerine, saw its number go from 10 to 8 and asked whether that was meant. It is: the first flick at a sister costs 15 % of what you have, the second 30 %, the third 50 %. But we said FLICK ONE!, and one is what flies. Now the hint ends with COSTS 2., and every flick puts its price over your bowl for a second.

It also wrote that the open cards and the question whether to stay had gone by while it was pressing the right arrow. We measured that with the key up, held, and pressed again and again. The question stands for 7.0 seconds every time, and no arrow key answers it. The agent only sees the screen when its press is over, and it had pressed for longer than that, so we changed nothing there.

While we filmed the third sister again for the video, two of our own signs stood side by side and read as one sentence: CARDS UP IN 3 SHE CHEATS! We counted. In 205 of 640 visits by the bots they had touched, for 0.7 seconds each time, and those are the 0.6 seconds in which one can catch her. Now the count steps back while she cheats, and in the same 640 visits it does not happen any more.

## A last look, in JetBrains Air

28 December 2026. The game was submitted, all 139 tests in Node and 18 in Python were green, and we still had two weeks. So we asked what could break on a machine we have never seen, and gave that question to a fresh session: Claude Code in JetBrains Air, which comes with IntelliJ IDEA 2026.3. Air runs the Claude Code that is installed here, in a terminal inside the IDE. It was not allowed to touch the rules, the numbers, the drawings, the sounds or the words.

After ten minutes it had found and repaired six faults, and written a test for each that failed before:

- If the line was gone for a second while the drawings were loading, the opening ran, but nobody could ever sit down. We had asked three times within 0.8 seconds and then given up. Now we ask until the drawing is here.
- On Windows, `node tools/serve.mjs` answered the first page with "not found", because a path has other slashes there. We tried this with Node's Windows paths, not on a real Windows machine.
- A mouse button that came up did not always let go of the card. It happened when you flicked with the right button and took the card before that button was up, or when the window lost its focus in between.
- One nonsense address (`//` or `/%`) stopped the server of the booth.
- If the browser's storage was full, the game stood still at the end of the visit.
- If the saved switches were broken, the game did not start, however often one loaded the page again.

The lead agent read all of it in Air's Code Review, file by file, and let the six repairs stand. But the first one was only half done. A sound was still given up after 1.2 seconds. The lead agent put a note on that line and sent it back, and Air handed it over with the file and the line. The session was told to prove it first. It cut off only the sounds for three seconds in a real browser, and 5 of 188 never came. One was the music of the opening, and without it there was no music at all. Now a lost sound steps aside and is asked for again, the music first, and one that does not exist holds up nobody.

What did not work: inside Air the agent could start our run configurations, but it did not find the lint. We ran that afterwards, over the MCP server as always, and it marked three small things in the new code. We also played the page with the whole line cut for three seconds. The visitor could sit down after six, and all 188 sounds came. There are 146 tests in Node now.

After that the person in our team played the public page on a Windows computer, and it works there. The local server has still not run on one.

On 30 December the case study got three things from our records: a part of that brief, the note from the Code Review, and the change that the person turned down. It also got a picture of the editor. For that we put `Math.random()` into line 188 of `src/rules.js`, the lint gave the warning, and a small script (`idea ideScript`) let the IDE paint its own editor into a file. Then the line went back to what it was.
