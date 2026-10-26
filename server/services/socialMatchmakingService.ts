import crypto from 'crypto';

export type SupportedGameType =
  | 'encarto-arena'
  | 'chess'
  | 'checkers'
  | 'car'
  | 'bike';

export interface PlatformPlayer {
  id: string;
  username: string;
  avatarUrl: string;
  rank: number;
  bio: string;
  onlineStatus: 'online' | 'in-match' | 'offline';
  favoriteGame: string;
  winRate: string;
  mutualFriendsCount?: number;
  meritScore?: number;
}

export interface FriendRequestRecord {
  id: string;
  fromUserId: string;
  fromUsername: string;
  fromAvatarUrl: string;
  fromRank: number;
  toUserId: string;
  toUsername: string;
  toAvatarUrl: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  createdAt: number;
  respondedAt?: number;
}

export interface FriendGameInvite {
  id: string;
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  gameType: SupportedGameType;
  gameTitle: string;
  wager: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  matchId?: string;
  createdAt: number;
}

export interface InstantMatchRequest {
  id: string;
  hostUserId: string;
  hostUsername: string;
  hostRank: number;
  hostAvatarUrl: string;
  gameType: SupportedGameType;
  gameTitle: string;
  wager: number;
  status: 'OPEN' | 'MATCHED_HUMAN' | 'FALLBACK_BOT' | 'CANCELLED';
  createdAt: number;
  expiresAt: number; // createdAt + 10_000ms
  acceptedByUserId?: string;
  acceptedByUsername?: string;
  botOpponentName?: string;
  matchId?: string;
}

export interface ChallengeApplicant {
  id: string;
  applicantUserId: string;
  applicantUsername: string;
  applicantRank: number;
  applicantAvatarUrl: string;
  message: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: number;
}

export interface PublicChallengePost {
  id: string;
  creatorUserId: string;
  creatorUsername: string;
  creatorRank: number;
  creatorAvatarUrl: string;
  gameType: SupportedGameType;
  gameTitle: string;
  wager: number;
  scheduledTime: string;
  notes: string;
  status: 'OPEN' | 'AGREED' | 'COMPLETED' | 'CANCELLED';
  applicants: ChallengeApplicant[];
  selectedApplicantId?: string;
  selectedChallengerUserId?: string;
  selectedChallengerUsername?: string;
  matchId?: string;
  createdAt: number;
}

export interface LiveGameRoomState {
  matchId: string;
  gameType: SupportedGameType;
  gameTitle: string;
  mode: 'INSTANT' | 'FRIEND' | 'CHALLENGER';
  wager: number;
  playerA: { userId: string; username: string };
  playerB: { userId: string; username: string; isBot: boolean };
  turn?: 'w' | 'b';
  boardState?: any;
  progressA?: number;
  progressB?: number;
  scoreA?: number;
  scoreB?: number;
  winner?: string | null;
  updatedAt: number;
}

// ============================================================================
// COD & BLOOD STRIKE STYLE RULE-BASED ESPORTS SPORTSMANSHIP & MERIT SYSTEM
// ============================================================================

export type FairPlayTier = 'EXEMPLARY' | 'GOOD_STANDING' | 'PROBATION' | 'SUSPENDED';

export type RuleCategory =
  | 'INSTANT_MATCH'
  | 'FRIEND_SOCIAL'
  | 'CHALLENGER_BOARD'
  | 'WAGER_ESCROW'
  | 'GAMEPLAY_ANTICHEAT'
  | 'TOURNAMENT_COMMUNITY';

export type FairPlayEventType =
  | 'CLEAN_MATCH_COMPLETED'
  | 'COMMENDATION_RECEIVED'
  | 'CHALLENGE_HONORED_ON_TIME'
  | 'PLEDGE_SIGNED'
  | 'REHAB_BOT_MATCH_COMPLETED'
  | 'AFK_OR_RAGE_QUIT'
  | 'CHALLENGER_NO_SHOW'
  | 'FRIEND_REQUEST_SPAM_OR_TOXICITY'
  | 'WAGER_WIN_TRADING'
  | 'CHEAT_OR_ENGINE_EXPLOIT'
  | 'TOURNAMENT_BRACKET_ABANDON';

export interface FairPlayRuleDefinition {
  id: string;
  code: string;
  category: RuleCategory;
  title: string;
  description: string;
  meritDelta: number;
  enforcementAction: string;
}

export interface FairPlayLedgerEntry {
  id: string;
  userId: string;
  eventType: FairPlayEventType;
  ruleCode: string;
  title: string;
  delta: number;
  scoreAfter: number;
  timestamp: number;
  notes?: string;
}

export interface FairPlayReportRecord {
  id: string;
  reporterId: string;
  reporterUsername: string;
  targetUsername: string;
  category: RuleCategory;
  reason: FairPlayEventType;
  details: string;
  status: 'VERIFIED_PENALTY_APPLIED' | 'UNDER_REVIEW';
  meritPenaltyApplied: number;
  createdAt: number;
}

export interface FairPlayAccessPermissions {
  canPlayBotPractice: boolean;
  canPlayInstantMatch: boolean;
  canUseFriendInvites: boolean;
  canPostOrAgreeChallenger: boolean;
  canWagerCoins: boolean;
  canWagerHighRoller: boolean;
  canEnterTournaments: boolean;
  xpMultiplier: number;
  coinBonusPct: number;
  restrictionBanner: string | null;
}

export interface PlayerFairPlayStatus {
  userId: string;
  username: string;
  meritScore: number; // 0 to 100
  tier: FairPlayTier;
  tierLabel: string;
  pledgeSigned: boolean;
  cleanMatchStreak: number;
  commendationsReceived: number;
  commendationsGiven: number;
  permissions: FairPlayAccessPermissions;
  rulesCatalog: FairPlayRuleDefinition[];
  ledger: FairPlayLedgerEntry[];
  recentReports: FairPlayReportRecord[];
}

