#!/bin/bash
# bash 시험.sh 나올것.jpg  네 장면과 선녀의 순간 그림을 두 묶음으로 나눠 동시에 그린다
g(){ node 그리기.mjs $1 $2 6 2>&1 | grep -v "^file\|^ \|^$"; }
rm -f 결과/u?-t*.jpg
(g us t=0.3,2.2,3.4 & g ua t=0.5,3.4,8 & g ub t=0.5,2.2,3.4 & wait); (g uc t=0.4,2.4,3.6,7 & g ud t=0.6,2.8,4.6,8 & wait)
python 모아보기.py "$1" 4 440 결과/us-t*.jpg 결과/us-t0.3.jpg 결과/ua-t*.jpg 결과/ua-t8.jpg 결과/ub-t*.jpg 결과/ub-t3.4.jpg 결과/uc-t*.jpg 결과/ud-t*.jpg
