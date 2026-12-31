# what is left of the epilogue, the scenes where his hair is seen at the end
cd /tmp/claude-0/s/902522923698/scratchpad/film
while pgrep -f "op/op.py ep2 op/epf" >/dev/null; do sleep 5; done
one(){ mkdir -p op/epf/$2; WHEAT=$3 EXP=1 BARE=1 ../bl/v/bin/python $1/op.py $2 op/epf/$2/f_ 960 24 even >> op/epf/$2.log 2>&1; }
one op ep2 .02; one op ep3 .02; one op ep6 1; one op ep5 .02; one op2 ep4 .02
echo alldone >> op/epf/film4.done
