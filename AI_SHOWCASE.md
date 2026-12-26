# How this was built, and with which JetBrains tools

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
