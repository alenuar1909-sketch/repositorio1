/* ===== UI: utilidades de pantalla, navegación, avisos ===== */
(function () {
  const U = MG.ui, h = MG.h;
  U.root = null; U.cur = null; U.cleanup = null;
  U.reduced = () => !MG.store.d.profile.motion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  U.go = function (name, arg) {
    if (U.cleanup) { try { U.cleanup(); } catch (e) { } U.cleanup = null; }
    const scr = U.root.querySelector('#screen'), el = U.screens[name](arg);
    el.classList.add('scr', 'scr-' + name);
    scr.innerHTML = ''; scr.appendChild(el); scr.scrollTop = 0; window.scrollTo(0, 0);
    U.cur = name; document.body.dataset.screen = name;
    if (!U.reduced()) { el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
  };
  U.toast = function (msg, kind, ms) {
    const t = h('div', { class: 'toast ' + (kind || '') }, msg); U.root.querySelector('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms || 3200);
  };
  U.modal = function (content, opts) {
    const m = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'mbox' + (opts && opts.wide ? ' wide' : '') }, content));
    const close = () => { m.classList.add('out'); setTimeout(() => m.remove(), 220); };
    m.addEventListener('click', e => { if (e.target === m) close(); });
    U.root.querySelector('#modals').appendChild(m); m.close = close; return m;
  };
  U.confirm = function (title, text, okLabel, onOk, danger) {
    const m = U.modal(h('div', { class: 'cfm' }, h('h3', null, title), h('p', null, text),
      h('div', { class: 'row end' }, h('button', { class: 'btn ghost', onclick: () => m.close() }, 'Cancelar'),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => { m.close(); onOk(); } }, okLabel))));
  };
  U.type = function (el, text, done) {
    if (U.reduced() || text.length < 3) { el.textContent = text; done && done(); return { skip() { } }; }
    let i = 0, stop = false; el.textContent = '';
    const step = () => { if (stop) return; i = Math.min(text.length, i + 2); el.textContent = text.slice(0, i); if (i < text.length) t = setTimeout(step, 16); else done && done(); };
    let t = setTimeout(step, 20);
    return { skip() { stop = true; clearTimeout(t); el.textContent = text; done && done(); } };
  };
  U.floatXP = function (host, txt, cls) {
    const f = h('div', { class: 'floatxp ' + (cls || '') }, txt); host.appendChild(f); setTimeout(() => f.remove(), 1700);
  };
  U.bar = (pct, cls) => `<div class="pbar ${cls || ''}"><i style="width:${MG.clamp(pct, 0, 100)}%"></i></div>`;
  U.col = p => p >= 75 ? 'g' : p >= 50 ? 'y' : 'r';
  U.stars = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  U.screens = {};

  U.init = function () {
    U.root = document.getElementById('app');
    U.root.innerHTML = '<div id="screen"></div><div id="modals"></div><div id="toasts" aria-live="polite"></div>';
    document.body.classList.toggle('nomotion', !MG.store.d.profile.motion);
    document.addEventListener('pointerdown', () => { /* desbloquea audio en iOS */ }, { once: true });
    U.go('splash');
  };
})();
