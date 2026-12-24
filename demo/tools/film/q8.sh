# the car scenes: a strip of the run where the third man keeps apart, then three scenes once more with the puddles in their holes. A fresh Blender every 24 frames
cd /tmp/claude-0/s/902522923698/scratchpad/film; export BATCH=24; P=../bl/v/bin/python
shoot(){ mkdir -p $2; local n=-1 bad=0; while :; do $P rd/shot.py $1 $2/f_ 960 8 all 1.2 >> rd/o/$1.log 2>&1 ; e=$?; m=$(ls $2/*.exr | wc -l); [ $e != 0 ] && { bad=$((bad+1)); n=-1; [ $bad -gt 5 ] && break; continue; }; [ $m = $n ] && break; [ $bad -gt 5 ] && break; n=$m; done; }
rm -f rd/o/roll/*.png; $P rd/post.py rd/o/roll/*.exr; export BORDER=0.02,0.46,0.18,1; shoot run rd/run2; rm -f rd/o/run/*.png; STRIP=rd/run2 $P rd/post.py rd/o/run/*.exr; echo RUN DONE $(ls rd/o/run/*.png | wc -l) $(date +%H:%M); unset BORDER
for a in pass hit bed; do [ -d rd/old7/$a ] || mv rd/o/$a rd/old7/$a; shoot $a rd/o/$a; $P rd/post.py rd/o/$a/*.exr >> rd/o/$a.log 2>&1; echo road $a $m $(ls rd/o/$a/*.png | wc -l) $(date +%H:%M); done; echo PUDDLES DONE
