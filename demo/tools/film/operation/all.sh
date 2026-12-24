cd /tmp/claude-0/s/902522923698/scratchpad/film
for s in face wipe pull open near drop cut sew; do mkdir -p op/$s; ../bl/v/bin/python op/op.py $s op/$s/f_ 960 8 even > op/$s.log 2>&1; echo $s $(ls op/$s | wc -l); done
