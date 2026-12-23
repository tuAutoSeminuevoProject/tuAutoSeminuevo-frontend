/* Widget de preguntas frecuentes. JS puro, estilos aislados con Shadow DOM.
 * Espera las variables que inyecta scripts/build.js: FaqEngine, __FAQ_DATA__, __FAQ_CONFIG__. */
(function () {
  'use strict';
  if (window.__tasFaqLoaded) return;
  window.__tasFaqLoaded = true;

  var script = document.currentScript;
  var position = (script && script.getAttribute('data-position')) === 'left' ? 'left' : 'right';
  var engine = FaqEngine.createEngine(__FAQ_DATA__, __FAQ_CONFIG__);
  var meta = __FAQ_DATA__.meta;
  var COLOR = '#007892', COLOR_DARK = '#261F6C';

  var CSS = [
    ':host{all:initial}',
    '*,*::before,*::after{box-sizing:border-box}',
    '.root{position:fixed;bottom:92px;' + position + ':11px;z-index:2147483000;font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1e293b}',
    'button{font:inherit;cursor:pointer;margin:0}',
    '.fab{width:58px;height:58px;border-radius:50%;border:0;background:' + COLOR + ';color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;transition:transform .15s}',
    '.fab:hover{transform:scale(1.06)}',
    '.fab svg{width:28px;height:28px;fill:currentColor}',
    ':focus-visible{outline:3px solid #f59e0b;outline-offset:2px}',
    '.panel{position:absolute;bottom:72px;' + position + ':0;width:360px;max-width:calc(100vw - 32px);height:520px;max-height:calc(100vh - 110px);background:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.28);display:flex;flex-direction:column;overflow:hidden}',
    '.panel[hidden]{display:none}',
    '.head{background:#261f6c;color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}',
    '.head h2{all:unset;flex:1;font-weight:600;font-size:15px}',
    '.head small{display:block;font-weight:400;opacity:.85;font-size:12px}',
    '.close{background:transparent;border:0;color:#fff;font-size:24px;line-height:1;width:36px;height:36px;border-radius:8px}',
    '.close:hover{background:rgba(255,255,255,.18)}',
    '.log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px;background:#f8fafc;display:flex;flex-direction:column;gap:10px}',
    '.msg{max-width:88%;padding:9px 12px;border-radius:14px;white-space:pre-line;overflow-wrap:anywhere}',
    '.bot{background:#fff;border:1px solid #e2e8f0;align-self:flex-start;border-bottom-left-radius:4px}',
    '.me{background:' + COLOR + ';color:#fff;align-self:flex-end;border-bottom-right-radius:4px}',
    '.msg a{color:' + COLOR + ';font-weight:600}',
    '.me a{color:#fff}',
    '.opts{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}',
    '.opt{background:#fff;border:1.5px solid ' + COLOR + ';color:' + COLOR + ';border-radius:999px;padding:7px 12px;font-weight:500}',
    '.opt:hover{background:' + COLOR + ';color:#fff}',
    '.opt.human{background:' + COLOR_DARK + ';border-color:' + COLOR_DARK + ';color:#fff}',
    '.opt.human:hover{opacity:.9}',
    '.tools{display:flex;gap:8px;padding:8px 12px 0;background:#fff;border-top:1px solid #e2e8f0;flex-wrap:wrap}',
    '.tool{background:transparent;border:0;color:#475569;text-decoration:underline;padding:4px 2px;font-size:13px}',
    '.tool:hover{color:' + COLOR + '}',
    'form{display:flex;gap:8px;padding:8px 12px 12px;background:#fff}',
    'input{flex:1;min-width:0;border:1.5px solid #cbd5e1;border-radius:10px;padding:10px 12px;font:inherit;color:#1e293b;background:#fff}',
    'input:focus{border-color:' + COLOR + ';outline:none;box-shadow:0 0 0 3px rgba(0,120,146,.25)}',
    '.send{background:' + COLOR + ';color:#fff;border:0;border-radius:10px;padding:0 14px;font-weight:600}',
    '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '@media (max-width:480px){.panel{position:fixed;inset:0;width:auto;max-width:none;height:auto;max-height:none;border-radius:0}input{font-size:16px}}',
    '@media (prefers-reduced-motion:reduce){*{transition:none!important}}'
  ].join('\n');

  var host = document.createElement('div');
  host.setAttribute('data-tas-faq', '');
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML =
    '<style>' + CSS + '</style>' +
    '<div class="root">' +
      '<div class="panel" id="panel" role="dialog" aria-labelledby="title" hidden>' +
        '<div class="head"><h2 id="title">' + esc(meta.marca) + '<small>Asistente virtual</small></h2>' +
        '<button class="close" type="button" aria-label="Cerrar chat">&times;</button></div>' +
        '<div class="log" role="log" aria-live="polite" aria-label="Conversación" tabindex="0"></div>' +
        '<div class="tools"><button class="tool" type="button" data-p="menu">Volver al menú</button>' +
        '<button class="tool" type="button" data-p="human">Hablar con una persona</button></div>' +
        '<form autocomplete="off"><label class="sr" for="q">Escribe tu pregunta</label>' +
        '<input id="q" type="text" maxlength="200" placeholder="Escribe tu pregunta…" enterkeyhint="send">' +
        '<button class="send" type="submit">Enviar</button></form>' +
      '</div>' +
      '<button class="fab" type="button" aria-label="Abrir chat de preguntas frecuentes" aria-expanded="false" aria-controls="panel">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM7 9h10v2H7V9zm6 5H7v-2h6v2zm4-6H7V6h10v2z"/></svg>' +
      '</button>' +
    '</div>';

  var $ = function (s) { return root.querySelector(s); };
  var panel = $('.panel'), fab = $('.fab'), log = $('.log'), input = $('#q'), form = $('form');
  var started = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /** Texto seguro: usa nodos de texto y convierte solo URLs https en enlaces. */
  function fill(el, text) {
    String(text).split(/(https?:\/\/[^\s]+)/g).forEach(function (part) {
      if (/^https?:\/\//.test(part)) {
        var trail = (part.match(/[.,;:)]+$/) || [''])[0];
        var url = part.slice(0, part.length - trail.length);
        var a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = url.replace(/^https?:\/\/(www\.)?/, '');
        el.appendChild(a);
        if (trail) el.appendChild(document.createTextNode(trail));
      } else if (part) el.appendChild(document.createTextNode(part));
    });
  }

  function addMsg(text, who) {
    var d = document.createElement('div');
    d.className = 'msg ' + who;
    fill(d, text);
    log.appendChild(d);
    return d;
  }

  function addOptions(buttons, human) {
    var wrap = document.createElement('div');
    wrap.className = 'opts';
    (buttons || []).forEach(function (b) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'opt'; el.textContent = b.label; el.setAttribute('data-p', b.payload);
      wrap.appendChild(el);
    });
    if (human) {
      var h = document.createElement('a');
      h.className = 'opt human'; h.href = human.url; h.target = '_blank'; h.rel = 'noopener noreferrer';
      h.textContent = human.label; h.style.textDecoration = 'none';
      wrap.appendChild(h);
    }
    if (wrap.children.length) log.appendChild(wrap);
  }

  function render(r, offerHuman) {
    addMsg(r.text, 'bot');
    var human = r.human || (offerHuman && engine.humanAvailable() ? humanLink() : null);
    addOptions(r.buttons, human);
    log.scrollTop = log.scrollHeight;
  }

  function humanLink() {
    var h = engine.human();
    return h.human;
  }

  function send(payload, label) {
    if (label) addMsg(label, 'me');
    var r = engine.handle(payload);
    render(r, r.status === 'none' || r.status === 'suggest');
  }

  // En celular el chat ocupa toda la pantalla: se bloquea el scroll de la página de fondo
  var mobileMq = window.matchMedia('(max-width:480px)');
  var locked = null;
  function lockPage(on) {
    var de = document.documentElement, b = document.body;
    if (on && !locked && mobileMq.matches) {
      locked = { de: de.style.overflow, b: b.style.overflow };
      de.style.overflow = 'hidden'; b.style.overflow = 'hidden';
    } else if (!on && locked) {
      de.style.overflow = locked.de; b.style.overflow = locked.b; locked = null;
    }
  }

  function open() {
    lockPage(true);
    panel.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    fab.setAttribute('aria-label', 'Cerrar chat de preguntas frecuentes');
    if (!started) { started = true; render(engine.greeting()); }
    setTimeout(function () { input.focus(); }, 0);
  }
  function close() {
    lockPage(false);
    panel.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-label', 'Abrir chat de preguntas frecuentes');
    fab.focus();
  }

  fab.addEventListener('click', function () { panel.hidden ? open() : close(); });
  $('.close').addEventListener('click', close);
  window.addEventListener('resize', function () { if (!panel.hidden) { lockPage(false); lockPage(true); } });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); close(); return; }
    // Mantiene el foco dentro del diálogo en pantalla completa (móvil)
    if (e.key === 'Tab' && !panel.hidden && window.matchMedia('(max-width:480px)').matches) {
      var f = Array.prototype.slice.call(panel.querySelectorAll('button:not([hidden]),a[href],input')).concat([fab]);
      var first = f[0], last = f[f.length - 1], cur = root.activeElement;
      if (e.shiftKey && cur === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
    }
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-p]');
    if (!b) return;
    var p = b.getAttribute('data-p');
    if (p === 'menu') send(p, 'Volver al menú');
    else if (p === 'human') {
      var h = engine.human();
      addMsg('Hablar con una persona', 'me');
      render(h);
    } else send(p, b.textContent);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) return;
    input.value = '';
    addMsg(v, 'me');
    var r = engine.text(v);
    render(r, r.status === 'none' || r.status === 'suggest');
  });

  function mount() { document.body.appendChild(host); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
