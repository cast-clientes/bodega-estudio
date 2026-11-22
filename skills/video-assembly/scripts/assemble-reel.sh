#!/usr/bin/env bash
# Montaje final del reel: une acto 1 (Blender) + acto 2 (tipografía) + cierre (outro)
# y mezcla la música con los efectos en los golpes del guion.
# Uso (desde la raíz del repo):
#   bash <skill>/scripts/assemble-reel.sh <out> 15|30 [nombre]
# Espera:
#   <out>/blender/act1_<V>.mp4      (blender-phone-3d)
#   <out>/hf/out/reel-k<V>.mp4      (kinetic-type)
#   <out>/hf/out/reel-outro.mp4     (kinetic-type)
#   <out>/audio/music.wav + efectos <out>/audio/<sfx>.wav
#   SFX="efecto:segundo ..." opcional; si no, se usan los golpes del guion original.
# Salida: <out>/final/<nombre>-reel-<V>.mp4 (H.264 + AAC 320k, faststart para Instagram).
set -euo pipefail

W="${1:?carpeta de trabajo, p. ej. tools/video}"
V="${2:?versión: 15 o 30}"
NAME="${3:-app}"
HF=$W/hf/out
A=$W/audio
OUT=$W/final
mkdir -p "$OUT"

ACT1=$W/blender/act1_$V.mp4; ACT2=$HF/reel-k$V.mp4; DUR=$V
if [ -z "${SFX:-}" ]; then
  if [ "$V" = "15" ]; then
    SFX="whoosh1:2.9 holo1:5.0 glitch1:6.0 glitch2:8.0 glitch1:10.0 impact1:12.05"
  else
    SFX="whoosh1:5.0 whoosh2:7.5 whoosh1:9.0 whoosh2:10.5 holo1:12.0 glitch1:13.0 glitch2:15.0 glitch1:20.5 glitch2:22.0 impact1:27.05"
  fi
fi
OUTRO=$HF/reel-outro.mp4

# 1) Video: normaliza a 1080x1920@30 y concatena.
ffmpeg -v error -y -i "$ACT1" -i "$ACT2" -i "$OUTRO" -filter_complex \
  "[0:v]scale=1080:1920:flags=lanczos,fps=30,setsar=1,format=yuv420p[a];\
   [1:v]scale=1080:1920:flags=lanczos,fps=30,setsar=1,format=yuv420p[b];\
   [2:v]scale=1080:1920:flags=lanczos,fps=30,setsar=1,format=yuv420p[c];\
   [a][b][c]concat=n=3:v=1:a=0,trim=duration=$DUR,\
   noise=alls=2:allf=t,unsharp=5:5:0.3[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 17 -maxrate 16M -bufsize 32M -profile:v high -pix_fmt yuv420p "$OUT/video_$V.mp4"

# 2) Audio: música + efectos con retardo, limitador y fundido final.
inputs=(-i "$A/music.wav")
filters="[0:a]atrim=0:$DUR,volume=0.85[m];"
mix="[m]"
i=1
for s in $SFX; do
  name=${s%%:*}; t=${s##*:}
  ms=$(awk "BEGIN{printf \"%d\", $t*1000}")
  inputs+=(-i "$A/$name.wav")
  filters+="[$i:a]loudnorm=I=-16:TP=-2,volume=0.55,adelay=${ms}|${ms}[s$i];"
  mix+="[s$i]"
  i=$((i+1))
done
fade_st=$(awk "BEGIN{print $DUR-0.9}")
filters+="${mix}amix=inputs=$i:normalize=0,alimiter=limit=0.95,afade=t=out:st=$fade_st:d=0.9,atrim=0:$DUR[aout]"
ffmpeg -v error -y "${inputs[@]}" -filter_complex "$filters" -map "[aout]" -ar 48000 -c:a pcm_s16le "$OUT/audio_$V.wav"

# 3) Mux final (AAC 320k, faststart para Instagram).
ffmpeg -v error -y -i "$OUT/video_$V.mp4" -i "$OUT/audio_$V.wav" -c:v copy -c:a aac -b:a 320k \
  -movflags +faststart -shortest "$OUT/$NAME-reel-$V.mp4"
echo "$OUT/$NAME-reel-$V.mp4"
