import React from 'react';
import { 
  Gamepad2, 
  Swords, 
  Trophy, 
  Users, 
  Store, 
  MessageSquare, 
  MonitorPlay, 
  Newspaper, 
  Medal, 
  Ticket as TicketIcon, 
  ShieldCheck, 
  Settings,
  CalendarDays,
  Info,
  Flame
} from 'lucide-react';
import { PanelType, PlayerProfile } from './types.ts';

interface DesktopSidebarProps {
  activePanel: PanelType;
  onSelectPanel: (panel: PanelType, tab?: any) => void;
  profile: PlayerProfile;
  hasOrganizerRole?: boolean;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activePanel,
  onSelectPanel,
  profile,
  hasOrganizerRole = false,
}) => {
  const navItems = [
    {
      panel: PanelType.MAIN,
      label: 'Lobby',
      icon: <Gamepad2 size={22} />,
      isActive: activePanel === PanelType.MAIN,
    },
    {
      panel: PanelType.ARENA,
      label: 'Arena',
      icon: <Swords size={22} />,
      isActive: activePanel === PanelType.ARENA,
    },
    {
      panel: PanelType.TOURNAMENTS,
      label: 'Tournaments',
      icon: <Trophy size={22} />,
      isActive: activePanel === PanelType.TOURNAMENTS,
    },
    {
      panel: PanelType.TEAMS,
      label: 'Teams',
      icon: <Users size={22} />,
      isActive: activePanel === PanelType.TEAMS,
    },
    {
      panel: PanelType.STORE,
      label: 'Store',
      icon: <Store size={22} />,
      isActive: activePanel === PanelType.STORE,
    },
    {
      panel: PanelType.PVP,
      label: 'Duels',
      icon: <Flame size={22} />,
      isActive: activePanel === PanelType.PVP,
    },
    {
      panel: PanelType.HALL_OF_FAME,
      label: 'Hall of Fame',
      icon: <Medal size={22} />,
      isActive: activePanel === PanelType.HALL_OF_FAME,
    },
    {
      panel: PanelType.STREAMING,
      label: 'Streams',
      icon: <MonitorPlay size={22} />,
      isActive: activePanel === PanelType.STREAMING,
    },
    {
      panel: PanelType.CHAT,
      label: 'Chat',
      icon: <MessageSquare size={22} />,
      isActive: activePanel === PanelType.CHAT,
    },
    {
      panel: PanelType.BLOG,
      label: 'News',
      icon: <Newspaper size={22} />,
      isActive: activePanel === PanelType.BLOG,
    },
    {
      panel: PanelType.FIXTURES,
      label: 'Fixtures',
      icon: <CalendarDays size={22} />,
      isActive: activePanel === PanelType.FIXTURES,
    },
    {
      panel: PanelType.TICKETS,
      label: 'Passes',
      icon: <TicketIcon size={22} />,
      isActive: activePanel === PanelType.TICKETS,
    },
    ...(hasOrganizerRole ? [{
      panel: PanelType.ORGANIZER,
      label: 'Organizer',
      icon: <ShieldCheck size={22} />,
      isActive: activePanel === PanelType.ORGANIZER,
    }] : []),
    ...(profile.isSystemAdmin ? [{
      panel: PanelType.SYSTEM_ADMIN,
      label: 'Admin',
      icon: <ShieldCheck size={22} />,
      isActive: activePanel === PanelType.SYSTEM_ADMIN,
    }] : []),
    {
      panel: PanelType.ADMIN,
      label: 'Profile',
      icon: <Settings size={22} />,
      isActive: activePanel === PanelType.ADMIN,
    },
    {
      panel: PanelType.ABOUT,
      label: 'About',
      icon: <Info size={22} />,
      isActive: activePanel === PanelType.ABOUT,
    },
  ];

  return (
    <nav aria-label="Main navigation" className="shrink-0 overflow-y-auto border-r border-white/10 bg-[#0b0b1c] px-2 py-3 md:w-40 xl:w-48">
      {navItems.map(item => (
        <button
          key={item.panel}
          type="button"
          onClick={() => onSelectPanel(item.panel)}
          aria-current={item.isActive ? 'page' : undefined}
          className={`mb-1 flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm font-medium transition-colors ${
            item.isActive ? 'bg-violet-500/25 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <span aria-hidden="true" className={item.isActive ? 'shrink-0 text-cyan-200' : 'shrink-0 text-violet-200'}>{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
};
