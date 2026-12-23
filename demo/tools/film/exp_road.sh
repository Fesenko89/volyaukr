cd /tmp/claude-0/s/902522923698/scratchpad/film; export NODE_PATH=$(npm root -g)
i=0; for n in 206 77 125 82 86 110 154; do [ -f rd/g$i/scene.json ] || { mkdir -p rd; timeout 1500 node exp_road.js rd/g$i $i 0 $((n-1)) 1; }; i=$((i+1)); done
