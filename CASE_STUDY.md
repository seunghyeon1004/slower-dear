# Eleven bots that sat still

How one person, a crew of AI agents and IntelliJ IDEA built a booth game. (The ending of the game is not in here.)

In [Slower, dear.](https://seunghyeon1004.github.io/slower-dear/) you pull a hidden nine from under the deck while an old lady looks away. When she looks back, you don't move. The person in this team decides, and Claude Code wrote the code. The first commit is from the evening of 26 December 2026. The game had a public address on the next afternoon.

## The set-up

IntelliJ IDEA 2026.3.2 has an MCP server built in. We switched it on and connected Claude Code to it. Almost every file was created and changed through the IDE, and its lint ran after every step. On the first files it gave three warnings about things that 25 green tests had not shown.

We also wrote bots that play the game, thousands of visits at a time. A visit is made from a seed, so any of them can be played again, step by step.

## The question

In the second lesson the screen says DON'T MOVE and then LET GO!. If you miss that and only hold still, it should be enough. We let 1,200 bots do exactly this, and she caught eleven.

A replay of the seeds gave the reason. In all eleven visits the hand had crept, by 1.5 to 2.5 pixels more than the four that are allowed. So the rule had worked, and Claude Code left it as it was. It even wrote that into the diary.

That was the wrong decision. Four pixels of 1,280 are very little, and we don't believe that a human hand lies that still for three and a half seconds. In that lesson the hand may creep by twelve now, and none of the 1,200 is caught.

## In the debugger

That was solved, but we still wanted to see how close it had been. We checked out the old version and ran one of the eleven (seed 76) in the IDE's debugger, with two breakpoints with conditions.

| `src/rules.js`, old version | the hand leaves its four pixels | she strikes |
|---|---|---|
| line | 292 | 294 |
| her doubt (1 is a strike) | 0.497 | 1.0004 |
| time into her look of 3.5 s | 2.3 s | 3.483 s |

The hand was 1.55 pixels too far. Without them her doubt would have ended at 0.753. She struck one sixtieth of a second before she would have looked away.

You can see the old case yourself: `git checkout 444f7be`, then `node tools/replay.mjs 76 statue 2`.

## A rule that the IDE keeps for us

All of this only counts if the bots play the same game as you. Six files must therefore never touch the page, a clock or chance. That was a promise in a comment, and an agent that writes a lot of code can break it without noticing.

So we gave the IDE an inspection of our own, `inspections/PureStaysPure.inspection.kts`. It marks every line that breaks the promise, and Claude Code gets the warning in the same lint as all the others.

## What the tools did not do

- Starting the debugger from outside makes the IDE ask on the screen whether that is allowed. That question is for a person, so the work waited until the person had said yes.
- `xdebug_get_frame_values` came back empty for us. We asked for each value with `xdebug_evaluate_expression`.
- The IDE's coverage does not support our kind of test run. We used Node's.
- We found the worst fault by looking. In a film of the last sister a drawing was missing: in 63 of her 142 real tricks nobody could have seen the card. Every test was green, and the bots that see only the picture had been playing against that all along. Now a test checks it.
- We didn't use Junie or JetBrains Air.

## What we would do again

Make every visit repeatable from a seed. It turned "sometimes she is unfair" into a line number.

And watch the films, one picture after the other, when all the tests are green.

The long version is the diary, [AI_SHOWCASE.md](AI_SHOWCASE.md). It says for every step what was done in the IDE and what was not. It also gives away the ending, so please play first.
