'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, ListOrdered, AlertTriangle, Boxes, FileText, Settings, ChevronLeft, ChevronRight, LogOut, User, Users, Fence, Warehouse } from 'lucide-react';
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
  permiso?: string;
};

const REPARTO: AppRole[] = ['PERSONAL_REPARTO', 'OPERARIO', 'ENCARGADO_CALIDAD'];

const menuItems: MenuItem[] = [
  { href: '/dashboard', icon: Home, label: 'Panel principal', roles: ['JEFE_PLANTA', ...REPARTO] },
  { href: '/camara', icon: LayoutGrid, label: 'Vista de Cámara', roles: ['JEFE_PLANTA', ...REPARTO], permiso: 'Ver cámara y alertas' },
  { href: '/organizar', icon: ListOrdered, label: 'Organizar', roles: ['JEFE_PLANTA', ...REPARTO], permiso: 'Ver cámara y alertas' },
  { href: '/alertas', icon: AlertTriangle, label: 'Alertas FIFO', roles: ['JEFE_PLANTA', ...REPARTO], permiso: 'Ver cámara y alertas' },
  { href: '/inventario', icon: Boxes, label: 'Inventario', roles: ['JEFE_PLANTA', ...REPARTO], permiso: 'Consultar inventario' },
  { href: '/patio', icon: Fence, label: 'Patio', roles: ['JEFE_PLANTA', ...REPARTO], permiso: 'Consultar inventario' },
  { href: '/bodega-2', icon: Warehouse, label: 'Bodega 2', roles: ['JEFE_PLANTA', ...REPARTO], permiso: 'Consultar inventario' },
  { href: '/registro', icon: FileText, label: 'Registro de actividad', roles: ['JEFE_PLANTA'], permiso: 'Configuración' },
  { href: '/config', icon: Settings, label: 'Configuración', roles: ['JEFE_PLANTA'], permiso: 'Configuración' },
  { href: '/usuarios', icon: Users, label: 'Usuarios', roles: ['JEFE_PLANTA'], permiso: 'Administrar usuarios' },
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

function SidebarProfileFooter({
  collapsed,
  currentRole,
  cargoLabel,
  onLogout,
}: {
  collapsed: boolean;
  currentRole: AppRole;
  cargoLabel?: string | null;
  onLogout: () => void;
}) {
  const label = cargoLabel || ROLE_LABEL[currentRole];
  const avatar = (
    <div
      className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0"
      title={collapsed ? label : undefined}
    >
      <span className="text-white text-xs font-bold">{PROFILE_INITIALS[currentRole]}</span>
    </div>
  );
  const logoutButton = (
    <button
      onClick={onLogout}
      data-cerrar-sesion
      title="Cerrar sesión"
      className="text-gray-500 hover:text-amber-500 transition-colors flex-shrink-0"
    >
      <LogOut size={16} />
    </button>
  );

  if (collapsed) {
    return (
      <div className="border-t border-[#2a2a2a] p-3 flex flex-col items-center gap-2">
        {avatar}
        {logoutButton}
      </div>
    );
  }

  return (
    <div className="border-t border-[#2a2a2a] p-3">
      <div className="flex items-center gap-3 px-1">
        {avatar}
        <div className="overflow-hidden flex-1">
          <p className="text-white text-sm font-semibold truncate">{label}</p>
          <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mt-0.5">Perfil</p>
        </div>
        {logoutButton}
      </div>
    </div>
  );
}

function SidebarNavItem({
  item,
  pathname,
  collapsed,
  onNavigate,
}: {
  item: MenuItem;
  pathname: string | null;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const isActive = pathname === item.href || Boolean(pathname?.startsWith(item.href + '/'));
  const spacing = collapsed ? 'justify-center px-2' : 'px-3';
  const stateClass = isActive ? 'bg-amber-600 text-white' : 'text-gray-400 hover:bg-[#252525] hover:text-white';

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={`w-full flex items-center gap-3 rounded-lg py-3 transition-all whitespace-nowrap ${spacing} ${stateClass}`}
    >
      <Icon size={20} className="flex-shrink-0" />
      {!collapsed && <span className="text-sm">{item.label}</span>}
    </Link>
  );
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { selectPallet, currentRole, currentCargo, permisosLoaded, hasPermission, logout } = useApp();
  const allowedItems = menuItems.filter(item => {
    if (!permisosLoaded) return item.roles.includes(currentRole);
    return item.permiso ? hasPermission(item.permiso) : true;
  });

  return (
    <aside
      className="relative flex flex-col bg-[#1a1a1a] border-r border-[#2a2a2a] h-dvh flex-shrink-0 overflow-visible transition-[width] duration-200"
      style={{ width: collapsed ? 76 : 240 }}
    >
      <div className={`p-4 border-b border-[#2a2a2a] flex items-center min-h-[64px] ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <img src="/logo_cuellonegro.svg" alt="Cervecería Cuello Negro" className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-semibold text-sm truncate">Cervecería</p>
            <p className="text-gray-400 text-xs truncate">Cuello Negro</p>
          </div>
        )}
      </div>

      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {allowedItems.map(item => (
          <SidebarNavItem
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={collapsed}
            onNavigate={() => selectPallet(null)}
          />
        ))}
      </nav>

      <SidebarProfileFooter collapsed={collapsed} currentRole={currentRole} cargoLabel={currentCargo} onLogout={logout} />

      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
        className="absolute -right-3.5 top-20 w-7 h-7 rounded-full bg-[#252525] border border-[#3a3a3a] flex items-center justify-center text-gray-400 hover:text-white hover:bg-amber-600 transition-colors z-20"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </aside>
  );
}
