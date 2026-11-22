---
name: video-director
description: Punto de entrada para producir un video de una app web/móvil (reel promocional 15/30 s con iPhone o MacBook 3D en Blender, tutorial narrado con subtítulos, o ambos). Pregunta si va en celular, computador o los dos. Úsala cuando pidan "un video de la app", "reel de la app", "video del funcionamiento", "tutorial de la app", "video 3D de la app" o "como el de Feria Effix". Arma el guion con tiempos musicales, el video.config.json y el orden de trabajo, y reparte a las otras skills del plugin.
---

# Director del video de la app

Pipeline probado en el reel y el tutorial de la app Feria Effix 2026 (octubre 2026):

```
app corriendo ─▶ app-screenshots ─▶ blender-phone-3d (acto 1: iPhone 3D) ─┐
                                  └▶ blender-macbook-3d (apps web/escritorio) ┤
               └▶ app-flow-recorder ─▶ tutorial-voice-captions ─────────────┤
blender-effibot-3d (mascota con alfa, se monta encima) ───────────────────────┤
kinetic-type (acto 2: tipografía + acto 3: logo/cierre) ────────────────────┤
                                                       video-assembly ◀─────┘ ─▶ MP4 final
```

Ejemplos reales del guion: [guion-reel.example.md](references/guion-reel.example.md) y [guion-tutorial.example.md](references/guion-tutorial.example.md).

## 1. Antes de nada: preguntar lo que falte (una sola tanda)

- **Qué app** y dónde corre (repo + `npm run dev`, o URL de staging). Cuenta de demostración: email en el config, contraseña en `.env.local` (`DEV_PASSWORD`), **nunca en el chat ni en el config**.
- **Tipo**: reel (15 s, 30 s o ambos), tutorial (~2 min + cápsulas por módulo), o los dos.
- **Dispositivo**: celular (iPhone 3D, apps móviles o PWA), computador (MacBook 3D, ERP/SaaS/dashboards de escritorio) o los dos (ver «Celular, computador o ambos»). Si la app es de escritorio, no forzarla en el celular.
- **Pantallas protagonistas** (máx. 5 para el reel) y **qué NO mostrar** (funciones apagadas, datos reales de personas).
- **Marca**: color principal y claro, logo (PNG con alpha), ícono de la app (512 px), fuente (Montserrat por defecto).
- **Textos del cierre** (fecha, lugar, oferta, CTA) y si está en App Store / Google Play (solo poner insignias si es verdad).
- **Música**: la del usuario o generarla (ElevenLabs `audio_music_generate`, Magnific). Anotar BPM.

## 2. Crear la carpeta de trabajo

En la raíz del repo de la app:

1. Copiar [video.config.example.json](assets/video.config.example.json) a `video.config.json` y llenarlo (rutas relativas a la raíz).
2. Carpeta de trabajo = `out` del config (por defecto `tools/video/`). Agregar a `.gitignore`: `tools/video/{screens,rec,blender/out*,blender/tex,hf/node_modules,hf/out,final}/`.
3. Escribir `tools/video/GUION.md` con las tablas de abajo.

## 3. Guion del reel (estructura que funcionó)

Formato 1080×1920, 30 fps. Referencia de estilo: iPhone 3D → vuelo por la UI → ícono con holograma → tipografía cinética → logo final.

| Acto | 15 s | 30 s | Qué pasa | Skill |
|---|---|---|---|---|
| 1 | 0–6 s | 0–13 s | iPhone de espaldas gira en el vacío negro con luz de borde de marca, muestra la pantalla 1, la cámara se zambulle y vuela por las pantallas 2–5, sale el ícono sobre un anillo holográfico | blender-phone-3d |
| 2 | 6–12 s | 13–27 s | Tipografía cinética 3D al golpe de la música: beneficio + lista de funciones + frase de cierre | kinetic-type |
| 3 | 12–15 s | 27–30 s | Logo con brillo, datos clave, CTA, insignias de tiendas | kinetic-type (outro) |

**Ritmo**: a 120 BPM el golpe cae cada 0,5 s → `frame = 1 + 30·t`. Silencios antes de cada drop (5 s, 12 s, 21 s) y drops en 6 s, 13 s, 22 s. Todo corte, entrada de texto y efecto de sonido cae en un golpe. Si la música tiene otro BPM, mover los tiempos de los tres actos con el mismo pulso.

### Celular, computador o ambos

| Dispositivo | Capturas | Acto 1 | Formato natural |
|---|---|---|---|
| Celular | `app-screenshots --device phone` | `blender-phone-3d` (6 s / 13 s, termina en holograma con el ícono) | 9:16 |
| Computador | `app-screenshots --device laptop` | `blender-macbook-3d` (8 s: llega cerrada, abre, vuelo por la UI) | 16:9 (también `--aspect 9x16`) |
| Ambos | las dos | MacBook primero (el producto completo) y corte en un golpe al iPhone («y en tu celular») | el del canal |

`device` en el config fija el valor por defecto; cada script acepta `--device` para cambiarlo en el momento. Con «ambos», las dos capturas deben mostrar la misma función para que el corte se entienda.

## 4. Guion del tutorial

Tabla `# | Sección | Narración | En pantalla`: sección 0 = gancho (≤ 8 s), una por función, la última = cierre con logo. Narración en segunda persona, frases cortas, sin tecnicismos. Cada sección autocontenida (rótulo "PASO N" + cierre) para cortarla como cápsula de 20–30 s.

## 5. Reglas de veracidad (no negociables)

- Solo se muestra lo que un usuario tiene **activo hoy en producción**. Funciones con flag apagado, en construcción o de admin: fuera del guion y de las capturas.
- Nada de cifras, testimonios, "gratis", "sin cuenta" o insignias de tiendas sin confirmación del dueño (anotar en el guion quién lo confirmó y cuándo).
- Datos de personas reales: reemplazados por ejemplo (`replaceText` del config: "Laura Gómez", `laura@correo.com`). Tarjetas sin foto o sin datos: ocultas (`hideEmptyCards`).
- Formularios (registro, pagos, mensajes) se **llenan pero nunca se envían** durante la grabación.

## 6. Orden de trabajo

1. `app-screenshots --device phone|laptop` → `screens/*.png` y/o `screens/laptop/*.png` (revisar cada captura a ojo antes de seguir).
2. Reel: `blender-phone-3d` y/o `blender-macbook-3d` (pruebas de fotogramas sueltos → render completo) en paralelo con `kinetic-type`.
3. Tutorial: `app-flow-recorder` → `tutorial-voice-captions` (voz, subtítulos, escenas).
4. `video-assembly` → `tools/video/final/`.
5. Revisión final: hoja de contactos + verlo completo con audio. Mostrarle al usuario el MP4 (SendUserFile) y decir qué no se verificó (p. ej. "no lo vi en un celular").

Herramientas: Node 20+, `@playwright/test` + Chrome, Python 3 + Pillow, Blender 5.x (`C:/Program Files/Blender Foundation/Blender 5.2/blender.exe`), ffmpeg/ffprobe, `hyperframes` (npm). Comprobar con `blender --version`, `ffmpeg -version`, `npx hyperframes --version` antes de prometer tiempos.

Tiempos medidos en el reel original (este PC, EEVEE 64 muestras, 1080×1920): 4,9 s por fotograma → versión 15 s (180 f) ≈ 15 min, versión 30 s (390 f) ≈ 32 min. Correr renders largos en segundo plano.
