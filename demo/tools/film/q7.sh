# the operation again: new gowns, gloves, heads, body, the finer stag, and the new ending (vis = the picture in his eye, needed by soul). Two at a time: while one builds its next frame the other renders
cd /tmp/claude-0/s/902522923698/scratchpad/film
while pgrep -f 'bash q[4568].sh' >/dev/null || pgrep -f 'bash op/sims.sh' >/dev/null; do sleep 5; done
one(){ s=${1%%:*}; m=${1#*:}; w=960; [ $s = vis ] && w=560; mkdir -p op2/$s; for i in 1 2 3; do ../bl/v/bin/python op/op.py $s op2/$s/f_ $w 8 $m >> op2/$s.log 2>&1 && break; done; echo op $s $m $(ls op2/$s | wc -l) $(date +%H:%M); }
export -f one
L="vis:all open:even sew:even wipe:even ink:all soul:all face:even cut:even near:even pull:even drop:even"; for s in open sew wipe face cut near pull drop; do L="$L $s:odd"; done
printf '%s\n' $L | xargs -P 2 -I{} bash -c "one {}"; echo OP DONE
