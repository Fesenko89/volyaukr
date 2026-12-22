# VOLYA on Unreal 5.8

Realistic remake of the web demo (repo volyaukr, demo/). Claude does the work; the owner looks and corrects. Reply in Ukrainian.

## Two computers, one at a time
- Start of a session: `git status`, then `git pull` and `git lfs pull`. Unsaved work found here: stop and ask.
- End of a session: save all in the editor, build, commit, push. Work that is not pushed does not exist on the other computer.
- `.uasset` and `.umap` cannot be merged. Never edit the same asset on both computers between pushes.
- The level uses One File Per Actor, so scene edits stay in small files.

## Text first
- Game rules in C++; numbers in `Data/*.csv`; lines in `Content/Strings/*.csv`. Blueprints only hold references to assets.
- After a CSV edit run `volya_import.run()` in the editor. CSV columns must equal the fields in `Source/Volya/VolyaData.h`.

## Check before saying it works
- `powershell -File Tools/Build.ps1` must pass (close the editor first when headers change).
- Play in the editor, read the Output Log, take a screenshot and look at it.
- The editor is driven through the Unreal MCP plugin (experimental). Commit before large edits through it.

## Space
- Unreal: X = north, Y = east, Z = up, centimetres. Web demo: z = north, x = east, y = up, metres.
- The web demo is mirrored: facing north, its east is on the left. Here the compass is right, so left and right are swapped against the demo.
- People in the demo are about 2.3 m tall; here 1.8 m. Keep the map 1:1, retune combat ranges (start from x0.8).
