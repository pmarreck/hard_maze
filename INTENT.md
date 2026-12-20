# HardMaze

HardMaze is an original maze game designed to be played with one finger. Open straight into a beautiful, playable maze. Make the route feel great under a fingertip, stylus or mouse. Prioritize play on an actual phone, then tablets and desktops. Build a self-contained, installable, offline-capable PWA.

## Play

Give it a distinctive, colorful world, readable walls, a big clear start and goal and a trail with delightful feedback. Let players retrace their steps, lift a finger and resume. Use continuous hit testing on fast drags to avoid skipping through walls. A finger should never obscure the next choice. Keep the page still while drawing. Celebrate a win with motion, sparkle and original sound. No strobing. Respect reduced motion, offer a mute control, and unlock sound on interaction.

Flip the board over for settings. Put a large, obvious difficulty control there from easy first wins to genuinely challenging puzzles. Keep touch targets usable as density grows. Let the player copy the exact seed, paste a friend's seed and press Apply to regenerate that maze. Include a fresh maze control and a clear way to flip back. Reject invalid seeds without losing the current board.

## Variety and replay

Choose the generator deterministically from the seed. Include a version and all layout inputs, including difficulty, in the shareable code. Replay must reproduce the same maze on different devices and orientations. Keep cosmetic randomness separate. Evaluate the seeded Wasm build of the sibling random project first. Pin the generator and freeze replay vectors. No account, analytics or persistent game data required. Cache only what offline play needs.

Use several contrasting maze styles. Start with randomized depth-first backtracking for winding paths, randomized Kruskal for short branching choices, and recursive division with one gap per split for rooms and long walls. Growing Tree also lets you vary the mix of frontier and newest-cell choices. Select difficulty using the actual path and branching as well as board size. Keep generation bounded. Independently check reachability, no broken walls, uniqueness where intended, replay, motion constraints, inputs and offline launch. Use the project's Nix build and one complete test entry point.

## Generator references

- [Backtracking](https://weblog.jamisbuck.org/2010/12/27/maze-generation-recursive-backtracking)
- [Kruskal](https://weblog.jamisbuck.org/2011/1/3/maze-generation-kruskal-s-algorithm)
- [Recursive division](https://weblog.jamisbuck.org/2011/1/12/maze-generation-recursive-division-algorithm)
- [Growing Tree](https://weblog.jamisbuck.org/2011/1/27/maze-generation-growing-tree-algorithm)
