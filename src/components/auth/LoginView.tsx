'use client';

import { useState, FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useApp } from '@/components/layout/AppProvider';
import { API_BASE } from '@/lib/api';

const TITLE_FONT = "'Playfair Display', Didot, 'Bodoni MT', Georgia, serif";

interface LoginPayload {
  rut: string;
  role: Parameters<ReturnType<typeof useApp>['login']>[1];
  token: string;
}

function esSesionCompleta(sesion?: Partial<LoginPayload>): sesion is LoginPayload {
  if (!sesion) return false;
  return Boolean(sesion.token && sesion.role && sesion.rut);
}

function extraerSesion(ok: boolean, body: { success?: boolean; data?: Partial<LoginPayload>; error?: unknown }): LoginPayload | string {
  const errorMsg = typeof body.error === 'string' ? body.error : 'No se pudo iniciar sesión';
  if (!ok || !body.success) return errorMsg;
  return esSesionCompleta(body.data) ? body.data : errorMsg;
}

async function solicitarLogin(identificador: string, password: string): Promise<LoginPayload | string> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identificador, password }),
  });
  const body = await res.json();
  return extraerSesion(res.ok, body);
}

const BLING_SPARKLES = [
  { className: 'top-1 right-2 w-4 h-4', delay: '0.2s' },
  { className: 'bottom-3 left-1.5 w-3.5 h-3.5', delay: '1.3s' },
  { className: 'top-1/2 -right-0.5 w-3 h-3', delay: '2.1s' },
  { className: 'top-3 left-3 w-2.5 h-2.5', delay: '2.7s' },
] as const;

function BlingSparkle({ className, delay }: { className: string; delay: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`serrucho-sparkle pointer-events-none absolute text-amber-100 ${className}`}
      style={{ animationDelay: delay }}
    >
      <path
        fill="currentColor"
        d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z"
      />
    </svg>
  );
}

function DevTeamCredit() {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-[#141414]/80 backdrop-blur-md border border-amber-400/35 px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(245,158,11,0.18)] lg:fixed lg:bottom-5 lg:right-6 lg:z-20">
      <div className="relative w-24 h-24 lg:w-28 lg:h-28 xl:w-32 xl:h-32">
        <div className="serrucho-aura pointer-events-none absolute -inset-2 rounded-full" />
        <div className="relative w-full h-full overflow-hidden">
          <img
            src="/LogoSerrucho.png"
            alt="Logo Serruchos Dev Team"
            className="w-full h-full object-cover object-center scale-[1.2] drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]"
          />
          <div className="serrucho-sheen-mask pointer-events-none absolute inset-0 scale-[1.2] overflow-hidden">
            <div className="serrucho-sheen-bar absolute inset-y-0 -left-1/2 w-[110%]" />
          </div>
        </div>
        {BLING_SPARKLES.map((sparkle) => (
          <BlingSparkle key={sparkle.delay} className={sparkle.className} delay={sparkle.delay} />
        ))}
      </div>
      <div className="text-center leading-tight">
        <p className="text-[10px] uppercase tracking-[0.18em] text-amber-200/75">
          Desarrollado por
        </p>
        <p
          className="text-sm xl:text-base font-semibold bg-gradient-to-r from-amber-200 via-yellow-50 to-amber-300 bg-clip-text text-transparent tracking-wide mt-0.5"
          style={{ fontFamily: TITLE_FONT }}
        >
          Serruchos Dev Team
        </p>
      </div>
    </div>
  );
}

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
      const resultado = await solicitarLogin(rut, password);
      if (typeof resultado === 'string') {
        setError(resultado);
        return;
      }
      login(resultado.rut, resultado.role, resultado.token);
    } catch {
      setError('Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-y-auto bg-black">
      {/* Fondo adaptable a cualquier relación de aspecto (vertical y horizontal en tablet/desktop) */}
      <div
        className="fixed inset-0 bg-no-repeat bg-cover bg-center opacity-65"
        style={{ backgroundImage: "url('/iniciar.jpg')" }}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/75" />

      {/* Cuadro centrado — permite scroll limpio en iPad horizontal y cuando abre el teclado táctil */}
      <div className="relative z-10 flex min-h-dvh w-full items-center justify-center px-4 py-6 sm:py-8">
        <div className="w-full max-w-sm my-auto flex flex-col items-center gap-4">
          <div className="bg-[#1a1a1a]/95 backdrop-blur-sm border border-[#2a2a2a] rounded-2xl shadow-2xl px-6 py-6 sm:px-9 sm:py-7 w-full text-center">
            <img src="/logo_cuellonegro.svg" alt="Logo" className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl mx-auto mb-3 sm:mb-4" />
            <h1
              className="text-white text-2xl sm:text-3xl font-semibold mb-4 sm:mb-5 uppercase tracking-wider"
              style={{ fontFamily: TITLE_FONT }}
            >
              Iniciar sesión
            </h1>

            <form onSubmit={handleSubmit} className="text-left">
              <p className="text-gray-400 text-sm text-left mb-1.5">RUT o Correo</p>
              {sessionNotice && (
                <p role="alert" className="mb-3 text-amber-300 text-sm text-center bg-amber-500/10 border border-amber-500/30 rounded-lg py-2 px-3">
                  {sessionNotice}
                </p>
              )}
              <input
                type="text"
                value={rut}
                onChange={(e) => setRut(e.target.value)}
                placeholder="12345678-9 o dirección de correo"
                className="w-full mb-4 px-3 py-2.5 rounded-lg bg-white text-black placeholder-gray-400 outline-none text-base sm:text-sm"
              />

              <p className="text-gray-400 text-sm text-left mb-1.5">Contraseña</p>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2.5 rounded-lg bg-white text-black placeholder-gray-400 outline-none text-base sm:text-sm"
              />

              {error && (
                <p className="mt-3 text-red-400 text-sm text-center bg-red-500/10 border border-red-500/30 rounded-lg py-2 px-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-5 w-full flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading && <Loader2 size={18} className="animate-spin" />}
                {loading ? 'Ingresando…' : 'Ingresar'}
              </button>
            </form>

            <div className="mt-3.5 text-center">
              <button
                type="button"
                onClick={() => { }}
                className="text-amber-500 text-sm underline-offset-4 hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </button>
              <p className="mt-2 text-xs text-gray-500 leading-relaxed">
                Recuerda que la primera vez que ingreses tu contraseña serán los últimos 5 dígitos de tu RUT sin guion.
              </p>
            </div>
          </div>

          <DevTeamCredit />
        </div>
      </div>
    </div>
  );
}
