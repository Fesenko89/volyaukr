# q3.sh : renders the lines of q3.txt; waits while the file "hold" exists; a killed run is taken up again
cd /tmp/claude-0/s/902522923698/scratchpad/film/rd; mkdir -p o2; n=1
while true; do L=$(sed -n ${n}p q3.txt); [ -z "$L" ] && break; set -- $L; z=0
 while true; do while [ -e hold ]; do sleep 3; done
  if [ "$1" = op ]; then D=../op3/$2; mkdir -p $D; a=$(ls $D | grep -c png); (cd ..; nice -n 5 ../bl/v/bin/python op/op.py $2 op3/$2/f_ ${4:-960} ${5:-8} $3) > ../op3/$2.log 2>&1; r=$?; b=$(ls $D | grep -c png)
  else mkdir -p o2/$1; a=$(ls o2/$1/*.exr 2>/dev/null | wc -l); BATCH=40 nice -n 5 ../../bl/v/bin/python shot.py $1 o2/$1/f_ 960 8 $2 1.2 > o2/tmp.log 2>&1; r=$?; grep "done\|Error" o2/tmp.log > o2/log.$1; b=$(ls o2/$1/*.exr 2>/dev/null | wc -l); [ $r = 0 ] && [ $b -gt $a ] && r=99; fi
  [ -e hold ] && continue
  [ $r = 0 ] && break
  [ $b = $a ] && z=$((z+1)) || z=0; [ $z -ge 3 ] && break; done
 [ "$1" = op ] || nice -n 5 ../../bl/v/bin/python post.py o2/$1/*.exr > /dev/null 2>&1
 echo "$L $(date +%H:%M)" >> o2/finished; n=$((n+1)); done
echo END >> o2/finished
