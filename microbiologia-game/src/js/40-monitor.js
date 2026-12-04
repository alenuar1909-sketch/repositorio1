/* ===== Monitor de signos vitales + audio ===== */
MG.audio = (function () {
  let ctx = null;
  function c() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = false; } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; }
  function tone(f, d, type, vol, when) {
    if (!MG.store.d.profile.sound) return; const a = c(); if (!a) return;
    const t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .06, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .02);
  }
  return {
    tap() { tone(520, .06, 'sine', .04); }, ok() { tone(660, .12, 'triangle', .07); tone(880, .18, 'triangle', .07, .1); },
    bad() { tone(220, .22, 'sawtooth', .05); tone(165, .3, 'sawtooth', .05, .15); }, beep() { tone(980, .09, 'square', .025); },
    alarm() { for (let i = 0; i < 3; i++) { tone(880, .12, 'square', .045, i * .22); tone(660, .12, 'square', .045, i * .22 + .11); } },
    flat() { tone(700, 1.3, 'sine', .04); }, level() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .22, 'triangle', .07, i * .12)); }
  };
})();

MG.monitor = function (host) {
  const H = MG.h;
  host.innerHTML = `<div class="mon"><div class="mon-head"><span class="dot"></span><b>MONITOR</b><span class="mon-alarm" hidden></span></div>
  <canvas class="ecg" width="420" height="92"></canvas>
  <div class="mon-grid">
    <div class="mt hr"><label>FC</label><b data-k="hr">--</b><small>lpm</small></div>
    <div class="mt bp"><label>PA</label><b data-k="bp">--/--</b><small>mmHg</small></div>
    <div class="mt rr"><label>FR</label><b data-k="rr">--</b><small>rpm</small></div>
    <div class="mt sp"><label>SpO₂</label><b data-k="spo2">--</b><small>%</small></div>
    <div class="mt tp"><label>Temp</label><b data-k="temp">--</b><small>°C</small></div>
    <div class="mt xx" hidden><label data-k="xl"></label><b data-k="x">--</b><small></small></div>
  </div></div>`;
  const cv = host.querySelector('canvas'), cx = cv.getContext('2d'), q = k => host.querySelector(`[data-k="${k}"]`);
  const cur = { hr: 80, sbp: 120, dbp: 80, rr: 16, spo2: 98, temp: 36.8, x: null }, tgt = Object.assign({}, cur);
  let raf = 0, run = true, px = 0, last = performance.now(), phase = 0, lastAlarmKey = '', beatT = 0, flat = false;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = 420 * dpr; cv.height = 92 * dpr; cx.scale(dpr, dpr);
  const wave = p => { // p 0..1 dentro del latido
    if (p < .10) return Math.sin(p / .10 * Math.PI) * .12;           // P
    if (p < .16) return 0; if (p < .18) return -.12; if (p < .22) return 1; if (p < .25) return -.28; // QRS
    if (p < .30) return 0; if (p < .46) return Math.sin((p - .30) / .16 * Math.PI) * .22; return 0;      // T
  };
  const alarms = () => {
    const a = [];
    if (cur.spo2 < 92) a.push('SpO₂ ' + Math.round(cur.spo2) + ' %'); if (cur.hr > 130 || cur.hr < 50) a.push('FC ' + Math.round(cur.hr));
    if (cur.sbp < 90) a.push('PAS ' + Math.round(cur.sbp)); if (cur.rr > 28) a.push('FR ' + Math.round(cur.rr)); if (cur.temp >= 39.5) a.push('T ' + cur.temp.toFixed(1));
    if (cur.x && cur.x.low != null && cur.x.v < cur.x.low) a.push(cur.x.l + ' ' + Math.round(cur.x.v));
    return a;
  };
  const flagTile = (k, bad, warn) => { const t = q(k).parentElement; t.classList.toggle('bad', !!bad); t.classList.toggle('warn', !bad && !!warn); };
  function paint() {
    q('hr').textContent = Math.round(cur.hr); q('bp').textContent = Math.round(cur.sbp) + '/' + Math.round(cur.dbp); q('rr').textContent = Math.round(cur.rr);
    q('spo2').textContent = Math.round(cur.spo2); q('temp').textContent = cur.temp.toFixed(1);
    flagTile('hr', cur.hr > 130 || cur.hr < 50, cur.hr > 100 || cur.hr < 60); flagTile('bp', cur.sbp < 90, cur.sbp < 100 || cur.sbp > 160);
    flagTile('rr', cur.rr > 28, cur.rr > 20); flagTile('spo2', cur.spo2 < 90, cur.spo2 < 94); flagTile('temp', cur.temp >= 39.5, cur.temp >= 38);
    const xt = host.querySelector('.xx'); if (cur.x) { xt.hidden = false; q('xl').textContent = cur.x.l; q('x').textContent = Math.round(cur.x.v); xt.classList.toggle('bad', cur.x.low != null && cur.x.v < cur.x.low); } else xt.hidden = true;
    const al = alarms(), el = host.querySelector('.mon-alarm'), key = al.join('|');
    el.hidden = !al.length; el.textContent = al.length ? '⚠ ' + al.join(' · ') : ''; host.firstChild.classList.toggle('alarming', !!al.length);
    if (key && key !== lastAlarmKey) MG.audio.alarm(); lastAlarmKey = key;
  }
  function frame(now) {
    if (!run) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let ch = false; for (const k of ['hr', 'sbp', 'dbp', 'rr', 'spo2', 'temp']) { const d = tgt[k] - cur[k]; if (Math.abs(d) > 0.02) { cur[k] += d * Math.min(1, dt * 1.6); ch = true; } }
    if (tgt.x && cur.x) { const d = tgt.x.v - cur.x.v; if (Math.abs(d) > .02) { cur.x.v += d * Math.min(1, dt * 1.6); ch = true; } }
    if (ch) paint();
    const W = 420, Hh = 92, speed = 92; px += dt * speed; if (px > W) px = 0;
    const bpm = Math.max(20, cur.hr), per = 60 / bpm; phase += dt / per; if (phase >= 1) { phase -= 1; MG.audio.beep && (host.dataset.beep === '1') && MG.audio.beep(); }
    const x0 = px, y = flat ? Hh / 2 : Hh / 2 + 6 - wave(phase) * 36 + (Math.random() - .5) * (cur.spo2 < 90 ? 2.2 : .4);
    cx.fillStyle = '#04100c'; cx.fillRect(x0 + 1, 0, 26, Hh);
    if (!frame.lx || x0 < frame.lx) frame.ly = y; cx.strokeStyle = '#3df59a'; cx.lineWidth = 2; cx.lineJoin = 'round'; cx.beginPath(); cx.moveTo(frame.lx && x0 > frame.lx ? frame.lx : x0, frame.ly); cx.lineTo(x0, y); cx.stroke(); frame.lx = x0; frame.ly = y;
    raf = requestAnimationFrame(frame);
  }
  cx.fillStyle = '#04100c'; cx.fillRect(0, 0, 420, 92);
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', function vis() { if (!host.isConnected) { document.removeEventListener('visibilitychange', vis); return; } if (document.hidden) { run = false; cancelAnimationFrame(raf); } else if (!run) { run = true; last = performance.now(); raf = requestAnimationFrame(frame); } });
  paint();
  return {
    set(v, instant) {
      ['hr', 'sbp', 'dbp', 'rr', 'spo2', 'temp'].forEach(k => { if (v[k] != null) tgt[k] = v[k]; });
      if (v.x) { tgt.x = Object.assign({}, v.x); if (!cur.x || instant) cur.x = Object.assign({}, v.x); else { cur.x.l = v.x.l; cur.x.low = v.x.low; } } else { tgt.x = cur.x = null; }
      if (instant) { ['hr', 'sbp', 'dbp', 'rr', 'spo2', 'temp'].forEach(k => cur[k] = tgt[k]); paint(); }
    },
    flat(on) { flat = on; if (on) { tgt.hr = cur.hr = 0; paint(); MG.audio.flat(); } }, beep(on) { host.dataset.beep = on ? '1' : '0'; },
    stop() { run = false; cancelAnimationFrame(raf); }
  };
};
