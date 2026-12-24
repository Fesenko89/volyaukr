cd /tmp/claude-0/s/902522923698/scratchpad/dress; for a in "m 0" "m _mid" "m _long" "f 0" "f _short"; do timeout 900 ../bl/v/bin/python dress.py $a 70 2>&1 | grep "N sim\|Error"; done
