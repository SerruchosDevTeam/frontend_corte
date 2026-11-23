import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, conectar, request } from './api';

const originalFetch = globalThis.fetch;
const conFetch = async (impl: typeof fetch, prueba: () => Promise<void>) => {
  globalThis.fetch = impl;
  try { await prueba(); } finally { globalThis.fetch = originalFetch; }
};

test('sin conexión muestra un mensaje en español', () => conFetch(
  async () => { throw new TypeError('Failed to fetch'); },
  async () => {
    await assert.rejects(request('/pallets/reorganizar', { method: 'POST' }), (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 0);
      assert.match(error.message, /No se pudo conectar con el servidor/);
      return true;
    });
  },
));

test('una cancelación no se presenta como falta de conexión', () => conFetch(
  async () => { throw new DOMException('Cancelado', 'AbortError'); },
  async () => {
    await assert.rejects(conectar('http://localhost/api'), { name: 'AbortError' });
  },
));

test('los errores del servidor conservan su mensaje', () => conFetch(
  async () => new Response(JSON.stringify({ success: false, error: 'La cámara cambió.' }), { status: 409 }),
  async () => {
    await assert.rejects(request('/pallets/reorganizar'), { message: 'La cámara cambió.', status: 409 });
  },
));
