#!/usr/bin/env bash
# Montaje del tutorial: une las escenas renderizadas (tut-00..tut-NN, cada una con su
# locución), mezcla la música de fondo con ducking bajo la voz (sidechain), pone un
# whoosh en cada corte y normaliza a -14 LUFS. Además saca una cápsula por módulo
# (escena + cierre) para publicar suelta.
# Uso (desde la raíz del repo):
#   bash <skill>/scripts/assemble-tutorial.sh <out> [nombre] [ids] [nombres-cápsulas]
#   ids: "00 01 02 ... 10" (la última es el cierre que se pega a cada cápsula)
#   nombres-cápsulas: "registro inicio ..." (uno por id intermedio, en orden)
# Espera <out>/hf/out/tut-<id>.mp4, <out>/audio/bed.wav y <out>/audio/whoosh1.wav.
set -euo pipefail

W="${1:?carpeta de trabajo, p. ej. tools/video}"
NAME="${2:-app}"
IDS=(${3:-00 01 02 03 04 05 06 07 08 09 10})
CAPN=(${4:-})
HF=$W/hf/out
A=$W/audio
SFX=$W/audio
OUT=$W/final
mkdir -p "$OUT"
HF_ABS=$(cd "$HF" && pwd)

dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }

# mezcla <video_con_voz> <offset_musica> <salida> [cortes...]
mix() {
  local src=$1 off=$2 dst=$3; shift 3
  local d; d=$(dur "$src")
  local inputs=(-i "$src" -ss "$off" -stream_loop -1 -i "$A/bed.wav")
  local f="[1:a]atrim=0:$d,asetpts=PTS-STARTPTS,volume=0.32[bed];"
  f+="[0:a]asplit=2[vo][sc];[bed][sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=350[duck];"
  local mixin="[vo][duck]" n=2 i=2
  for t in "$@"; do
    local ms; ms=$(awk "BEGIN{printf \"%d\", ($t-0.18)*1000}")
    inputs+=(-i "$SFX/whoosh1.wav")
    f+="[$i:a]loudnorm=I=-20:TP=-3,volume=0.5,adelay=${ms}|${ms}[w$i];"
    mixin+="[w$i]"; n=$((n+1)); i=$((i+1))
  done
  local fo; fo=$(awk "BEGIN{print $d-0.8}")
  f+="${mixin}amix=inputs=$n:normalize=0,afade=t=out:st=$fo:d=0.8,loudnorm=I=-14:TP=-1.5:LRA=9[a]"
  ffmpeg -v error -y "${inputs[@]}" -filter_complex "$f" -map 0:v -map "[a]" \
    -c:v libx264 -preset slow -crf 18 -maxrate 14M -bufsize 28M -pix_fmt yuv420p \
    -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$dst"
}

# 1) Tutorial completo.
list=$OUT/list.txt; : > "$list"
cuts=(); t=0
for i in "${IDS[@]}"; do
  echo "file '$HF_ABS/tut-$i.mp4'" >> "$list"
  [ "$i" != "${IDS[0]}" ] && cuts+=("$t")
  t=$(awk "BEGIN{print $t+$(dur $HF/tut-$i.mp4)}")
done
ffmpeg -v error -y -f concat -safe 0 -i "$list" -c copy "$OUT/_full_raw.mp4"
mix "$OUT/_full_raw.mp4" 0 "$OUT/$NAME-tutorial.mp4" "${cuts[@]}"
echo "$OUT/$NAME-tutorial.mp4 $(dur $OUT/$NAME-tutorial.mp4)"

# 2) Cápsulas: escena del módulo + cierre (la última id). La música arranca en otro
#    punto en cada cápsula para que no suenen todas iguales.
last=${IDS[${#IDS[@]}-1]}
off=0; n=0
for i in "${IDS[@]:1:${#IDS[@]}-2}"; do
  label=${CAPN[$n]:-$i}; n=$((n+1))
  printf "file '%s/tut-%s.mp4'
file '%s/tut-%s.mp4'
" "$HF_ABS" "$i" "$HF_ABS" "$last" > "$OUT/caps.txt"
  ffmpeg -v error -y -f concat -safe 0 -i "$OUT/caps.txt" -c copy "$OUT/_cap_raw.mp4"
  mix "$OUT/_cap_raw.mp4" "$off" "$OUT/capsula-$i-$label.mp4" "$(dur $HF/tut-$i.mp4)"
  off=$(awk "BEGIN{print ($off+13)%100}")
  echo "capsula-$i-$label $(dur $OUT/capsula-$i-$label.mp4)"
done
rm -f "$OUT/_full_raw.mp4" "$OUT/_cap_raw.mp4" "$OUT/list.txt" "$OUT/caps.txt"
