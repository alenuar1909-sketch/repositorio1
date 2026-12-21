/* ===== Arranque ===== */
window.addEventListener('DOMContentLoaded', function () {
  MG.ui.init();
  // botón de expediente en móviles
  document.addEventListener('click', function (e) { const b = e.target.closest && e.target.closest('.expbtn'); if (b) { const c = document.querySelector('.case'); if (c) c.classList.toggle('showexp'); } });
  window.addEventListener('pagehide', () => MG.store.save());
  document.addEventListener('visibilitychange', () => { if (document.hidden) MG.store.save(); });
});
