'use client';

import { useState, FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { API_BASE } from '@/lib/api';

const TITLE_FONT = "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif";

export function LoginView() {
  const { login, sessionNotice } = useApp();
  const [rut, setRut] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!rut.trim() || !password) {
      setError('Ingrese RUT o correo y contraseña');
      return;
    }
    setLoading(true);

    try {
      // Directo al backend, como el resto de la app: en producción Caddy enruta todo /api/* a Express,
      // así que la ruta interna de Next /api/auth/login nunca se ejecuta allí.
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identificador: rut, password }),
      });
      const body = await res.json();
      const sesion = body.data;

      if (!res.ok || !body.success || !sesion?.token || !sesion?.role) {
        setError(typeof body.error === 'string' ? body.error : 'No se pudo iniciar sesión');
        return;
      }

      login(sesion.rut, sesion.role, sesion.token);
    } catch {
      setError('Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen">
      {/* Fondo negro completo con la imagen completa encima, sin alargar.
          La imagen (aspect contain) se muestra completa; lo que sobre queda negro. */}
      <div className="absolute inset-0 bg-black" />

      <div
        className="absolute w-full h-full bg-no-repeat bg-center"
        style={{
          backgroundImage: "url('/iniciar.jpg')",
          backgroundSize: 'contain',
          backgroundPosition: 'center top',
        }}
      />

      {/* Cuadro centrado — mismo estilo que el cuadro de la cámara de frío */}
      <div className="relative z-10 flex items-center justify-center h-full min-h-screen p-4">
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl shadow-2xl px-10 py-9 w-full max-w-sm text-center">
          <img src="/logo_cuellonegro.svg" alt="Logo" className="w-24 h-24 object-cover rounded-xl mx-auto mb-5" />
          <h1
            className="text-white text-3xl font-semibold mb-6 uppercase tracking-wider"
            style={{ fontFamily: TITLE_FONT }}
          >
            Iniciar sesión
          </h1>

          <form onSubmit={handleSubmit} className="text-left">
            <p className="text-gray-400 text-sm text-left mb-1.5">RUT o Correo</p>
            {sessionNotice && (
              <p role="alert" className="mb-4 text-amber-300 text-sm text-center bg-amber-500/10 border border-amber-500/30 rounded-lg py-2 px-3">
                {sessionNotice}
              </p>
            )}
            <input
              type="text"
              value={rut}
              onChange={(e) => setRut(e.target.value)}
              placeholder="12345678-9 o dirección de correo"
              className="w-full mb-5 px-3 py-2 rounded-lg bg-white text-black placeholder-gray-400 outline-none"
            />

            <p className="text-gray-400 text-sm text-left mb-1.5">Contraseña</p>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-3 py-2 rounded-lg bg-white text-black placeholder-gray-400 outline-none"
            />

            {error && (
              <p className="mt-4 text-red-400 text-sm text-center bg-red-500/10 border border-red-500/30 rounded-lg py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => { }}
              className="text-amber-500 text-sm underline-offset-4 hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </button>
            <p className="mt-2 text-xs text-gray-500">
              Recuerda que la primera vez que ingreses tu contraseña serán los últimos 5 dígitos de tu RUT sin guion.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
