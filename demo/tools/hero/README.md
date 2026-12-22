# Argis: models/hero.glb

Builds the hero's model: a CC0 body dressed in a Scythian caftan, patterned trousers, soft boots and a pointed felt cap, with his movements and sword blows.

Sources (both by Quaternius, CC0 1.0, free "Standard" versions, not stored here):
- Universal Base Characters: https://quaternius.com/packs/universalbasecharacters.html
- Universal Animation Library: https://quaternius.com/packs/universalanimationlibrary.html

Run in this folder (`UBC` is the unpacked character pack, `UAL` the animation file):

    npm i three@0.187 @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
    UBC="path/Universal Base Characters[Standard]" UAL=path/UAL1_Standard.glb node build.mjs

- `outfit.mjs`: the clothes. Colours and patterns are in `build.mjs`.
- `moves.mjs`: `S_*` are the blows, a path for the hand and the blade; the impact is always at 0.42 of the clip.
