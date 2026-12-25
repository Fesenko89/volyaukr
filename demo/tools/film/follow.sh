# the look of the nurse (the plain coat lies better here than the simulated gown), then the rest of the operation
cd /tmp/claude-0/s/902522923698/scratchpad/film; for i in 1 2 3 4 5 6; do NOGOWN=1 ../bl/v/bin/python op/op.py lean op2/lean/f_ 960 8 all >> op2/lean.log 2>&1 && break; sleep 2; done; echo "lean $(ls op2/lean | wc -l) $(date +%H:%M)" >> q7.log
echo "restart $(date +%H:%M)" >> q7.log; bash q10.sh >> q7.log 2>&1
