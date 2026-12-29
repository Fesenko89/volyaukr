# The maps of the game (key M)

The sheets in `textures/map` are painted from the game itself, so that every wagon and tree is where it stands.

1. `dump.js` writes heights, water, trees and roads of each place to `d.json`.
2. `shot.js "$(line of tiles.txt)" ...` photographs the world from above, aslant, with the ground, grass and river hidden.
3. `paint.py home camp land selo fore dan` washes the ground in water colour, lays the things on it with ink outlines and writes `m_*.png`.
4. Saved as webp, quality 78.

A point of the world stands on the sheet at `v = z + 0.9 * height` (`MK` in `src/83-map.js`). Whoever changes the areas in `MAP_A` must repaint.
