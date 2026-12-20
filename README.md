# HardMaze

[Play HardMaze](https://pmarreck.github.io/hard_maze/). Drag the fox to the star in a pixel-art hedge maze. Lift and resume at the fox, backtrack to erase your trail, or use the arrow keys. A magnifier shows the next turn while you draw. Hard and Expert also have step buttons.

## Play and install

Open the game and tap the down arrow over the disc. Choose **Install now** if offered, or follow the steps for your browser. After the first complete online load, the game works offline.

## Update HardMaze

The game checks on launch, when you return or reconnect, and every hour while visible. Tap the down arrow over the disc to see the running build and **Check for updates**. A complete download is ready for your next launch. If the button shows **Update**, tap it and choose **Update now** to switch immediately and keep your maze, trail and sound setting.

If your installed copy predates the update button, open it online, give it time to download, then fully close and reopen it. Copy your seed first if you want to replay that maze.

## Choose a maze

Tap the gear, choose **Maze type**, then tap a preview. Pick a difficulty and press **New maze**. The die and **Next maze** keep your choice. Choose **Shuffle** for a surprise each time.

| Maze type | What to look for |
| --- | --- |
| Backtracker | Long winding corridors |
| Kruskal | Short branches and frequent forks |
| Division | Long walls with single openings |
| Growing Tree | A mix of winding paths and bushy branches |
| Sidewinder | Horizontal runs with a single way up per run |
| Binary Tree | Stair-step passages leading north and west |
| Rings | Nested squares with a route through the center |
| [Honeycomb](https://pmarreck.github.io/hard_maze/?seed=HM3-2H-00000042) | Hexagons with six possible neighbors |
| [Aperiodic Hat](https://pmarreck.github.io/hard_maze/?seed=HM3-2A-00000042) | Interlocking, irregular tiles with a single shared shape |
| [Triangles](https://pmarreck.github.io/hard_maze/?seed=HM4-2E-00000042) | Equilateral triangles with three possible exits |
| [Rhombus](https://pmarreck.github.io/hard_maze/?seed=HM4-2J-00000042) | A diamond grid with slanted corridors |
| [Rhombille](https://pmarreck.github.io/hard_maze/?seed=HM4-2L-00000042) | Three orientations of one diamond form shaded cubes |
| [Cairo Pentagons](https://pmarreck.github.io/hard_maze/?seed=HM4-2C-00000042) | Five-sided cells that alternate direction |
| [Pinwheel](https://pmarreck.github.io/hard_maze/?seed=HM4-2I-00000042) | Right triangles at changing angles, with junctions along the long side |
| [Spectre](https://pmarreck.github.io/hard_maze/?seed=HM4-2V-00000042) | One aperiodic tile with sinuous edges and no flipped copies |
| [Octagons + Squares](https://pmarreck.github.io/hard_maze/?seed=HM4-2O-00000042) | Eight-sided chambers and small square crossroads |
| [Hexagons + Triangles](https://pmarreck.github.io/hard_maze/?seed=HM4-2F-00000042) | Hexagons ringed by triangular cells |
| [Dodecagons + Triangles](https://pmarreck.github.io/hard_maze/?seed=HM4-2W-00000042) | Large twelve-sided rooms and tiny triangular turns |
| [Penrose Rhombi](https://pmarreck.github.io/hard_maze/?seed=HM4-2P-00000042) | Thick and thin diamonds that form stars |
| [Kites + Darts](https://pmarreck.github.io/hard_maze/?seed=HM4-2Y-00000042) | Pointed kites paired with concave darts |
| [Ammann–Beenker](https://pmarreck.github.io/hard_maze/?seed=HM4-2M-00000042) | Squares and 45° diamonds in eight directions |

If your finger gets ahead of the fox, keep drawing. The fox follows open passages toward your finger. If it stops at a wall, slide along the wall to turn.

On polygon boards, each arrow points toward an open neighbor. Tap it or press the key shown on it to move one tile. Thin amber lines mark open seams. Green hedges block movement.

The Hat board is a finite patch of the [aperiodic monotile discovered by Smith, Myers, Kaplan and Goodman-Strauss](https://cs.uwaterloo.ca/~csk/hat/). The game uses their [H7/H8 substitution](https://cs.uwaterloo.ca/~csk/hat/h7h8.html) to assemble rotated and reflected copies, then grows a connected board of whole tiles. The aperiodicity belongs to the tiling of the plane. Each puzzle uses a small piece of it.

The [Spectre](https://cs.uwaterloo.ca/~csk/spectre/) board uses the nine cluster substitution rules of Smith, Myers, Kaplan and Goodman-Strauss. Every edge has the same S-shaped profile. [Pinwheel](https://web.ma.utexas.edu/users/radin/papers/gazette.pdf) subdivides a right triangle into five smaller ones. The two Penrose styles use [de Bruijn’s pentagrid](https://www.math.utah.edu/~treiberg/PenroseSlides.pdf) and [kite and dart subdivision](https://math.osu.edu/sites/math.osu.edu/files/Penrose.pdf), respectively. [Ammann–Beenker](https://tilings.math.uni-bielefeld.de/substitution/ammann-beenker/) uses four grids.

## Print a maze

Tap the printer beside the die. The preview shows the current puzzle with the fox back at the start. Draw a route to the star across dotted lines and stay inside the solid walls. Press **Print** to choose a printer or save a PDF where supported. The browser’s regular print command works too.

The sheet includes the maze type, difficulty and replay code. **Back to game** returns to your trail. Printing works offline after the first complete load.

## Share a puzzle

Tap the gear and press **Copy**. To play a friend's maze, paste their code and press **Apply seed**. Try `HM2-3R-ABCD0123` for Rings on Hard. The seed sets its own difficulty and maze type. The close button returns to your current trail.

The game has no accounts, permanent saves or analytics. **Update now** briefly stores your seed, trail and sound setting in the current history entry and removes them on reload. The service worker caches the local game files. Copy a seed before leaving if you want to play it again.

## Reproducibility

HM1 codes still use the original four [generators](INTENT.md). HM2 adds a type letter after the difficulty digit. In table order the letters are B, K, D, G, S, T and R. HM3 adds H for Honeycomb and A for Aperiodic Hat. HM4 adds E, J, L, C, I, V, O, F, W, P, Y and M in the order shown above. X uses the first Mulberry32 draw to pick from the types available in that version. The final eight hexadecimal digits seed the stream. Append `?seed=` followed by any valid code to the game URL to open it directly.

The game scores 12 candidates of that style by counting solution cells and adding two per extra path at a junction. On square boards it chooses the closest score to 17, 35 or 60 for the first three levels. Square widths are 6, 9, 12 and 16 cells. Honeycomb uses 23, 60, 116 and 189 tiles. Hat uses 16, 32, 54 and 84. All tilings scale target scores with board width. Expert takes the highest score. Ties keep the first candidate.

The seeded randomz Wasm reactor produced repeatable output in a local trial. HM1 uses a small integer stream in JavaScript to avoid the 118,039-byte reactor and its 27 WASI imports. Random artwork and sparkles draw separately. Preserve the HM1 vectors when adding generator versions.

## Build and publish

With Nix and flakes enabled, run `./run` and open the [local game](http://127.0.0.1:4173/) on the same device. Pass a port to `./run` to change it. The server listens only on loopback.

Run `./test` on Linux. Nix supplies Elm and its formatter, tests and review rules for the interface, Node for packaging and geometry checks, and Playwright and Chromium for browser automation. Tests cover operation counts, maze invariants, frozen layouts, drag boundaries, replay, sound, reduced motion, installability, offline play and single-page Letter and A4 PDFs. Mobile tests emulate a touch viewport in Chromium. A physical phone remains a separate check.

Each push to `yolo` runs the [Pages workflow](https://github.com/pmarreck/hard_maze/actions/workflows/pages.yml). After the suite passes and the build matches the pushed commit, the workflow publishes the contents of `result/` to GitHub Pages. Check the [live build](https://pmarreck.github.io/hard_maze/build.json) for its revision.

## License

[MIT](LICENSE)
