# Canales (Fase 3) — solo estructura

La lógica vive en `../core/engine.js` (sin DOM, sin dependencias, CommonJS y navegador).
Todos los canales usan la misma función:

```js
const { createEngine } = require('../core/engine.js');
const engine = createEngine(require('../content/faq.json'), { whatsapp: process.env.FAQ_WHATSAPP });

const reply = engine.handle(entrada);
// reply = { text, buttons: [{ label, payload }], human?: { url, label } }
```

- `entrada` puede ser texto libre del usuario o el `payload` de un botón (`menu`, `human`, `cat:<id>`, `q:<id>`).
- `engine.text(texto)` fuerza búsqueda de texto libre (úsalo si el texto viene de un usuario).
- Las preguntas con `PENDIENTE` nunca se devuelven.

## Pendiente por canal (Fase 3)

| Canal | Qué falta | Notas |
|---|---|---|
| n8n | Nodo *Code* que ejecute `engine.handle()` | Copia `core/engine.js` y `content/faq.json` o publícalos como endpoint |
| WhatsApp Cloud API | Webhook → `engine.handle()` → mensaje `interactive` | Máx. 3 botones de respuesta o lista de hasta 10 filas; etiqueta de botón ≤ 20 caracteres (por eso el límite) |
| Messenger | Webhook → `engine.handle()` → `quick_replies` | Máx. 13 quick replies, título ≤ 20 caracteres |

Cada adaptador solo debe traducir `reply.buttons` al formato del canal y devolver el `payload` recibido a `engine.handle()`.
