---
name: kinetic-type
description: Tipografía cinética 3D al ritmo de la música y cierre con logo cromado, hechos en HTML+GSAP y renderizados a MP4 con HyperFrames (1080×1920, 30 fps). Úsala para el acto 2 (frases y lista de funciones que golpean con el beat) y el acto 3 (logo, datos, CTA, insignias de tiendas) de un reel de app, o para cualquier video corto de textos animados con marca.
---

# Tipografía cinética y cierre (HyperFrames)

Motor: [kinetic.js](assets/kinetic.js). Plantillas: [kinetic-15.html](assets/kinetic-15.html) (6 s), [kinetic-30.html](assets/kinetic-30.html) (14 s), [outro.html](assets/outro.html) (3 s). Armado: [build.mjs](scripts/build.mjs). Fuente: Montserrat variable local (OFL).

## Preparar (una vez por repo)

```bash
mkdir -p tools/video/hf tools/video/kinetic && cd tools/video/hf && npm init -y && npm i -D hyperframes gsap && cd -
cp <ruta-skill>/assets/kinetic-15.html <ruta-skill>/assets/kinetic-30.html <ruta-skill>/assets/outro.html tools/video/kinetic/
```

Editar las copias en `tools/video/kinetic/` (nunca las de la skill):
- `:root` → colores de marca (`--lav` principal, `--lav-soft`, `--lav-hot` el brillo) y `const LAV` del script.
- `window.REEL.cards` → los textos del guion (ver abajo).
- `outro.html` → los tres `.info` (dato 1, dato 2, CTA) y las insignias (borrarlas si la app no está en tiendas).

## Armar, revisar y renderizar

```bash
SK=<ruta-skill>/scripts
node $SK/build.mjs tools/video/hf tools/video/kinetic/kinetic-15.html:reel-k15 tools/video/kinetic/kinetic-30.html:reel-k30 tools/video/kinetic/outro.html:reel-outro
cp public/brand/logo.png tools/video/hf/reel-outro/assets/logo.png   # brand.logo del config
cd tools/video/hf
npx hyperframes lint reel-k15
npx hyperframes check reel-k15                                   # runtime + layout + contraste
npx hyperframes snapshot reel-k15 --at 0.3,1.3,2.6,4.4,5.6 -o out/k15snap
npx hyperframes render reel-k15 -o out/reel-k15.mp4 -f 30 -q high --crf 10
```

Repetir para `reel-k30` y `reel-outro`. Ver los snapshots con Read antes de renderizar. `npx hyperframes preview <id>` abre el Studio para ajustar a mano.

## Cómo se escribe una tarjeta (`window.REEL.cards`)

Tiempo local 0 = el drop de la música en el reel (segundo 6 en la de 15 s, 13 en la de 30 s). Pulso de 0,5 s.

```js
{ t: 2, d: 2, bg: "dark", flash: true, replace: true,          // plano de 2 s, fondo negro, flash al entrar
  cam: { from: { rotationZ: -4, scale: 1 }, to: { rotationZ: 3, scale: 1.12 } },  // deriva de cámara
  lines: [
    { text: "Programación", size: 104, enter: "zoom", glow: true, at: 0 },
    { text: "Mapa 3D", size: 168, enter: "slam", glow: true, color: LAV, at: 0.5 },
  ] }
```

- `bg`: `light` (gris claro radial, texto negro con extrusión) o `dark` (negro con halo de marca, texto con luz propia).
- `enter`: `swingR`, `swingL`, `slam` (golpe + sacudida de cámara), `flip`, `rise`, `drop`, `zoom`.
- Por línea: `box` (bloque sólido), `glow`, `split` (letra por letra), `chroma` (separación RGB que se cierra), `color`, `size`, `at` (segundos dentro del plano).
- `replace: true` = cada línea nueva apaga la anterior (lista de funciones a un golpe cada una).

## Reglas de estilo que funcionaron

- Mayúsculas, peso 900, interletrado −0,035 em, máx. 2 líneas por plano y ≤ 3 palabras por línea.
- Alternar claro/oscuro solo en los drops; el resto del acto en oscuro.
- Una entrada por golpe; nunca dos líneas en el mismo golpe.
- Palabras clave de la app en el color de marca; el resto en blanco o negro.

## Gotchas

- En Git Bash pasar a `build.mjs` rutas `C:/...` o relativas, no `/c/...`: el par `ruta:id` lleva dos puntos y MSYS no lo convierte.
- El lint de HyperFrames exige que `window.__timelines[id]` se registre **dentro** del `index.html`: por eso `build.mjs` incrusta `kinetic.js` en vez de enlazarlo.
- `data-composition-id`, `data-duration` y el `id` del timeline deben coincidir (las plantillas usan `__ID__` y `build.mjs` lo reemplaza).
- GSAP y fuentes van locales (`vendor/`, `fonts/`): el render no tiene red.
- Para `textShadow` animado, mismo número de sombras en el inicio y el final o GSAP no interpola.
