---
name: video-assembly
description: Montaje final con ffmpeg de un video de app — une acto 3D (Blender) + tipografía + cierre, pone música y efectos de sonido (whoosh, glitch, holograma, impacto) en los golpes del guion, o arma un tutorial con ducking de la música bajo la voz, whoosh en cada corte, -14 LUFS y cápsulas por módulo. Úsala para el paso final del reel o del tutorial, o para remezclar/reexportar uno ya hecho.
---

# Montaje final (ffmpeg)

Scripts: [assemble-reel.sh](scripts/assemble-reel.sh) y [assemble-tutorial.sh](scripts/assemble-tutorial.sh). Efectos de sonido incluidos (los del reel original): [assets/sfx/](assets/sfx/) — `whoosh1/2`, `glitch1/2`, `holo1/2`, `impact1/2`.

## Preparar el audio

```bash
mkdir -p tools/video/audio && cp <ruta-skill>/assets/sfx/*.wav tools/video/audio/
```
- Reel: música en `tools/video/audio/music.wav` (WAV; si viene en MP3, `ffmpeg -i music.mp3 -ar 48000 music.wav`). Si no hay, generarla (ElevenLabs `audio_music_generate` o Magnific) pidiendo BPM fijo, silencios y drops en los tiempos del guion.
- Tutorial: cama musical suave en `tools/video/audio/bed.wav` (se repite en bucle si es corta).

## Reel

```bash
bash <ruta-skill>/scripts/assemble-reel.sh tools/video 15 miapp
bash <ruta-skill>/scripts/assemble-reel.sh tools/video 30 miapp
```
1. Normaliza los tres actos a 1080×1920@30, concatena y recorta a la duración exacta; grano leve (`noise`) y `unsharp` para que no se vea "plástico".
2. Mezcla música (0,85) + cada efecto normalizado (`loudnorm` −16) en su segundo, limitador y fundido de 0,9 s al final.
3. H.264 crf 17 (máx. 16 Mbps) + AAC 320k + `faststart` → `tools/video/final/miapp-reel-15.mp4`.

Efectos: por defecto los golpes del guion original. Para otros tiempos: `SFX="whoosh1:2.9 holo1:5.0 impact1:12.05" bash ...` (efecto:segundo). Regla: whoosh en cada vuelo de cámara, holo cuando sale el ícono, glitch en cada cambio de plano del acto 2, impact cuando cae el logo.

## Tutorial

```bash
bash <ruta-skill>/scripts/assemble-tutorial.sh tools/video miapp "00 01 02 03 04 05 06 07 08 09 10" \
  "registro inicio programacion speakers mapa stands networking extras notificaciones"
```
- Concatena `hf/out/tut-*.mp4` sin recodificar, luego mezcla: cama a 0,32 con `sidechaincompress` disparado por la voz (baja cuando hablan), whoosh 0,18 s antes de cada corte, fundido final y `loudnorm` −14 LUFS (estándar de redes).
- Cápsulas: cada sección intermedia + la última (cierre) → `capsula-NN-nombre.mp4`, con la música arrancando en otro punto en cada una.

## Verificar antes de entregar

```bash
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact tools/video/final/miapp-reel-15.mp4
ffmpeg -i tools/video/final/miapp-reel-15.mp4 -af ebur128 -f null - 2>&1 | tail -12   # loudness integrado
ffmpeg -y -i tools/video/final/miapp-reel-15.mp4 -vf "fps=1,scale=216:384,tile=8x2" -frames:v 1 tools/video/final/sheet.jpg
```
Revisar la hoja con Read, confirmar duración, 1080×1920, 30 fps, h264 + aac. Enviar el MP4 al usuario con SendUserFile y decir qué no se pudo comprobar (por ejemplo, cómo suena en un celular).
