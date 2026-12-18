# SlyReversi

**Reversi against the computer, with hints that explain why, a blunder coach and an analysis after the game. In the browser.**
A single HTML file: no account, no cookies, no analytics, and nothing is sent to anyone. Can be installed as an app and works offline. Dutch and English.

Not live yet. Planned address: **https://slysolutions.nl/reversi/** (repository `SlySolutions/reversi`, only when Sly Solutions decides so).

*Nederlands: zie [README.nl.md](README.nl.md). Design decisions (Dutch): [docs/BESLISSINGEN.md](docs/BESLISSINGEN.md).*

## The game

Reversi on a board of 8 x 8, starting with four discs crossed in the middle. Dark moves first. You place a disc so that, in a straight line (across, down or diagonal), you trap discs of the other colour between the new disc and one of your own; all trapped discs turn over. A move must turn at least one disc. If you cannot move you pass (the page does it for you and says so). When neither side can move the game is over and the most discs wins. A small board of 6 x 6, with the same rules, is there to learn on.

## What it does

- Play the computer at six levels (Disc, Edge, Wedge, Corner, Stable, Tempo), play a friend on the same device, or watch the computer play itself.
- Show where you can play, on and off (button "Moves", key M).
- Hint in four steps behind a slider: the idea in words (why), the area, the square, and the best three moves with their value on the board. A hint counts once per position.
- Blunder coach: after a move that costs about three discs or more, before the computer answers, the coach says why (gives a corner away, plays next to an empty corner, gives the other side many moves, lets a won ending slip) and which move was better. Take back or play on.
- Evaluation bar next to the board, in discs; "=" means worked out exactly.
- Analysis after the game: a line of how the game went, per player the share of good moves, blunders and mistakes, the best and the costliest move with the better choice; mistakes are marked in the move list.
- The discs turn one after the other, starting at the new disc. Can be switched off, and is off by itself when the device asks for reduced motion.
- Back, forward, start, end, pause, resign. A clock as an option (1, 3, 5 or 10 minutes each).
- Share: a link to the position or to the result, with the whole game after the `#`.
- The rules and three tips on the page itself. Score per level and board kept in the browser.
- Themes: auto, light, dark and nerd, in the slysolutions.nl style. Optional sound and coordinates.

### Nerd mode

Discs become blocks on a black board with green lines, and turn in three steps. `eval.parts` shows the evaluation of the position piece by piece (mobility, frontier, corners, X and C squares, stable discs, edges, discs, parity) with its weight. `engine.log` shows every search (depth, score, nodes, time) and has a `perft(8)` button that counts the move tree in the Worker. Sounds are 8-bit.

## The engine

Everything is in `src/engine.js`, own work without dependencies, one function that runs in a Worker.

- **Bitboards** in two 32-bit halves per colour (JavaScript has no fast 64-bit integers). All legal moves at once with shifts and masks; the discs a move turns, direction by direction. The 6 x 6 board uses the top left part of the same grid with a mask of valid squares.
- **Search**: alpha-beta (principal variation search) with iterative deepening and a table of known positions (two 32-bit checks per entry). Moves are ordered by the table move, then by how few replies they leave, then by a weight per square.
- **Evaluation**: mobility, frontier discs, corners, the X and C squares next to an empty corner, stable discs (grown from the edges and full lines), edges, parity, and the disc count only late. The weights slide from opening to end.
- **Exact end**: from 8 to 14 empty squares (depending on the level) the end is worked out to the last square, with a time limit and the normal search as fallback.
- **Levels**: the weak ones look one to three moves ahead with noise on the score and some random moves; the strong ones think on time. In test games the higher level wins almost always.

## Tested

- `python3 src/test_engine.py --deep` (in Chrome without a window, through `src/runjs.py`):
  - perft from the start equals the published numbers to depth 11: 4, 12, 56, 244, 1396, 8200, 55092, 390216, 3005288, 24571284, 212258800 (source: aartbik.com, "Perft for Reversi"; a pass counts as a move, a game that ends early counts once);
  - a slow second implementation in Python written apart (`src/reference.py`: a list of squares, every direction step by step) gives the same counts on 8 x 8 to depth 7 and on 6 x 6 to depth 8, and 300 random games (over 15,000 positions) give the same legal moves and the same board at every step;
  - the exact end agrees with a full search to the end; the levels answer in time.
- `python3 src/kit/check.py`: no errors, every request to the page's own folder, all themes at 375 pixels wide, both languages, offline, the button for a new version, and the game's own check (`src/check.js`): a game against the computer in a Worker, legal moves on and off, the hint in four steps, back and forward, the coach after a blunder (from a position with a known bad move) and taking back from it, the small board, the share link, eight random games played to the end through the page (each replayed by a second engine and loaded back from its result link) and the analysis.

Not tested: playing with a finger on a real phone (buttons only, tested with a phone-sized window).

## Build

```
python3 src/make_icon.py --sheet     # icons (B, chosen), docs/icon-sheet.png; --choices for the three proposals
python3 src/make_og.py               # site/reversi/og-image.png, 1200 x 630
python3 src/build.py                 # site/reversi/index.html, sw.js, manifest.webmanifest, .htaccess
python3 src/kit/check.py --shots docs/shots
python3 src/test_engine.py           # add --deep for perft 9 to 11
python3 src/make_design.py           # docs/design.png: the page in three themes, icons and share image
```

Needs Python 3, Pillow (icons and pictures) and Chrome or Chromium (checks). In a container: `CHROME_NO_SANDBOX=1`.

## Files

```
src/game.json      name, address, storage key, texts for search engines and link previews, parts of the kit
src/body.html      the board, the buttons and the cards
src/game.css       board, discs, animation, evaluation bar, coach and analysis
src/engine.js      rules and engine
src/app.js         texts (Dutch, English), the course of a game, hints, coach, analysis, sharing
src/check.js       the game's own check, run in the page by kit/check.py
src/reference.py   the slow second implementation; src/test_engine.py and src/runjs.py run the engine tests
src/kit/           copy of the Sly kit 0.1.0 (do not change here)
site/reversi/      the built page, ready to upload as it is
```

## License

CC BY-NC-SA 4.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE); name and logo excluded. Fonts: Manrope and Space Mono (SIL Open Font License 1.1).
