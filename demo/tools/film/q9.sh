# the operation in two hands; the second one rests while the file solo exists (tests of the game need the memory), and a killed hand begins again where it stopped
cd /tmp/claude-0/s/902522923698/scratchpad/film
one(){ slot=$1; shift; s=${1%%:*}; m=${1#*:}; w=960; [ $s = vis ] && w=560; mkdir -p op2/$s; for i in $(seq 1 40); do while [ $slot = 2 ] && [ -e solo ]; do sleep 3; done; ../bl/v/bin/python op/op.py $s op2/$s/f_ $w 8 $m >> op2/$s.log 2>&1 && break; sleep 2; done; echo op $s $m $(ls op2/$s | wc -l) $(date +%H:%M); }
export -f one
L="vis:all open:even sew:even wipe:even ink:all soul:all face:even cut:even near:even pull:even drop:even"; for s in open sew wipe face cut near pull drop; do L="$L $s:odd"; done
printf '%s\n' $L | xargs -P 2 --process-slot-var=SL -I{} bash -c 'one $((SL+1)) {}'; echo OP DONE
