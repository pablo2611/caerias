#!/usr/bin/env bash
# Frames -> web clips (silent) and LinkedIn films (sound + captions). Usage: film/make.sh web|es|en
set -e; cd "$(dirname "$0")/.."; O=../film-out; V=public/video; mkdir -p $V
X="-c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart"
seq(){ echo "-framerate 24 -i $O/$1/$2_%04d.jpg"; }
if [ "$1" = web ]; then
  for k in wide tall; do s=""; [ $k = tall ] && s=-tall
    ffmpeg -v error -y $(seq $k A) $(seq $k B) $(seq $k C) -filter_complex "[0][1][2]concat=n=3:v=1" -an $X -crf 25 $V/abc$s.mp4
    for c in D E F; do l=${c,,}; ffmpeg -v error -y $(seq $k $c) -an $X -crf 26 $V/$l$s.mp4; done
    for p in "abc B 0100" "d D 0120" "e E 0090" "f F 0080"; do set -- $p; ffmpeg -v error -y -i $O/$k/$2_$3.jpg -q:v 5 $V/$1$s.jpg; done
  done; ls -la $V; exit
fi
L=$1; C=$O/cap/$L; i="-framerate 24 -i"
# caption: input, start, end (seconds), with soft fades
cp_(){ echo "[$1]format=rgba,loop=loop=743:size=1,setpts=N/24/TB,fade=in:st=$2:d=0.3:alpha=1,fade=out:st=$(awk "BEGIN{print $3-.3}"):d=0.3:alpha=1[c$1];"; }
ffmpeg -v error -y $(seq tall A) $(seq tall B) $(seq tall C) $(seq tall D) $(seq tall F) $(seq tall E) $i $C-0.png $i $C-1.png $i $C-2.png $i $C-3.png $i $C-4.png $i $C-5.png $i $C-6.png -i $O/sound.wav -filter_complex "
[0][1][2][3][4][5]concat=n=6:v=1,scale=1080:1350:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=4[v];
$(cp_ 6 0.5 3.6)$(cp_ 7 4.6 8.9)$(cp_ 8 11.2 12.6)$(cp_ 9 12.3 17.9)$(cp_ 10 18.3 21.9)$(cp_ 11 22.3 26.9)[12]format=rgba,loop=loop=743:size=1,setpts=N/24/TB,fade=in:st=27:d=0.25:alpha=1[c12];
[v][c6]overlay[a];[a][c7]overlay[b];[b][c8]overlay=enable='lt(t,12.6)'[c];[c][c9]overlay[d];[d][c10]overlay[e];[e][c11]overlay[f];[f][c12]overlay,trim=duration=31,format=yuv420p[o]" \
  -map "[o]" -map 13:a ${X/slow/medium} -crf 20 -r 24 -c:a aac -b:a 192k -t 31 ../video-linkedin-$L.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 ../video-linkedin-$L.mp4; ls -la ../video-linkedin-$L.mp4
# Web copy with sound, without the LinkedIn end card
ffmpeg -v error -y -i ../video-linkedin-$L.mp4 -t 26.9 -vf "fade=out:st=26.3:d=0.6,scale=864:-2" -af "afade=out:st=26:d=0.9" $X -crf 25 -c:a aac -b:a 128k $V/film-$L.mp4; ls -la $V/film-$L.mp4
