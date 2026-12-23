#!/usr/bin/env node
/* Genera dist/tuautoseminuevo-faq.js (un solo archivo: motor + contenido + widget).
 * El WhatsApp se toma de FAQ_WHATSAPP (variable de entorno, .env.local o .env del proyecto). Uso: node scripts/build.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

function loadEnv() {
  // Las variables ya definidas (p. ej. en Netlify) tienen prioridad; después .env.local y .env del proyecto
  [path.join(root, '..', '.env.local'), path.join(root, '..', '.env'), path.join(root, '.env')].forEach((f) => {
    if (!fs.existsSync(f)) return;
    fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((l) => {
      const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    });
  });
}
loadEnv();

const data = JSON.parse(fs.readFileSync(path.join(root, 'content', 'faq.json'), 'utf8'));
// Las respuestas PENDIENTE no se incluyen en el bundle público
data.preguntas = data.preguntas.filter((e) => !/PENDIENTE/i.test(e.respuesta));
const config = { whatsapp: (process.env.FAQ_WHATSAPP || '').replace(/\D/g, ''), email: process.env.FAQ_EMAIL || '' };

const engine = fs.readFileSync(path.join(root, 'core', 'engine.js'), 'utf8');
const widget = fs.readFileSync(path.join(root, 'widget', 'faq-widget.js'), 'utf8');
const bundle = `/* tuAutoSeminuevo.com · asistente de preguntas frecuentes */
(function(){
var __FAQ_DATA__=${JSON.stringify(data)};
var __FAQ_CONFIG__=${JSON.stringify(config)};
var FaqEngine=(function(){var module={exports:{}};
${engine}
return module.exports;})();
${widget}
})();
`;
const out = path.join(root, 'dist', 'tuautoseminuevo-faq.js');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, bundle);
// Copia al sitio (public/) para que Next.js lo sirva en /tuautoseminuevo-faq.js
const pub = path.join(root, '..', 'public');
if (fs.existsSync(pub)) fs.copyFileSync(out, path.join(pub, 'tuautoseminuevo-faq.js'));
console.log(`✔ ${path.relative(process.cwd(), out)} (${(bundle.length / 1024).toFixed(1)} KB) · WhatsApp: ${config.whatsapp ? 'configurado' : 'NO configurado (solo correo)'}`);
