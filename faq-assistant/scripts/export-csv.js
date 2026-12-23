#!/usr/bin/env node
/* Exporta content/faq.json a dist/faq.csv (UTF-8 con BOM, abre bien en Excel). */
const fs = require('fs');
const path = require('path');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'faq.json'), 'utf8'));
const cell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
const head = ['id', 'categoria', 'boton', 'pregunta', 'variantes', 'respuesta', 'siguiente', 'estado'];
const rows = data.preguntas.map((e) => [
  e.id, e.categoria, e.boton, e.pregunta, (e.variantes || []).join(' | '), e.respuesta,
  (e.siguiente || []).join(' | '), /PENDIENTE/i.test(e.respuesta) ? 'PENDIENTE' : 'completa'
]);
const out = path.join(__dirname, '..', 'dist', 'faq.csv');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n');
console.log(`✔ ${rows.length} filas exportadas a ${path.relative(process.cwd(), out)}`);
