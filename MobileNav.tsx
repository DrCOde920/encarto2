import React, { useEffect, useRef } from 'react';
import { CalendarDays, Gamepad2, Info, LayoutGrid, Medal, MessageSquare, MonitorPlay, Newspaper, Settings, ShieldCheck, Store, Swords, Ticket, Trophy, Users, Wallet, X } from 'lucide-react';
import { PanelType, type PlayerProfile } from './types.ts';

type MobileTab = 'lobby' | 'arena' | 'tournaments' | 'wallet' | 'more';

interface MobileNavProps {
  activePanel: PanelType;
  profileTab?: string;
  onSelectTab: (tab: MobileTab) => void;
  onSelectPanel: (panel: PanelType, tab?: 'identity') => void;
  showMoreSheet: boolean;
  setShowMoreSheet: (show: boolean) => void;
  profile: PlayerProfile;
  hasOrganizerRole?: boolean;
}

const tabs = [
  { id: 'lobby', label: 'Lobby', icon: Gamepad2, panel: PanelType.MAIN },
  { id: 'arena', label: 'Arena', icon: Swords, panel: PanelType.ARENA },
  { id: 'tournaments', label: 'Tourneys', accessibleLabel: 'Tournaments', icon: Trophy, panel: PanelType.TOURNAMENTS },
  { id: 'wallet', label: 'Wallet', icon: Wallet, panel: PanelType.ADMIN },
  { id: 'more', label: 'More', icon: LayoutGrid },
] as const;

export function MobileNav({
  activePanel, profileTab, onSelectTab, onSelectPanel, showMoreSheet,
  setShowMoreSheet, profile, hasOrganizerRole,
}: MobileNavProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedTab = tabs.find(tab =>
    'panel' in tab && tab.panel === activePanel && (tab.id !== 'wallet' || profileTab === 'wallet')
  )?.id ?? 'more';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!showMoreSheet || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [showMoreSheet]);

  const destinations = [
    { label: 'Teams', panel: PanelType.TEAMS, icon: Users },
    { label: 'Fixtures', panel: PanelType.FIXTURES, icon: CalendarDays },
    { label: 'Duels', panel: PanelType.PVP, icon: Swords },
    { label: 'Chat', panel: PanelType.CHAT, icon: MessageSquare },
    { label: 'Streams', panel: PanelType.STREAMING, icon: MonitorPlay },
    { label: 'News', panel: PanelType.BLOG, icon: Newspaper },
    { label: 'Hall of Fame', panel: PanelType.HALL_OF_FAME, icon: Medal },
    { label: 'Store', panel: PanelType.STORE, icon: Store },
    { label: 'Passes', panel: PanelType.TICKETS, icon: Ticket },
    { label: 'Profile', panel: PanelType.ADMIN, icon: Settings },
    { label: 'About', panel: PanelType.ABOUT, icon: Info },
    ...(hasOrganizerRole ? [{ label: 'Organizer', panel: PanelType.ORGANIZER, icon: Trophy }] : []),
    ...(profile.isSystemAdmin ? [{ label: 'Admin', panel: PanelType.SYSTEM_ADMIN, icon: ShieldCheck }] : []),
  ];

  return (
    <>
      <nav aria-label="Mobile navigation" className="fixed inset-x-3 bottom-3 z-[150] mx-auto max-w-md" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="grid grid-cols-5 gap-0.5 rounded-2xl border border-violet-400/30 bg-[#101024] p-1 shadow-xl">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const current = tab.id === selectedTab;
            return (
              <button
                key={tab.id}
                type="button"
                aria-label={'accessibleLabel' in tab ? tab.accessibleLabel : undefined}
                aria-current={current && tab.id !== 'more' ? 'page' : undefined}
                aria-haspopup={tab.id === 'more' ? 'dialog' : undefined}
                aria-expanded={tab.id === 'more' ? showMoreSheet : undefined}
                onClick={() => onSelectTab(tab.id)}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold ${current ? 'bg-violet-500/25 text-white' : 'text-slate-300 hover:bg-white/10'}`}
              >
                <Icon size={19} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>
      <dialog
        ref={dialogRef}
        aria-labelledby="mobile-navigation-title"
        onCancel={event => {
          event.preventDefault();
          setShowMoreSheet(false);
        }}
        onClick={event => {
          if (event.target === event.currentTarget) setShowMoreSheet(false);
        }}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-auto rounded-t-2xl border border-violet-400/30 bg-[#101024] text-white backdrop:bg-black/75"
      >
        <div className="p-4" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 id="mobile-navigation-title" className="text-lg font-bold">More</h2>
            <button type="button" aria-label="Close menu" onClick={() => setShowMoreSheet(false)} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-white/10">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {destinations.map(({ label, panel, icon: Icon }) => (
              <button
                type="button"
                key={panel}
                aria-current={activePanel === panel && selectedTab === 'more' ? 'page' : undefined}
                onClick={() => onSelectPanel(panel, panel === PanelType.ADMIN ? 'identity' : undefined)}
                className="flex min-h-12 items-center gap-2 rounded-lg border border-white/10 px-3 text-left text-sm font-medium hover:bg-white/10 aria-[current=page]:bg-violet-500/25"
              >
                <Icon size={17} className="shrink-0 text-cyan-200" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
