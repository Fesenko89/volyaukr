# tv.sh W SPP FINE "cut frames" … one after another, pictures in t/
cd /tmp/claude-0/s/902522923698/scratchpad/film/rd; W=$1; S=$2; F=$3; shift 3; for a in "$@"; do set -- $a; ../../bl/v/bin/python shot.py $1 t/$1_ $W $S $2 $F 2>&1 | grep -v "Fra:\|^$\|INFO\|render  \|grass_med\|CUEW\|clumps\|tree faces"; done; ../../bl/v/bin/python post.py t/*.exr 2>&1 | grep -i "error\|line"
