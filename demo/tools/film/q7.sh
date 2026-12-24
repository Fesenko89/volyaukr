# the operation again: new gowns, gloves, heads and body; every second frame first, the rest after
cd /tmp/claude-0/s/902522923698/scratchpad/film
while pgrep -f 'bash q[456].sh' >/dev/null || pgrep -f 'bash op/sims.sh' >/dev/null; do sleep 5; done
for m in even odd; do for s in face open sew cut wipe near pull drop; do mkdir -p op2/$s; for i in 1 2 3; do ../bl/v/bin/python op/op.py $s op2/$s/f_ 960 8 $m >> op2/$s.log 2>&1 && break; done; echo op $s $m $(ls op2/$s | wc -l) $(date +%H:%M); done; done; echo OP DONE
