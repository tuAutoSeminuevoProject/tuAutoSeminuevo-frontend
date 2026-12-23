/**
 * Motor de respuestas del asistente. Sin DOM y sin dependencias:
 * lo usan el widget web y, más adelante, n8n, WhatsApp Cloud API y Messenger.
 *
 *   const engine = createEngine(faqJson, { whatsapp: '5215512345678' });
 *   engine.handle('menu');            // payloads de botones
 *   engine.handle('cat:comprar');
 *   engine.handle('q:precios');
 *   engine.handle('¿cuanto cuestan los carros?');   // texto libre
 *
 * Toda respuesta tiene la forma { text, buttons: [{ label, payload }], human? }
 * donde `payload` es lo que el canal debe devolver cuando se pulse el botón.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FaqEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PENDING = 'PENDIENTE';
  var STOPWORDS = new Set(('de del la las el los un una unos unas y o u e que en a al por para con sin me mi mis tu tus su sus ' +
    'se es son hay lo le les ya si como cual cuales quien quienes cuando ' +
    'quiero quisiera necesito saber gustaria favor hola buenas buenos dias tardes noches ' +
    'puedo pueden puede podria podrian hacen hace tienen tiene tengo ofrecen ' +
    'ser estar esta estan este esto eso muy mas menos tambien solo pues oye hasta pasa ustedes usted ustedes ud uds ahi aqui algun alguna tengan tener hagan haga').split(' '));

  /** Minúsculas, sin acentos ni signos. */
  function normalize(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9ñ\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Singular aproximado. */
  function stem(w) {
    if (w.length > 4 && w.slice(-2) === 'es') return w.slice(0, -2);
    if (w.length > 3 && w.slice(-1) === 's') return w.slice(0, -1);
    return w;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 3;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  /** Forma fonética aproximada del español (kiero = quiero, bender = vender). */
  function phon(w) {
    return w.replace(/qu/g, 'k').replace(/c([eiy])/g, 's$1').replace(/c/g, 'k').replace(/z/g, 's')
      .replace(/v/g, 'b').replace(/h/g, '').replace(/ll/g, 'y').replace(/w/g, 'u').replace(/(.)\1+/g, '$1');
  }

  /** Similitud entre dos palabras (0 a 1). */
  function wordSim(q, t) {
    if (q === t) return 1;
    if (Math.min(q.length, t.length) >= 4) {
      var pq = phon(q), pt = phon(t);
      if (pq === pt) return 0.9;
      if (Math.min(q.length, t.length) >= 5 && levenshtein(pq, pt) <= 1 && pq[0] === pt[0]) return Math.max(0.8, wordSimPlain(q, t));
    }
    return wordSimPlain(q, t);
  }

  function wordSimPlain(q, t) {
    if (q === t) return 1;
    var min = Math.min(q.length, t.length);
    if (min >= 4 && (q.indexOf(t) === 0 || t.indexOf(q) === 0)) return 0.85;
    var d = levenshtein(q, t);
    if (min >= 7 && d <= 2) return 0.75;
    if (min >= 5 && d <= 1) return 0.8;
    if (min >= 4 && d <= 1 && Math.max(q.length, t.length) <= 5) return 0.6;
    return 0;
  }

  function isPending(entry) {
    return String(entry.respuesta || '').toUpperCase().indexOf(PENDING) !== -1;
  }

  function createEngine(data, options) {
    options = options || {};
    var meta = data.meta || {};
    var human = meta.contacto_humano || {};
    var env = (typeof process !== 'undefined' && process.env) || {};
    var whatsapp = String(options.whatsapp || env.FAQ_WHATSAPP || '').replace(/\D/g, '');
    var email = options.email || env.FAQ_EMAIL || human.correo || '';

    // Solo se muestran respuestas completas (sin PENDIENTE)
    var entries = (data.preguntas || []).filter(function (e) { return !isPending(e); });
    var byId = {};
    entries.forEach(function (e) { byId[e.id] = e; });
    var categories = (meta.categorias || []).filter(function (c) {
      return entries.some(function (e) { return e.categoria === c.id; });
    });
    var catById = {};
    categories.forEach(function (c) { catById[c.id] = c; });

    // Sinónimos -> palabra canónica
    var canon = {};
    (meta.sinonimos || []).forEach(function (group) {
      var head = stem(normalize(group[0]));
      group.forEach(function (w) {
        var n = normalize(w);
        [n, n + 's', n + 'es', stem(n)].forEach(function (v) { canon[v] = head; });
      });
    });

    var stopList = Array.from(STOPWORDS).filter(function (w) { return w.length >= 5; });
    function nearStopword(w) {
      return w.length >= 5 && stopList.some(function (x) { return Math.abs(x.length - w.length) <= 1 && (levenshtein(w, x) <= 1 || phon(w) === phon(x)); });
    }

    function tokens(text) {
      var out = [];
      normalize(text).split(' ').forEach(function (w) {
        if (!w || STOPWORDS.has(w) || /^[0-9]+$/.test(w) || nearStopword(w)) return;
        var c = canon[w] || canon[stem(w)] || stem(w);
        if (out.indexOf(c) === -1) out.push(c);
      });
      return out;
    }

    // Índice de búsqueda + IDF
    var df = {};
    var index = entries.map(function (e) {
      var texts = [e.pregunta, e.boton].concat(e.variantes || []).map(tokens);
      var seen = {};
      texts.forEach(function (t) { t.forEach(function (w) { seen[w] = 1; }); });
      Object.keys(seen).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
      return { entry: e, texts: texts };
    });
    function idf(w) { return Math.log(1 + entries.length / (1 + (df[w] || 0))); }

    function scoreText(q, t) {
      if (!q.length || !t.length) return 0;
      var total = 0, got = 0, matched = 0;
      q.forEach(function (w) {
        var best = 0;
        t.forEach(function (x) { var s = wordSim(w, x); if (s > best) best = s; });
        var weight = idf(w);
        total += weight;
        got += weight * best;
        if (best > 0) matched++;
      });
      var coverage = got / total;
      var precision = matched / Math.max(t.length, 1);
      return coverage * (0.85 + 0.15 * Math.min(1, precision));
    }

    function rank(query) {
      var q = tokens(query);
      return index.map(function (it) {
        var best = 0;
        it.texts.forEach(function (t) { var s = scoreText(q, t); if (s > best) best = s; });
        return { entry: it.entry, score: best };
      }).filter(function (r) { return r.score > 0; })
        .sort(function (a, b) { return b.score - a.score; });
    }

    // ---- Construcción de respuestas ----
    function humanLink() {
      if (whatsapp) {
        return 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(human.mensaje_whatsapp || '');
      }
      if (email) return 'mailto:' + email;
      return '';
    }
    function humanButton() {
      return { label: human.boton || 'Hablar con una persona', payload: 'human' };
    }
    function menuButtons() {
      return categories.map(function (c) { return { label: c.boton, payload: 'cat:' + c.id }; });
    }
    function questionButtons(ids) {
      return ids.filter(function (id) { return byId[id]; })
        .map(function (id) { return { label: byId[id].boton, payload: 'q:' + id }; });
    }

    function menu(greeting) {
      return { text: greeting ? meta.saludo : 'Elige un tema:', buttons: menuButtons() };
    }
    function category(id) {
      if (!catById[id]) return menu();
      var ids = entries.filter(function (e) { return e.categoria === id; }).map(function (e) { return e.id; });
      return { text: catById[id].boton + ': ¿qué te gustaría saber?', buttons: questionButtons(ids) };
    }
    function answer(id) {
      var e = byId[id];
      if (!e) return menu();
      return { text: e.respuesta, buttons: questionButtons(e.siguiente || []), id: e.id, category: e.categoria };
    }
    function humanReply() {
      var link = humanLink();
      var text = link
        ? 'Con gusto te atiende una persona. Abre el chat para escribirnos.'
        : 'Por el momento no tengo un canal de atención disponible. Visita https://tuautoseminuevo.com/contacto.';
      if (link && human.horario && human.horario.toUpperCase().indexOf(PENDING) === -1) {
        text += '\nHorario: ' + human.horario;
      }
      return { text: text, buttons: [], human: link ? { url: link, label: human.boton || 'Hablar con una persona' } : null };
    }

    function search(text) {
      var results = rank(text);
      var top = results[0];
      var second = results[1];
      if (top && top.score >= 0.65 && (!second || top.score - second.score >= 0.05 || top.score >= 0.9)) {
        var r = answer(top.entry.id);
        r.status = 'match';
        r.score = top.score;
        return r;
      }
      if (top && top.score >= 0.4) {
        return {
          status: 'suggest',
          score: top.score,
          text: meta.sugerencias,
          buttons: results.slice(0, 3).filter(function (x) { return x.score >= 0.4; })
            .map(function (x) { return { label: x.entry.boton, payload: 'q:' + x.entry.id }; })
        };
      }
      return { status: 'none', score: top ? top.score : 0, text: meta.sin_coincidencia, buttons: menuButtons() };
    }

    var GREETING = /^(hola|buenas|buenos dias|buen dia|buenas tardes|buenas noches|hey|que tal|menu|inicio)$/;
    var THANKS = /^(gracias|muchas gracias|ok gracias|listo gracias|adios|hasta luego|bye|perfecto gracias)$/;

    /** Punto de entrada único para cualquier canal. */
    function handle(input) {
      var s = String(input == null ? '' : input).trim();
      if (!s) return menu(true);
      if (s === 'menu') return menu();
      if (s === 'human') return humanReply();
      if (s.indexOf('cat:') === 0) return category(s.slice(4));
      if (s.indexOf('q:') === 0) return answer(s.slice(2));
      return text(s);
    }

    /** Texto libre del usuario: nunca se interpreta como payload interno. */
    function text(s) {
      s = String(s == null ? '' : s).trim();
      if (!s) return menu(true);
      var n = normalize(s);
      if (GREETING.test(n)) return menu(true);
      if (THANKS.test(n)) return { text: meta.despedida, buttons: menuButtons(), status: 'thanks' };
      return search(s);
    }

    return {
      handle: handle,
      text: text,
      search: search,
      menu: menu,
      category: category,
      answer: answer,
      human: humanReply,
      humanButton: humanButton,
      humanAvailable: function () { return !!humanLink(); },
      greeting: function () { return menu(true); },
      meta: meta,
      visibleCount: entries.length
    };
  }

  return { createEngine: createEngine, normalize: normalize, isPending: isPending, levenshtein: levenshtein };
});
