# Oles slides down along the tree: a fresh Blender every 24 frames; the second hand of the operation rests meanwhile
cd /tmp/claude-0/s/902522923698/scratchpad/film; export BATCH=24; P=../bl/v/bin/python; mkdir -p rd/o/fall
for i in $(seq 1 14); do [ $(ls rd/o/fall/*.exr 2>/dev/null | wc -l) -ge 154 ] && break; $P rd/shot.py fall rd/o/fall/f_ 960 8 all 1.2 >> rd/o/fall.log 2>&1; done
$P rd/post.py rd/o/fall/*.exr >> rd/o/fall.log 2>&1; rm -f /tmp/claude-0/s/902522923698/scratchpad/film/solo; echo "fall $(ls rd/o/fall/*.png | wc -l) $(date +%H:%M)" >> q7.log
