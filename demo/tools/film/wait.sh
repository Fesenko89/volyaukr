# wait.sh PATTERN : until the line is in the queue's log, or the queue is gone
until grep -q "$1" /tmp/claude-0/s/902522923698/scratchpad/film/queue.log; do pgrep -f "bash queue.sh" >/dev/null || { echo GONE; break; }; sleep 20; done; cat /tmp/claude-0/s/902522923698/scratchpad/film/queue.log
