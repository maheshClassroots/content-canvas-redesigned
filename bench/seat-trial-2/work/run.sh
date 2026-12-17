#!/bin/zsh
# run.sh <task> <label> <ccr args...> : runs node bin/ccr.mjs, saves stdout+stderr, logs bytes (wc -c)
cd "/Users/mahesh/Documents/mahesh/build Journey/content-canvas-redesigned"
t=$1; l=$2; shift 2
o=bench/seat-trial-2/work/$t-$l.out
node bin/ccr.mjs "$@" > $o 2>&1; rc=$?
b=$(wc -c < $o | tr -d ' ')
printf '%s\t%s\t%s\t%s\t%s\n' "$t" "$l" "$b" "$rc" "ccr $*" >> bench/seat-trial-2/work/log.tsv
echo "[$t $l rc=$rc bytes=$b]"
