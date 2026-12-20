# HardMaze

[Play HardMaze](https://pmarreck.github.io/hard_maze/). Drag the fox to the star in a pixel-art hedge maze. Lift and resume at the fox, backtrack to erase your trail, or use the arrow keys. A magnifier shows the next turn while you draw. Hard and Expert also have step buttons.

## Play and install

Open the game and tap the down arrow over the disc. Choose **Install now** if offered, or follow the steps for your browser. After the first complete online load, the game works offline.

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

If your finger gets ahead of the fox, keep drawing. The fox follows open passages toward your finger. If it stops at a wall, slide along the wall to turn.

On Honeycomb and Aperiodic Hat, each numbered arrow points toward an open neighbor. Tap it or press its number to move one tile. Thin amber lines mark open seams. Green hedges block movement.

The Hat board is a finite patch of the [aperiodic monotile discovered by Smith, Myers, Kaplan and Goodman-Strauss](https://cs.uwaterloo.ca/~csk/hat/). The game uses their [H7/H8 substitution](https://cs.uwaterloo.ca/~csk/hat/h7h8.html) to assemble rotated and reflected copies, then grows a connected board of whole tiles. The aperiodicity belongs to the tiling of the plane. Each puzzle uses a small piece of it.

## Share a puzzle

Tap the gear and press **Copy**. To play a friend's maze, paste their code and press **Apply seed**. Try `HM2-3R-ABCD0123` for Rings on Hard. The seed sets its own difficulty and maze type. The close button returns to your current trail.

The game keeps no account, saved progress, preferences or analytics. The service worker caches the local game files. Copy a seed before leaving if you want to play it again.

## Reproducibility

HM1 codes still use the original four [generators](INTENT.md). HM2 adds a type letter after the difficulty digit. In table order the letters are B, K, D, G, S, T and R. HM3 adds H for Honeycomb and A for Aperiodic Hat. X uses the first Mulberry32 draw to pick from the types available in that version. The final eight hexadecimal digits seed the stream. Append `?seed=` followed by any valid code to the game URL to open it directly.

The game scores 12 candidates of that style by counting solution cells and adding two per extra path at a junction. On square boards it chooses the closest score to 17, 35 or 60 for the first three levels. Square widths are 6, 9, 12 and 16 cells. Honeycomb uses 23, 60, 116 and 189 tiles. Hat uses 16, 32, 54 and 84. Both tilings scale target scores with board width. Expert takes the highest score. Ties keep the first candidate.

The seeded randomz Wasm reactor produced repeatable output in a local trial. HM1 uses a small integer stream in JavaScript to avoid the 118,039-byte reactor and its 27 WASI imports. Random artwork and sparkles draw separately. Preserve the HM1 vectors when adding generator versions.

## Build and publish

With Nix and flakes enabled, run `./run` and open the [local game](http://127.0.0.1:4173/) on the same device. Pass a port to `./run` to change it. The server listens only on loopback.

Run `./test` on Linux. Nix supplies Elm and its formatter, tests and review rules for the interface, Node for packaging and geometry checks, and Playwright and Chromium for browser automation. Tests cover operation counts, maze invariants, frozen layouts, drag boundaries, replay, sound, reduced motion, installability and offline play. Mobile tests emulate a touch viewport in Chromium. A physical phone remains a separate check.

Each push to `yolo` runs the [Pages workflow](https://github.com/pmarreck/hard_maze/actions/workflows/pages.yml). After the suite passes and the build matches the pushed commit, the workflow publishes the contents of `result/` to GitHub Pages. Check the [live build](https://pmarreck.github.io/hard_maze/build.json) for its revision.

## License

[MIT](LICENSE)
