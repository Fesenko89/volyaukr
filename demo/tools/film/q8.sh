cd /tmp/claude-0/s/902522923698/scratchpad/film
# the three car scenes once more: the puddles no longer hang over the slope
shoot(){ mkdir -p rd/o/$1; for i in 1 2 3; do ../bl/v/bin/python rd/shot.py $1 rd/o/$1/f_ 960 8 $2 1.2 >> rd/o/$1.log 2>&1 && break; done; ../bl/v/bin/python rd/post.py rd/o/$1/*.exr >> rd/o/$1.log 2>&1; echo road $1 $(ls rd/o/$1/*.png | wc -l) $(date +%H:%M); }
while pgrep -f 'bash q[456].sh' >/dev/null; do sleep 5; done
mkdir -p rd/old7; for a in pass hit bed; do [ -d rd/old7/$a ] || mv rd/o/$a rd/old7/$a; shoot $a all; done; echo PUDDLES DONE
