(function () {
  'use strict';
  // pages contain only some sections: a missing element gets a detached stub
  var $ = function (s) { return document.querySelector(s) || document.createElement('div'); };
  (function nav() {
    var page = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.menu a').forEach(function (a) {
      if (a.getAttribute('href') === page) a.classList.add('on');
    });
    var b = document.querySelector('.burger'), m = document.getElementById('menu');
    if (b) b.addEventListener('click', function () {
      var o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o);
    });
  })();
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var yandex = function (a) { return 'https://yandex.ru/maps/?text=' + encodeURIComponent(a); };
  var gis = function (a) { return 'https://2gis.ru/tyumen/search/' + encodeURIComponent(a); };
  var load = function (n) { return fetch('data/' + n + '.json').then(function (r) { return r.json(); }); };
  var D = {};

  function srcLine(x) {
    var s = '';
    if (x.checked_on) s += '<span class="meta">Проверено ' + esc(x.checked_on) + '</span>';
    if (x.source_url) s += ' <a href="' + esc(x.source_url) + '" target="_blank" rel="noopener">Источник</a>';
    return s ? '<div class="links">' + s + '</div>' : '';
  }
  function contactCard(c, tag) {
    var h = '<div class="item">' + (tag ? '<div class="tag">' + esc(tag) + '</div>' : '') + '<h3>' + esc(c.name) + '</h3>';
    if (c.description) h += '<p>' + esc(c.description) + '</p>';
    var l = [];
    if (c.phone) l.push('<a href="tel:' + esc(c.phone.replace(/[^\d+]/g, '')) + '">' + esc(c.phone) + '</a>');
    if (c.email) l.push('<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>');
    if (c.address) l.push('<a href="' + yandex(c.address) + '" target="_blank" rel="noopener">' + esc(c.address) + '</a>');
    if (l.length) h += '<div class="links">' + l.join('') + '</div>';
    return h + srcLine(c) + '</div>';
  }
  function placeCard(p) {
    return '<div class="item"><h3>' + esc(p.name) + '</h3><p>' + esc(p.description) + '</p><p class="meta">' + esc(p.address) + '</p>' +
      '<div class="links"><a href="' + yandex(p.address) + '" target="_blank" rel="noopener">Яндекс Карты</a>' +
      '<a href="' + gis(p.address) + '" target="_blank" rel="noopener">2ГИС</a></div>' + srcLine(p) + '</div>';
  }
  function instBlock(i) {
    var h = '<div class="item"><h3>' + esc(i.name) + '</h3><p>' + esc(i.description) + '</p>';
    (i.units || []).forEach(function (u) {
      h += '<div class="unit"><b>' + esc(u.name) + '</b>';
      if (u.note) h += '<div class="meta">' + esc(u.note) + '</div>';
      var l = [];
      if (u.phone) l.push('<a href="tel:' + esc(u.phone.replace(/[^\d+]/g, '')) + '">' + esc(u.phone) + '</a>');
      if (u.email) l.push('<a href="mailto:' + esc(u.email) + '">' + esc(u.email) + '</a>');
      if (u.address) l.push('<a href="' + yandex(u.address) + '" target="_blank" rel="noopener">' + esc(u.address) + '</a>');
      if (l.length) h += '<div class="links">' + l.join('') + '</div>';
      h += '</div>';
    });
    return h + srcLine(i) + '</div>';
  }
  function acc(list, qk, ak) {
    return list.map(function (x) {
      return '<details><summary>' + esc(x[qk]) + '</summary><div class="body">' + esc(x[ak]) + srcLine(x) + '</div></details>';
    }).join('');
  }

  /* search */
  function norm(s) { return String(s).toLowerCase().replace(/ё/g, 'е'); }
  function stem(w) { return w.length > 5 ? w.slice(0, w.length - 2) : w.length > 3 ? w.slice(0, w.length - 1) : w; }
  function search(q) {
    var words = norm(q).split(/[^\p{L}\d]+/u).filter(function (w) { return w.length > 1; }).map(stem);
    if (!words.length) return [];
    var pool = [];
    D.faq.forEach(function (x) { pool.push({ t: 'Вопрос', x: x, name: x.q, body: x.a }); });
    D.guides.forEach(function (x) { pool.push({ t: 'Памятка', x: x, name: x.title, body: x.text }); });
    D.contacts.forEach(function (x) { pool.push({ t: 'Контакт', x: x, name: x.name, body: x.description }); });
    D.buildings.forEach(function (x) { pool.push({ t: 'Корпус', x: x, name: x.name, body: x.description + ' ' + x.address }); });
    D.dorms.forEach(function (x) { pool.push({ t: 'Общежитие', x: x, name: x.name, body: x.description + ' ' + x.address }); });
    D.institutes.forEach(function (x) { pool.push({ t: 'Институт', x: x, name: x.name, body: x.description }); });
    var out = [];
    pool.forEach(function (p) {
      var name = norm(p.name), kw = norm((p.x.keywords || []).join(' ')), body = norm(p.body || ''), sc = 0;
      words.forEach(function (w) {
        if (name.indexOf(w) > -1) sc += 4;
        if (kw.indexOf(w) > -1) sc += 3;
        if (body.indexOf(w) > -1) sc += 1;
      });
      if (sc) out.push({ p: p, sc: sc });
    });
    out.sort(function (a, b) { return b.sc - a.sc; });
    return out.slice(0, 6).map(function (o) { return o.p; });
  }
  function renderResult(p) {
    var x = p.x;
    if (p.t === 'Вопрос') return '<div class="item"><div class="tag">Вопрос</div><h3>' + esc(x.q) + '</h3><p>' + esc(x.a) + '</p>' + srcLine(x) + '</div>';
    if (p.t === 'Памятка') return '<div class="item"><div class="tag">Памятка</div><h3>' + esc(x.title) + '</h3><p>' + esc(x.text) + '</p>' + srcLine(x) + '</div>';
    if (p.t === 'Контакт') return contactCard(x, 'Контакт');
    if (p.t === 'Институт') return '<div class="tag">Институт</div>' + instBlock(x);
    return '<div class="tag">' + p.t + '</div>' + placeCard(x);
  }
  $('#q').addEventListener('input', function (e) {
    var q = e.target.value.trim(), box = $('#results');
    if (q.length < 2) { box.innerHTML = ''; return; }
    var r = search(q);
    box.innerHTML = r.length ? r.map(renderResult).join('') :
      '<div class="item">Ничего не нашлось. Попробуй другие слова или спроси <a href="https://t.me/nav_firstgrade_tiu_bot" target="_blank" rel="noopener">бота</a>.</div>';
  });

  /* institute */
  function initInstitute() {
    var sel = $('#inst');
    sel.innerHTML = '<option value="">Выбери институт</option>' + D.institutes.map(function (i) {
      return '<option value="' + esc(i.id) + '">' + esc(i.name) + '</option>';
    }).join('');
    function show() {
      var i = D.institutes.filter(function (x) { return x.id === sel.value; })[0];
      $('#inst-out').innerHTML = i ? instBlock(i) : '';
      try { localStorage.setItem('inst', sel.value); } catch (e) {}
    }
    try { sel.value = localStorage.getItem('inst') || ''; } catch (e) {}
    sel.addEventListener('change', show);
    show();
  }

  /* places */
  function initPlaces() {
    var list = $('#place-list'), t = 'b';
    function draw() { list.innerHTML = (t === 'b' ? D.buildings : D.dorms).map(placeCard).join(''); }
    document.querySelectorAll('.seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('.seg button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); t = b.dataset.t; draw();
      });
    });
    draw();
  }

  /* deadlines */
  var DL_KEY = 'deadlines';
  function dlGet() { try { return JSON.parse(localStorage.getItem(DL_KEY)) || []; } catch (e) { return []; } }
  function dlSet(a) { try { localStorage.setItem(DL_KEY, JSON.stringify(a)); } catch (e) {} }
  function dlDraw() {
    var a = dlGet().sort(function (x, y) { return x.d < y.d ? -1 : 1; }), ul = $('#dl-list');
    var today = new Date(); today.setHours(0, 0, 0, 0);
    ul.innerHTML = a.length ? a.map(function (x, i) {
      var d = new Date(x.d + 'T00:00:00'), n = Math.round((d - today) / 864e5);
      var left = n < 0 ? 'просрочено' : n === 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + n + ' дн.';
      return '<li><span class="when">' + d.toLocaleDateString('ru-RU') + '</span><span>' + esc(x.t) + '</span><span class="left' + (n <= 3 ? ' soon' : '') + '">' + left + '</span><button data-i="' + x.id + '" aria-label="Удалить">×</button></li>';
    }).join('') : '<li><span class="meta">Пока пусто.</span></li>';
  }
  $('#dl-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = dlGet();
    a.push({ id: Date.now(), d: $('#dl-date').value, t: $('#dl-text').value.trim() });
    dlSet(a); e.target.reset(); dlDraw();
  });
  $('#dl-list').addEventListener('click', function (e) {
    var id = e.target.dataset && e.target.dataset.i;
    if (!id) return;
    dlSet(dlGet().filter(function (x) { return String(x.id) !== id; })); dlDraw();
  });
  dlDraw();

  /* tools */
  $('#gpa-in').addEventListener('input', function (e) {
    var g = (e.target.value.match(/[2-5](?:[.,]\d+)?/g) || []).map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(function (x) { return x >= 2 && x <= 5; });
    var out = $('#gpa-out');
    if (!g.length) { out.textContent = ''; return; }
    var s = g.reduce(function (a, b) { return a + b; }, 0), avg = s / g.length;
    var k = Math.max(0, Math.ceil(9 * g.length - 2 * s - 1e-9));
    out.textContent = 'Средний балл: ' + avg.toFixed(2).replace('.', ',') + (avg >= 4.5 ? '. Уже выше 4,5.' : '. До 4,5 нужно пятёрок: ' + k + '.');
  });
  function pick() {
    var v = $('#pick-in').value.split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    $('#pick-out').textContent = v.length ? 'Выбор: ' + v[Math.floor(Math.random() * v.length)] : 'Впиши хотя бы два варианта.';
  }
  $('#pick-go').addEventListener('click', pick);
  $('#coin').addEventListener('click', function () { $('#toss-out').textContent = Math.random() < .5 ? 'Орёл' : 'Решка'; });
  $('#dice').addEventListener('click', function () { $('#toss-out').textContent = 'Выпало: ' + (1 + Math.floor(Math.random() * 6)); });

  /* load */
  Promise.all(['faq', 'guides', 'contacts', 'buildings', 'dorms', 'institutes'].map(function (n) {
    return load(n).then(function (d) { D[n] = d; });
  })).then(function () {
    $('#faq-list').innerHTML = acc(D.faq, 'q', 'a');
    $('#guides').innerHTML = acc(D.guides, 'title', 'text');
    $('#contact-list').innerHTML = D.contacts.map(function (c) { return contactCard(c); }).join('');
    initInstitute(); initPlaces();
  }).catch(function () {
    $('#faq-list').innerHTML = '<p>Не удалось загрузить справочник. Обнови страницу.</p>';
  });
})();
