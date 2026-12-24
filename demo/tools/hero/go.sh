# go.sh SIZE OUT : build the head, put it into the game, take the portrait
S=/tmp/claude-0/s/902522923698/scratchpad; cd $S/argis; timeout 200 ../bl/v/bin/python argis.py $1 2>&1 | grep "^N\|Error\|line" | grep -v "N img\|N strip\|N uv"
cp argis.glb /home/user/repos/volyaukr/demo/models/; cp argis.glb $S/serve/demo/models/; cd $S; export NODE_PATH=$(npm root -g); timeout 115 node tools/facet.js face/$2.png hero hero hero hero 2>&1 | head -5; convert face/$2.png -crop 1000x380+280+0 +repage -resize 150% face/$2.jpg
