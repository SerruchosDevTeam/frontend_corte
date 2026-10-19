// Se instala antes de cargar Next: también cubre fallos previos al montaje de React.
export const CHUNK_RECOVERY_SCRIPT = `
(function () {
  var handled = false;
  function isChunkError(error) {
    var message = typeof error === 'string' ? error : error && (error.name + ' ' + error.message);
    return /ChunkLoadError|Loading (?:CSS )?chunk .+ failed|Failed to fetch dynamically imported module/i.test(message || '');
  }
  function recover() {
    if (handled) return;
    handled = true;
    var key = 'corte_chunk_reload';
    try {
      var previous = JSON.parse(sessionStorage.getItem(key) || 'null');
      var now = Date.now();
      if (!previous || previous.path !== location.pathname || now - previous.time > 60000) {
        sessionStorage.setItem(key, JSON.stringify({ path: location.pathname, time: now }));
        location.reload();
        return;
      }
    } catch (_) {}
    function showError() {
      var panel = document.createElement('div');
      panel.setAttribute('role', 'alert');
      panel.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0f0f0f;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font-family:Arial,sans-serif';
      var message = document.createElement('p');
      message.textContent = 'No se pudo cargar la aplicación. Recarga la página para volver a intentarlo.';
      var button = document.createElement('button');
      button.textContent = 'Recargar página';
      button.style.cssText = 'padding:12px 24px;background:#b7791f;color:white;border:0;border-radius:8px;cursor:pointer';
      button.addEventListener('click', function () { location.reload(); });
      panel.appendChild(message);
      panel.appendChild(button);
      document.body.appendChild(panel);
    }
    if (document.body) showError();
    else document.addEventListener('DOMContentLoaded', showError, { once: true });
  }
  window.addEventListener('error', function (event) {
    var target = event.target;
    if ((target && target.tagName === 'SCRIPT' && /\\/_next\\/static\\/.*\\.js(?:\\?|$)/.test(target.src || '')) || isChunkError(event.error || event.message)) recover();
  }, true);
  window.addEventListener('unhandledrejection', function (event) {
    if (isChunkError(event.reason)) recover();
  });
})();
`;
