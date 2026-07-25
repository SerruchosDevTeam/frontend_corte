'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, AlertTriangle, ClipboardList, FileText, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from './AppProvider';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const menuItems = [
  { href: '/dashboard', icon: Home, label: 'Dashboard General' },
  { href: '/camara', icon: LayoutGrid, label: 'Vista de Cámara' },
  { href: '/alertas', icon: AlertTriangle, label: 'Alertas FIFO' },
  { href: '/inventario', icon: ClipboardList, label: 'Inventario' },
  { href: '/registro', icon: FileText, label: 'Ingresos y Despachos' },
  { href: '/config', icon: Settings, label: 'Configuración' },
];

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { selectPallet } = useApp();

  return (
    <aside
      className="relative flex flex-col bg-[#1a1a1a] border-r border-[#2a2a2a] h-screen flex-shrink-0 overflow-visible transition-[width] duration-200"
      style={{ width: collapsed ? 60 : 240 }}
    >
      {/* Logo */}
      <div className={`p-4 border-b border-[#2a2a2a] flex items-center min-h-[64px] ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-9 h-9 bg-gradient-to-br from-amber-500 to-amber-700 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">CN</span>
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-white font-semibold text-sm truncate">Cervecería</p>
            <p className="text-gray-400 text-xs truncate">Cuello Negro</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-hidden">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => selectPallet(null)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 rounded-lg py-3 transition-all whitespace-nowrap ${
                collapsed ? 'justify-center px-2' : 'px-3'
              } ${isActive ? 'bg-amber-600 text-white' : 'text-gray-400 hover:bg-[#252525] hover:text-white'}`}
            >
              <Icon size={20} className="flex-shrink-0" />
              {!collapsed && <span className="text-sm">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className={`border-t border-[#2a2a2a] p-3 ${collapsed ? 'flex justify-center' : ''}`}>
        {collapsed ? (
          <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0" title="Yanet C. — Encargada de Calidad">
            <span className="text-white text-xs font-bold">YC</span>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-1">
            <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">YC</span>
            </div>
            <div className="overflow-hidden">
              <p className="text-white text-sm truncate">Yanet C.</p>
              <p className="text-gray-500 text-xs truncate">Encargada de Calidad</p>
            </div>
          </div>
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
