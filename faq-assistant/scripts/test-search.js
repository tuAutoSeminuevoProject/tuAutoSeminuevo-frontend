#!/usr/bin/env node
/* Prueba la búsqueda con errores de escritura y preguntas fuera de tema. Uso: node scripts/test-search.js */
const fs = require('fs');
const path = require('path');
const { createEngine } = require('../core/engine.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'faq.json'), 'utf8'));
const engine = createEngine(data, { whatsapp: '5215500000000' });

// [consulta, id esperado | 'none' | 'suggest' | 'any-match']
const cases = [
  ['cuanto cuestan los carros', 'precios'],
  ['cuánto cuestan los coches?', 'precios'],
  ['presios de los autos', 'precios'],
  ['de cuanto es el enganche', 'enganche'],
  ['enganxe minimo', 'enganche'],
  ['a cuantos meses puedo pagar', 'plazos'],
  ['mensualidades hasta 48', 'plazos'],
  ['venden a credito', 'financiamiento'],
  ['puedo llevar a mi mecanico', 'mecanico'],
  ['mecanco', 'mecanico'],
  ['quiero probar un carro antes', 'prueba-manejo'],
  ['prueva de manejo', 'prueba-manejo'],
  ['ustedes compran autos', 'vender-mi-auto'],
  ['kiero bender mi coche', 'vender-mi-auto'],
  ['tienen garantia', 'garantia'],
  ['garantia', 'garantia'],
  ['es una estafa?', 'confiable'],
  ['quiero hablar con un asesor', 'hablar-persona'],
  ['necesito un humano', 'hablar-persona'],
  ['como compro un carro con ustedes', 'contrato'],
  ['que revisan a los autos', 'que-revisan'],
  ['kilometraje promedio', 'kilometraje'],
  // respuestas PENDIENTE: nunca deben mostrarse
  ['cual es su horario', 'none-or-suggest'],
  ['donde estan ubicados', 'none-or-suggest'],
  ['emiten factura', 'none-or-suggest'],
  // fuera de tema
  ['quiero una pizza de peperoni', 'none'],
  ['cual es la capital de francia', 'none'],
  ['asdfghjk', 'none'],
  ['venden motocicletas', 'none-or-suggest'],
  ['que hora es en tokio', 'none'],
  ['pizza', 'none'],
  ['que pasa', 'none'],
  ['hola', 'menu-ok']
];
let fail = 0;
for (const [q, exp] of cases) {
  const r = engine.handle(q);
  const got = r.status === 'match' ? r.id : r.status || 'menu-ok';
  const shown = r.status === 'match' ? r.id : `${r.status}${r.buttons.length && r.status === 'suggest' ? ' → ' + r.buttons.map((b) => b.payload.slice(2)).join(', ') : ''}`;
  let ok = exp === 'none-or-suggest' ? (r.status === 'none' || r.status === 'suggest') : exp === 'none' ? r.status === 'none' : exp === 'menu-ok' ? /Soy el asistente/.test(r.text) : got === exp;
  if (r.status === 'match' && /PENDIENTE/i.test(r.text)) ok = false;
  if (!ok) fail++;
  console.log(`${ok ? '✔' : '✖'} "${q}" → ${shown} (${(r.score || 0).toFixed(2)})${ok ? '' : '   esperado: ' + exp}`);
}
// Nada con PENDIENTE debe ser alcanzable
const leaked = data.preguntas.filter((e) => /PENDIENTE/i.test(e.respuesta)).filter((e) => engine.handle('q:' + e.id).id === e.id);
if (leaked.length) { fail++; console.log('✖ Respuestas PENDIENTE alcanzables: ' + leaked.map((e) => e.id)); }
console.log(`\n${cases.length - fail}/${cases.length} correctas`);
process.exit(fail ? 1 : 0);
