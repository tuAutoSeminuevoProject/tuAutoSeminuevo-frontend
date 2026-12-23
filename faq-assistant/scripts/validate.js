#!/usr/bin/env node
/* Valida content/faq.json. Uso: node scripts/validate.js [--strict]  (strict: PENDIENTE cuenta como error) */
const fs = require('fs');
const path = require('path');
const LIMITS = { boton: 20, pregunta: 120, respuesta: 450, lineasMin: 2, lineasMax: 4, variantesMin: 3, variantesMax: 5 };
const file = path.join(__dirname, '..', 'content', 'faq.json');
const strict = process.argv.includes('--strict');
const errors = [], pending = [], warnings = [];

let data;
try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
catch (e) { console.error('✖ faq.json no es JSON válido: ' + e.message); process.exit(1); }

const meta = data.meta || {};
const cats = meta.categorias || [];
const catIds = new Set();
cats.forEach((c) => {
  if (!c.id || !c.boton) errors.push('Categoría sin id o boton: ' + JSON.stringify(c));
  if (catIds.has(c.id)) errors.push('Categoría duplicada: ' + c.id);
  catIds.add(c.id);
  if ((c.boton || '').length > LIMITS.boton) errors.push(`Categoría "${c.id}": boton de ${c.boton.length} caracteres (máx. ${LIMITS.boton})`);
});
['saludo', 'sin_coincidencia', 'sugerencias'].forEach((k) => { if (!meta[k]) errors.push('meta.' + k + ' es obligatorio'); });

const list = data.preguntas || [];
const ids = new Set();
const isPending = (e) => /PENDIENTE/i.test(e.respuesta || '');
list.forEach((e) => {
  const w = (m) => errors.push(`[${e.id || '?'}] ${m}`);
  ['id', 'categoria', 'boton', 'pregunta', 'respuesta'].forEach((k) => { if (typeof e[k] !== 'string' || !e[k].trim()) w(`falta "${k}"`); });
  if (!Array.isArray(e.variantes)) w('"variantes" debe ser una lista');
  if (!Array.isArray(e.siguiente)) w('"siguiente" debe ser una lista');
  if (!e.id) return;
  if (ids.has(e.id)) w('id duplicado');
  ids.add(e.id);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)) w('id debe ser kebab-case en minúsculas');
  if (e.categoria && !catIds.has(e.categoria)) w(`categoría inexistente "${e.categoria}"`);
  if ((e.boton || '').length > LIMITS.boton) w(`boton de ${e.boton.length} caracteres (máx. ${LIMITS.boton})`);
  if ((e.pregunta || '').length > LIMITS.pregunta) w(`pregunta de más de ${LIMITS.pregunta} caracteres`);
  if (Array.isArray(e.variantes) && (e.variantes.length < LIMITS.variantesMin || e.variantes.length > LIMITS.variantesMax))
    w(`debe tener ${LIMITS.variantesMin}-${LIMITS.variantesMax} variantes (tiene ${e.variantes.length})`);
  const r = e.respuesta || '';
  if (/<[a-z/][^>]*>/i.test(r)) w('la respuesta no debe contener HTML');
  if (isPending(e)) {
    pending.push(e);
  } else {
    if (r.length > LIMITS.respuesta) w(`respuesta de ${r.length} caracteres (máx. ${LIMITS.respuesta})`);
    const lines = r.split('\n').filter((l) => l.trim()).length;
    if (lines < LIMITS.lineasMin || lines > LIMITS.lineasMax) w(`respuesta de ${lines} líneas (debe tener ${LIMITS.lineasMin}-${LIMITS.lineasMax})`);
  }
});
const byId = Object.fromEntries(list.map((e) => [e.id, e]));
list.forEach((e) => (e.siguiente || []).forEach((n) => {
  if (!byId[n]) errors.push(`[${e.id}] "siguiente" apunta a un id inexistente: ${n}`);
  else if (n === e.id) errors.push(`[${e.id}] "siguiente" se apunta a sí mismo`);
  else if (isPending(byId[n]) && !isPending(e)) warnings.push(`[${e.id}] sugiere "${n}", que está PENDIENTE (no se mostrará)`);
}));
cats.forEach((c) => { if (!list.some((e) => e.categoria === c.id && !isPending(e))) warnings.push(`Categoría "${c.id}" sin respuestas completas: no aparecerá en el menú`); });
if (/PENDIENTE/i.test(meta.contacto_humano && meta.contacto_humano.horario)) pending.push({ id: 'meta.contacto_humano.horario', respuesta: 'horario de atención' });
const hasWa = process.env.FAQ_WHATSAPP || ['.env.local', '.env'].some((f) => { try { return /^\s*FAQ_WHATSAPP\s*=\s*\S+/m.test(fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8')); } catch (e) { return false; } });
if (!hasWa) warnings.push('FAQ_WHATSAPP no definida (.env.local o variables de Netlify): "Hablar con una persona" usará solo el correo');

const visible = list.length - list.filter(isPending).length;
console.log(`Preguntas: ${list.length} · visibles: ${visible} · PENDIENTE: ${list.filter(isPending).length}`);
if (pending.length) { console.log('\n⚠ PENDIENTE (no se muestran en el widget):'); pending.forEach((e) => console.log(`  - ${e.id}: ${e.respuesta.replace(/^PENDIENTE:?\s*/i, '')}`)); }
if (warnings.length) { console.log('\n⚠ Avisos:'); warnings.forEach((w) => console.log('  - ' + w)); }
if (errors.length) { console.log('\n✖ Errores:'); errors.forEach((e) => console.log('  - ' + e)); }
else console.log('\n✔ Estructura válida.');
process.exit(errors.length || (strict && pending.length) ? 1 : 0);
