import {Lock, ShieldCheck} from 'lucide-react';
import React from 'react';
import type {AppTab} from '../types';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isAdmin: boolean;
  onOpenAdminLogin: () => void;
  onLogoutAdmin: () => void;
  pendingCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  isAdmin,
  onOpenAdminLogin,
  onLogoutAdmin,
  pendingCount,
}) => {
  const navItems: {id: AppTab; label: string}[] = [
    {id: 'repertoire', label: 'Repertuvar'},
    {id: 'playlists', label: 'Playlistler'},
    {id: 'suggest', label: 'Şarkı Öner'},
    {id: 'members', label: 'Koro Üyeleri'},
    ...(isAdmin ? [{id: 'admin' as AppTab, label: 'Yönetim'}] : []),
  ];

  return (
    <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-[#070D1F]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectTab('repertoire')}
          className="text-left font-display font-bold text-base md:text-lg tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2.5"
        >
          <span className="inline-block w-2.5 h-6 rounded-sm bg-[#E30613]" aria-hidden="true" />
          <span>TED Mezunlar Korosu</span>
        </button>

        <nav className="hidden md:flex items-center gap-6" aria-label="Ana gezinme">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'admin' && pendingCount > 0 && (
                  <span className="ml-1.5 font-mono text-xs text-[#F5B82E] tabular-nums">
                    ({pendingCount})
                  </span>
                )}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E30613]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          {isAdmin ? (
            <button
              type="button"
              onClick={onLogoutAdmin}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#F5B82E]/15 border border-[#F5B82E]/40 text-[#F5B82E] hover:bg-[#F5B82E]/25 text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Şef Çıkışı</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#E30613] shrink-0" />
              <span>Şef Girişi</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
