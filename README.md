# 💖 Quiéreme mientras se pueda · J & K

Carta interactiva en 3D para Kathy:
**inicio → salto al hiperespacio → galaxia de recuerdos → carta → ramo de flores.**

- Las **9 fotos** flotan en la galaxia. Al tocarlas se abre una tarjeta; con ‹ › o deslizando se pasa de una a otra.
- El **corazón gigante** (o el botón **Carta**, abajo a la izquierda) abre la carta completa, con capítulos, barra de progreso y el video de guitarra.
- Al final de la carta, **"Un último detalle"** muestra el ramo animado de lirios y tulipanes rodeados de estrellas.

## 📁 Estructura

```
├── index.html
├── css/style.css
├── js/
│   ├── config.js   ← textos de inicio, fotos, frases, canciones, video, flores
│   ├── carta.js    ← todo el texto de la carta (capítulos y párrafos)
│   ├── access.js   ← pantalla de acceso local
│   ├── player.js   ← reproductor de música
│   └── main.js     ← galaxia 3D (no hace falta tocarlo)
└── assets/
    ├── img/        ← las 9 fotos
    ├── video/      ← pon aquí guitarra.mp4
    └── audio/      ← las 7 canciones
```

## 🎵 Música
Hay 7 canciones en `assets/audio/` que suenan en orden, una tras otra (al terminar la última vuelve a la primera).
La primera es **Quiéreme Mientras Se Pueda**.

- Los navegadores (sobre todo en celular) **no dejan sonar música antes de que la persona toque la pantalla**.
  Por eso la música arranca al ingresar la clave correctamente o al tocar el botón de entrada si el navegador aún la bloquea.
- El reproductor (abajo) permite pausar, pasar de canción y, tocando el nombre, ver la lista completa.
- En el celular también se controla desde la pantalla de bloqueo.
- Cuando se reproduce el video de la carta, la música se pausa sola y vuelve al terminar.
- Para cambiar canciones u orden: edita la lista `canciones` en `js/config.js`.

## Carta y poema
La carta contiene la versión corregida completa de 3.975 palabras en español (incluidas las fechas y la firma). El poema «Poema a mi Kathy» aparece en francés al principio; el botón **Traducir** alterna al español sin interrumpir la música. Se conserva la adaptación literaria no explícita de la versión anterior. El contenido está en `js/carta.js`.

## 🎸 Video
Guarda el video como `assets/video/guitarra.mp4`. Mientras no exista se ve la portada con ▶.
Videos comprimidos (menos de ~25 MB) cargan mejor en el celular. GitHub no acepta archivos de más de 100 MB.

## 👀 Probarla en la computadora
Doble clic en `index.html` **no funciona** (el navegador bloquea los módulos JS en `file://`). Usa:
- VS Code → extensión *Live Server* → clic derecho en `index.html` → *Open with Live Server*, o
- `python -m http.server 8000` dentro de la carpeta y abre `http://localhost:8000`.

## 🚀 GitHub Pages
1. Crea un repositorio y sube **el contenido** de esta carpeta (que `index.html` quede en la raíz).
2. *Settings → Pages → Deploy from a branch →* rama `main`, carpeta `/ (root)` → **Save**.
3. Abre el link que GitHub genere (`https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`).

## Acceso y privacidad
La pantalla de acceso aparece al abrir o recargar la página. La clave no distingue mayúsculas de minúsculas. Escríbela sin espacios; se ignoran los espacios accidentales al principio y al final. La configuración se encuentra en `js/access.js`.

**Importante:** esta clave es una barrera visual ejecutada en el navegador, no autenticación real. GitHub Pages sirve archivos públicos: se puede acceder al código, carta, fotos, videos y audios sin pasar por esa pantalla. `noindex` no protege el contenido. Para privacidad real, utiliza un alojamiento con autenticación del lado del servidor y comparte los recuerdos personales únicamente con consentimiento.

## ⚙️ Si va lento
En `js/config.js` baja `particulasGalaxia` (ej. 15000) o pon `brillo: false`.
