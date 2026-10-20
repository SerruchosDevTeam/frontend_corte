import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { CHUNK_RECOVERY_SCRIPT } from './chunk-recovery';

function browser(storage = new Map<string, string>(), blockedStorage = false) {
  const listeners = new Map<string, (event: any) => void>();
  const panels: any[] = [];
  let reloads = 0;
  const context = {
    window: { addEventListener: (name: string, listener: (event: any) => void) => listeners.set(name, listener) },
    location: { pathname: '/dashboard', reload: () => { reloads++; } },
    sessionStorage: {
      getItem: (key: string) => { if (blockedStorage) throw new Error('Storage bloqueado'); return storage.get(key); },
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    document: {
      body: { appendChild: (panel: unknown) => panels.push(panel) },
      createElement: (tag: string) => ({ tag, style: {}, children: [] as any[], setAttribute() {}, addEventListener() {}, appendChild(child: unknown) { this.children.push(child); } }),
    },
  };
  runInNewContext(CHUNK_RECOVERY_SCRIPT, context);
  return { listeners, panels, context, reloads: () => reloads };
}

test('CP-AUTH-05: recupera un chunk fallido antes de montar la aplicación sin bucles de recarga', () => {
  const storage = new Map<string, string>();
  const first = browser(storage);
  const event = { target: { tagName: 'SCRIPT', src: 'https://corte.test/_next/static/chunks/app/layout-abc.js' } };
  first.listeners.get('error')!(event);
  first.listeners.get('error')!(event);
  assert.equal(first.reloads(), 1);
  const second = browser(storage);
  second.listeners.get('error')!(event);
  assert.equal(second.reloads(), 0);
  assert.equal(second.panels.length, 1);
  assert.match(second.panels[0].children[0].textContent, /No se pudo cargar/);
  assert.equal(second.panels[0].children[1].textContent, 'Recargar página');
});

test('CP-AUTH-05: captura rechazos asíncronos de chunks y conserva el token para validarlo al cargar', () => {
  const storage = new Map([['corte_token', 'token-de-prueba']]);
  const page = browser(storage);
  page.listeners.get('unhandledrejection')!({ reason: { name: 'ChunkLoadError', message: 'Loading chunk 91 failed.' } });
  assert.equal(page.reloads(), 1);
  assert.equal(storage.get('corte_token'), 'token-de-prueba');
});

test('CP-AUTH-05: no recarga por errores ajenos ni entra en bucle si el navegador bloquea storage', () => {
  const page = browser();
  page.listeners.get('error')!({ message: 'Error de validación' });
  page.listeners.get('error')!({ target: { tagName: 'SCRIPT', src: 'https://other.test/script.js' } });
  page.listeners.get('unhandledrejection')!({ reason: new Error('API error 401') });
  assert.equal(page.reloads(), 0);
  assert.equal(page.panels.length, 0);
  const blocked = browser(new Map(), true);
  blocked.listeners.get('error')!({ error: { name: 'ChunkLoadError', message: 'Loading chunk 5 failed.' } });
  assert.equal(blocked.reloads(), 0);
  assert.equal(blocked.panels.length, 1);
});