export const ESPORTS_RULES_CATALOG: FairPlayRuleDefinition[] = [
  {
    id: 'rule-instant-1',
    code: 'ART-101',
    category: 'INSTANT_MATCH',
    title: 'Instant Match Queue & Combat Commitment',
    description:
      'Players broadcasting or accepting a 10-second Instant Match request must play until match conclusion. Rage-quitting, AFK idling, or disconnecting to dodge a loss triggers automatic Merit deduction.',
    meritDelta: -8,
    enforcementAction: 'Immediate -8 Merit; repeated quits lock Wager & Challenger queues.',
  },
  {
    id: 'rule-friend-2',
    code: 'ART-201',
    category: 'FRIEND_SOCIAL',
    title: 'Friend Network & Social Respect (Facebook-Style Hub)',
    description:
      'Our Friends & Social network fosters camaraderie. Spamming unsolicited friend requests, harassing players in duel invites, or abusive profile conduct is strictly prohibited.',
    meritDelta: -6,
    enforcementAction: '-6 Merit & temporary cooldown on sending new Friend Requests.',
  },
  {
    id: 'rule-challenger-3',
    code: 'ART-301',
    category: 'CHALLENGER_BOARD',
    title: 'Challenger Board Scheduled Time Honor',
    description:
      'When a Challenge Poster agrees to a Challenger Request for a scheduled time, both competitors enter a binding esports fixture. Failing to show up or ghosting an agreed challenger penalizes reputation.',
    meritDelta: -10,
    enforcementAction: '-10 Merit & suspension from posting on the Challenger Board below 80 Merit.',
  },
  {
    id: 'rule-wager-4',
    code: 'ART-401',
    category: 'WAGER_ESCROW',
    title: 'M3GA Wager Integrity & Anti-Win-Trading',
    description:
      'Intentionally throwing friend matches or challenger duels to transfer M3GA coins (win-trading, multi-accounting, or collusion) violates platform economy rules.',
    meritDelta: -20,
    enforcementAction: '-20 Merit, escrow freeze, and High-Roller Wager lock (<95 Merit).',
  },
  {
    id: 'rule-anticheat-5',
    code: 'ART-501',
    category: 'GAMEPLAY_ANTICHEAT',
    title: 'Cross-Platform Anti-Cheat (Mobile & PC)',
    description:
      'Covers all 5 Arena titles: no external chess/checkers engines, no macro auto-clickers in Stunt Bike or Hypercar GP, and no velocity/cooldown packet tampering in Encarto Mecha Strike.',
    meritDelta: -25,
    enforcementAction: '-25 Merit & immediate Probation/Suspension queue quarantine.',
  },
  {
    id: 'rule-tourney-6',
    code: 'ART-601',
    category: 'TOURNAMENT_COMMUNITY',
    title: 'Tournament Brackets & Post-Match Sportsmanship (+GG)',
    description:
      'Registered tournament pilots must honor bracket check-ins. Commending worthy opponents (+GG) after matches fosters positive community culture and restores Merit.',
    meritDelta: 2,
    enforcementAction: '+2 Merit per Commendation / Clean Match; +10% XP at Exemplary Tier (95–100).',
  },
];

export const EVENT_DELTAS: Record<
  FairPlayEventType,
  { delta: number; ruleCode: string; title: string }
> = {
  CLEAN_MATCH_COMPLETED: {
    delta: 2,
    ruleCode: 'ART-601',
    title: 'Clean Match Completed (Fair Play Verified)',
  },
  COMMENDATION_RECEIVED: {
    delta: 2,
    ruleCode: 'ART-601',
    title: 'Received Post-Match Sportsmanship Commendation (+GG)',
  },
  CHALLENGE_HONORED_ON_TIME: {
    delta: 3,
    ruleCode: 'ART-301',
    title: 'Honored Scheduled Challenger Board Fixture On Time',
  },
  PLEDGE_SIGNED: {
    delta: 5,
    ruleCode: 'ART-001',
    title: 'Signed Encarto Esports Code of Conduct Pledge',
  },
  REHAB_BOT_MATCH_COMPLETED: {
    delta: 5,
    ruleCode: 'ART-101',
    title: 'Completed Fair-Play Rehabilitation Match',
  },
  AFK_OR_RAGE_QUIT: {
    delta: -8,
    ruleCode: 'ART-101',
    title: 'Violation: AFK Idling / Early Match Abandonment',
  },
  CHALLENGER_NO_SHOW: {
    delta: -10,
    ruleCode: 'ART-301',
    title: 'Violation: Failed to Honor Agreed Challenger Board Time',
  },
  FRIEND_REQUEST_SPAM_OR_TOXICITY: {
    delta: -6,
    ruleCode: 'ART-201',
    title: 'Violation: Unsportsmanlike Conduct / Social Request Spam',
  },
  WAGER_WIN_TRADING: {
    delta: -20,
    ruleCode: 'ART-401',
    title: 'Violation: Suspected Wager Collusion / Win-Trading',
  },
  CHEAT_OR_ENGINE_EXPLOIT: {
    delta: -25,
    ruleCode: 'ART-501',
    title: 'Violation: Automated Engine / Input Exploit Detected',
  },
  TOURNAMENT_BRACKET_ABANDON: {
    delta: -12,
    ruleCode: 'ART-601',
    title: 'Violation: Tournament Bracket Check-In Abandonment',
  },
};

