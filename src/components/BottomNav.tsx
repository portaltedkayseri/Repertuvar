import {ListMusic, Mic2, Music2, ShieldCheck, Users} from 'lucide-react';
import React from 'react';
import type {AppTab} from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isAdmin: boolean;
  pendingCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  isAdmin,
  pendingCount,
}) => {
  const items: {id: AppTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
    {id: 'repertoire', label: 'Repertuvar', icon: Music2},
    {id: 'playlists', label: 'Playlistler', icon: ListMusic},
    {id: 'suggest', label: 'Şarkı Öner', icon: Mic2},
    {id: 'members', label: 'Üyeler', icon: Users},
    ...(isAdmin ? [{id: 'admin' as AppTab, label: 'Yönetim', icon: ShieldCheck}] : []),
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A1126]/95 backdrop-blur-md border-t border-white/10 pb-safe"
      aria-label="Mobil alt menü"
    >
      <div
        className={`grid h-[60px] items-center ${
          isAdmin ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[44px] h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-[#E30613] rounded-b"
                  aria-hidden="true"
                />
              )}
              <div className="relative">
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? 'text-[#E30613]' : 'text-current'
                  }`}
                />
                {item.id === 'admin' && pendingCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F5B82E] text-[#070D1F] text-[10px] font-bold font-mono flex items-center justify-center tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
