import React, { useState } from 'react';
import { ArrowRight, Gamepad2, Play, RotateCcw, Settings, Trophy, Users } from 'lucide-react';
import { LogoComponent } from './components.tsx';
import { getLastGameSession, getOrCreateGuestProfile, type GameSession } from './guestManager.ts';
import { PanelType } from './types.ts';

type MatchOptions = Pick<GameSession, 'gameId' | 'mode' | 'difficulty' | 'botCount'>;

interface LandingPanelProps {
  onEnter: (panel?: PanelType) => void;
  onSignIn: () => void;
  onCreateAccount: () => void;
  onAdminAccess: () => void;
  onDemoLogin: () => Promise<void>;
  onPlayNow: (options: MatchOptions) => void;
  onOpenSettings: () => void;
}

const games = [
  { id: 'encarto-mecha-strike', name: 'Encarto Mecha Strike', genre: 'Arena combat' },
  { id: 'cyber-stunt-bike', name: 'Cyber Stunt Bike Trials', genre: 'Stunt riding' },
  { id: 'neon-hypercar-gp', name: 'Neon Hypercar Grand Prix', genre: 'Circuit racing' },
  { id: 'quantum-cyber-chess', name: 'Quantum Cyber Chess', genre: 'Chess' },
  { id: 'cyber-checkers-strike', name: 'Cyber Checkers Strike', genre: 'Checkers' },
];

const defaultMatch: MatchOptions = { gameId: games[0].id, mode: 'BOT_DUEL', difficulty: 'NORMAL', botCount: 1 };

const destinations = [
  { label: 'Game library', description: 'Choose a game and start a practice match.', panel: PanelType.ARENA, icon: Gamepad2 },
  { label: 'Tournaments', description: 'Browse events and view brackets.', panel: PanelType.TOURNAMENTS, icon: Trophy },
  { label: 'Teams', description: 'Find a team or start your own.', panel: PanelType.TEAMS, icon: Users },
];

const inputClass = 'mt-1.5 block min-h-11 w-full rounded-lg border border-slate-600 bg-[#0b0c1a] px-3 text-sm text-white';