export function evaluateFairPlayTierAndPermissions(meritScore: number): {
  tier: FairPlayTier;
  tierLabel: string;
  permissions: FairPlayAccessPermissions;
} {
  const clamped = Math.max(0, Math.min(100, Math.round(meritScore)));

  if (clamped >= 95) {
    return {
      tier: 'EXEMPLARY',
      tierLabel: 'Sovereign Honor (Tier S)',
      permissions: {
        canPlayBotPractice: true,
        canPlayInstantMatch: true,
        canUseFriendInvites: true,
        canPostOrAgreeChallenger: true,
        canWagerCoins: true,
        canWagerHighRoller: true,
        canEnterTournaments: true,
        xpMultiplier: 1.1,
        coinBonusPct: 5,
        restrictionBanner: null,
      },
    };
  }

  if (clamped >= 80) {
    return {
      tier: 'GOOD_STANDING',
      tierLabel: 'Standard Combatant (Tier A)',
      permissions: {
        canPlayBotPractice: true,
        canPlayInstantMatch: true,
        canUseFriendInvites: true,
        canPostOrAgreeChallenger: true,
        canWagerCoins: true,
        canWagerHighRoller: false,
        canEnterTournaments: false,
        xpMultiplier: 1.0,
        coinBonusPct: 0,
        restrictionBanner:
          'Merit below 95: High-Roller Wagers (25+ M3GA) and Championship Tournaments require Sovereign Honor (95+ Merit). Complete clean matches or earn +GG commendations to restore!',
      },
    };
  }

  if (clamped >= 60) {
    return {
      tier: 'PROBATION',
      tierLabel: 'Fair-Play Probation (Tier B)',
      permissions: {
        canPlayBotPractice: true,
        canPlayInstantMatch: true,
        canUseFriendInvites: true,
        canPostOrAgreeChallenger: false,
        canWagerCoins: false,
        canWagerHighRoller: false,
        canEnterTournaments: false,
        xpMultiplier: 0.85,
        coinBonusPct: 0,
        restrictionBanner:
          'PROBATION WARNING (Merit < 80): Challenger Board posting & M3GA Wagers are locked due to recent conduct penalties. Complete clean Instant or Bot matches (+2/+5 Merit) to reach 80+.',
      },
    };
  }

  return {
    tier: 'SUSPENDED',
    tierLabel: 'Suspended / Rehabilitation Queue (Tier C)',
    permissions: {
      canPlayBotPractice: true,
      canPlayInstantMatch: false,
      canUseFriendInvites: false,
      canPostOrAgreeChallenger: false,
      canWagerCoins: false,
      canWagerHighRoller: false,
      canEnterTournaments: false,
      xpMultiplier: 0.5,
      coinBonusPct: 0,
      restrictionBanner:
        'SUSPENDED FROM PVP (Merit < 60): Live Instant Match, Friend Duels, and Challenger Board are locked. Complete Bot Rehabilitation Matches (+5 Merit) and sign the Fair-Play Pledge to restore 60+ Merit.',
    },
  };
}

const BOT_NAMES: Record<SupportedGameType, string[]> = {
  'encarto-arena': ['Valkyrie-AI', 'Nexus-Striker', 'ZeroCool-Bot', 'OmegaMecha-AI'],
  chess: ['DeepCyber-GM', 'Kasparov-Holo', 'Quantum-Rook', 'NeuralMagnus-AI'],
  checkers: ['BlitzKing-AI', 'CrownHopper-Bot', 'MatrixDraughts', 'ApexJump-AI'],
  car: ['NitroPhantom-AI', 'DriftApex-Bot', 'TakumiCyber-AI', 'TurboViper-Bot'],
  bike: ['AeroFlip-AI', 'GravityZero-Bot', 'HyperStunt-AI', 'NeonRider-Bot'],
};

const SEEDED_PLAYERS: PlatformPlayer[] = [
  {
    id: 'user-luffy',
    username: 'LuffyKing',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=LuffyKing&backgroundColor=b6e3f4',
    rank: 28,
    bio: 'Grand Line Champion • High-Speed Hypercar & Arena Main',
    onlineStatus: 'online',
    favoriteGame: 'Neon Hypercar Grand Prix',
    winRate: '68%',
    mutualFriendsCount: 5,
    meritScore: 100,
  },
  {
    id: 'user-bakugo',
    username: 'BakugoBoom',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=BakugoBoom&backgroundColor=ffdfbf',
    rank: 34,
    bio: 'Explosive Mecha Strike Specialist • Never Backs Down From A Wager',
    onlineStatus: 'online',
    favoriteGame: 'Encarto Mecha Strike',
    winRate: '74%',
    mutualFriendsCount: 8,
    meritScore: 98,
  },
  {
    id: 'user-zoro',
    username: 'ZoroSlash',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ZoroSlash&backgroundColor=c0aede',
    rank: 31,
    bio: 'Three-Sword Tactical Grandmaster • Chess & Blade Duels',
    onlineStatus: 'in-match',
    favoriteGame: 'Quantum Cyber Chess',
    winRate: '71%',
    mutualFriendsCount: 3,
    meritScore: 100,
  },
  {
    id: 'user-mikasa',
    username: 'MikasaAckerman',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=MikasaAckerman&backgroundColor=d1d4f9',
    rank: 42,
    bio: 'Precision Stunt Trials & Checkers Blitz Champion',
    onlineStatus: 'online',
    favoriteGame: 'Cyber Stunt Bike Trials',
    winRate: '81%',
    mutualFriendsCount: 11,
    meritScore: 100,
  },
  {
    id: 'user-gojo',
    username: 'SixEyesGojo',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SixEyesGojo&backgroundColor=b6e3f4',
    rank: 50,
    bio: 'Limitless Tactics • Undefeated in High Roller Quantum Chess',
    onlineStatus: 'online',
    favoriteGame: 'Quantum Cyber Chess',
    winRate: '89%',
    mutualFriendsCount: 14,
    meritScore: 100,
  },
  {
    id: 'user-jinwoo',
    username: 'ShadowMonarch',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ShadowMonarch&backgroundColor=c0aede',
    rank: 45,
    bio: 'Solo Leveling Challenger • Accepts All Open Board Stakes',
    onlineStatus: 'online',
    favoriteGame: 'Encarto Mecha Strike',
    winRate: '84%',
    mutualFriendsCount: 6,
    meritScore: 99,
  },
];

export class SocialMatchmakingService {
  private players: Map<string, PlatformPlayer> = new Map();
  private friendRequests: Map<string, FriendRequestRecord> = new Map();
  private friendships: Map<string, Set<string>> = new Map();
  private friendInvites: Map<string, FriendGameInvite> = new Map();
  private instantRequests: Map<string, InstantMatchRequest> = new Map();
  private challenges: Map<string, PublicChallengePost> = new Map();
  private gameRooms: Map<string, LiveGameRoomState> = new Map();
  private fairPlayProfiles: Map<string, PlayerFairPlayStatus> = new Map();

