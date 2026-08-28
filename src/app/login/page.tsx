'use client';

// Pantalla de Login — solo visual, no funcional.
export default function LoginPage() {
  return (
    <div className="relative w-full h-full min-h-screen">
      {/* Mitad superior: imagen. Mitad inferior: negro, con división horizontal */}
      <div className="absolute inset-0 flex flex-col">
        <div
          className="flex-1 bg-cover bg-center border-b-2 border-black"
          style={{ backgroundImage: "url('/iniciar.jpg')" }}
        />
        <div className="flex-1 bg-black" />
      </div>

      {/* Cuadro gris centrado */}
      <div className="relative z-10 flex items-center justify-center h-full min-h-screen">
        <div className="bg-gray-500/90 rounded-2xl shadow-2xl px-10 py-8 w-[90%] max-w-sm text-center">
          <h1 className="text-white text-3xl font-bold mb-6 drop-shadow">Iniciar sesión</h1>

          <p className="text-black text-sm text-left mb-1.5">Ingrese correo o nombre de usuario</p>
          <input
            type="text"
            placeholder=""
            className="w-full mb-5 px-3 py-2 rounded-lg bg-white text-black placeholder-gray-400 outline-none"
          />

          <p className="text-black text-sm text-left mb-1.5">Contraseña</p>
          <input
            type="password"
            placeholder=""
            className="w-full px-3 py-2 rounded-lg bg-white text-black placeholder-gray-400 outline-none"
          />
        </div>
      </div>
    </div>
  );
}
