export interface GuestProfile {
  gamertag: string;
  rank: number;
  exp: number;
  balance: number;
  matchesPlayed: number;
  wins: number;
  created: number;
  isGuest: boolean;
}

export interface GameSession {
  gameId: string;
  gameTitle: string;
  gameType: 'encarto-arena' | 'bike' | 'car' | 'chess' | 'checkers';
  mode: string;
  difficulty: 'EASY' | 'NORMAL' | 'HARD';
  botCount: number;
  timestamp: number;
}

export interface TutorialProgress {
  moved: boolean;
  attacked: boolean;
  dashed: boolean;
  completed: boolean;
}

const GUEST_STORAGE_KEY = 'encarto_guest_profile';
const LAST_SESSION_STORAGE_KEY = 'encarto_last_session';
const TUTORIAL_STORAGE_KEY = 'encarto_tutorial_progress';

const ADJECTIVES = [
  'Neon', 'Cyber', 'Shadow', 'Quantum', 'Hyper', 'Pulse', 
  'Vortex', 'Phantom', 'Turbo', 'Apex', 'Glitch', 'Nova', 
  'Viper', 'Echo', 'Stealth', 'Blaze', 'Zero', 'Vector'
];

const NOUNS = [
  'Fox', 'Wolf', 'Blade', 'Falcon', 'Raptor', 'Strike', 
  'Ghost', 'Titan', 'Knight', 'Drifter', 'Pilot', 'Specter', 
  'Cobra', 'Sniper', 'Runner', 'Reaper', 'Hawk', 'Spark'
];

export function generateGamertag(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${adj}${noun}_${num}`;
}

export function getOrCreateGuestProfile(): GuestProfile {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.gamertag) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to parse guest profile from localStorage:', err);
  }

  const newProfile: GuestProfile = {
    gamertag: generateGamertag(),
    rank: 1,
    exp: 0,
    balance: 100,
    matchesPlayed: 0,
    wins: 0,
    created: Date.now(),
    isGuest: true,
  };

  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(newProfile));
  } catch (err) {
    console.warn('Failed to save guest profile to localStorage:', err);
  }

  return newProfile;
}

export function updateGuestProfile(updater: (prev: GuestProfile) => GuestProfile): GuestProfile {
  const current = getOrCreateGuestProfile();
  const updated = updater(current);
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to save guest profile:', err);
  }
  return updated;
}

export function recordGuestMatch(xpGained: number, isWin: boolean): GuestProfile {
  return updateGuestProfile((prev) => {
    const newExp = prev.exp + xpGained;
    const newRank = Math.floor(newExp / 300) + 1;
    return {
      ...prev,
      exp: newExp,
      rank: newRank,
      matchesPlayed: prev.matchesPlayed + 1,
      wins: isWin ? prev.wins + 1 : prev.wins,
      balance: prev.balance + (isWin ? 25 : 10),
    };
  });
}

export function saveLastGameSession(session: GameSession): void {
  try {
    localStorage.setItem(LAST_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch (err) {
    console.warn('Failed to save last game session:', err);
  }
}

export function getLastGameSession(): GameSession | null {
  try {
    const raw = localStorage.getItem(LAST_SESSION_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Failed to read last game session:', err);
  }
  return null;
}

export function getTutorialProgress(): TutorialProgress {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Failed to read tutorial progress:', err);
  }
  return {
    moved: false,
    attacked: false,
    dashed: false,
    completed: false,
  };
}

export function saveTutorialProgress(progress: Partial<TutorialProgress>): TutorialProgress {
  const current = getTutorialProgress();
  const next: TutorialProgress = {
    ...current,
    ...progress,
  };
  if (next.moved && next.attacked && next.dashed) {
    next.completed = true;
  }
  try {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('Failed to save tutorial progress:', err);
  }
  return next;
}
