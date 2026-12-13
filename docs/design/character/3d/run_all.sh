#!/bin/zsh
# 9판 렌더: 한 번에 하나씩 순서대로
cd "$(dirname $0)"
mkdir -p renders blend
for e in A B C; do for d in 1 2 3; do
  free=$(sysctl -n vm.swapusage | sed -E 's/.*free = ([0-9.]+)M.*/\1/')
  echo "swap free ${free}MB"
  /opt/homebrew/bin/blender -b -P make_mong3d.py -- --ear $e --deco $d --out renders --size 1024 --blend blend/mong_$e$d.blend 2>&1 | grep -E "render time|Error|Trace"
done; done
