# the look of the nurse: first her gown is laid, then the frames; after it and the fall the rest of the operation goes on
cd /tmp/claude-0/s/902522923698/scratchpad/film; bash op/sims.sh lean >> op/sims.log 2>&1; mkdir -p op2/lean
for i in 1 2 3 4 5 6; do ../bl/v/bin/python op/op.py lean op2/lean/f_ 960 8 all >> op2/lean.log 2>&1 && break; sleep 2; done; echo "lean $(ls op2/lean | wc -l) $(date +%H:%M)" >> q7.log
while pgrep -f fall.sh >/dev/null; do sleep 5; done; echo "restart $(date +%H:%M)" >> q7.log; bash q10.sh >> q7.log 2>&1
