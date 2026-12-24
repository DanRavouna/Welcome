# Critter Roll

A shelf of games at https://danravouna.github.io/Welcome/ (the root `index.html`). Critter Roll, an original creature-collector web game, is the first cartridge on it: https://danravouna.github.io/Welcome/games/critter-roll/

- `games/critter-roll/index.html` is the built game. Rebuild it with `python3 src/build2.py`.
- `engine/` is the shared engine for the games made in `studio/` (data in `games/<id>/game.json`, played through `play/`). See `docs/engine-brief.md`, `docs/engine-format.md` and `docs/process.md`.
- `src/` holds the source and tests. `critter-roll-handoff.md` covers the design and history.

## Ivalice · cartridge 4
[Open the player](https://danravouna.github.io/Welcome/games/ivalice/) for 40 MIDI arrangements and two original projects. The forest theme opens first.
Serve the repository over HTTP for audio fetching. Each score folder contains part metadata and numbered 20-second audio bundles. The studies and audio links are relative to the cartridge.
Run the shelf checks with `bash src/run-tests.sh hubtest.py`. Check the forest loop, the 17 earlier recordings and the MIDI solo controls after changes. Listening still requires human review.

The forest theme defaults to III with a 10.45-second introduction. The earlier links still open I and II. Those versions use the original stereo FLAC, and II replaces seconds 28–41 with Forest-II-middle.flac at 48 kHz.
Tap III to play from 0:00 and reset the loop range, even when III is selected. I and II still align playback and loop boundaries with the current passage. Use the excerpt button for comparison and Full to restore the full loop.