export default function LandingPanel({
  onEnter, onSignIn, onCreateAccount, onAdminAccess, onDemoLogin, onPlayNow, onOpenSettings,
}: LandingPanelProps) {
  const [guest] = useState(getOrCreateGuestProfile);
  const [lastSession] = useState(getLastGameSession);
  const [match, setMatch] = useState(defaultMatch);
  const [startingDemo, setStartingDemo] = useState(false);
  const [demoError, setDemoError] = useState(false);
  const isMecha = match.gameId === defaultMatch.gameId;

  async function startDemo() {
    setStartingDemo(true);
    setDemoError(false);
    try {
      await onDemoLogin();
    } catch {
      setDemoError(true);
    } finally {
      setStartingDemo(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#080914] text-white">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-3">Skip to content</a>
      <header className="border-b border-white/10">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-8">
          <a href="/" className="inline-flex min-h-11 items-center gap-2 text-base font-black tracking-wide sm:text-xl">
            <LogoComponent className="h-7 w-7" />
            ENCARTO
          </a>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button type="button" onClick={startDemo} disabled={startingDemo} className="min-h-11 rounded-lg px-2 text-sm font-medium text-slate-300 hover:bg-white/10 disabled:opacity-60 sm:px-3">
              {startingDemo ? 'Opening demo…' : 'Demo'}
            </button>
            <button type="button" onClick={onOpenSettings} aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-lg text-slate-300 hover:bg-white/10">
              <Settings size={19} aria-hidden="true" />
            </button>
            <button type="button" onClick={onSignIn} className="min-h-11 rounded-lg border border-slate-600 px-2.5 text-sm font-semibold hover:bg-white/10 sm:px-4">Sign in</button>
          </div>
          {demoError && <p role="alert" className="w-full text-right text-sm text-rose-300">The demo could not open. Try again or play as a guest.</p>}
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 sm:px-8">
        <section className="grid items-start gap-8 border-b border-white/10 py-10 sm:py-16 lg:grid-cols-[1fr_.85fr] lg:gap-16 lg:py-20">
          <div className="min-w-0">
            <p className="mb-4 text-sm text-cyan-200">Playing as <strong>{guest.gamertag}</strong> · Guest</p>
            <h1 className="text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">Play Encarto</h1>
            <p className="mt-4 max-w-md text-base leading-7 text-slate-300">Start a 1v1 bot match in Encarto Mecha Strike. You can play as a guest.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => onPlayNow(defaultMatch)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-cyan-300 px-5 font-bold text-slate-950 hover:bg-cyan-200">
                <Play size={17} aria-hidden="true" /> Play a 1v1 bot match
              </button>
              <button type="button" onClick={() => onEnter()} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-slate-600 px-4 font-semibold hover:bg-white/10">
                Browse lobby <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
            {lastSession && (
              <button type="button" onClick={() => onPlayNow(lastSession)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded px-1 text-left text-sm text-cyan-200 hover:text-white">
                <RotateCcw size={16} className="shrink-0" aria-hidden="true" /> Play {lastSession.gameTitle} again
              </button>
            )}
          </div>

          <form onSubmit={event => {
            event.preventDefault();
            onPlayNow({
              ...match,
              mode: isMecha ? match.mode : defaultMatch.mode,
              botCount: isMecha && match.mode === 'BOT_SKIRMISH' ? 2 : 1,
            });
          }} className="min-w-0 rounded-2xl border border-violet-400/25 bg-gradient-to-br from-[#1c1835] to-[#101121] p-5 sm:p-7">
            <h2 className="text-xl font-bold">Set up a practice match</h2>
            <label className="mt-5 block text-sm font-medium text-slate-200">
              Game
              <select value={match.gameId} onChange={event => setMatch({ ...match, gameId: event.target.value })} className={inputClass}>
                {games.map(game => <option key={game.id} value={game.id}>{game.name}</option>)}
              </select>
            </label>
            <p className="mt-2 text-xs text-slate-400">{games.find(game => game.id === match.gameId)?.genre}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-200">
                Difficulty
                <select value={match.difficulty} onChange={event => setMatch({ ...match, difficulty: event.target.value as MatchOptions['difficulty'] })} className={inputClass}>
                  <option value="EASY">Easy</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HARD">Hard</option>
                </select>
              </label>
              {isMecha && (
                <label className="block text-sm font-medium text-slate-200">
                  Mode
                  <select value={match.mode} onChange={event => setMatch({ ...match, mode: event.target.value })} className={inputClass}>
                    <option value="BOT_DUEL">1v1 bot match</option>
                    <option value="BOT_SKIRMISH">Two bots</option>
                    <option value="PRACTICE_DUMMY">Target practice</option>
                  </select>
                </label>
              )}
            </div>
            <button type="submit" className="mt-5 min-h-11 w-full rounded-lg bg-white px-4 text-sm font-bold text-slate-950 hover:bg-cyan-100">Start practice match</button>
          </form>
        </section>

        <section className="py-8 sm:py-10" aria-label="Explore Encarto">
          <div className="grid gap-3 md:grid-cols-3">
            {destinations.map(({ label, description, panel, icon: Icon }) => (
              <button type="button" key={panel} onClick={() => onEnter(panel)} className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.035] p-4 text-left hover:border-cyan-400/40 hover:bg-white/[0.07]">
                <Icon size={20} className="shrink-0 text-cyan-200" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{label}</span>
                  <span className="mt-1 block text-sm leading-5 text-slate-300">{description}</span>
                </span>
                <ArrowRight size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm text-slate-300 sm:px-8">
          <span>© {new Date().getFullYear()} Encarto</span>
          <div className="flex flex-wrap gap-5">
            <button type="button" onClick={onCreateAccount} className="min-h-11 hover:text-white hover:underline">Create an account</button>
            <button type="button" onClick={onAdminAccess} className="min-h-11 hover:text-white hover:underline">Admin sign-in</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
