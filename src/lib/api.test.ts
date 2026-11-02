import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, request, requestData } from './api';

test('cliente HTTP: conserva autorización y cabeceras y extrae los datos del servidor', async (t) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'token-prueba' } });
  t.mock.method(globalThis, 'fetch', async (_url: unknown, init: RequestInit) => {
    const headers = new Headers(init.headers);
    assert.equal(headers.get('Authorization'), 'Bearer token-prueba');
    assert.equal(headers.get('Content-Type'), 'application/json');
    assert.equal(headers.get('X-Prueba'), 'conservada');
    return Response.json({ success: true, data: ['Nota guardada'] });
  });
  assert.deepEqual(await requestData('/prueba', { method: 'POST', body: '{}', headers: { 'X-Prueba': 'conservada' } }), ['Nota guardada']);
});

test('cliente HTTP: conserva el estado de autenticación aunque la respuesta no sea JSON', async (t) => {
  for (const status of [401, 403]) {
    t.mock.method(globalThis, 'fetch', async () => new Response('Acceso denegado', { status }));
    await assert.rejects(request('/auth/me'), (error: unknown) => error instanceof ApiError && error.status === status);
  }
});

test('cliente HTTP: informa errores del servidor y rechaza respuestas exitosas sin JSON válido', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ success: false, error: 'Conflicto de posición' }, { status: 409 }));
  await assert.rejects(request('/prueba'), (error: unknown) => error instanceof ApiError && error.status === 409 && error.message === 'Conflicto de posición');
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>Error del intermediario</html>'));
  await assert.rejects(request('/prueba'), /respuesta inválida/);
});
