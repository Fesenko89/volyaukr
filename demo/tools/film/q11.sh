# second passage of the operation, in two hands; while the file solo lies here only one of them works. A killed hand goes on from where it stopped
cd /tmp/claude-0/s/902522923698/scratchpad/film
one(){ slot=$1; shift; IFS=: read s m e <<< "$1"; mkdir -p op2/$s; for i in $(seq 1 40); do while [ $slot = 2 ] && [ -e solo ]; do sleep 3; done; [ "$e" = n ] && export NOGOWN=1 || unset NOGOWN; ../bl/v/bin/python op/op.py $s op2/$s/f_ 960 8 $m >> op2/$s.log 2>&1 && break; sleep 2; done; echo op $s $m $(ls op2/$s | wc -l) $(date +%H:%M); }
export -f one
printf '%s\n' turn:all:n open:even open:odd wipe:even:n wipe:odd:n near:even near:odd cut:odd pull:odd drop:odd | xargs -P 2 --process-slot-var=SL -I{} bash -c 'one $((SL+1)) {}'; echo OP DONE
