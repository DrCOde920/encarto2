import React, { useState, useEffect, useRef } from 'react';
import { 
  Gamepad2, 
  User as UserIcon, 
  Bell, 
  CreditCard, 
  ChevronDown, 
  LayoutGrid, 
  X, 
  Ticket as TicketIcon, 
  ShoppingBasket, 
  LogOut, 
  Settings, 
  Wallet,
  Calendar,
  QrCode,
  ShoppingBag,
  Truck,
  ExternalLink,
  Trophy,
  Users,
  Store,
  Newspaper,
  MonitorPlay,
  BookOpen,
  MessageSquare,
  Swords,
  Info,
  ShieldCheck,
  CalendarDays,
  Medal,
  Laptop,
  Smartphone,
  Cpu,
  Zap
} from 'lucide-react';
import { PlayerProfile, PanelType, AnimeTheme, Team, Notification, ShopItem, Ticket, Tournament, GameCardItem } from './types.ts';
import { INITIAL_PROFILE, MOCK_TEAMS, MOCK_NOTIFICATIONS, MOCK_TICKETS, MOCK_ORDERS, UPCOMING_TOURNAMENTS, SHOP_ITEMS, MOCK_STREAMS, BLOG_POSTS, MATCH_FIXTURES, MOCK_HALL_OF_FAME } from './mockData.ts';
import { LogoComponent, NavButton, DropdownItem, MoreMenuItem, SectionLoader } from './components.tsx';
import LobbyPanel from './LobbyPanel.tsx';
import LandingPanel from './LandingPanel.tsx';
import { api } from './apiClient.ts';
import { StardustBackground } from './StardustBackground.tsx';
import { AnimatedBalance } from './AnimatedBalance.tsx';
import { MobileNav } from './MobileNav.tsx';
import { DesktopSidebar } from './DesktopSidebar.tsx';
import { getOrCreateGuestProfile } from './guestManager.ts';
import { SettingsModal } from './components/SettingsModal.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { juice } from './utils/juice.ts';

// Lazy-load secondary panels & ArenaGameHub for ultra-fast initial load (<150KB gzipped)
const ArenaGameHub = React.lazy(() => import('./ArenaGameHub.tsx').then(m => ({ default: m.ArenaGameHub })));
const TeamsPanel = React.lazy(() => import('./TeamsPanel.tsx'));
const NotificationsPanel = React.lazy(() => import('./NotificationsPanel.tsx'));
const ProfilePanel = React.lazy(() => import('./ProfilePanel.tsx'));
const TournamentsPanel = React.lazy(() => import('./TournamentsPanel.tsx'));
const StorePanel = React.lazy(() => import('./StorePanel.tsx'));
const HallOfFamePanel = React.lazy(() => import('./HallOfFamePanel.tsx'));
const AuthPanel = React.lazy(() => import('./AuthPanel.tsx'));
const ChatPanel = React.lazy(() => import('./ChatPanel.tsx'));
const PvPPanel = React.lazy(() => import('./PvPPanel.tsx'));
const AboutPanel = React.lazy(() => import('./AboutPanel.tsx'));
const OrganizerPanel = React.lazy(() => import('./OrganizerPanel.tsx'));
const StreamingPanel = React.lazy(() => import('./StreamingPanel.tsx'));
const BlogPanel = React.lazy(() => import('./BlogPanel.tsx'));
const FixturesPanel = React.lazy(() => import('./FixturesPanel.tsx'));
const SystemAdminPanel = React.lazy(() => import('./admin/SystemAdminPanel.tsx'));
const DigitalPasses = React.lazy(() => import('./DigitalPasses.tsx').then(m => ({ default: m.DigitalPasses })));

