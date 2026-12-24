/* ÉLITE DENTAL — interacciones (vanilla, sin dependencias). El scroll es el normal del navegador. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var safe = function (fn, name) { try { fn(); } catch (e) { if (window.console) console.warn('init ' + name, e); } };

  var phone = window.matchMedia('(max-width:600px)');

  /* Barra, botón de WhatsApp e imagen del proceso: solo observan el scroll, nunca lo detienen */
  function initScroll() {
    var nav = $('#nav'), wa = $('#waFloat'), stage = $('.proc__stage'), fig = $('.proc__fig'), form = $('#agendar'), steps = $$('#procList li');
    var cur = 0, ticking = false, last = window.pageYOffset;
    function update() {
      ticking = false;
      var y = window.pageYOffset, vh = window.innerHeight;
      nav.classList.toggle('is-solid', y > 40);
      /* Celular: la barra se esconde al bajar y vuelve al subir */
      if (Math.abs(y - last) > 6) { nav.classList.toggle('is-away', y > last && y > vh * 0.5); last = y; }
      wa.classList.toggle('show', y > vh * 0.7 && form.getBoundingClientRect().top > vh * 0.85);
      if (phone.matches) return;
      var r = fig.getBoundingClientRect(), p = (vh * 0.75 - r.top) / (vh * 0.6);
      if (r.bottom < 0 || r.top > vh) return;
      var i = Math.max(0, Math.min(4, Math.floor(p * 5)));
      step(i);
    }
    function step(i) {
      if (i === cur) return; cur = i;
      stage.setAttribute('data-step', i);
      steps.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
    }
    function on() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    swipe($('#procList'), step); swipe($('#tstQuotes')); swipe($('#facTrack'));
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    update();
  }

  /* Celular: tarjetas que se pasan con el dedo, con puntos que indican la posición */
  function swipe(track, onChange) {
    var n = track.children.length, dots = document.createElement('div'), cur = -1;
    dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) dots.appendChild(document.createElement('i'));
    track.parentNode.insertBefore(dots, track.nextSibling);
    function set() {
      if (!phone.matches) return;
      var max = track.scrollWidth - track.clientWidth, i = max > 0 ? Math.round(track.scrollLeft / max * (n - 1)) : 0;
      i = Math.max(0, Math.min(n - 1, i));
      if (i === cur) return; cur = i;
      for (var k = 0; k < n; k++) dots.children[k].classList.toggle('on', k === i);
      if (onChange) onChange(i);
    }
    track.addEventListener('scroll', set, { passive: true }); set();
    window.addEventListener('resize', function () { cur = -1; set(); });
  }

  function initTreatments() {
    var items = $$('#txList li'), figs = $$('.tm'), n = $('#txN');
    items.forEach(function (li, i) {
      $('button', li).addEventListener('click', function () {
        items.forEach(function (o, k) {
          o.classList.toggle('is-on', k === i);
          $('button', o).setAttribute('aria-expanded', k === i);
          figs[k].classList.toggle('is-on', k === i);
        });
        n.textContent = '0' + (i + 1);
      });
    });
  }

  function initResults() {
    var ba = $('#ba'), range = $('#baRange'), label = $('#resCase'), tabs = $$('#resDots button'), drag = false;
    var names = ['<b>Caso 01</b> · Luminosidad y color', '<b>Caso 02</b> · Armonización de sonrisa', '<b>Caso 03</b> · Alineación y simetría'];
    function set(v) { v = Math.max(0, Math.min(1, v)); ba.style.setProperty('--cut', v.toFixed(4)); range.value = Math.round(v * 100); }
    function at(e) { var r = ba.getBoundingClientRect(); set((e.clientX - r.left) / r.width); }
    ba.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = true; if (e.pointerType === 'mouse') { ba.setPointerCapture(e.pointerId); at(e); }
    });
    ba.addEventListener('pointermove', function (e) { if (drag) at(e); });
    ba.addEventListener('click', at);
    ['pointerup', 'pointercancel'].forEach(function (t) { ba.addEventListener(t, function () { drag = false; }); });
    range.addEventListener('input', function () { set(range.value / 100); });
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () {
        ba.setAttribute('data-case', i); label.innerHTML = names[i]; set(0.5);
        tabs.forEach(function (o, k) { o.setAttribute('aria-pressed', k === i); });
      });
    });
  }

  /* ---------- UI ---------- */
  function initMenu() {
    var b = $('#burger'), m = $('#menu');
    function set(open) {
      b.setAttribute('aria-expanded', open); m.classList.toggle('is-open', open);
      m.setAttribute('aria-hidden', !open); b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    }
    b.addEventListener('click', function () { set(b.getAttribute('aria-expanded') !== 'true'); });
    $$('a', m).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 820) set(false); });
  }

  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -5% 0px' });
    $$('.rv').forEach(function (e) { io.observe(e); });
  }

  function initTreatLinks() {
    var sel = $('#treatSel');
    $$('[data-treat]').forEach(function (a) {
      a.addEventListener('click', function () { if (sel) sel.value = a.dataset.treat; });
    });
  }

  function initForm() {
    var f = $('#form'), msg = $('#formMsg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = f.nombre, t = f.tel, ok = true;
      [n, t].forEach(function (i) { i.classList.remove('err'); });
      if (n.value.trim().length < 2) { n.classList.add('err'); ok = false; }
      if (t.value.replace(/\D/g, '').length < 8) { t.classList.add('err'); ok = false; }
      if (!ok) { msg.textContent = 'Revisa tu nombre y teléfono para continuar.'; return; }
      var text = 'Hola, soy ' + n.value.trim() + '. Quiero agendar una valoración en Élite Dental (' + f.tratamiento.value + '). Mi teléfono: ' + t.value.trim() + '.';
      msg.textContent = 'Abriendo WhatsApp para confirmar tu cita…';
      window.open('https://wa.me/524427112888?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  function init() {
    if ('IntersectionObserver' in window) document.documentElement.classList.add('anim');
    safe(initReveal, 'reveal'); safe(initScroll, 'scroll'); safe(initTreatments, 'treatments'); safe(initResults, 'results');
    safe(initMenu, 'menu'); safe(initTreatLinks, 'treat'); safe(initForm, 'form');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
