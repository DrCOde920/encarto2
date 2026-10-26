import React, { useState } from 'react';
import {
  ArrowRight, 
  ArrowUpRight, 
  Clock, 
  Gamepad2, 
  Newspaper, 
  Radio,
  ShieldAlert, 
  Sparkles, 
  Swords, 
  Trophy, 
  Users, 
  Zap,
  Play,
  Sliders,
  ChevronDown,
  ChevronUp,
  Check,
  Bot,
  RotateCcw
} from 'lucide-react';
import { BLOG_POSTS, UPCOMING_TOURNAMENTS, MATCH_FIXTURES } from './mockData.ts';
import { LogoComponent } from './components.tsx';
import { getOrCreateGuestProfile, getLastGameSession, GameSession } from './guestManager.ts';

interface LandingPanelProps {
  onEnter: () => void;
  onAdminAccess: () => void;
  onDemoLogin?: (role?: 'player' | 'admin') => void;
  onPlayNow?: (options?: {
    gameId?: string;
    mode?: any;
    difficulty?: 'EASY' | 'NORMAL' | 'HARD';
    botCount?: number;
  }) => void;
  onOpenSettings?: () => void;
}

const AVAILABLE_GAMES = [
  { id: 'encarto-mecha-strike', name: 'Encarto Mecha Strike', genre: 'Action Arena (Most Popular)', defaultMode: 'BOT_DUEL' },
  { id: 'cyber-stunt-bike', name: 'Cyber Stunt Bike Trials', genre: 'Physics Trials', defaultMode: 'BOT_DUEL' },
  { id: 'neon-hypercar-gp', name: 'Neon Hypercar Grand Prix', genre: 'Circuit Racing', defaultMode: 'BOT_DUEL' },
  { id: 'quantum-cyber-chess', name: 'Quantum Cyber Chess', genre: 'Tactical Elo Mind Duel', defaultMode: 'BOT_DUEL' },
  { id: 'cyber-checkers-strike', name: 'Cyber Checkers Strike', genre: 'Rapid Blitz Tactics', defaultMode: 'BOT_DUEL' },
];

