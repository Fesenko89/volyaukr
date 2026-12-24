# tk.sh SHOT W frames : small test of one shot -> rd/t/ink.jpg
export BARE=1; cd /tmp/claude-0/s/902522923698/scratchpad/film; rm -f rd/t/ik_*; timeout 330 ../bl/v/bin/python op/op.py $1 rd/t/ik_ $2 6 $3 > rd/t/ik.log 2>&1; grep "Error\|^done\|eye of\|line " rd/t/ik.log | grep -v CUEW | tail; montage rd/t/ik_*.png -tile 2x -geometry +2+2 rd/t/ink.jpg
