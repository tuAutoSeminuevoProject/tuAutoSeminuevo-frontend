# Asistente de preguntas frecuentes · tuAutoSeminuevo.com

Widget de chat en JavaScript puro, sin dependencias ni IA. Responde con preguntas predefinidas y busca en el texto que escribe la persona (tolera acentos y errores de escritura). El contenido está separado del canal para reutilizarlo después en WhatsApp, Messenger y n8n.

## Estructura

```
content/faq.json          ← ÚNICA fuente de contenido (aquí editas todo)
core/engine.js            ← lógica de respuestas y búsqueda (sin DOM, reutilizable por otros canales)
widget/faq-widget.js      ← interfaz del chat (Shadow DOM: estilos aislados del sitio)
scripts/build.js          ← junta todo en dist/tuautoseminuevo-faq.js
scripts/validate.js       ← valida faq.json
scripts/export-csv.js     ← exporta faq.json a dist/faq.csv
scripts/test-search.js    ← pruebas de búsqueda
channels/README.md        ← cómo conectar n8n, WhatsApp y Messenger (Fase 3)
demo.html                 ← prueba local
```

Solo necesitas Node.js 16 o superior. No hay `npm install`.

## 1. Probarlo localmente

```bash
cd faq-assistant
node scripts/validate.js    # revisa el contenido
node scripts/build.js       # genera dist/tuautoseminuevo-faq.js
open demo.html              # abre la demo (doble clic también sirve)
```

También: `node scripts/test-search.js` (pruebas de búsqueda) y `node scripts/export-csv.js` (CSV para Excel o Google Sheets).

## 2. WhatsApp del asesor (variable de entorno del proyecto)

Usa el mismo `.env.local` del proyecto (en local) o las variables de entorno de Netlify (en producción):

```
FAQ_WHATSAPP=5215512345678   # código de país, sin + ni espacios
FAQ_EMAIL=                   # opcional; por defecto usa el de faq.json
```

El valor se inserta al generar el archivo, y eso ocurre solo en cada `npm run build` y `npm run dev` del proyecto. En Netlify: *Site configuration → Environment variables → Add* `FAQ_WHATSAPP`, y vuelve a desplegar.
Sin WhatsApp, "Hablar con una persona" usa el correo.

## 3. Editar las preguntas

Todo está en `content/faq.json`. Cada pregunta tiene:

| Campo | Regla |
|---|---|
| `id` | único, en minúsculas con guiones |
| `categoria` | id de una categoría en `meta.categorias` |
| `boton` | texto del botón, **máx. 20 caracteres** |
| `pregunta` | pregunta principal |
| `variantes` | de 3 a 5 formas distintas de preguntar lo mismo (mejoran la búsqueda) |
| `respuesta` | texto simple, **2 a 4 líneas** (separadas con `\n`), sin HTML, máx. 450 caracteres. Las URLs `https://…` se vuelven enlaces |
| `siguiente` | ids de preguntas sugeridas después de responder |

**Completar un dato pendiente:** reemplaza la respuesta `"PENDIENTE: …"` por el texto real, ejecuta `node scripts/validate.js` y luego `node scripts/build.js`. Las respuestas que contienen `PENDIENTE` **no se muestran** ni se incluyen en el archivo publicado.

`meta.sinonimos` agrupa palabras equivalentes (carro, coche, auto…) para que la búsqueda las entienda. Agrega grupos si notas que falla alguna palabra.
El horario general se completa en `meta.contacto_humano.horario`.

## 4. Instalarlo en tu sitio (Next.js)

**Ya está instalado en este proyecto.** `npm run build` y `npm run dev` generan `public/tuautoseminuevo-faq.js` automáticamente (está en `.gitignore`, no se sube a git) y la etiqueta está en `src/app/layout.tsx` y `src/pages/_document.tsx` (el sitio usa ambos routers). Para instalarlo en otro sitio:

1. Ejecuta `node scripts/build.js`.
2. Copia `dist/tuautoseminuevo-faq.js` a la carpeta pública del sitio.
3. Agrega una sola etiqueta antes de `</body>`:

```html
<script src="/tuautoseminuevo-faq.js" defer></script>
```

Por defecto el botón aparece **abajo a la derecha, justo arriba del botón de WhatsApp** del sitio (que mide 60 px y está a 20 px del borde inferior). Si cambias ese botón, ajusta `bottom:92px` en `widget/faq-widget.js`. Para moverlo a la izquierda: `data-position="left"` en la etiqueta `<script>`.
En celular el chat ocupa toda la pantalla y bloquea el scroll de la página mientras está abierto.

Cada vez que cambies `faq.json` o `.env`, basta con `npm run dev` o `npm run build`; no hay que copiar nada.

## Accesibilidad y diseño

Navegable con teclado (Tab, Enter, **Esc** para cerrar), foco visible, lector de pantalla (`role="dialog"`, región `aria-live`), pantalla completa en celular, respeta "reducir movimiento". Colores de la marca: `#007892` y `#261F6C`.