  public readonly INSTANT_FALLBACK_MS = 10_000;

  constructor() {
    this.seedInitialData();
  }

  private seedInitialData() {
    for (const p of SEEDED_PLAYERS) {
      this.players.set(p.id, { ...p });
    }

    const now = Date.now();
    const c1: PublicChallengePost = {
      id: 'chal-seed-1',
      creatorUserId: 'user-gojo',
      creatorUsername: 'SixEyesGojo',
      creatorRank: 50,
      creatorAvatarUrl: SEEDED_PLAYERS[4].avatarUrl,
      gameType: 'chess',
      gameTitle: 'Quantum Cyber Chess',
      wager: 50,
      scheduledTime: 'Today, 20:00 UTC (Live Ready)',
      notes: 'Looking for a serious tactician. 5-minute blitz rules, no takebacks!',
      status: 'OPEN',
      applicants: [
        {
          id: 'app-seed-1',
          applicantUserId: 'user-zoro',
          applicantUsername: 'ZoroSlash',
          applicantRank: 31,
          applicantAvatarUrl: SEEDED_PLAYERS[2].avatarUrl,
          message: 'Ready to test my endgame against your opening!',
          status: 'PENDING',
          createdAt: now - 180_000,
        },
      ],
      createdAt: now - 600_000,
    };

    const c2: PublicChallengePost = {
      id: 'chal-seed-2',
      creatorUserId: 'user-bakugo',
      creatorUsername: 'BakugoBoom',
      creatorRank: 34,
      creatorAvatarUrl: SEEDED_PLAYERS[1].avatarUrl,
      gameType: 'car',
      gameTitle: 'Neon Hypercar Grand Prix',
      wager: 25,
      scheduledTime: 'Today, 18:30 UTC (Open Slot)',
      notes: 'Full nitro circuit duel! Send a challenge request if your reaction speed can keep up.',
      status: 'OPEN',
      applicants: [],
      createdAt: now - 420_000,
    };

    const c3: PublicChallengePost = {
      id: 'chal-seed-3',
      creatorUserId: 'user-mikasa',
      creatorUsername: 'MikasaAckerman',
      creatorRank: 42,
      creatorAvatarUrl: SEEDED_PLAYERS[3].avatarUrl,
      gameType: 'checkers',
      gameTitle: 'Cyber Checkers Strike',
      wager: 15,
      scheduledTime: 'Tonight, 21:15 UTC',
      notes: 'Fast multi-jump kings match. Send request to lock in!',
      status: 'OPEN',
      applicants: [],
      createdAt: now - 300_000,
    };

    this.challenges.set(c1.id, c1);
    this.challenges.set(c2.id, c2);
    this.challenges.set(c3.id, c3);

    const openInstant: InstantMatchRequest = {
      id: 'inst-seed-luffy',
      hostUserId: 'user-luffy',
      hostUsername: 'LuffyKing',
      hostRank: 28,
      hostAvatarUrl: SEEDED_PLAYERS[0].avatarUrl,
      gameType: 'bike',
      gameTitle: 'Cyber Stunt Bike Trials',
      wager: 10,
      status: 'OPEN',
      createdAt: now,
      expiresAt: now + 3600_000,
    };
    this.instantRequests.set(openInstant.id, openInstant);
  }

