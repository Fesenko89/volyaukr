# encode_ep.sh [draft] : six scenes of the epilogue -> one film. Frames are 12 a second, the ones between are made by motion. draft: old frames stand in for scenes not yet filmed
cd /tmp/claude-0/s/902522923698/scratchpad/film; mkdir -p out/ep; rm -f out/ep/s*.mp4 out/ep/list.txt
GL="format=gbrp,split[a][b];[b]lutrgb=r='max(val-190,0)*2':g='max(val-190,0)*2':b='max(val-190,0)*2',gblur=sigma=14[g];[a][g]blend=all_mode=screen:all_opacity=.22,vignette=PI/5.5,noise=alls=2:allf=t"
MI="minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none"
N=(0 84 89 89 75 102 126); T=0; KF=0
for i in 1 2 3 4 5 6; do d=op/epf/ep$i; c=$(ls $d/f_*.png 2>/dev/null | wc -l)
  if [ "$c" != ${N[$i]} ]; then echo "ep$i: $c of ${N[$i]}"; [ "$1" = draft ] || exit 1; for o in op/epf/ep${i}_old op/epf/ep1; do [ $(ls $o/f_*.png 2>/dev/null | wc -l) -gt 20 ] && d=$o && break; done; fi
  n=$((N[i]*2)); T=$(python3 -c "print(round($T+$n/24,3))"); KF="$KF,$T"; echo "file 's$i.mp4'" >> out/ep/list.txt
  ( ffmpeg -v error -y -threads 1 -framerate 12 -pattern_type glob -i "$d/f_*.png" -vf "$MI,scale=1280:640:flags=lanczos,$GL,format=yuv420p,tpad=stop_mode=clone:stop_duration=9" -frames:v $n -r 24 -c:v libx264 -preset fast -crf 12 out/ep/s$i.mp4 ) &
  while [ $(jobs -rp | wc -l) -ge ${J:-3} ]; do sleep .3; done; done; wait
ffmpeg -v error -y -f concat -i out/ep/list.txt -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -force_key_frames "$KF" -movflags +faststart out/epilogue.mp4
[ "$1" = draft ] && ffmpeg -v error -y -i out/epilogue.mp4 -vf scale=640:320 -c:v libvpx -b:v 900k -deadline realtime -cpu-used 8 out/epilogue.webm
ffprobe -v error -show_entries format=duration,size -of csv out/epilogue.mp4; echo "cuts $KF"
