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

## Everyday movement

`UAL=path/UAL1_Standard.glb node camp.mjs` builds `demo/models/moves.glb`: 36 clips for the people of the camp, for swimming and for stealth (creeping, lurking, taking a guard down, carrying a body, tossing a stone; forging, weaving,
sitting cross-legged, milking and so on). Four come from the Universal Animation Library, the rest are staged in the file itself: each is a
function of time that says where the hips, feet and hands are. The game chooses them in `src/54-camp-life.js`. The last five are for talk: `C_SayA`-`C_SayD` are gestures of the speaker, `C_Heed` is the one who listens.

`python3 expr.py` (needs Blender's `bpy`, scipy and the MakeHuman data, CC0) builds `demo/models/expr.bin`: the shapes of the face (smile, round lips, pressed lips, sorrow, raised brows, worry, frown) for the shared face mesh, where each head's points lie on it, and how deep in a fold every point sits. After a change raise `?v=` in `src/99-start-and-boot.js`.

## People

`node people.mjs` builds `people.glb`: the clothes and bodies of everyone but Argis, on the same skeleton as `hero.glb`.
Copy it to `demo/models/people.glb`. Every piece is stored twice; the one ending in `__lo` has about a quarter of the
triangles and is used for people farther than about 13 m from the camera (`crowdLod` in `src/06c-people.js`).

The wardrobe: `outfit.mjs` also cuts a fur jerkin, a cape, a cloak, an apron, a veil and the caps `saka`, `phryg`, `round` and
`kalath`. Who wears what is chosen in `personParts` (`src/06c-people.js`) from the person's name; the woven patterns are drawn
by the shader in `weave`, the number of the pattern travels in the alpha of the vertex colour.

## The caftan with folds

`wear.py` takes the caftan out of `hero.glb`, widens the body under it (chest, shoulders, arms), lowers the arms and lets heavy wool fall on
it: a cloth simulation in Blender. `fit.py` carries the folds back to the pose of the model, lays the braid and the torc on the new cloth and
writes `wear.glb`; copy it to `demo/models/wear.glb`. The game (`src/06b2-faces.js`) puts these shapes in place of the old ones on the same
bones and materials.

## Faces and folded clothes for everybody

`python heads.py m` and `python heads.py f` build `head_m.glb` and `head_f.glb`: an anatomical man and woman (MakeHuman base mesh, CC0) with sixteen
shapes each (old, thin, heavy, square, steppe, hook-nosed...) and hair in cards. The game (`src/06c2-heads.js`) mixes a face of its own for every person,
blinks, and moves the lips of whoever is speaking. Real heads are worn only near the camera.

`python years.py m|f IN.glb OUT.glb` (numpy, OpenCV, scipy) goes over what `heads.py` made: sunburn, blush, lips, lids, and in the alpha of the skin
the height of the lines of age, which the game shows on each person as deep as the years ask.

`dress.sh` runs `dress.py` (the cloth simulation of each cut of the caftan) and `dress_fit.py` writes `dress.glb`: the caftans with folds and everything worn
over them. These too are used only near the camera; farther off people keep the light clothes of `people.glb`.

`python bare.py` writes `bare.glb`: the bare trunk and arms of a man, one trained and one ordinary, which the game mixes for each person. It shares its
neck with `head_m.glb` (`heads.py` leaves the points in `faceX_m.npz`; `NECK_ONLY=1` stops there) and its wrists with the hands of `people.glb`.

`M2M=path/mesh2motion-app UAL=path/UAL1_Standard.glb node fight.mjs fight.glb` lays the combat clips named in `fight-list.mjs` (Mesh2Motion, CC0) on the hero's
bones: the feet are held to the ground, every blow lasts one second and lands at 0.42.

`python legs.py` writes `legs.glb`: bare legs from the MakeHuman body and short linen drawers, used by the page of clothes in the bag.
