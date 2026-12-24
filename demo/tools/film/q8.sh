# the car scenes: run, roll and three of them once more with the puddles in their holes. A fresh Blender every 24 frames
cd /tmp/claude-0/s/902522923698/scratchpad/film; export BATCH=24; sleep 4
shoot(){ mkdir -p rd/o/$1; local n=-1 bad=0; while :; do ../bl/v/bin/python rd/shot.py $1 rd/o/$1/f_ 960 8 all 1.2 >> rd/o/$1.log 2>&1 ; e=$?; m=$(ls rd/o/$1/*.exr | wc -l); [ $e != 0 ] && { bad=$((bad+1)); n=-1; [ $bad -gt 5 ] && break; continue; }; [ $m = $n ] && break; [ $bad -gt 5 ] && break; n=$m; done
  ../bl/v/bin/python rd/post.py rd/o/$1/*.exr >> rd/o/$1.log 2>&1; echo road $1 $m $(ls rd/o/$1/*.png | wc -l) $(date +%H:%M); }
shoot run; mkdir -p rd/old6 rd/old7; [ -d rd/old6/roll ] || { [ -d rd/o/roll ] && mv rd/o/roll rd/old6/; }; shoot roll; echo ROLL DONE
for a in pass hit bed; do [ -d rd/old7/$a ] || mv rd/o/$a rd/old7/$a; shoot $a; done; echo PUDDLES DONE
