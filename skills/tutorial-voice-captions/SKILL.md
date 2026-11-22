---
name: tutorial-voice-captions
description: Convierte las grabaciones de la app en escenas de tutorial narradas — voz en off (ElevenLabs), transcripción con tiempos por palabra, subtítulos dinámicos palabra a palabra con palabras clave resaltadas, iPhone con la grabación, indicador de toques, zooms y rótulo "PASO N" — compuestas en HyperFrames, una escena por sección. Úsala para tutoriales de app, onboarding en video, cápsulas por módulo o demos narradas.
---

# Voz, subtítulos y escenas del tutorial

Scripts: [captions.py](scripts/captions.py) (alinea guion ↔ ASR) y [gen.mjs](scripts/gen.mjs) (una composición HyperFrames por sección). Plantilla de escena: [scene-template.html](assets/scene-template.html). Ejemplo real de `spec.json`: [spec.example.json](references/spec.example.json). Requiere las grabaciones de `app-flow-recorder` y `tools/video/hf` con `hyperframes` + `gsap` instalados (ver `kinetic-type`).

Estructura en `<out>/tutorial/`: `guion.json`, `spec.json`, `vo/sNN.wav` (voz), `vo/tNN.json` (palabras con tiempo), `vo/captions.json` (generado), `clips/` (gancho y cierre ya renderizados, opcional).

## 1. Guion → `guion.json`

```json
{ "texts": ["¿Vas a la feria? Esta app es tu mejor aliada...", "Descárgala gratis en App Store..."],
  "key": ["app", "gratis", "mapa", "networking"] }
```
`texts[i]` = narración EXACTA de la sección i (la misma que se manda al TTS). `key` = palabras que se pintan del color de marca. Puntos suspensivos `...` = pausa natural en la voz.

## 2. Voz en off

Con el MCP de ElevenLabs (cargar con ToolSearch): elegir voz con `creative_list_voices` (o `audio_voices_list` del MCP de Magnific/Freepik) — el original usó una voz masculina latina enérgica — y generar una pista por sección con `creative_generate_speech`/`audio_tts`. Guardar como `vo/s00.wav`, `vo/s01.wav`… (WAV 48 kHz). Mismo modelo y misma voz en todas las secciones. Escuchar al menos la 0 antes de generar el resto.

## 3. Tiempos por palabra → `vo/tNN.json`

Transcribir cada `sNN.wav` con un ASR con marcas por palabra (el original usó Parakeet; sirven `creative_transcribe_audio` de ElevenLabs o el transcribe de HyperFrames). Formato: `[{ "text": "¿Vas", "start": 0, "end": 0.24 }, ...]`. Luego:

```bash
python -I <ruta-skill>/scripts/captions.py
```
Toma las palabras del guion (bien escritas) y los tiempos del ASR (aunque el ASR haya oído "Fix" por "Effix"); los tramos que no calzan se reparten de forma proporcional.

## 4. `spec.json` (una entrada por sección)

```json
{ "id": "03", "cap": 3, "vo": "s03", "num": "PASO 3", "title": "Programación", "titleSize": 108,
  "segs": [ { "clip": "agenda", "from": 0, "dur": 3.3, "rate": 0.376 },
            { "clip": "agenda", "from": 5.8, "dur": 4.0, "rate": 1.91 },
            { "clip": "agenda", "from": 15.24, "rate": 1.08 } ],
  "zooms": [ { "t": 10.5, "x": 0.865, "y": 0.5, "s": 1.35, "d": 1.6 } ],
  "stores": { "s": 0.45, "e": 2.95 } }
```
- `segs`: tramos de la grabación `rec/<clip>/<clip>.mp4` desde `from` s, durando `dur` s en la escena, a velocidad `rate` (el último sin `dur` llena hasta el final). Así se calza la imagen con lo que dice la voz: cuando la voz nombra algo, se tiene que estar viendo.
- `zooms`: acercamientos (x, y en 0..1 de la pantalla, escala `s`, duración `d`) a lo que se nombra.
- `stores`: muestra las insignias de tiendas entre `s` y `e` s. `layout: "full"` = clip a pantalla completa sin teléfono (gancho y cierre). `noCaps: true` = sin subtítulos.
- Duración de la escena = 0,35 s + voz + 0,45 s.

## 5. Generar, revisar y renderizar

```bash
node <ruta-skill>/scripts/gen.mjs              # todas; o: gen.mjs 03,04
cd tools/video/hf
npx hyperframes lint tut-03 && npx hyperframes snapshot tut-03 --at 1,4,8 -o out/tut03
npx hyperframes render tut-03 -o out/tut-03.mp4 -f 30 -q high
```
Revisar snapshots con Read: subtítulo legible y sin tapar lo que se toca, indicador de toque sobre el botón correcto, zoom centrado. Después: `video-assembly` (tutorial completo + cápsulas).

Para cambiar textos de las insignias, colores o rótulos: copiar `scene-template.html` a `<out>/tutorial/scene-template.html` (gen.mjs usa esa copia si existe).