const LandingPanel: React.FC<LandingPanelProps> = ({ 
  onEnter, 
  onAdminAccess, 
  onDemoLogin,
  onPlayNow,
  onOpenSettings,
}) => {
  const [secretCounter, setSecretCounter] = useState(0);
  const [guestProfile] = useState(() => getOrCreateGuestProfile());
  const [lastSession] = useState<GameSession | null>(() => getLastGameSession());

  // Advanced Custom Match Setup Toggle
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState('encarto-mecha-strike');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'EASY' | 'NORMAL' | 'HARD'>('NORMAL');
  const [selectedMode, setSelectedMode] = useState<'BOT_DUEL' | 'BOT_SKIRMISH' | 'PRACTICE_DUMMY'>('BOT_DUEL');

  const featuredTournament = UPCOMING_TOURNAMENTS[0];
  const pulseCards = [
    { icon: <Trophy size={19} />, title: 'Compete', copy: 'Enter tournaments, climb brackets, and make every match count.', tone: 'violet' },
    { icon: <Users size={19} />, title: 'Find your squad', copy: 'Build a team with players who share your ambition.', tone: 'blue' },
    { icon: <Zap size={19} />, title: 'Level up', copy: 'Track your progress and turn wins into a reputation.', tone: 'violet' },
    { icon: <Radio size={19} />, title: 'Stay in the loop', copy: 'Follow fixtures, community news, and the next big event.', tone: 'blue' },
  ];

  const handleLaunchDefaultBotMatch = () => {
    if (onPlayNow) {
      onPlayNow({
        gameId: 'encarto-mecha-strike',
        mode: 'BOT_DUEL',
        difficulty: 'NORMAL',
        botCount: 1,
      });
    } else {
      onEnter();
    }
  };

  const handleLaunchCustomBotMatch = () => {
    if (onPlayNow) {
      onPlayNow({
        gameId: selectedGameId,
        mode: selectedMode,
        difficulty: selectedDifficulty,
        botCount: selectedMode === 'BOT_SKIRMISH' ? 2 : 1,
      });
    } else {
      onEnter();
    }
  };

  const handleResumeLastSession = () => {
    if (!lastSession) return;
    if (onPlayNow) {
      onPlayNow({
        gameId: lastSession.gameId,
        mode: lastSession.mode,
        difficulty: lastSession.difficulty,
        botCount: lastSession.botCount,
      });
    } else {
      onEnter();
    }
  };

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-hidden text-white pb-16">
      {/* Sticky App Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#080814]/90 backdrop-blur-xl w-full max-w-full">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 py-2.5 sm:py-3.5 md:px-8">
          <button
            onClick={onEnter}
            className="flex items-center gap-2 sm:gap-2.5 rounded-xl text-left shrink-0 min-w-0 cursor-pointer"
            aria-label="Enter Encarto"
          >
            <LogoComponent className="h-7 w-7 sm:h-9 sm:w-9 shrink-0" />
            <span className="anime-title text-base sm:text-xl tracking-tight md:text-2xl whitespace-nowrap">
              ENCARTO<span className="text-cyan-400">.</span>
            </span>
          </button>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-400 md:flex" aria-label="Main navigation">
            <a href="#discover" className="transition hover:text-white whitespace-nowrap">Discover</a>
            <a href="#tournaments" className="transition hover:text-white whitespace-nowrap">Tournaments</a>
            <a href="#community" className="transition hover:text-white whitespace-nowrap">Community</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Auto-Generated Guest Gamertag Pill (Desktop/Tablet) */}
            <div className="hidden lg:inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-950/40 px-3 py-1.5 text-xs font-bold text-cyan-200 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <span>Guest: <strong className="text-white font-mono">{guestProfile.gamertag}</strong></span>
            </div>

            <button 
              onClick={() => onDemoLogin ? onDemoLogin('player') : onEnter()}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-black text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.25)] transition hover:border-cyan-300 hover:bg-cyan-900/60 hover:text-white cursor-pointer min-h-[38px] sm:min-h-[40px] whitespace-nowrap shrink-0"
            >
              <Zap size={12} className="fill-cyan-400 text-cyan-400 shrink-0" />
              <span>Demo</span>
            </button>
            {onOpenSettings && (
              <button
                type="button"
                aria-label="Open Settings"
                onClick={onOpenSettings}
                className="inline-flex h-[38px] w-[38px] sm:min-h-[40px] sm:min-w-[40px] items-center justify-center rounded-xl border border-purple-500/30 bg-purple-950/50 p-1.5 sm:p-2 text-purple-200 transition hover:border-cyan-400/50 hover:text-white cursor-pointer shrink-0"
                title="Settings & Data Saver"
              >
                <Sliders size={15} />
              </button>
            )}
            <button 
              onClick={onEnter} 
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-violet-300/30 bg-violet-400/10 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-sm font-bold text-violet-100 transition hover:border-violet-200/70 hover:bg-violet-400/20 cursor-pointer min-h-[38px] sm:min-h-[40px] whitespace-nowrap shrink-0"
            >
              <span>Sign in</span>
              <ArrowUpRight size={13} className="shrink-0" />
            </button>
          </div>
        </div>

        {/* Mobile Quick Navigation Strip (Visible below 768px) */}
        <nav
          className="flex md:hidden items-center justify-between gap-2 border-t border-white/[0.06] bg-[#0a0a1a]/95 px-3 py-1.5 text-[11px] font-bold text-slate-300 overflow-x-auto no-scrollbar"
          aria-label="Mobile quick navigation"
        >
          <div className="flex items-center gap-4 shrink-0">
            <a href="#discover" className="py-1 hover:text-cyan-300 transition whitespace-nowrap">Discover</a>
            <a href="#tournaments" className="py-1 hover:text-cyan-300 transition whitespace-nowrap">Tournaments</a>
            <a href="#community" className="py-1 hover:text-cyan-300 transition whitespace-nowrap">Community</a>
          </div>
          <span className="text-[10px] font-mono text-cyan-300 truncate max-w-[130px] shrink-0">
            {guestProfile.gamertag}
          </span>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute -left-48 top-10 -z-10 h-[22rem] sm:h-[34rem] w-[22rem] sm:w-[34rem] rounded-full bg-violet-700/20 blur-[110px]" />
        <div className="pointer-events-none absolute -right-32 top-24 -z-10 h-[20rem] sm:h-[30rem] w-[20rem] sm:w-[30rem] rounded-full bg-sky-500/15 blur-[100px]" />

        <div className="mx-auto grid max-w-7xl items-center gap-8 sm:gap-12 px-3.5 sm:px-6 py-7 sm:py-12 md:px-8 lg:grid-cols-[1.1fr_.9fr] lg:py-20">
          <div className="relative z-10 text-left min-w-0">
            {/* Gamertag Status Tag */}
            <div className="mb-4 sm:mb-5 inline-flex flex-wrap items-center gap-1.5 sm:gap-2 rounded-2xl sm:rounded-full border border-cyan-400/30 bg-cyan-950/50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider sm:tracking-[0.16em] text-cyan-200 sm:text-xs shadow-[0_0_15px_rgba(6,182,212,0.2)] max-w-full">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
              </span>
              <span className="truncate max-w-full">
                Playing as <strong className="text-white font-mono">{guestProfile.gamertag}</strong> (Guest Mode)
              </span>
            </div>

            {/* "Continue where you left off" Banner on return visits */}
            {lastSession && (
              <div className="mb-5 flex flex-col xs:flex-row xs:items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-cyan-950/80 via-[#101035] to-purple-950/80 p-3.5 sm:px-4 shadow-[0_0_25px_rgba(6,182,212,0.25)] animate-fade-in">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 shrink-0">
                    <RotateCcw size={18} className="animate-spin-slow" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 block">Continue Where You Left Off</span>
                    <p className="text-xs sm:text-sm font-black text-white truncate">{lastSession.gameTitle} • {lastSession.difficulty} Difficulty</p>
                  </div>
                </div>
                <button
                  onClick={handleResumeLastSession}
                  className="w-full xs:w-auto px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-heading font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-cyan-400/30 cursor-pointer shrink-0 text-center"
                >
                  Resume Match
                </button>
              </div>
            )}

            <h1 className="max-w-3xl text-3xl sm:text-6xl md:text-7xl font-black leading-[1.02] tracking-[-0.04em] break-words">
              PLAY HARD.
              <span className="mt-1.5 sm:mt-2 block bg-gradient-to-r from-violet-300 via-cyan-400 to-sky-300 bg-clip-text text-transparent">
                RISE HIGHER.
              </span>
            </h1>

            <p className="mt-4 sm:mt-6 max-w-xl text-sm sm:text-lg leading-6 sm:leading-7 text-slate-300/90">
              One home for competitive gaming. Launch straight into combat with no sign-up needed. Defeat the AI bots, earn XP, and claim your legacy.
            </p>

            {/* Zero-Friction Primary Action Cluster */}
            <div className="mt-6 sm:mt-8 flex flex-col gap-2.5 sm:gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button 
                data-start="true"
                onClick={handleLaunchDefaultBotMatch}
                className="group relative inline-flex w-full sm:w-auto min-h-[54px] sm:min-h-16 items-center justify-between sm:justify-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 px-4 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-black tracking-wider text-white shadow-[0_0_35px_rgba(6,182,212,0.45)] transition-all hover:-translate-y-0.5 hover:shadow-[0_0_45px_rgba(168,85,247,0.55)] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white group-hover:scale-110 transition-transform">
                    <Play size={16} className="fill-white" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block text-[10px] sm:text-xs uppercase tracking-widest text-cyan-200 truncate">Zero Signup Required</span>
                    <span className="block text-sm sm:text-base font-black tracking-wider text-white leading-tight truncate">PLAY NOW (1V1 BOT)</span>
                  </div>
                </div>
                <ArrowRight size={18} className="shrink-0 transition group-hover:translate-x-1 text-cyan-200" />
              </button>

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className={`inline-flex min-h-[48px] sm:min-h-16 items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                    showAdvanced
                      ? 'border-cyan-400/60 bg-cyan-950/70 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
                      : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-violet-300/40 hover:bg-white/[0.08]'
                  }`}
                >
                  <Sliders size={14} className={`shrink-0 ${showAdvanced ? 'text-cyan-400' : 'text-slate-400'}`} />
                  <span className="truncate">Setup</span>
                  {showAdvanced ? <ChevronUp size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
                </button>

                <button 
                  onClick={onEnter}
                  className="inline-flex min-h-[48px] sm:min-h-16 items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold text-slate-300 transition hover:bg-white/[0.07] hover:text-white cursor-pointer whitespace-nowrap"
                >
                  <span className="truncate">Browse Station</span>
                  <ArrowUpRight size={14} className="shrink-0" />
                </button>
              </div>
            </div>

            {/* Advanced Custom Match Setup Drawer */}
            {showAdvanced && (
              <div className="mt-4 sm:mt-5 rounded-2xl border border-cyan-400/40 bg-[#0c0d29]/95 p-4 sm:p-5 shadow-[0_0_30px_rgba(6,182,212,0.25)] animate-in slide-in-from-top-3 duration-200">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 mb-4">
                  <div className="flex items-center gap-2 text-xs font-black uppercase text-cyan-300 tracking-wider">
                    <Bot size={16} className="shrink-0" />
                    <span>Configure Quick Match</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Pilot: {guestProfile.gamertag}
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {/* Game Selector */}
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">
                      Select Game
                    </label>
                    <select
                      value={selectedGameId}
                      onChange={(e) => setSelectedGameId(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-black/60 px-3 py-2.5 text-xs font-bold text-white focus:border-cyan-400 focus:outline-none"
                    >
                      {AVAILABLE_GAMES.map((g) => (
                        <option key={g.id} value={g.id} className="bg-slate-900 text-white">
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Difficulty Selector */}
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">
                      Bot Difficulty
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['EASY', 'NORMAL', 'HARD'] as const).map((diff) => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setSelectedDifficulty(diff)}
                          className={`py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${
                            selectedDifficulty === diff
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mode Selector */}
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">
                      Match Mode
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedMode('BOT_DUEL')}
                        className={`py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${
                          selectedMode === 'BOT_DUEL'
                            ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                            : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                      >
                        1v1 Duel
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMode('BOT_SKIRMISH')}
                        className={`py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${
                          selectedMode === 'BOT_SKIRMISH'
                            ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                            : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                      >
                        Skirmish
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMode('PRACTICE_DUMMY')}
                        className={`py-2 rounded-xl text-[10px] font-black uppercase border transition-all ${
                          selectedMode === 'PRACTICE_DUMMY'
                            ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                            : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                      >
                        Dummy
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleLaunchCustomBotMatch}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:from-cyan-400 hover:to-blue-500 transition-all shadow-md shadow-cyan-500/30 cursor-pointer"
                  >
                    <Play size={14} className="fill-white" />
                    <span>Start Customized Match</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 sm:mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-xs font-semibold text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Check size={14} className="text-cyan-400 shrink-0" />
                <span>No registration required</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={14} className="text-cyan-400 shrink-0" />
                <span>Adaptive AI Bot sparring</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={14} className="text-cyan-400 shrink-0" />
                <span>Save progress anytime</span>
              </span>
            </div>
          </div>

          {/* Right Hero Feature Card */}
          <div className="relative mx-auto w-full max-w-xl min-w-0">
            <div className="pointer-events-none absolute inset-0 sm:-inset-4 rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-violet-600/20 via-transparent to-sky-500/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl sm:rounded-[2rem] border border-violet-300/20 bg-[#111126]/90 p-3.5 sm:p-6 shadow-2xl shadow-violet-950/40 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3.5 sm:pb-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-500">Encarto · Arena</p>
                  <h2 className="mt-0.5 text-base sm:text-lg font-extrabold tracking-tight truncate">The competitive pulse</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/[0.08] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200 shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Live Hub
                </span>
              </div>

              <div className="relative mt-4 sm:mt-5 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-violet-950 via-[#171337] to-sky-950 p-4 sm:p-8">
                <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 sm:h-44 sm:w-44 rounded-full border border-violet-300/20" />
                <div className="pointer-events-none absolute -right-2 -top-4 h-24 w-24 sm:h-32 sm:w-32 rounded-full border border-sky-300/20" />
                <div className="relative min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-violet-300/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-violet-200">
                    <Sparkles size={12} className="shrink-0" /> Featured event
                  </span>
                  <h3 className="mt-3.5 sm:mt-5 max-w-sm text-xl sm:text-3xl md:text-4xl font-black leading-tight tracking-tight break-words">
                    {featuredTournament?.name || 'Your next arena awaits'}
                  </h3>
                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-slate-300/80">
                    {featuredTournament?.game || 'Competitive gaming'} <span className="px-1.5 text-slate-500">·</span> Open competition
                  </p>
                  <div className="mt-5 sm:mt-7 flex flex-col xs:flex-row xs:items-end justify-between gap-3.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Prize pool</p>
                      <p className="mt-0.5 text-xl sm:text-2xl font-black text-sky-200 font-mono tabular-nums">{featuredTournament?.prize || 'Compete to win'}</p>
                    </div>
                    <button 
                      onClick={handleLaunchDefaultBotMatch} 
                      className="w-full xs:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 sm:py-3 text-xs font-extrabold text-slate-950 transition hover:bg-sky-100 cursor-pointer shrink-0 min-h-[42px]"
                    >
                      <span>Instant Match</span>
                      <Play size={13} className="fill-slate-950 shrink-0" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 sm:mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5 sm:p-4">
                  <div className="mb-2 sm:mb-3 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200">
                    <Swords size={16} />
                  </div>
                  <p className="text-lg sm:text-xl font-black font-mono tabular-nums">{MATCH_FIXTURES.length.toString().padStart(2, '0')}</p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Match fixtures</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-3.5 sm:p-4">
                  <div className="mb-2 sm:mb-3 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-sky-400/10 text-sky-200">
                    <Trophy size={16} />
                  </div>
                  <p className="text-lg sm:text-xl font-black font-mono tabular-nums">{UPCOMING_TOURNAMENTS.length.toString().padStart(2, '0')}</p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Upcoming events</p>
                </div>
              </div>
              <p className="mt-3.5 text-center text-[10px] font-medium text-slate-500">A zero-friction arena for players, teams, and organizers.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Discover Section */}
      <section id="discover" className="mx-auto max-w-7xl px-3.5 sm:px-6 py-10 sm:py-16 md:px-8 text-left">
        <div className="mb-6 sm:mb-9 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-300">Built for the climb</p>
            <h2 className="mt-2 sm:mt-3 text-2xl sm:text-4xl font-black tracking-tight">Everything in your arena.</h2>
          </div>
          <p className="max-w-md text-xs sm:text-sm leading-6 text-slate-400">
            Less clutter. Better signals. The tools you need to compete and connect, all in one place.
          </p>
        </div>
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {pulseCards.map((card) => (
            <article key={card.title} className="group rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.055] to-white/[0.015] p-4 sm:p-6 transition hover:-translate-y-1 hover:border-violet-300/30 hover:shadow-[0_18px_40px_rgba(76,29,149,.12)]">
              <div className={`mb-3.5 sm:mb-5 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border ${card.tone === 'blue' ? 'border-sky-300/20 bg-sky-300/10 text-sky-200' : 'border-violet-300/20 bg-violet-300/10 text-violet-200'}`}>
                {card.icon}
              </div>
              <h3 className="text-sm sm:text-base font-extrabold">{card.title}</h3>
              <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-5 sm:leading-6 text-slate-400">{card.copy}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Tournaments Section */}
      <section id="tournaments" className="mx-auto max-w-7xl px-3.5 sm:px-6 py-10 sm:py-16 md:px-8 text-left">
        <div className="mb-6 sm:mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-violet-300">The next challenge</p>
            <h2 className="mt-2 sm:mt-3 text-2xl sm:text-3xl font-black tracking-tight">Upcoming tournaments</h2>
          </div>
          <button onClick={onEnter} className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-sky-200 transition hover:text-white cursor-pointer">
            <span>View all</span> <ArrowRight size={15} />
          </button>
        </div>
        <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
          {UPCOMING_TOURNAMENTS.slice(0, 2).map((tournament, index) => (
            <button
              key={tournament.id}
              onClick={onEnter}
              className="group flex flex-col sm:flex-row w-full sm:items-center justify-between gap-3.5 sm:gap-4 rounded-2xl border border-white/[0.08] bg-[#101020]/80 p-4 sm:p-6 text-left transition hover:border-violet-300/30 hover:bg-violet-500/[0.06] cursor-pointer min-w-0"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className={`flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl ${index === 0 ? 'bg-violet-400/10 text-violet-200' : 'bg-sky-400/10 text-sky-200'}`}>
                  <Trophy size={20} className="sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm sm:text-base font-extrabold text-white">{tournament.name}</p>
                  <p className="mt-0.5 sm:mt-1 text-xs font-semibold text-slate-400 truncate">
                    {tournament.game} <span className="px-1">·</span> {tournament.date}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 border-t border-white/[0.06] pt-2.5 sm:border-0 sm:pt-0 w-full sm:w-auto shrink-0">
                <div className="text-left sm:text-right">
                  <p className="text-xs sm:text-sm font-black text-sky-200 font-mono tabular-nums">{tournament.prize}</p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">Prize pool</p>
                </div>
                <ArrowUpRight size={17} className="shrink-0 text-slate-500 transition group-hover:text-violet-200" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Community Section */}
      <section id="community" className="mx-auto grid max-w-7xl gap-6 sm:gap-8 px-3.5 sm:px-6 py-10 sm:py-16 md:px-8 lg:grid-cols-[.9fr_1.1fr] text-left">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-violet-300/20 bg-gradient-to-br from-violet-950/70 via-[#15132b] to-sky-950/60 p-5 sm:p-10">
          <div className="pointer-events-none absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative">
            <div className="mb-4 sm:mb-6 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/10 text-violet-200">
              <Gamepad2 size={21} />
            </div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-violet-200">Your name. Your legacy.</p>
            <h2 className="mt-3 sm:mt-4 text-2xl sm:text-4xl font-black leading-tight">The arena is better when you’re in it.</h2>
            <p className="mt-3 sm:mt-4 max-w-md text-xs sm:text-sm leading-6 text-slate-300/75">
              Create your profile, find your people, follow the action, and start building your competitive story.
            </p>
            <button onClick={onEnter} className="mt-5 sm:mt-7 w-full xs:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-xs sm:text-sm font-extrabold text-slate-950 transition hover:bg-sky-100 cursor-pointer">
              <span>Claim your place</span> <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="space-y-3.5 sm:space-y-4 min-w-0">
          <div className="flex items-center gap-2.5">
            <Newspaper className="text-sky-200 shrink-0" size={18} />
            <h2 className="text-lg sm:text-xl font-black">Latest from the feed</h2>
          </div>
          {BLOG_POSTS.slice(0, 3).map((post) => (
            <button
              key={post.id}
              onClick={onEnter}
              className="group flex w-full items-center gap-3 sm:gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 sm:p-4 text-left transition hover:border-sky-300/20 hover:bg-white/[0.045] cursor-pointer min-w-0"
            >
              <div className="h-14 w-16 sm:h-16 sm:w-20 shrink-0 overflow-hidden rounded-xl bg-slate-900">
                <img src={post.image} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" alt="" loading="lazy" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-xs sm:text-sm font-extrabold text-white">{post.title}</h3>
                <p className="mt-1 line-clamp-2 text-[11px] sm:text-xs leading-4 sm:leading-5 text-slate-400">{post.excerpt}</p>
              </div>
              <ArrowUpRight size={16} className="shrink-0 text-slate-500 group-hover:text-sky-200" />
            </button>
          ))}
          {MATCH_FIXTURES.slice(0, 1).map((fixture) => (
            <div key={fixture.id} className="flex flex-col xs:flex-row xs:items-center justify-between gap-2.5 sm:gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 sm:p-4 min-w-0">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-violet-200">Next fixture</p>
                <p className="mt-1.5 text-xs sm:text-sm font-bold text-white truncate">
                  {fixture.teamA} <span className="px-1.5 text-slate-500">VS</span> {fixture.teamB}
                </p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-slate-400 truncate">{fixture.tournamentName}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold text-sky-200 shrink-0">
                <Clock size={13} /> {fixture.time}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] px-3.5 sm:px-6 py-7 sm:py-8 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <LogoComponent className="h-7 w-7 sm:h-8 sm:w-8 shrink-0" />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.14em] text-slate-400">
              ENCARTO <span className="text-slate-600">· ESPORTS OS</span>
            </span>
          </div>
          <div className="text-xs text-slate-500">Built for the next generation of competition.</div>
          <button 
            aria-label="Admin access" 
            onClick={() => setSecretCounter((count) => count + 1)} 
            className="rounded px-2 py-1 text-[10px] text-slate-600 transition hover:text-slate-400 cursor-pointer"
          >
            © <span>2026</span>
          </button>
        </div>
        {secretCounter >= 5 && (
          <div className="mt-5 flex justify-center">
            <button 
              onClick={onAdminAccess} 
              className="inline-flex items-center gap-2 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-2 text-xs font-bold text-red-200 transition hover:bg-red-400/20"
            >
              <ShieldAlert size={15} /> Admin access
            </button>
          </div>
        )}
      </footer>
    </main>
  );
};

export default LandingPanel;
