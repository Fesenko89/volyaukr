# everything that is left, one render at a time (memory); finished frames are kept, so it can be started again
cd /tmp/claude-0/s/902522923698/scratchpad/film
while pgrep -f "op/all.sh" >/dev/null || pgrep -f "op/op.py" >/dev/null; do sleep 10; done
bash op/all.sh
shoot(){ mkdir -p rd/o/$1; for i in 1 2 3; do ../bl/v/bin/python rd/shot.py $1 rd/o/$1/f_ 960 8 $2 1.2 >> rd/o/$1.log 2>&1 && break; done; ../bl/v/bin/python rd/post.py rd/o/$1/*.exr >> rd/o/$1.log 2>&1; echo road $1 $(ls rd/o/$1/*.png | wc -l) $(date +%H:%M); }
for a in "hit all" "roll all" "run all" "ok even" "alive even" "fall even" "blood even" "pass even" "bed even"; do shoot $a; done
echo ALL DONE
