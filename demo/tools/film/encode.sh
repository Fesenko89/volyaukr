# encode.sh [road] : shots -> one film, every shot exactly as long as in the game, a key frame at each cut
cd /tmp/claude-0/s/902522923698/scratchpad/film; mkdir -p out/s; rm -f out/s/*.mp4 out/list.txt
GL="format=gbrp,split[a][b];[b]lutrgb=r='max(val-190,0)*2':g='max(val-190,0)*2':b='max(val-190,0)*2',gblur=sigma=14[g];[a][g]blend=all_mode=screen:all_opacity=.22,vignette=PI/5.5,noise=alls=2:allf=t"
MI="minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none"
T=0; KF=0
one(){ # name dir/pattern rate seconds look ; four at a time, finished ones are kept while their frames do not change
  T=$(python3 -c "print(round($T+$4,3))"); KF="$KF,$T"; echo "file 's/$1.mp4'" >> out/list.txt; ( job "$@" ) & while [ $(jobs -rp | wc -l) -ge 3 ]; do sleep .5; done; }
job(){ local d=$(dirname "$2") p=$(basename "$2") q=out/fr/$1 n=$(python3 -c "print(round($4*24))") f="scale=1280:640:flags=lanczos"; [ "$5" = op ] && f="$f,$GL"; mkdir -p $q
  if [ $3 = 12 ]; then local k="$(ls -l $d | md5sum)"; if [ "$k" != "$(cat $q/key 2>/dev/null)" ]; then rm -f $q/*.png
      python3 - "$d" "$p" $q <<'P'
import sys,glob,os,re
d,p,q=sys.argv[1:]; F=sorted(glob.glob(d+'/'+p)); N=[int(re.findall(r'(\d+)\.png',f)[0]) for f in F]; even='sr' and (all(n%2==0 for n in N[:4]) or os.path.exists('op/odd_'+os.path.basename(d)+'.txt')); os.makedirs(q+'/e',exist_ok=True); [os.remove(x) for x in glob.glob(q+'/e/*')]; [os.symlink(os.path.abspath(f),q+'/e/%04d.png'%i) for i,f in enumerate([f for f,n in zip(F,N) if n%2==0 or not even])]
P
      ffmpeg -v error -y -threads 1 -framerate 12 -i $q/e/%04d.png -vf "$MI" -start_number 0 $q/%04d.png || exit 1
      for o in $d/f_*[13579].png; do [ -f "$o" ] && [ -f op/odd_$(basename $d).txt ] && cp $o $q/$(basename $o | sed 's/f_//'); done; echo "$k" > $q/key; fi; ffmpeg -v error -y -framerate 24 -i $q/%04d.png -vf "$f,format=yuv420p,tpad=stop_mode=clone:stop_duration=2" -frames:v $n -r 24 -c:v libx264 -preset fast -crf 12 out/s/$1.mp4
  else ffmpeg -v error -y -framerate $3 -pattern_type glob -i "$2" -vf "$f,format=yuv420p,tpad=stop_mode=clone:stop_duration=2" -frames:v $n -r 24 -c:v libx264 -preset fast -crf 12 out/s/$1.mp4; fi; }
O=rd/o2
one r0 "$O/pass/f_*.png" 12 3.0; one r1 "$O/bed/f_*.png" 12 3.0; one r1b "$O/cab/f_*.png" 12 4.0; one r1c "$O/bed2/f_*.png" 12 1.9; one r1d "$O/cab2/f_*.png" 12 2.0; one r2 "$O/hit/f_*.png" 24 2.6; one r2b "$O/jump/f_*.png" 24 3.0; one r3 "rd/o/roll/f_*.png" 24 3.3; one r4 "$O/run/f_*.png" 24 4.2; one r5 "rd/o/alive/f_*.png" 24 3.4; one r6 "rd/o/ok/f_*.png" 24 3.6; one r7 "rd/o/blood_n/f_*.png" 12 4.6; one r8 "rd/o/fall10/f_*.png" 24 6.4
Q(){ [ -n "$(ls op3/$1/*[13579].png 2>/dev/null)" ] && echo 24 || echo 12; }
one o0 "op3/cut/f_*.png" 12 5 op; one o1 "op3/near/f_*.png" 12 2.1 op; one o2 "op3/open/f_*.png" 12 5 op; one o2b "op3/turn/f_*.png" 24 1.8 op; one o3 "op2/wipe/f_*.png" 24 6.2 op; one o4 "op3/pull/f_*.png" $(Q pull) 3.5 op; one o5 "op3/drop/f_*.png" 12 1.7 op; one o6 "op3/sew/f_*.png" $(Q sew) 8 op; one o7 "op2/facea/f_*.png" 12 3 op; one o7b "op2/lean/f_*.png" 24 3 op; one o8 "op2/soul/f_*.png" 24 4.8 op; one o9 "op2/ink/f_*.png" 24 6.4 op; one p0 "rd/o/argis/f_*.png" 12 6.6
wait
ffmpeg -v error -y -f concat -i out/list.txt -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -force_key_frames "$KF" -movflags +faststart out/operation.mp4
ffmpeg -v error -y -i out/operation.mp4 -c:v libvpx -b:v 2500k -deadline realtime -cpu-used 5 out/operation.webm
ffprobe -v error -show_entries format=duration,size -of csv out/operation.mp4; echo "cuts $KF"
