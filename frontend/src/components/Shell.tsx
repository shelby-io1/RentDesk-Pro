import React from 'react';
import { LayoutDashboard, Building2, Users2, Banknote, ReceiptText, FileBarChart, Settings, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function SkylineMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3.8 10h3.4a.8.8 0 0 1 .8.8v6.4a.8.8 0 0 1-.8.8h-3.4a.8.8 0 0 1-.8-.8v-6.4a.8.8 0 0 1 .8-.8zM9.8 4h4.4a.8.8 0 0 1 .8.8v12.4a.8.8 0 0 1-.8.8h-4.4a.8.8 0 0 1-.8-.8V4.8a.8.8 0 0 1 .8-.8zM9.9 5.85h1.3v1.3H9.9zM12.8 5.85h1.3v1.3h-1.3zM9.9 8.85h1.3v1.3H9.9zM12.8 8.85h1.3v1.3h-1.3zM9.9 11.85h1.3v1.3H9.9zM12.8 11.85h1.3v1.3h-1.3zM16.8 12h3.4a.8.8 0 0 1 .8.8v4.4a.8.8 0 0 1-.8.8h-3.4a.8.8 0 0 1-.8-.8v-4.4a.8.8 0 0 1 .8-.8zM3.7 19h16.6a.7.7 0 0 1 0 1.4H3.7a.7.7 0 0 1 0-1.4z"
      />
    </svg>
  );
}

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onAddProperty: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ activeTab, setActiveTab, onAddProperty, collapsed, onToggleCollapse }: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'properties', label: 'Properties', icon: Building2 },
    { id: 'tenants', label: 'Tenants', icon: Users2 },
    { id: 'rent', label: 'Rent', icon: Banknote },
    { id: 'expenses', label: 'Expenses', icon: ReceiptText },
    { id: 'reports', label: 'Reports', icon: FileBarChart },
  ];

  return (
    <aside
      style={{ width: collapsed ? 72 : 280, transition: 'width 300ms cubic-bezier(0.4, 0, 0.2, 1)' }}
      className="fixed left-0 top-0 bottom-0 bg-surface-container border-r border-outline-variant flex flex-col z-50 overflow-hidden"
    >
      <div className={cn("flex items-center gap-3 mb-8 shrink-0", collapsed ? "justify-center px-2 mt-4" : "px-4 mt-4")}>
        <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary shrink-0">
          <SkylineMark size={24} />
        </div>
        <div style={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto', transition: 'opacity 200ms ease, width 300ms cubic-bezier(0.4, 0, 0.2, 1)' }} className="overflow-hidden whitespace-nowrap">
          <h2 className="font-display text-xl font-bold leading-tight">RentDesk Pro</h2>
          <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Management Suite</p>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-1 px-2 shrink-0">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 transition-colors rounded-lg text-left group",
              collapsed ? "justify-center px-2 py-3" : "px-4 py-3",
              activeTab === item.id 
                ? "bg-primary-container text-on-primary-container font-bold" 
                : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
            )}
          >
            <item.icon size={20} className={cn("shrink-0", activeTab === item.id ? "text-on-primary-container" : "text-on-surface-variant group-hover:text-primary")} />
            <span style={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto', transition: 'opacity 200ms ease, width 300ms cubic-bezier(0.4, 0, 0.2, 1)' }} className="text-sm font-semibold overflow-hidden whitespace-nowrap">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="border-t border-outline-variant pt-4 flex flex-col gap-1 px-2 shrink-0">
        <button 
          onClick={() => setActiveTab('settings')}
          title={collapsed ? 'Settings' : undefined}
          className={cn(
            "flex items-center gap-3 rounded-lg text-left transition-colors",
            collapsed ? "justify-center px-2 py-3" : "px-4 py-3",
            activeTab === 'settings'
              ? "bg-primary-container text-on-primary-container font-bold"
              : "text-on-surface-variant hover:text-primary hover:bg-surface-container-high"
          )}
        >
          <Settings size={20} className={cn("shrink-0", activeTab === 'settings' ? "text-on-primary-container" : "")} />
          <span style={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto', transition: 'opacity 200ms ease, width 300ms cubic-bezier(0.4, 0, 0.2, 1)' }} className="text-sm font-semibold overflow-hidden whitespace-nowrap">Settings</span>
        </button>
      </div>

      <div className="px-2 pb-4 pt-2 shrink-0">
        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={cn(
            "w-full flex items-center gap-3 text-on-surface-variant hover:text-primary hover:bg-surface-container-high rounded-lg transition-colors",
            collapsed ? "justify-center px-2 py-2.5" : "px-4 py-2.5"
          )}
        >
          {collapsed ? <PanelLeftOpen size={18} className="shrink-0" /> : <PanelLeftClose size={18} className="shrink-0" />}
          <span style={{ opacity: collapsed ? 0 : 1, width: collapsed ? 0 : 'auto', transition: 'opacity 200ms ease, width 300ms cubic-bezier(0.4, 0, 0.2, 1)' }} className="text-xs font-semibold overflow-hidden whitespace-nowrap">Collapse</span>
        </button>
      </div>
    </aside>
  );
}