  public ensurePlayerRegistered(user: {
    id: string;
    username: string;
    rank?: number;
    avatarUrl?: string;
    bio?: string;
  }): PlatformPlayer {
    const existing = this.players.get(user.id);
    if (existing) {
      existing.username = user.username || existing.username;
      if (user.rank) existing.rank = user.rank;
      if (user.avatarUrl) existing.avatarUrl = user.avatarUrl;
      return existing;
    }

    const created: PlatformPlayer = {
      id: user.id,
      username: user.username,
      avatarUrl:
        user.avatarUrl ||
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.username)}&backgroundColor=b6e3f4`,
      rank: user.rank ?? 10,
      bio: user.bio || 'Encarto Arena Competitor • Ready for Instant, Friend & Challenger Matches',
      onlineStatus: 'online',
      favoriteGame: 'Encarto Mecha Strike',
      winRate: '65%',
      mutualFriendsCount: 4,
      meritScore: 100,
    };
    this.players.set(created.id, created);

    const friendSet = this.friendships.get(created.id) || new Set<string>();
    if (friendSet.size === 0 && !this.hasAnyRequestBetween('user-luffy', created.id)) {
      friendSet.add('user-mikasa');
      this.friendships.set(created.id, friendSet);
      const mikasaSet = this.friendships.get('user-mikasa') || new Set<string>();
      mikasaSet.add(created.id);
      this.friendships.set('user-mikasa', mikasaSet);

      const reqId = `freq-welcome-${created.id}`;
      this.friendRequests.set(reqId, {
        id: reqId,
        fromUserId: 'user-luffy',
        fromUsername: 'LuffyKing',
        fromAvatarUrl: SEEDED_PLAYERS[0].avatarUrl,
        fromRank: 28,
        toUserId: created.id,
        toUsername: created.username,
        toAvatarUrl: created.avatarUrl,
        status: 'PENDING',
        createdAt: Date.now() - 60_000,
      });
    }

    return created;
  }

  private hasAnyRequestBetween(userA: string, userB: string): boolean {
    for (const req of this.friendRequests.values()) {
      if (
        (req.fromUserId === userA && req.toUserId === userB) ||
        (req.fromUserId === userB && req.toUserId === userA)
      ) {
        return true;
      }
    }
    return false;
  }

  // ============================================================================
  // OPTION 2: FACEBOOK-STYLE FRIENDS & FRIEND MATCH INVITES
  // ============================================================================

  public getSocialOverview(userId: string, username: string) {
    const me = this.ensurePlayerRegistered({ id: userId, username });
    const myFriendIds = this.friendships.get(me.id) || new Set<string>();

    const friends: PlatformPlayer[] = [];
    const suggestions: Array<PlatformPlayer & { requestStatus: 'NONE' | 'OUTGOING_PENDING' | 'INCOMING_PENDING' }> = [];

    const incomingRequests: FriendRequestRecord[] = [];
    const outgoingRequests: FriendRequestRecord[] = [];

    for (const req of this.friendRequests.values()) {
      if (req.status !== 'PENDING') continue;
      if (req.toUserId === me.id) incomingRequests.push(req);
      if (req.fromUserId === me.id) outgoingRequests.push(req);
    }

    for (const player of this.players.values()) {
      if (player.id === me.id) continue;
      if (myFriendIds.has(player.id)) {
        friends.push(player);
      } else {
        const hasOutgoing = outgoingRequests.some((r) => r.toUserId === player.id);
        const hasIncoming = incomingRequests.some((r) => r.fromUserId === player.id);
        suggestions.push({
          ...player,
          requestStatus: hasOutgoing
            ? 'OUTGOING_PENDING'
            : hasIncoming
              ? 'INCOMING_PENDING'
              : 'NONE',
        });
      }
    }

    const invites = Array.from(this.friendInvites.values()).filter(
      (inv) =>
        (inv.toUserId === me.id || inv.fromUserId === me.id) &&
        inv.status !== 'DECLINED' &&
        inv.status !== 'EXPIRED'
    );

    const fairPlay = this.getFairPlayStatus(me.id, me.username);

    return {
      me,
      friends,
      incomingRequests,
      outgoingRequests,
      suggestions,
      invites,
      fairPlay,
    };
  }

  public sendFriendRequest(fromUser: { id: string; username: string }, toUserId: string): FriendRequestRecord {
    const sender = this.ensurePlayerRegistered(fromUser);
    const target = this.players.get(toUserId);
    if (!target) {
      throw new Error('Target user not found.');
    }
    if (sender.id === target.id) {
      throw new Error('You cannot send a friend request to yourself.');
    }

    const senderFriends = this.friendships.get(sender.id) || new Set<string>();
    if (senderFriends.has(target.id)) {
      throw new Error('You are already friends with this player.');
    }

    for (const existing of this.friendRequests.values()) {
      if (existing.status === 'PENDING') {
        if (existing.fromUserId === sender.id && existing.toUserId === target.id) {
          return existing;
        }
        if (existing.fromUserId === target.id && existing.toUserId === sender.id) {
          return this.respondToFriendRequest(sender.id, existing.id, 'ACCEPT');
        }
      }
    }

    const record: FriendRequestRecord = {
      id: `freq-${crypto.randomUUID().slice(0, 8)}`,
      fromUserId: sender.id,
      fromUsername: sender.username,
      fromAvatarUrl: sender.avatarUrl,
      fromRank: sender.rank,
      toUserId: target.id,
      toUsername: target.username,
      toAvatarUrl: target.avatarUrl,
      status: 'PENDING',
      createdAt: Date.now(),
    };
    this.friendRequests.set(record.id, record);
    return record;
  }

  public respondToFriendRequest(
    userId: string,
    requestId: string,
    action: 'ACCEPT' | 'DECLINE'
  ): FriendRequestRecord {
    const req = this.friendRequests.get(requestId);
    if (!req) {
      throw new Error('Friend request not found.');
    }
    if (req.toUserId !== userId && req.fromUserId !== userId) {
      throw new Error('Not authorized to respond to this friend request.');
    }

    req.status = action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
    req.respondedAt = Date.now();

    if (action === 'ACCEPT') {
      const setA = this.friendships.get(req.fromUserId) || new Set<string>();
      setA.add(req.toUserId);
      this.friendships.set(req.fromUserId, setA);

      const setB = this.friendships.get(req.toUserId) || new Set<string>();
      setB.add(req.fromUserId);
      this.friendships.set(req.toUserId, setB);
    }

    return req;
  }

  public inviteFriendToGame(params: {
    fromUserId: string;
    fromUsername: string;
    toUserId: string;
    gameType: SupportedGameType;
    gameTitle: string;
    wager: number;
  }): { invite: FriendGameInvite; room: LiveGameRoomState } {
    const sender = this.ensurePlayerRegistered({ id: params.fromUserId, username: params.fromUsername });
    const fairPlay = this.getFairPlayStatus(sender.id, sender.username);
    if (!fairPlay.permissions.canUseFriendInvites) {
      throw new Error('Fair-Play Restriction: Your Merit score is below 60. Complete Bot Rehabilitation matches to unlock Friend Invites.');
    }

    const target = this.players.get(params.toUserId);
    if (!target) {
      throw new Error('Friend not found.');
    }

    const matchId = `friend-match-${crypto.randomUUID().slice(0, 8)}`;
    const isSeededFriend = SEEDED_PLAYERS.some((p) => p.id === target.id);

    const invite: FriendGameInvite = {
      id: `finv-${crypto.randomUUID().slice(0, 8)}`,
      fromUserId: sender.id,
      fromUsername: sender.username,
      toUserId: target.id,
      toUsername: target.username,
      gameType: params.gameType,
      gameTitle: params.gameTitle,
      wager: Math.max(0, Number(params.wager) || 0),
      status: isSeededFriend ? 'ACCEPTED' : 'PENDING',
      matchId,
      createdAt: Date.now(),
    };

    this.friendInvites.set(invite.id, invite);

    const room: LiveGameRoomState = {
      matchId,
      gameType: params.gameType,
      gameTitle: params.gameTitle,
      mode: 'FRIEND',
      wager: invite.wager,
      playerA: { userId: sender.id, username: sender.username },
      playerB: { userId: target.id, username: target.username, isBot: isSeededFriend },
      turn: 'w',
      updatedAt: Date.now(),
    };
    this.gameRooms.set(matchId, room);

    return { invite, room };
  }

  public respondToFriendInvite(userId: string, inviteId: string, action: 'ACCEPT' | 'DECLINE') {
    const invite = this.friendInvites.get(inviteId);
    if (!invite) {
      throw new Error('Friend game invite not found.');
    }
    invite.status = action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
    const room = invite.matchId ? this.gameRooms.get(invite.matchId) : undefined;
    return { invite, room };
  }

  // ============================================================================
  // OPTION 1: INSTANT MATCHMAKING (10s Human Request -> Auto Bot Fallback)
  // ============================================================================

  public createInstantMatchRequest(params: {
    userId: string;
    username: string;
    rank?: number;
    gameType: SupportedGameType;
    gameTitle: string;
    wager: number;
  }): InstantMatchRequest {
    const host = this.ensurePlayerRegistered({
      id: params.userId,
      username: params.username,
      rank: params.rank,
    });

    const fairPlay = this.getFairPlayStatus(host.id, host.username);
    if (!fairPlay.permissions.canPlayInstantMatch) {
      throw new Error('Fair-Play Suspension (Merit < 60): Complete Rehabilitation Bot matches or sign the Fair-Play Pledge first.');
    }

    for (const req of this.instantRequests.values()) {
      if (req.hostUserId === host.id && req.status === 'OPEN') {
        req.status = 'CANCELLED';
      }
    }

    const now = Date.now();
    const request: InstantMatchRequest = {
      id: `inst-${crypto.randomUUID().slice(0, 8)}`,
      hostUserId: host.id,
      hostUsername: host.username,
      hostRank: host.rank,
      hostAvatarUrl: host.avatarUrl,
      gameType: params.gameType,
      gameTitle: params.gameTitle,
      wager: Math.max(0, Number(params.wager) || 0),
      status: 'OPEN',
      createdAt: now,
      expiresAt: now + this.INSTANT_FALLBACK_MS,
    };

    this.instantRequests.set(request.id, request);
    return request;
  }

  public listOpenInstantRequests(excludeUserId?: string): InstantMatchRequest[] {
    const now = Date.now();
    const result: InstantMatchRequest[] = [];
    for (const req of this.instantRequests.values()) {
      if (req.status === 'OPEN') {
        if (now >= req.expiresAt && !req.id.startsWith('inst-seed-')) {
          this.triggerBotFallbackIfExpired(req.id, now);
          continue;
        }
        if (!excludeUserId || req.hostUserId !== excludeUserId) {
          result.push(req);
        }
      }
    }
    return result.sort((a, b) => b.createdAt - a.createdAt);
  }

  public getInstantRequestStatus(requestId: string, now = Date.now()): {
    request: InstantMatchRequest;
    room?: LiveGameRoomState;
    remainingMs: number;
  } {
    const req = this.instantRequests.get(requestId);
    if (!req) {
      throw new Error('Instant match request not found.');
    }

    if (req.status === 'OPEN' && now >= req.expiresAt) {
      this.triggerBotFallbackIfExpired(requestId, now);
    }

    const room = req.matchId ? this.gameRooms.get(req.matchId) : undefined;
    const remainingMs = req.status === 'OPEN' ? Math.max(0, req.expiresAt - now) : 0;
    return { request: req, room, remainingMs };
  }

  public acceptInstantMatchRequest(
    requestId: string,
    accepter: { userId: string; username: string }
  ): { request: InstantMatchRequest; room: LiveGameRoomState } {
    const req = this.instantRequests.get(requestId);
    if (!req) {
      throw new Error('Instant request not found.');
    }
    if (req.status !== 'OPEN') {
      throw new Error(`Request is no longer open (current status: ${req.status}).`);
    }
    if (req.hostUserId === accepter.userId) {
      throw new Error('You cannot accept your own instant match request.');
    }

    const playerB = this.ensurePlayerRegistered({ id: accepter.userId, username: accepter.username });
    const matchId = `inst-match-${crypto.randomUUID().slice(0, 8)}`;

    req.status = 'MATCHED_HUMAN';
    req.acceptedByUserId = playerB.id;
    req.acceptedByUsername = playerB.username;
    req.matchId = matchId;

    const isSeededHost = SEEDED_PLAYERS.some((p) => p.id === req.hostUserId);

    const room: LiveGameRoomState = {
      matchId,
      gameType: req.gameType,
      gameTitle: req.gameTitle,
      mode: 'INSTANT',
      wager: req.wager,
      playerA: { userId: req.hostUserId, username: req.hostUsername },
      playerB: { userId: playerB.id, username: playerB.username, isBot: isSeededHost },
      turn: 'w',
      updatedAt: Date.now(),
    };
    this.gameRooms.set(matchId, room);

    if (req.id === 'inst-seed-luffy') {
      const nextSeed: InstantMatchRequest = {
        ...req,
        id: `inst-seed-${Date.now()}`,
        status: 'OPEN',
        acceptedByUserId: undefined,
        acceptedByUsername: undefined,
        matchId: undefined,
        createdAt: Date.now(),
        expiresAt: Date.now() + 3600_000,
      };
      this.instantRequests.set(nextSeed.id, nextSeed);
    }

    return { request: req, room };
  }

  public triggerBotFallbackIfExpired(
    requestId: string,
    now = Date.now(),
    force = false
  ): { request: InstantMatchRequest; room?: LiveGameRoomState } {
    const req = this.instantRequests.get(requestId);
    if (!req) {
      throw new Error('Instant match request not found.');
    }
    if (req.status !== 'OPEN') {
      return { request: req, room: req.matchId ? this.gameRooms.get(req.matchId) : undefined };
    }
    if (!force && now < req.expiresAt) {
      return { request: req };
    }

    const candidates = BOT_NAMES[req.gameType] || BOT_NAMES['encarto-arena'];
    const botName = candidates[Math.floor(Math.random() * candidates.length)];
    const matchId = `bot-fallback-${crypto.randomUUID().slice(0, 8)}`;

    req.status = 'FALLBACK_BOT';
    req.botOpponentName = botName;
    req.matchId = matchId;

    const room: LiveGameRoomState = {
      matchId,
      gameType: req.gameType,
      gameTitle: req.gameTitle,
      mode: 'INSTANT',
      wager: req.wager,
      playerA: { userId: req.hostUserId, username: req.hostUsername },
      playerB: { userId: `bot-${req.gameType}`, username: botName, isBot: true },
      turn: 'w',
      updatedAt: now,
    };
    this.gameRooms.set(matchId, room);

    return { request: req, room };
  }

  // ============================================================================
  // OPTION 3: CHALLENGER BOARD (Post Challenge + Time -> Requests -> Poster Agrees)
  // ============================================================================

  public listChallenges(): PublicChallengePost[] {
    return Array.from(this.challenges.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  public createChallengePost(params: {
    userId: string;
    username: string;
    rank?: number;
    gameType: SupportedGameType;
    gameTitle: string;
    wager: number;
    scheduledTime: string;
    notes?: string;
  }): PublicChallengePost {
    const creator = this.ensurePlayerRegistered({
      id: params.userId,
      username: params.username,
      rank: params.rank,
    });

    const fairPlay = this.getFairPlayStatus(creator.id, creator.username);
    if (!fairPlay.permissions.canPostOrAgreeChallenger) {
      throw new Error('Fair-Play Probation (Merit < 80): Challenger Board posting is locked until Merit reaches 80+.');
    }

    if (!params.scheduledTime || !params.scheduledTime.trim()) {
      throw new Error('Please specify a time for the challenge.');
    }

    const post: PublicChallengePost = {
      id: `chal-${crypto.randomUUID().slice(0, 8)}`,
      creatorUserId: creator.id,
      creatorUsername: creator.username,
      creatorRank: creator.rank,
      creatorAvatarUrl: creator.avatarUrl,
      gameType: params.gameType,
      gameTitle: params.gameTitle,
      wager: Math.max(0, Number(params.wager) || 0),
      scheduledTime: params.scheduledTime.trim(),
      notes: (params.notes || 'Open platform challenge! Send a challenge request to lock in.').trim(),
      status: 'OPEN',
      applicants: [
        {
          id: `app-auto-${crypto.randomUUID().slice(0, 6)}`,
          applicantUserId: 'user-jinwoo',
          applicantUsername: 'ShadowMonarch',
          applicantRank: 45,
          applicantAvatarUrl: SEEDED_PLAYERS[5].avatarUrl,
          message: `I accept your ${params.gameTitle} terms for ${params.scheduledTime.trim()}! Pick me!`,
          status: 'PENDING',
          createdAt: Date.now() + 100,
        },
      ],
      createdAt: Date.now(),
    };

    this.challenges.set(post.id, post);
    return post;
  }

  public sendChallengeRequest(params: {
    challengeId: string;
    applicantUserId: string;
    applicantUsername: string;
    applicantRank?: number;
    message?: string;
  }): PublicChallengePost {
    const post = this.challenges.get(params.challengeId);
    if (!post) {
      throw new Error('Challenge not found.');
    }
    if (post.status !== 'OPEN') {
      throw new Error('This challenge has already been locked in with an opponent.');
    }
    if (post.creatorUserId === params.applicantUserId) {
      throw new Error('You cannot send a challenge request to your own challenge post.');
    }

    const applicant = this.ensurePlayerRegistered({
      id: params.applicantUserId,
      username: params.applicantUsername,
      rank: params.applicantRank,
    });

    const existing = post.applicants.find((a) => a.applicantUserId === applicant.id);
    if (existing) {
      existing.message = params.message?.trim() || existing.message;
      return post;
    }

    const appRecord: ChallengeApplicant = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      applicantUserId: applicant.id,
      applicantUsername: applicant.username,
      applicantRank: applicant.rank,
      applicantAvatarUrl: applicant.avatarUrl,
      message: (params.message || `Ready to play ${post.gameTitle} at ${post.scheduledTime}!`).trim(),
      status: 'PENDING',
      createdAt: Date.now(),
    };
    post.applicants.push(appRecord);

    const isSeededCreator = SEEDED_PLAYERS.some((p) => p.id === post.creatorUserId);
    if (isSeededCreator) {
      this.agreeToChallengeApplicant({
        challengeId: post.id,
        creatorUserId: post.creatorUserId,
        applicantId: appRecord.id,
      });
    }

    return post;
  }

  public agreeToChallengeApplicant(params: {
    challengeId: string;
    creatorUserId: string;
    applicantId: string;
  }): { challenge: PublicChallengePost; room: LiveGameRoomState } {
    const post = this.challenges.get(params.challengeId);
    if (!post) {
      throw new Error('Challenge post not found.');
    }
    if (post.creatorUserId !== params.creatorUserId) {
      throw new Error('Only the user who posted the challenge can agree to a challenger.');
    }

    const chosen = post.applicants.find(
      (a) => a.id === params.applicantId || a.applicantUserId === params.applicantId
    );
    if (!chosen) {
      throw new Error('Challenger request not found.');
    }

    for (const app of post.applicants) {
      app.status = app.id === chosen.id ? 'ACCEPTED' : 'REJECTED';
    }

    const matchId = `chal-match-${crypto.randomUUID().slice(0, 8)}`;
    post.status = 'AGREED';
    post.selectedApplicantId = chosen.id;
    post.selectedChallengerUserId = chosen.applicantUserId;
    post.selectedChallengerUsername = chosen.applicantUsername;
    post.matchId = matchId;

    const isBotOpponent =
      SEEDED_PLAYERS.some((p) => p.id === chosen.applicantUserId) ||
      SEEDED_PLAYERS.some((p) => p.id === post.creatorUserId);

    const room: LiveGameRoomState = {
      matchId,
      gameType: post.gameType,
      gameTitle: post.gameTitle,
      mode: 'CHALLENGER',
      wager: post.wager,
      playerA: { userId: post.creatorUserId, username: post.creatorUsername },
      playerB: {
        userId: chosen.applicantUserId,
        username: chosen.applicantUsername,
        isBot: isBotOpponent,
      },
      turn: 'w',
      updatedAt: Date.now(),
    };
    this.gameRooms.set(matchId, room);

    // Reward Challenger Honor (+3 Merit)
    this.recordFairPlayEvent({
      userId: post.creatorUserId,
      username: post.creatorUsername,
      eventType: 'CHALLENGE_HONORED_ON_TIME',
      notes: `Agreed fixture vs ${chosen.applicantUsername}`,
    });

    return { challenge: post, room };
  }

  public getRoom(matchId: string): LiveGameRoomState | undefined {
    return this.gameRooms.get(matchId);
  }

  public updateRoomState(
    matchId: string,
    patch: Partial<Pick<LiveGameRoomState, 'turn' | 'boardState' | 'progressA' | 'progressB' | 'scoreA' | 'scoreB' | 'winner'>>
  ): LiveGameRoomState | undefined {
    const room = this.gameRooms.get(matchId);
    if (!room) return undefined;
    Object.assign(room, patch, { updatedAt: Date.now() });
    return room;
  }

  // ============================================================================
  // FAIR-PLAY & SPORTSMANSHIP RULE ENGINE METHODS
  // ============================================================================

  public getFairPlayStatus(userId: string, username: string): PlayerFairPlayStatus {
    const existing = this.fairPlayProfiles.get(userId);
    if (existing) {
      existing.username = username || existing.username;
      return existing;
    }

    const initialScore = 100;
    const evaluated = evaluateFairPlayTierAndPermissions(initialScore);
    const now = Date.now();

    const status: PlayerFairPlayStatus = {
      userId,
      username,
      meritScore: initialScore,
      tier: evaluated.tier,
      tierLabel: evaluated.tierLabel,
      pledgeSigned: false,
      cleanMatchStreak: 5,
      commendationsReceived: 12,
      commendationsGiven: 8,
      permissions: evaluated.permissions,
      rulesCatalog: ESPORTS_RULES_CATALOG,
      ledger: [
        {
          id: `fpl-init-1-${userId}`,
          userId,
          eventType: 'CLEAN_MATCH_COMPLETED',
          ruleCode: 'ART-601',
          title: 'Clean Match Streak Verified (Zero Disconnects)',
          delta: 2,
          scoreAfter: 100,
          timestamp: now - 3600_000,
        },
        {
          id: `fpl-init-2-${userId}`,
          userId,
          eventType: 'COMMENDATION_RECEIVED',
          ruleCode: 'ART-601',
          title: 'Post-Match Sportsmanship Commendation (+GG) from MikasaAckerman',
          delta: 2,
          scoreAfter: 100,
          timestamp: now - 1800_000,
        },
      ],
      recentReports: [],
    };

    this.fairPlayProfiles.set(userId, status);
    return status;
  }

  public recordFairPlayEvent(params: {
    userId: string;
    username: string;
    eventType: FairPlayEventType;
    notes?: string;
  }): PlayerFairPlayStatus {
    const status = this.getFairPlayStatus(params.userId, params.username);
    const meta = EVENT_DELTAS[params.eventType];
    if (!meta) {
      throw new Error(`Unknown fair play event: ${params.eventType}`);
    }

    const nextScore = Math.max(0, Math.min(100, status.meritScore + meta.delta));
    status.meritScore = nextScore;
    status.cleanMatchStreak = meta.delta > 0 ? status.cleanMatchStreak + 1 : 0;

    const evaluated = evaluateFairPlayTierAndPermissions(nextScore);
    status.tier = evaluated.tier;
    status.tierLabel = evaluated.tierLabel;
    status.permissions = evaluated.permissions;

    status.ledger = [
      {
        id: `fpl-${crypto.randomUUID().slice(0, 8)}`,
        userId: status.userId,
        eventType: params.eventType,
        ruleCode: meta.ruleCode,
        title: params.notes ? `${meta.title} (${params.notes})` : meta.title,
        delta: meta.delta,
        scoreAfter: nextScore,
        timestamp: Date.now(),
        notes: params.notes,
      },
      ...status.ledger.slice(0, 19),
    ];

    return status;
  }

  public signFairPlayPledge(userId: string, username: string): PlayerFairPlayStatus {
    const status = this.getFairPlayStatus(userId, username);
    status.pledgeSigned = true;
    return this.recordFairPlayEvent({
      userId,
      username,
      eventType: 'PLEDGE_SIGNED',
      notes: 'Signed Encarto Esports Code of Conduct Covenant',
    });
  }

  public commendOpponent(params: {
    fromUserId: string;
    fromUsername: string;
    targetUsername: string;
    gameTitle?: string;
  }): PlayerFairPlayStatus {
    const status = this.getFairPlayStatus(params.fromUserId, params.fromUsername);
    status.commendationsGiven += 1;
    status.commendationsReceived += 1;
    return this.recordFairPlayEvent({
      userId: params.fromUserId,
      username: params.fromUsername,
      eventType: 'COMMENDATION_RECEIVED',
      notes: `Sportsmanship +GG with ${params.targetUsername}${params.gameTitle ? ` in ${params.gameTitle}` : ''}`,
    });
  }

  public reportFairPlayViolation(params: {
    reporterId: string;
    reporterUsername: string;
    targetUsername: string;
    category: RuleCategory;
    reason: FairPlayEventType;
    details?: string;
    simulateOnSelf?: boolean;
  }): { report: FairPlayReportRecord; status: PlayerFairPlayStatus } {
    const status = this.getFairPlayStatus(params.reporterId, params.reporterUsername);
    const meta = EVENT_DELTAS[params.reason] || EVENT_DELTAS.AFK_OR_RAGE_QUIT;

    const report: FairPlayReportRecord = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      reporterId: params.reporterId,
      reporterUsername: params.reporterUsername,
      targetUsername: params.targetUsername || 'ReportedPilot',
      category: params.category,
      reason: params.reason,
      details: (params.details || 'Telemetry & replay rule verification matched.').trim(),
      status: 'VERIFIED_PENALTY_APPLIED',
      meritPenaltyApplied: meta.delta,
      createdAt: Date.now(),
    };

    status.recentReports = [report, ...status.recentReports.slice(0, 9)];

    if (params.simulateOnSelf) {
      this.recordFairPlayEvent({
        userId: params.reporterId,
        username: params.reporterUsername,
        eventType: params.reason,
        notes: `Rule Enforcement Check: ${meta.ruleCode}`,
      });
    }

    return { report, status };
  }
}

export const socialMatchmakingService = new SocialMatchmakingService();
