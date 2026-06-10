import React from 'react';
import { LayoutDashboard, Gem, FileSpreadsheet, Percent, Settings, Store, ShoppingBag } from 'lucide-react';
import { cn } from '../utils';

interface SidebarProps {
  currentView: string;
  onChangeView: (view: string) => void;
}

export function Sidebar({ currentView, onChangeView }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'Realizar Venda', icon: ShoppingBag },
    { id: 'catalog', label: 'Estoque & Gestão', icon: Gem },
    { id: 'showroom', label: 'Vitrine (Público)', icon: Store },
    { id: 'pricing', label: 'Regras de Preço', icon: Percent },
    { id: 'reports', label: 'Relatórios', icon: FileSpreadsheet },
    { id: 'integrations', label: 'Integrações', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-stone-200 h-screen flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b border-stone-200 flex flex-col items-center justify-center text-center">
        <svg width="40" height="60" viewBox="0 0 50 80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" className="text-[#60412e] mb-3">
          <path d="M25 5 L35 55 L25 75 L15 55 Z" />
          <path d="M25 5 L10 35 C5 45 5 55 15 65 L25 75" />
          <path d="M25 5 L40 35 C45 45 45 55 35 65 L25 75" />
          <path d="M25 62 L29 67 L25 72 L21 67 Z" />
        </svg>
        <h1 className="font-serif text-[22px] tracking-tight text-[#60412e] flex items-center justify-center gap-1 mb-1">
          <span>DAY</span>
          <span className="text-[#8c634c] text-sm leading-none" style={{ position: 'relative', top: '-1px' }}>✦</span>
          <span>ORMOND</span>
        </h1>
        <span className="text-[9px] tracking-[0.2em] text-[#60412e]/70 uppercase font-medium">Joias e Semijoias</span>
      </div>
      
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors",
                isActive 
                  ? "bg-amber-50 text-amber-900" 
                  : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive ? "text-amber-700" : "text-stone-400")} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-stone-100">
        <div className="flex items-center gap-3 px-4 py-2">
          <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-stone-600 font-medium">
            AD
          </div>
          <div className="text-left">
            <p className="text-sm font-medium text-stone-900">Admin</p>
            <p className="text-xs text-stone-500">Administrador</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
