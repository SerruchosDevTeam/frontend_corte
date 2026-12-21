'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, ListOrdered, AlertTriangle, ClipboardList, Boxes, FileText, Settings, ChevronLeft, ChevronRight, LogOut, User, Users, Fence, Warehouse } from 'lucide-react';
import { useApp, AppRole } from './AppProvider';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

type MenuItem = {
  href: string;
  icon: any;
  label: string;
  roles: AppRole[];
};

const REPARTO: AppRole[] = ['PERSONAL_REPARTO', 'OPERARIO', 'ENCARGADO_CALIDAD'];

const menuItems: MenuItem[] = [
  { href: '/dashboard', icon: Home, label: 'Panel principal', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/camara', icon: LayoutGrid, label: 'Vista de Cámara', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/organizar', icon: ListOrdered, label: 'Organizar', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/alertas', icon: AlertTriangle, label: 'Alertas FIFO', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/ingresos', icon: ClipboardList, label: 'Lista de Ingresos', roles: ['JEFE_PLANTA'] },
  { href: '/inventario', icon: Boxes, label: 'Inventario', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/patio', icon: Fence, label: 'Patio', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/bodega-2', icon: Warehouse, label: 'Bodega 2', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/registro', icon: FileText, label: 'Ingresos y Despachos', roles: ['JEFE_PLANTA'] },
  { href: '/config', icon: Settings, label: 'Configuración', roles: ['JEFE_PLANTA'] },
  { href: '/usuarios', icon: Users, label: 'Usuarios', roles: ['JEFE_PLANTA'] },
  { href: '/mi-perfil', icon: User, label: 'Mi perfil', roles: ['JEFE_PLANTA', ...REPARTO] },
];

const ROLE_LABEL: Record<AppRole, string> = {
  JEFE_PLANTA: 'Jefe de Planta',
  PERSONAL_REPARTO: 'Personal de reparto',
  OPERARIO: 'Operario/Ayudante',
  ENCARGADO_CALIDAD: 'Encargado de calidad',
};

const PROFILE_INITIALS: Record<AppRole, string> = {
  JEFE_PLANTA: 'JP',
  PERSONAL_REPARTO: 'PR',
  OPERARIO: 'OP',
  ENCARGADO_CALIDAD: 'EC',
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { selectPallet, currentRole, logout } = useApp();

  const allowedItems = menuItems.filter(item => item.roles.includes(currentRole));

  return (
    <aside
      className="relative flex flex-col bg-[#1a1a1a] border-r border-[#2a2a2a] h-screen flex-shrink-0 overflow-visible transition-[width] duration-200"
      style={{ width: collapsed ? 76 : 240 }}
    >
      {/* Logo */}
      <div className={`p-4 border-b border-[#2a2a2a] flex items-center min-h-[64px] ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <img src="/logo_cuellonegro.svg" alt="Cervecería Cuello Negro" className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-semibold text-sm truncate">Cervecería</p>
            <p className="text-gray-400 text-xs truncate">Cuello Negro</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {allowedItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => selectPallet(null)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 rounded-lg py-3 transition-all whitespace-nowrap ${collapsed ? 'justify-center px-2' : 'px-3'
                } ${isActive ? 'bg-amber-600 text-white' : 'text-gray-400 hover:bg-[#252525] hover:text-white'}`}
            >
              <Icon size={20} className="flex-shrink-0" />
              {!collapsed && <span className="text-sm">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Perfil autenticado */}
      <div className={`border-t border-[#2a2a2a] p-3 ${collapsed ? 'flex flex-col items-center gap-2' : ''}`}>
        {collapsed ? (
          <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0" title={ROLE_LABEL[currentRole]}>
            <span className="text-white text-xs font-bold">{PROFILE_INITIALS[currentRole]}</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2 px-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold">{PROFILE_INITIALS[currentRole]}</span>
              </div>
              <div className="overflow-hidden flex-1">
                <p className="text-white text-sm font-semibold truncate">{ROLE_LABEL[currentRole]}</p>
                <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mt-0.5">Perfil</p>
              </div>
              <button
                onClick={logout}
                data-cerrar-sesion
                title="Cerrar sesión"
                className="text-gray-500 hover:text-amber-500 transition-colors flex-shrink-0"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        )}
        {collapsed && (
          <button
            onClick={logout}
            data-cerrar-sesion
            title="Cerrar sesión"
            className="text-gray-500 hover:text-amber-500 transition-colors flex-shrink-0"
          >
            <LogOut size={16} />
          </button>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-[#252525] border border-[#3a3a3a] flex items-center justify-center text-gray-400 hover:text-white hover:bg-amber-600 transition-colors z-20"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}