const DEFAULT_PLACEHOLDER_AVATAR = 'https://api.dicebear.com/7.x/avataaars/svg?seed=EncartoVeteran';

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [guestProfile, setGuestProfile] = useState(() => getOrCreateGuestProfile());
  const [guestModeActive, setGuestModeActive] = useState(false);
  const [guestLaunchConfig, setGuestLaunchConfig] = useState<any>(null);

  const [activePanel, setActivePanel] = useState<PanelType>(PanelType.MAIN);
  const [theme, setTheme] = useState<AnimeTheme>('mha');
  const [profile, setProfile] = useState<PlayerProfile>(() => {
    const gp = getOrCreateGuestProfile();
    return {
      ...INITIAL_PROFILE,
      name: gp.gamertag,
      exp: gp.exp,
      rank: gp.rank,
      balance: gp.balance,
      isSystemAdmin: false,
    };
  });
  const [teams, setTeams] = useState<Team[]>(MOCK_TEAMS);
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS);
  const [tournaments, setTournaments] = useState<Tournament[]>(UPCOMING_TOURNAMENTS);
  
  // Device mode & auto-detection state
  const [deviceMode, setDeviceMode] = useState<'auto' | 'desktop' | 'mobile'>('auto');
  const [windowWidth, setWindowWidth] = useState<number>(typeof window !== 'undefined' ? window.innerWidth : 1200);

  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [notifFilter, setNotifFilter] = useState<'all' | 'system' | 'admin' | 'user'>('all');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showHeaderNotifications, setShowHeaderNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [dataSaverActive, setDataSaverActive] = useState(() => juice.getSettings().dataSaver);
  const [isMatchRunning, setIsMatchRunning] = useState(false);
  const [loadingPanels, setLoadingPanels] = useState<Record<string, boolean>>({});
  const [adminBackdoor, setAdminBackdoor] = useState(false);
  
  const [editFields, setEditFields] = useState({ ...profile, password: '', selectedTheme: theme });
  const [profileTab, setProfileTab] = useState<'identity' | 'progression' | 'account' | 'style' | 'wallet' | 'armory'>('identity');

  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [newTeamData, setNewTeamData] = useState({ name: '', about: '', info: '', image: '' });

  const [isCropping, setIsCropping] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const headerNotificationRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropperCanvasRef = useRef<HTMLCanvasElement>(null);
  const cropperImageRef = useRef<HTMLImageElement>(null);

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  // Window resize listener for auto-detection
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDetectedMobile = windowWidth < 768;
  const activeIsMobile = deviceMode === 'mobile' || (deviceMode === 'auto' && isDetectedMobile);

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    return juice.subscribe(() => {
      setDataSaverActive(juice.getSettings().dataSaver);
    });
  }, []);

  // Support ?autostart=1 to launch directly into a guest bot match
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        setGuestLaunchConfig({
          gameId: 'encarto-mecha-strike',
          mode: 'BOT_DUEL',
          difficulty: 'NORMAL',
          botCount: 1,
        });
        setGuestModeActive(true);
        setActivePanel(PanelType.ARENA);
      }
    }
  }, []);

  useEffect(() => {
    const hasSession = localStorage.getItem('encarto_has_session') === 'true';
    if (!hasSession) return;

    api.getMe().then((res) => {
      if (res.user) {
        const u = res.user;
        const loadedProfile: PlayerProfile = {
          id: u.id,
          name: u.username,
          email: u.email,
          rank: u.rank ?? 1,
          exp: u.exp ?? 0,
          balance: Number(u.balance ?? 0),
          avatar: u.avatarUrl || DEFAULT_PLACEHOLDER_AVATAR,
          badges: INITIAL_PROFILE.badges,
          phone: u.profile?.phone || '',
          birthday: u.profile?.birthday || '',
          team: INITIAL_PROFILE.team,
          bio: u.bio || '',
          ownedItems: u.ownedItems || [],
          role: u.role,
          isSystemAdmin: u.role === 'ADMIN',
          activePlugin: u.profile?.activePlugin || undefined,
          activeDecoration: u.profile?.activeDecoration || undefined,
        };
        setProfile(loadedProfile);
        if (u.profile?.selectedTheme) {
          setTheme(u.profile.selectedTheme as AnimeTheme);
        }
        setEditFields({
          ...loadedProfile,
          password: '',
          selectedTheme: (u.profile?.selectedTheme as AnimeTheme) || theme,
        });
        setIsLoggedIn(true);
      } else {
        localStorage.removeItem('encarto_has_session');
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    // Ensure active and upcoming tournaments remain populated for players
    setTournaments(prev => (prev && prev.length > 0 ? prev : UPCOMING_TOURNAMENTS));
  }, []);

  useEffect(() => {
    const panelsWithLoading: PanelType[] = [PanelType.STORE, PanelType.TOURNAMENTS, PanelType.ADMIN, PanelType.TEAMS, PanelType.NOTIFICATIONS, PanelType.HALL_OF_FAME, PanelType.CHAT, PanelType.PVP, PanelType.ABOUT, PanelType.ORGANIZER, PanelType.STREAMING, PanelType.BLOG, PanelType.FIXTURES, PanelType.SYSTEM_ADMIN];
    if (panelsWithLoading.includes(activePanel)) {
      setLoadingPanels(prev => ({ ...prev, [activePanel]: true }));
      const timer = setTimeout(() => {
        setLoadingPanels(prev => ({ ...prev, [activePanel]: false }));
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [activePanel]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setShowDropdown(false);
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) setShowMoreMenu(false);
      if (headerNotificationRef.current && !headerNotificationRef.current.contains(event.target as Node)) setShowHeaderNotifications(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAuthSuccess = (userData: any) => {
    if (userData.username) {
      const newProfile: PlayerProfile = {
        ...profile,
        id: userData.id,
        name: userData.username,
        email: userData.email,
        rank: userData.rank ?? profile.rank,
        exp: userData.exp ?? profile.exp,
        balance: Number(userData.balance ?? profile.balance),
        birthday: userData.profile?.birthday || userData.birthday || profile.birthday,
        avatar: userData.avatarUrl || userData.profilePic || profile.avatar,
        bio: userData.bio || profile.bio,
        role: userData.role || 'USER',
        isSystemAdmin: userData.role === 'ADMIN',
      };
      setProfile(newProfile);
      setEditFields({ ...newProfile, password: '', selectedTheme: theme });
    }
    localStorage.setItem('encarto_has_session', 'true');
    setIsLoggedIn(true);
    setShowAuth(false);
    if (adminBackdoor) {
      if (userData.role === 'ADMIN') {
        setActivePanel(PanelType.SYSTEM_ADMIN);
      }
      setAdminBackdoor(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsUpdatingProfile(true);
    try {
      const { selectedTheme, ...restProfile } = editFields;
      if (profile.id) {
        await api.updateProfile(profile.id, {
          username: restProfile.name,
          email: restProfile.email,
          bio: restProfile.bio,
          avatarUrl: restProfile.avatar,
          phone: restProfile.phone,
          birthday: restProfile.birthday,
          selectedTheme: selectedTheme,
          activePlugin: profile.activePlugin,
          activeDecoration: profile.activeDecoration,
          ...(editFields.password ? { newPassword: editFields.password } : {}),
        });
      }
      setProfile(prev => ({ ...prev, ...restProfile }));
      setTheme(selectedTheme as AnimeTheme);
    } catch (err) {
      console.error('Failed to sync profile with server:', err);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert("Invalid file format. Only images are permitted for avatar upload.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditFields(prev => ({ ...prev, avatar: reader.result as string }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
    localStorage.removeItem('encarto_has_session');
    setIsLoggedIn(false);
    setShowDropdown(false);
  };

  const handleSwitchDemo = async () => {
    const targetRole = profile.role === 'ADMIN' ? 'pilot' : 'admin';
    try {
      const res = await api.loginDemo(targetRole);
      if (res.user) {
        handleAuthSuccess(res.user);
        setShowDropdown(false);
      }
    } catch (err) {
      console.error('Failed to switch demo account:', err);
    }
  };

  const handlePurchase = (item: ShopItem) => {
    if (profile.ownedItems.includes(item.id)) {
      alert('You already own this item.');
      return;
    }
    if (profile.balance < item.price) {
      alert("Insufficient M3GA coins!");
      return;
    }
    setProfile(prev => ({
      ...prev,
      balance: prev.balance - item.price,
      ownedItems: [...prev.ownedItems, item.id]
    }));
    if (item.type === 'theme' && item.themeKey) {
      setTheme(item.themeKey);
      setEditFields(prev => ({ ...prev, selectedTheme: item.themeKey! }));
      if (profile.id) {
        api.updateProfile(profile.id, { selectedTheme: item.themeKey }).catch(err => {
          console.error('Failed to save selected theme:', err);
        });
      }
    }
    alert(`Successfully acquired ${item.name}!`);
  };

  const handleEquipTheme = (item: ShopItem) => {
    if (item.type !== 'theme' || !item.themeKey || !profile.ownedItems.includes(item.id)) return;
    setTheme(item.themeKey);
    setEditFields(prev => ({ ...prev, selectedTheme: item.themeKey! }));
    if (profile.id) {
      api.updateProfile(profile.id, { selectedTheme: item.themeKey }).catch(err => {
        console.error('Failed to save selected theme:', err);
      });
    }
  };

  const handleRegisterTournament = (tournament: Tournament) => {
    if (profile.balance < tournament.entryFee) {
      alert("Insufficient M3GA coins for entry fee!");
      return;
    }
    if (tournament.registeredPlayers.length >= tournament.maxPlayers) {
      alert("Deployment failed: Tournament slots are at maximum capacity.");
      return;
    }
    const ticketId = `ENC-${tournament.id}-${Math.floor(Math.random() * 9000) + 1000}`;
    const newTicket: Ticket = {
      id: ticketId,
      tournamentName: tournament.name,
      date: tournament.date,
      status: 'confirmed',
      price: tournament.entryFee,
      qrCode: ticketId
    };
    setTickets(prev => [...prev, newTicket]);
    setTournaments(prev => prev.map(t => 
      t.id === tournament.id 
        ? { ...t, registeredPlayers: [...t.registeredPlayers, profile.name] } 
        : t
    ));
    setProfile(prev => ({ ...prev, balance: prev.balance - tournament.entryFee }));
    const newNotification: Notification = {
      id: `n-${Date.now()}`,
      userId: profile.name,
      message: `You successfully registered for ${tournament.name}! Your ticket code is ${ticketId}`,
      type: 'success',
      category: 'system',
      timestamp: 'Just now',
      read: false
    };
    setNotifications(prev => [newNotification, ...prev]);
    return newTicket;
  };

  const handlePlayGame = (game: GameCardItem) => {
    const gameIdMap: Record<string, string> = {
      arena: 'encarto-mecha-strike',
      bike: 'cyber-stunt-bike',
      racing: 'neon-hypercar-gp',
      chess: 'quantum-cyber-chess',
      checkers: 'cyber-checkers-strike',
    };
    const mappedGameId = game.playableType ? gameIdMap[game.playableType] : undefined;
    if (mappedGameId) {
      setGuestLaunchConfig({
        gameId: mappedGameId,
        mode: 'BOT_DUEL',
        difficulty: 'NORMAL',
        botCount: 1,
        timestamp: Date.now(),
      });
      setActivePanel(PanelType.ARENA);
    } else {
      setActivePanel(PanelType.TOURNAMENTS);
    }
  };

  const handleClaimQuestReward = (questId: string, reward: number, xp: number) => {
    setProfile(prev => ({
      ...prev,
      balance: prev.balance + reward,
      exp: prev.exp + xp,
    }));
    const newNotification: Notification = {
      id: `quest-${Date.now()}`,
      userId: profile.name,
      message: `Quest reward claimed! Received +${reward} M3GA coins and +${xp} XP.`,
      type: 'success',
      category: 'system',
      timestamp: 'Just now',
      read: false,
    };
    setNotifications(prev => [newNotification, ...prev]);
  };

  const handleCreateTeam = () => {
    if (!newTeamData.name || !newTeamData.about) return;
    const teamId = `team-${Date.now()}`;
    const createdTeam: Team = {
      id: teamId,
      name: newTeamData.name,
      about: newTeamData.about,
      info: newTeamData.info || "Newly established Encarto squad.",
      image: newTeamData.image || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=400",
      leaderId: profile.name,
      members: [profile.name],
      memberCount: 1,
      joinRequests: []
    };
    setTeams([...teams, createdTeam]);
    setProfile({ ...profile, teamId: teamId, isLeader: true, team: createdTeam.name });
    setIsCreatingTeam(false);
    setNewTeamData({ name: '', about: '', info: '', image: '' });
  };

  const handleRequestToJoin = (teamId: string) => {
    setTeams(prev => prev.map(t => 
      t.id === teamId && !t.joinRequests.includes(profile.name)
        ? { ...t, joinRequests: [...t.joinRequests, profile.name] } 
        : t
    ));
    alert("Join request transmitted.");
  };

  const handleActionOnRequest = (teamId: string, requester: string, action: 'accept' | 'decline') => {
    setTeams(prev => prev.map(t => {
      if (t.id === teamId) {
        const updatedRequests = t.joinRequests.filter(r => r !== requester);
        if (action === 'accept') {
          return {
            ...t,
            members: [...t.members, requester],
            memberCount: t.memberCount + 1,
            joinRequests: updatedRequests
          };
        }
        return { ...t, joinRequests: updatedRequests };
      }
      return t;
    }));
  };

  const handleStartQuickBotMatch = (launchOptions?: any) => {
    setGuestLaunchConfig(launchOptions || {
      gameId: 'encarto-mecha-strike',
      mode: 'BOT_DUEL',
      difficulty: 'NORMAL',
      botCount: 1,
    });
    setGuestModeActive(true);
    setActivePanel(PanelType.ARENA);
  };

  const handleClaimAccount = () => {
    setAuthInitialMode('register');
    setShowAuth(true);
  };

  if (!isLoggedIn && !guestModeActive) {
    if (showAuth) {
      return (
        <ErrorBoundary>
          <React.Suspense fallback={<SectionLoader message="Loading Auth Terminal..." />}>
            <AuthPanel 
              onAuthSuccess={handleAuthSuccess} 
              onCancel={() => setShowAuth(false)} 
              initialMode={authInitialMode}
              initialUsername={guestProfile.gamertag}
            />
          </React.Suspense>
        </ErrorBoundary>
      );
    }
    return (
      <ErrorBoundary>
        <LandingPanel 
          onEnter={() => {
            setGuestModeActive(true);
            setActivePanel(PanelType.MAIN);
          }} 
          onPlayNow={handleStartQuickBotMatch}
          onOpenSettings={() => setShowSettings(true)}
          onAdminAccess={() => { 
            setAdminBackdoor(true);
            setAuthInitialMode('login');
            setShowAuth(true);
          }} 
          onDemoLogin={async (role = 'player') => {
            try {
              const res = await api.loginDemo(role === 'admin' ? 'admin' : 'pilot');
              if (res.user) {
                handleAuthSuccess(res.user);
              }
            } catch (e) {
              console.error('Demo login error:', e);
            }
          }}
        />
        <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
      </ErrorBoundary>
    );
  }

  const morePanels: PanelType[] = [PanelType.TOURNAMENTS, PanelType.FIXTURES, PanelType.STREAMING, PanelType.BLOG, PanelType.STORE, PanelType.TICKETS, PanelType.ORDERS, PanelType.TEAMS, PanelType.NOTIFICATIONS, PanelType.HALL_OF_FAME, PanelType.CHAT, PanelType.PVP, PanelType.ABOUT, PanelType.ORGANIZER, PanelType.SYSTEM_ADMIN];
  const isMoreActive = morePanels.includes(activePanel);
  const myTeam = profile.teamId ? teams.find(t => t.id === profile.teamId) || null : null;
  const hasOrganizerRole = profile.ownedItems.includes('role-organizer');

  const handleMobileTabSelect = (tab: 'lobby' | 'arena' | 'tournaments' | 'wallet' | 'more') => {
    if (tab === 'lobby') {
      setActivePanel(PanelType.MAIN);
      setShowMoreMenu(false);
    } else if (tab === 'arena') {
      setActivePanel(PanelType.ARENA);
      setShowMoreMenu(false);
    } else if (tab === 'tournaments') {
      setActivePanel(PanelType.TOURNAMENTS);
      setShowMoreMenu(false);
    } else if (tab === 'wallet') {
      setActivePanel(PanelType.ADMIN);
      setProfileTab('wallet');
      setShowMoreMenu(false);
    } else if (tab === 'more') {
      setShowMoreMenu(prev => !prev);
    }
  };

  const handleSelectPanel = (panel: PanelType, tab?: any) => {
    setActivePanel(panel);
    if (tab) setProfileTab(tab);
    setShowMoreMenu(false);
  };

  return (
    <div className={`flex flex-col h-screen overflow-hidden bg-gradient-to-b from-[#07051a] via-[#0b0b2b] to-[#07051a] text-[#f5f3ff] ${activeIsMobile ? 'mobile-viewport-shell' : 'desktop-viewport-shell'} relative`}>
      {/* Ambient Twinkling Stardust Background */}
      <StardustBackground />
      
      {/* Top Navigation Bar with Glowing Light Purple / Neon Blue Esports Vibe */}
      <header className={`px-2.5 sm:px-6 py-2 sm:py-2.5 flex justify-between items-center gap-2 glass-panel sticky top-0 z-[120] border-b border-purple-500/25 bg-[#0b0b2b]/90 backdrop-blur-xl shadow-[0_4px_30px_rgba(7,5,26,0.8)] w-full max-w-full ${isMatchRunning ? 'hidden' : ''}`}>
        <div className="flex items-center gap-1.5 sm:gap-3 cursor-pointer group shrink-0 min-w-0" onClick={() => setActivePanel(PanelType.MAIN)}>
          <LogoComponent className="w-7 h-7 sm:w-10 sm:h-10 shrink-0" />
          <div className="min-w-0">
            <h1 className="anime-title text-sm sm:text-2xl tracking-wider uppercase flex items-center gap-1.5 sm:gap-2">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-fuchsia-200 to-cyan-300 drop-shadow-[0_0_15px_rgba(192,132,252,0.7)] truncate">
                ENCARTO
              </span> 
              <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950/90 text-cyan-300 border border-purple-400/50 shadow-[0_0_12px_rgba(192,132,252,0.5)] shrink-0">
                ESPORTS OS
              </span>
            </h1>
          </div>
        </div>

        {/* Center / Right Control Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          
          {/* Device Layout Mode Selector (Desktop / Mobile / Auto) */}
          <div className="hidden lg:flex items-center bg-[#070518]/90 p-1 rounded-xl border border-purple-500/30 text-xs font-bold shadow-[inset_0_1px_4px_rgba(0,0,0,0.6)]">
            <button 
              onClick={() => setDeviceMode('auto')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                deviceMode === 'auto' 
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-[0_0_14px_rgba(168,85,247,0.5)]' 
                  : 'text-zinc-400 hover:text-white'
              }`}
              title="Auto-detects based on screen width"
            >
              <Cpu size={13} className="text-cyan-300" />
              <span>Auto ({isDetectedMobile ? 'Mobile' : 'Desktop'})</span>
            </button>
            <button 
              onClick={() => setDeviceMode('desktop')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                deviceMode === 'desktop' 
                  ? 'bg-cyan-500 text-black font-extrabold shadow-[0_0_14px_rgba(6,182,212,0.6)]' 
                  : 'text-zinc-400 hover:text-cyan-300'
              }`}
            >
              <Laptop size={13} />
              <span>Desktop</span>
            </button>
            <button 
              onClick={() => setDeviceMode('mobile')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                deviceMode === 'mobile' 
                  ? 'bg-purple-600 text-white font-extrabold shadow-[0_0_14px_rgba(168,85,247,0.6)]' 
                  : 'text-zinc-400 hover:text-purple-300'
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile UI</span>
            </button>
          </div>

          {/* M3GA Coin Balance with animated count-up when it changes */}
          <AnimatedBalance 
            balance={profile.balance} 
            onClick={() => { setActivePanel(PanelType.ADMIN); setProfileTab('wallet'); }} 
          />

          {/* Hall of Fame quick button (hidden on mobile, accessible via bottom nav/profile) */}
          <button 
            onClick={() => setActivePanel(PanelType.HALL_OF_FAME)}
            className={`hidden sm:flex p-2 rounded-full border transition-all cursor-pointer min-h-[44px] min-w-[44px] items-center justify-center ${
              activePanel === PanelType.HALL_OF_FAME 
                ? 'bg-purple-600/80 border-purple-400 text-cyan-200 shadow-[0_0_15px_rgba(168,85,247,0.5)]' 
                : 'bg-purple-950/40 border-purple-500/25 text-purple-300 hover:text-cyan-200 hover:border-cyan-400/50'
            }`}
            title="Hall of Fame"
            aria-label="Hall of Fame"
          >
            <BookOpen size={18} />
          </button>

          {/* Settings & Data Saver quick button (hidden on mobile, accessible via More menu) */}
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className={`hidden sm:flex p-2 rounded-full border transition-all cursor-pointer min-h-[44px] min-w-[44px] items-center justify-center relative ${
              dataSaverActive
                ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-300'
                : 'bg-purple-950/40 border-purple-500/25 text-purple-300 hover:text-cyan-200 hover:border-cyan-400/50'
            }`}
            title="Game Settings & Mobile Controls"
            aria-label="Open Settings"
          >
            <Settings size={18} />
          </button>

          {/* Notifications Bell */}
          <div className="relative shrink-0" ref={headerNotificationRef}>
            <button 
              onClick={() => setShowHeaderNotifications(!showHeaderNotifications)} 
              className="w-9 h-9 sm:min-h-[44px] sm:min-w-[44px] p-1.5 sm:p-2 bg-purple-950/40 rounded-full border border-purple-500/25 hover:border-cyan-400/40 hover:bg-purple-900/40 transition-all relative cursor-pointer flex items-center justify-center"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={16} className="sm:w-[18px] sm:h-[18px] text-purple-300 hover:text-cyan-300" />
              {unreadNotificationsCount > 0 && (
                <div className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] bg-gradient-to-r from-purple-600 to-cyan-500 rounded-full border-2 border-[#07051a] flex items-center justify-center px-1 shadow-[0_0_8px_rgba(56,189,248,0.8)]">
                   <span className="text-[8px] sm:text-[9px] font-black text-white">{unreadNotificationsCount}</span>
                </div>
              )}
            </button>
            {showHeaderNotifications && (
              <div className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-3 sm:w-80 glass-panel rounded-2xl border border-purple-500/40 shadow-2xl py-2 overflow-hidden animate-in slide-in-from-top-2 duration-200 z-[130]">
                <div className="px-4 py-2 border-b border-purple-500/20 mb-1 flex justify-between items-center">
                  <p className="text-[10px] font-black text-cyan-300 uppercase tracking-widest">Recent Activity</p>
                  <button onClick={() => { setActivePanel(PanelType.NOTIFICATIONS); setShowHeaderNotifications(false); }} className="text-[8px] font-black text-purple-400 uppercase hover:text-white cursor-pointer">See All</button>
                </div>
                <div className="max-h-64 overflow-y-auto custom-scrollbar">
                  {notifications.slice(0, 5).map(n => (
                    <div key={n.id} className={`px-4 py-3 hover:bg-purple-950/30 border-b border-purple-500/15 last:border-0 ${!n.read ? 'bg-purple-900/20' : ''}`}>
                      <p className="text-[10px] font-bold text-white break-words">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Demo Pilot / Admin Pill */}
          {profile.id?.startsWith('demo-') && (
            <div className="hidden xl:flex items-center gap-2 px-3 py-1 bg-purple-950/60 border border-cyan-400/40 rounded-full shadow-[0_0_12px_rgba(6,182,212,0.3)]">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-[10px] font-black text-cyan-200 tracking-wider uppercase font-mono">
                {profile.role === 'ADMIN' ? 'DEMO COMMANDER' : 'DEMO PILOT'}
              </span>
            </div>
          )}

          {/* Guest Mode Indicator & Quick Claim Account Button */}
          {!isLoggedIn && (
            <div className="hidden md:flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-950/70 border border-cyan-400/40 rounded-full text-xs font-bold text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>Guest: <strong className="font-mono text-white">{guestProfile.gamertag}</strong></span>
              </div>
              <button
                onClick={handleClaimAccount}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.35)] transition-all cursor-pointer min-h-[44px]"
              >
                <Zap size={13} className="text-yellow-300 fill-yellow-300" />
                <span>Claim Account</span>
              </button>
            </div>
          )}

          {/* Profile Dropdown with Glowing Ring Avatar */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button 
              onClick={() => setShowDropdown(!showDropdown)} 
              className="flex items-center gap-1 group p-0.5 rounded-full hover:bg-purple-950/40 transition-all cursor-pointer min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] justify-center"
              aria-label="Profile Menu"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full p-[2px] bg-gradient-to-tr from-[#a855f7] to-[#3b82f6] ring-2 ring-[#a855f7] shadow-[0_0_16px_#c084fc] group-hover:shadow-[0_0_24px_#c084fc] overflow-hidden flex items-center justify-center transition-all duration-300 shrink-0">
                <img src={profile.avatar} alt="Profile" className="w-full h-full object-cover rounded-full" />
              </div>
              <ChevronDown size={13} className={`text-purple-300 group-hover:text-cyan-300 transition-transform shrink-0 ${showDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-60 sm:w-64 max-w-[calc(100vw-1.5rem)] glass-panel rounded-2xl border border-purple-500/40 shadow-2xl py-2 overflow-hidden animate-in slide-in-from-top-2 duration-200 z-[130]">
                {profile.id?.startsWith('demo-') && (
                  <>
                    <div className="px-4 py-1.5 border-b border-purple-500/20 bg-cyan-950/30 flex items-center justify-between">
                      <span className="text-[9px] font-black text-cyan-300 uppercase tracking-widest">
                        {profile.role === 'ADMIN' ? 'Commander (Admin)' : 'Pilot (Player)'}
                      </span>
                      <span className="text-[8px] font-bold text-cyan-400 font-mono px-1.5 py-0.5 rounded bg-cyan-500/20">DEMO</span>
                    </div>
                    <DropdownItem 
                      icon={<Zap size={16} />} 
                      label={`Switch to ${profile.role === 'ADMIN' ? 'Pilot (Player)' : 'Commander (Admin)'}`} 
                      onClick={handleSwitchDemo} 
                      color="text-cyan-300" 
                    />
                    <div className="h-px bg-purple-500/20 my-1" />
                  </>
                )}
                <div className="px-4 py-2 border-b border-purple-500/20 mb-1">
                  <p className="text-[9px] font-black text-cyan-300 uppercase tracking-[0.2em]">Quick Navigation</p>
                </div>
                <DropdownItem icon={<BookOpen size={16} />} label="Hall of Fame" onClick={() => { setActivePanel(PanelType.HALL_OF_FAME); setShowDropdown(false); }} />
                <DropdownItem icon={<Settings size={16} />} label="System & Touch Settings" onClick={() => { setShowSettings(true); setShowDropdown(false); }} />
                <DropdownItem icon={<UserIcon size={16} />} label="Profile Settings" onClick={() => { setActivePanel(PanelType.ADMIN); setProfileTab('identity'); setShowDropdown(false); }} />
                <DropdownItem icon={<Settings size={16} />} label="Account Management" onClick={() => { setActivePanel(PanelType.ADMIN); setProfileTab('account'); setShowDropdown(false); }} />
                <DropdownItem icon={<Wallet size={16} />} label="Wallet & Billing" onClick={() => { setActivePanel(PanelType.ADMIN); setProfileTab('wallet'); setShowDropdown(false); }} />
                <div className="h-px bg-purple-500/20 my-1" />
                <DropdownItem icon={<Info size={16} />} label="About Encarto" onClick={() => { setActivePanel(PanelType.ABOUT); setShowDropdown(false); }} />
                <DropdownItem icon={<TicketIcon size={16} />} label="Passes" onClick={() => { setActivePanel(PanelType.TICKETS); setShowDropdown(false); }} />
                <DropdownItem icon={<ShoppingBag size={16} />} label="Orders" onClick={() => { setActivePanel(PanelType.ORDERS); setShowDropdown(false); }} />
                <div className="h-px bg-purple-500/20 my-1" />
                {!isLoggedIn ? (
                  <>
                    <DropdownItem icon={<Zap size={16} />} label="Claim Account" onClick={handleClaimAccount} color="text-cyan-300" />
                    <DropdownItem icon={<LogOut size={16} />} label="Exit to Landing" onClick={() => { setGuestModeActive(false); setShowDropdown(false); }} color="text-amber-400" />
                  </>
                ) : (
                  <DropdownItem icon={<LogOut size={16} />} label="Logout" onClick={handleLogout} color="text-rose-400" />
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Layout (Desktop Sidebar on Left + Content Viewport) */}
      <div className="flex-1 flex overflow-hidden relative w-full max-w-full">
        {/* Desktop Left Sidebar Rail (72px expanding to 240px with labels on hover) */}
        {!activeIsMobile && (
          <DesktopSidebar 
            activePanel={activePanel} 
            profileTab={profileTab} 
            onSelectPanel={handleSelectPanel} 
            profile={profile} 
            hasOrganizerRole={hasOrganizerRole} 
          />
        )}

        {/* Main Content Viewport */}
        <main className={`flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar ${
          isMatchRunning
            ? 'w-full p-0 max-w-none'
            : activeIsMobile 
              ? 'max-w-md mx-auto w-full px-3 sm:px-4 pt-3 sm:pt-4 pb-28' 
              : 'w-full px-3.5 sm:px-6 py-4 sm:py-6 pb-16 max-w-7xl mx-auto'
        }`}>
          {/* Mobile View Indicator Banner if manually forced */}
          {deviceMode !== 'auto' && (
            <div className="mb-4 px-3.5 py-2 bg-violet-500/10 border border-violet-500/20 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-violet-300">
              <span>Viewing in <strong>{deviceMode.toUpperCase()}</strong> mode.</span>
              <button onClick={() => setDeviceMode('auto')} className="underline font-bold hover:text-white cursor-pointer">Reset to Auto</button>
            </div>
          )}

          {/* Page transition: 200ms fade plus 12px slide-up between sections */}
          <ErrorBoundary>
            <React.Suspense fallback={<SectionLoader message="Loading Station Module..." />}>
              <div key={activePanel} className="page-transition-enter w-full max-w-full min-w-0">

        {activePanel === PanelType.MAIN && (
          <LobbyPanel 
            profile={profile} 
            myTeam={myTeam} 
            upcomingTournaments={tournaments} 
            hallOfFame={MOCK_HALL_OF_FAME}
            blogPosts={BLOG_POSTS}
            fixtures={MATCH_FIXTURES}
            shopItems={SHOP_ITEMS}
            streams={MOCK_STREAMS}
            tickets={tickets}
            onPanelChange={setActivePanel} 
            onWalletTab={() => { setActivePanel(PanelType.ADMIN); setProfileTab('wallet'); }} 
            onRegisterTournament={handleRegisterTournament}
            onPlayGame={handlePlayGame}
            onClaimQuestReward={handleClaimQuestReward}
          />
        )}
        {activePanel === PanelType.TEAMS && <TeamsPanel myTeam={myTeam} profile={profile} teams={teams} teamSearchQuery={teamSearchQuery} setTeamSearchQuery={setTeamSearchQuery} isCreatingTeam={isCreatingTeam} setIsCreatingTeam={setIsCreatingTeam} newTeamData={newTeamData} setNewTeamData={setNewTeamData} handleCreateTeam={handleCreateTeam} handleRequestToJoin={handleRequestToJoin} handleActionOnRequest={handleActionOnRequest} />}
        {activePanel === PanelType.NOTIFICATIONS && <NotificationsPanel notifications={notifications} notifFilter={notifFilter} setNotifFilter={setNotifFilter} markAllRead={() => {}} deleteNotification={() => {}} />}
        {activePanel === PanelType.ADMIN && (
          <ProfilePanel 
            profile={profile} 
            setProfile={setProfile}
            editFields={editFields} 
            setEditFields={setEditFields} 
            profileTab={profileTab} 
            setProfileTab={setProfileTab} 
            isUpdatingProfile={isUpdatingProfile} 
            handleSaveProfile={handleSaveProfile} 
            onAvatarClick={() => fileInputRef.current?.click()} 
            onDeposit={() => {}} 
            onWithdraw={() => {}} 
            activeTheme={theme}
            setTheme={setTheme}
          />
        )}
        {activePanel === PanelType.TOURNAMENTS && (
          loadingPanels[PanelType.TOURNAMENTS] ? <SectionLoader message="Scanning Arena Records..." /> : 
          <TournamentsPanel tournaments={tournaments} onRegister={handleRegisterTournament} tickets={tickets} profile={profile} />
        )}
        {activePanel === PanelType.STORE && (
          loadingPanels[PanelType.STORE] ? <SectionLoader message="Opening Armory Vault..." /> : 
          <StorePanel items={SHOP_ITEMS} profile={profile} onPurchase={handlePurchase} onEquip={handleEquipTheme} />
        )}
        {activePanel === PanelType.HALL_OF_FAME && (
          loadingPanels[PanelType.HALL_OF_FAME] ? <SectionLoader message="Recalling Legends..." /> : 
          <HallOfFamePanel />
        )}
        {activePanel === PanelType.CHAT && <ChatPanel profile={profile} myTeam={myTeam} />}
        {activePanel === PanelType.PVP && <PvPPanel profile={profile} />}
        {activePanel === PanelType.ARENA && (
          <ArenaGameHub
            profile={profile}
            onBackToMain={() => {
              if (!isLoggedIn) {
                setGuestModeActive(false);
              } else {
                setActivePanel(PanelType.MAIN);
              }
            }}
            onClaimAccount={handleClaimAccount}
            onRunningStateChange={setIsMatchRunning}
            isGuest={!isLoggedIn}
            initialLaunch={guestLaunchConfig}
          />
        )}
        {activePanel === PanelType.ABOUT && <AboutPanel />}
        {activePanel === PanelType.ORGANIZER && hasOrganizerRole && <OrganizerPanel profile={profile} />}
        {activePanel === PanelType.STREAMING && <StreamingPanel streams={MOCK_STREAMS} />}
        {activePanel === PanelType.BLOG && <BlogPanel posts={BLOG_POSTS} />}
        {activePanel === PanelType.FIXTURES && <FixturesPanel fixtures={MATCH_FIXTURES} profile={profile} />}
        {activePanel === PanelType.SYSTEM_ADMIN && profile.isSystemAdmin && <SystemAdminPanel />}

        {activePanel === PanelType.TICKETS && (
          loadingPanels[PanelType.TICKETS] ? <SectionLoader message="Validating Deployment Clearances..." /> :
          <div className="max-w-6xl mx-auto pb-12">
            <DigitalPasses tickets={tickets} />
          </div>
        )}

        {activePanel === PanelType.ORDERS && (
          <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 animate-in slide-in-from-bottom-4 duration-300 pb-12">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
              <div>
                <h2 className="anime-title text-2xl sm:text-4xl text-white uppercase tracking-tight">Gear Orders</h2>
                <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.2em]">Tracking your merchandise deliveries</p>
              </div>
            </header>
            <div className="space-y-4 sm:space-y-6">
              {MOCK_ORDERS.map(order => (
                <div key={order.id} className="glass-panel p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6 hover:border-primary/20 transition-all">
                  <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0 w-full">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 bg-white/5 rounded-2xl flex items-center justify-center text-primary border border-white/10 shadow-inner shrink-0">
                      <ShoppingBag size={24} className="sm:w-8 sm:h-8" />
                    </div>
                    <div className="space-y-1 min-w-0 flex-1">
                      <h4 className="text-base sm:text-lg font-black text-white uppercase tracking-tight truncate">{order.itemName}</h4>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{order.id}</span>
                        <span className="w-1 h-1 rounded-full bg-white/10" />
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{order.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 sm:gap-8 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-white/5">
                    <div className="flex flex-col items-start md:items-end">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Status</p>
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-[8px] font-black uppercase tracking-widest bg-blue-500/10 border-blue-500/20 text-blue-400">
                        <Truck size={10}/>{order.status}
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Price</p>
                      <span className="text-base sm:text-xl font-black text-white uppercase font-mono tabular-nums">{order.price} <span className="text-[10px] text-primary">M3GA</span></span>
                    </div>
                    <button className="p-2.5 sm:p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/10 shrink-0">
                      <ExternalLink size={16} className="text-gray-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
              </div>
            </React.Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Floating Bottom Tab Bar on Mobile (under 768px or activeIsMobile) */}
      {activeIsMobile && !isMatchRunning && (
        <MobileNav 
          activePanel={activePanel}
          profileTab={profileTab}
          onSelectTab={handleMobileTabSelect}
          onSelectPanel={handleSelectPanel}
          showMoreSheet={showMoreMenu}
          setShowMoreSheet={setShowMoreMenu}
          profile={profile}
          hasOrganizerRole={hasOrganizerRole}
        />
      )}

      {/* Claim Account / Auth Modal for Guest Players */}
      {showAuth && guestModeActive && (
        <div className="fixed inset-0 z-[150] bg-black/90 backdrop-blur-xl flex items-center justify-center p-3 animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg my-auto">
            <React.Suspense fallback={<SectionLoader message="Loading Auth Terminal..." />}>
              <AuthPanel 
                onAuthSuccess={handleAuthSuccess} 
                onCancel={() => setShowAuth(false)} 
                initialMode={authInitialMode}
                initialUsername={guestProfile.gamertag}
              />
            </React.Suspense>
          </div>
        </div>
      )}

      {/* Global Settings & Data Saver Modal */}
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileChange} accept="image/*" />
    </div>
  );
};

export default App;
