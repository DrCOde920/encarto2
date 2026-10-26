import React, { useState, useEffect, useCallback } from 'react';
import {
  Swords,
  Zap,
  Users,
  Calendar,
  Crown,
  Disc,
  Car,
  Bike,
  UserPlus,
  UserCheck,
  UserX,
  Clock,
  CheckCircle2,
  Bot,
  Send,
  ShieldAlert,
  Play,
  Sparkles,
  Scale,
  ThumbsUp,
  AlertOctagon,
  FileCheck2,
  Award,
  Lock,
  Unlock,
} from 'lucide-react';
import { User, Theme } from './types';
import { PvpChess } from './PvpChess';
import { PvpCheckers } from './PvpCheckers';
import { PvpCarRacing } from './PvpCarRacing';
import { PvpStuntBikeRacing } from './PvpStuntBikeRacing';
import { EncartoArena } from './game/EncartoArena';
import { FullscreenGameShell } from './components/FullscreenGameShell';
import { api } from './apiClient';

interface PvPPanelProps {
  currentUser: User;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  selectedTheme: Theme;
  allUsers: any[];
  setAllUsers: React.Dispatch<React.SetStateAction<any[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type MatchmakingTab = 'INSTANT' | 'FRIEND' | 'CHALLENGER' | 'FAIRPLAY';
type SupportedGame = 'CHESS' | 'CHECKERS' | 'CAR_RACING' | 'STUNT_BIKE' | 'MECHA_STRIKE';

const GAMES_META: Array<{
  id: SupportedGame;
  name: string;
  subtitle: string;
  icon: any;
  accent: string;
}> = [
  { id: 'MECHA_STRIKE', name: 'Mecha Strike 3D', subtitle: '3D Isometric Arena Shooter', icon: Swords, accent: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10' },
  { id: 'CHESS', name: 'Grandmaster Chess', subtitle: 'Tactical 8x8 Board Strategy', icon: Crown, accent: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  { id: 'CHECKERS', name: 'Arena Checkers', subtitle: 'Fast Jump-Capture Blitz', icon: Disc, accent: 'text-red-400 border-red-500/30 bg-red-500/10' },
  { id: 'CAR_RACING', name: 'Nitro Street Racing', subtitle: '3-Lane Highway Overdrive', icon: Car, accent: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
  { id: 'STUNT_BIKE', name: 'X-Trials Stunt Bike', subtitle: 'Freestyle Combo Trick Park', icon: Bike, accent: 'text-purple-400 border-purple-500/30 bg-purple-500/10' },
];

export const PvPPanel: React.FC<PvPPanelProps> = ({
  currentUser,
  setCurrentUser,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<MatchmakingTab>('INSTANT');
  const [selectedGame, setSelectedGame] = useState<SupportedGame>('CHESS');
  const [wager, setWager] = useState<number>(25);

  // Active Game Session State
  const [activeMatch, setActiveMatch] = useState<{
    matchId: string;
    gameType: SupportedGame;
    opponentName: string;
    opponentId?: string;
    isBot: boolean;
    wager: number;
    mode: MatchmakingTab;
  } | null>(null);

  // Option 1: Instant Matchmaking (10s countdown -> Bot fallback)
  const [instantRequest, setInstantRequest] = useState<any | null>(null);
  const [instantCountdown, setInstantCountdown] = useState<number>(10);
  const [openInstantList, setOpenInstantList] = useState<any[]>([]);

  // Option 2: Facebook-style Friends & Invites
  const [friendsData, setFriendsData] = useState<{
    friends: any[];
    incomingRequests: any[];
    outgoingRequests: any[];
    suggestions: any[];
    incomingGameInvites: any[];
  }>({
    friends: [],
    incomingRequests: [],
    outgoingRequests: [],
    suggestions: [],
    incomingGameInvites: [],
  });

  // Option 3: Challenger Board
  const [challenges, setChallenges] = useState<any[]>([]);
  const [challengeTime, setChallengeTime] = useState<string>('Today, 21:00 UTC');
  const [challengeNote, setChallengeNote] = useState<string>('Best of 1 • Fair Play Rules • Instant Escrow');
  const [requestMsgMap, setRequestMsgMap] = useState<Record<string, string>>({});

  // Option 4: COD / Blood Strike Fair-Play & Merit System
  const [fairPlayData, setFairPlayData] = useState<{
    profile: any;
    rules: any[];
  } | null>(null);
  const [commendTargetId, setCommendTargetId] = useState<string>('u-luffy');
  const [reportTargetId, setReportTargetId] = useState<string>('u-bakugo');
  const [reportViolationType, setReportViolationType] = useState<string>('AFK_OR_QUIT');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [simulateSelfPenalty, setSimulateSelfPenalty] = useState<boolean>(true);

  const refreshSocialState = useCallback(async () => {
    try {
      const [fRes, iRes, cRes, fpRes] = await Promise.all([
        api.getFriendsOverview(),
        api.getOpenInstantRequests(),
        api.getChallenges(),
        api.getFairPlayStatus(),
      ]);
      if (fRes && !fRes.error) setFriendsData(fRes);
      if (iRes?.requests) setOpenInstantList(iRes.requests);
      if (cRes?.challenges) setChallenges(cRes.challenges);
      if (fpRes?.status) {
        setFairPlayData({
          profile: fpRes.status,
          rules: fpRes.status.rulesCatalog || [],
        });
      } else if (fpRes?.profile) {
        setFairPlayData(fpRes);
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    refreshSocialState();
    const interval = setInterval(refreshSocialState, 4000);
    return () => clearInterval(interval);
  }, [refreshSocialState]);

  // Option 1: 10-second Instant Match Timer -> Bot Fallback
  useEffect(() => {
    if (!instantRequest) return;
    const tick = setInterval(async () => {
      const elapsedSec = (Date.now() - instantRequest.createdAt) / 1000;
      const remaining = Math.max(0, Math.ceil((10 - elapsedSec) * 10) / 10);
      setInstantCountdown(remaining);

      if (remaining <= 0) {
        clearInterval(tick);
        const res = await api.triggerInstantBotFallback(instantRequest.id);
        const reqObj = res?.request || instantRequest;
        setInstantRequest(null);
        showToast('No human accepted within 10s — deploying Tactical AI Bot!', 'info');
        setActiveMatch({
          matchId: reqObj.matchId || `match-bot-${Date.now()}`,
          gameType: reqObj.gameType || selectedGame,
          opponentName: reqObj.opponentName || 'Encarto Tactical Bot',
          isBot: true,
          wager: reqObj.wager ?? wager,
          mode: 'INSTANT',
        });
      } else {
        const statusRes = await api.getInstantRequestStatus(instantRequest.id);
        if (statusRes?.request?.status === 'MATCHED_HUMAN' || statusRes?.request?.status === 'FALLBACK_BOT') {
          clearInterval(tick);
          const matched = statusRes.request;
          setInstantRequest(null);
          showToast(`Match locked vs ${matched.opponentName}!`, 'success');
          setActiveMatch({
            matchId: matched.matchId,
            gameType: matched.gameType,
            opponentName: matched.opponentName,
            isBot: matched.status === 'FALLBACK_BOT',
            wager: matched.wager,
            mode: 'INSTANT',
          });
        }
      }
    }, 250);

    return () => clearInterval(tick);
  }, [instantRequest, selectedGame, wager, showToast]);

  const handleStartInstantMatch = async () => {
    if (currentUser.balance < wager) {
      showToast('Insufficient wallet balance for this wager.', 'error');
      return;
    }
    const res = await api.createInstantMatchRequest(selectedGame, wager);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    const req = res?.request || {
      id: `inst-local-${Date.now()}`,
      gameType: selectedGame,
      wager,
      createdAt: Date.now(),
    };
    setInstantCountdown(10);
    setInstantRequest(req);
    showToast('Instant Match broadcast live! Waiting up to 10s for a player before Bot fallback.', 'info');
  };

  const handleAcceptOpenInstant = async (reqItem: any) => {
    const res = await api.acceptInstantRequest(reqItem.id);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    const matched = res?.request || reqItem;
    const hostName = reqItem.hostUsername || reqItem.creatorName || 'Challenger';
    showToast(`Accepted ${hostName}'s Instant Match! Launching game...`, 'success');
    setActiveMatch({
      matchId: matched.matchId || `match-human-${Date.now()}`,
      gameType: (matched.gameType?.toUpperCase() === 'BIKE' ? 'STUNT_BIKE' : matched.gameType?.toUpperCase() === 'CAR' ? 'CAR_RACING' : matched.gameType?.toUpperCase() || selectedGame) as SupportedGame,
      opponentName: hostName,
      opponentId: reqItem.hostUserId || reqItem.creatorId,
      isBot: false,
      wager: matched.wager || 0,
      mode: 'INSTANT',
    });
  };

  // Option 2 Handlers (Facebook-style Friends)
  const handleSendFriendRequest = async (toUserId: string, username: string) => {
    const res = await api.sendFriendRequest(toUserId);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Friend request sent to ${username}!`, 'success');
    refreshSocialState();
  };

  const handleRespondFriendRequest = async (requestId: string, action: 'ACCEPT' | 'DECLINE', fromName: string) => {
    const res = await api.respondFriendRequest(requestId, action);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast(
      action === 'ACCEPT' ? `You and ${fromName} are now friends on Encarto!` : `Friend request from ${fromName} removed.`,
      action === 'ACCEPT' ? 'success' : 'info'
    );
    refreshSocialState();
  };

  const handleInviteFriendToPlay = async (friend: any) => {
    const res = await api.inviteFriendToGame(friend.id, selectedGame, wager);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    const invite = res?.invite;
    showToast(`${friend.username} accepted your friend game invite! Entering arena...`, 'success');
    setActiveMatch({
      matchId: invite?.matchId || `friend-match-${Date.now()}`,
      gameType: selectedGame,
      opponentName: friend.username,
      opponentId: friend.id,
      isBot: false,
      wager,
      mode: 'FRIEND',
    });
  };

  // Option 3 Handlers (Challenger Board)
  const handlePostChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeTime.trim()) {
      showToast('Please specify the time for your challenge.', 'error');
      return;
    }
    const res = await api.createChallenge({
      gameType: selectedGame,
      wager,
      scheduledTime: challengeTime,
      note: challengeNote,
    });
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Challenge posted to the global board! Contenders can now send requests.', 'success');
    refreshSocialState();
  };

  const handleSendChallengeRequest = async (challengeId: string, creatorName: string) => {
    const msg = requestMsgMap[challengeId] || 'Ready for the scheduled match!';
    const res = await api.sendChallengeRequest(challengeId, msg);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Challenge request sent to ${creatorName}! Waiting for poster agreement.`, 'success');
    refreshSocialState();
  };

  const handleAgreeToChallenger = async (challenge: any, applicant: any) => {
    const appId = applicant.id || applicant.userId;
    const appName = applicant.applicantUsername || applicant.username || 'Contender';
    const res = await api.agreeToChallengeApplicant(challenge.id, appId);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    const updated = res?.challenge || challenge;
    showToast(`Agreed to battle ${appName}! Launching ${challenge.gameTitle || challenge.gameType}...`, 'success');
    const rawGame = (challenge.gameType || '').toUpperCase();
    const mappedGame: SupportedGame =
      rawGame === 'BIKE' ? 'STUNT_BIKE' : rawGame === 'CAR' ? 'CAR_RACING' : rawGame === 'ENCARTO-ARENA' ? 'MECHA_STRIKE' : (rawGame as SupportedGame) || selectedGame;
    setActiveMatch({
      matchId: updated.matchId || `chal-match-${Date.now()}`,
      gameType: mappedGame,
      opponentName: appName,
      opponentId: applicant.applicantUserId || applicant.userId,
      isBot: false,
      wager: challenge.wager || 0,
      mode: 'CHALLENGER',
    });
    refreshSocialState();
  };

  // Option 4 Handlers (COD / Blood Strike Fair-Play & Merit System)
  const handleSignFairPlayPledge = async () => {
    const res = await api.signFairPlayPledge();
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Esports Code of Conduct signed! +5 Merit Score awarded.', 'success');
    refreshSocialState();
  };

  const handleCommendPlayer = async () => {
    const res = await api.commendOpponent(commendTargetId);
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Sportsmanship Commendation (+GG) sent! Both players gained Merit.', 'success');
    refreshSocialState();
  };

  const handleSubmitViolationReport = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.reportFairPlayViolation({
      targetUserId: reportTargetId,
      violationType: reportViolationType,
      details: reportDetails || 'Automated Tribunal Rule Enforcement Check',
      applyToSelfDemo: simulateSelfPenalty,
    });
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast(res.message || 'Rule enforcement processed.', simulateSelfPenalty ? 'info' : 'success');
    setReportDetails('');
    refreshSocialState();
  };

  const handleRehabilitateCleanMatch = async () => {
    const res = await api.recordFairPlayEvent('CLEAN_MATCH_COMPLETED', 'Completed verified Fair-Play rehabilitation match (+5 Merit)');
    if (res?.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Clean match verified! +5 Merit restored.', 'success');
    refreshSocialState();
  };

  const handleMatchCompleted = (didWin: boolean) => {
    if (!activeMatch) return;
    const prize = activeMatch.wager > 0 ? activeMatch.wager : 20;
    const multiplier = fairPlayData?.profile?.permissions?.xpMultiplier ?? 1.0;
    const adjustedPrize = Math.round(prize * multiplier);
    if (didWin) {
      setCurrentUser((prev) => (prev ? { ...prev, balance: prev.balance + adjustedPrize } : null));
      showToast(
        `Victory vs ${activeMatch.opponentName}! +$${adjustedPrize} (${multiplier}x Merit Multiplier) credited.`,
        'success'
      );
    } else {
      showToast(`Match completed vs ${activeMatch.opponentName}. Good game!`, 'info');
    }
    api.recordFairPlayEvent('CLEAN_MATCH_COMPLETED', `Clean match completed in ${activeMatch.gameType}`).catch(() => {});
  };

  // Render Active Game Viewport when a match is running
  if (activeMatch) {
    const activeGameTitle = GAMES_META.find((g) => g.id === activeMatch.gameType)?.name || activeMatch.gameType;
    return (
      <FullscreenGameShell
        gameTitle={activeGameTitle}
        requiresTilt={true}
        modeBadge={`${activeMatch.mode} • VS ${activeMatch.opponentName}`}
        onExit={() => setActiveMatch(null)}
      >
        <div className="flex-1 flex flex-col w-full h-full overflow-y-auto px-2 py-2 sm:px-4 sm:py-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900/90 border border-white/10 px-3 py-2 rounded-xl">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 text-[9px] font-black uppercase shrink-0">
                {activeMatch.mode} MODE
              </span>
              <span className="text-[11px] font-black uppercase text-white truncate">
                {activeGameTitle} • VS {activeMatch.opponentName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  await api.commendOpponent(activeMatch.opponentId || 'u-luffy', activeMatch.matchId);
                  showToast(`Sent +GG Sportsmanship Commendation to ${activeMatch.opponentName}! (+2 Merit)`, 'success');
                  refreshSocialState();
                }}
                className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-[10px] font-black uppercase flex items-center gap-1"
              >
                <ThumbsUp className="w-3 h-3" /> +GG
              </button>
              <button
                onClick={() => setActiveMatch(null)}
                className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-[10px] font-black uppercase"
              >
                Exit Hub
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            {activeMatch.gameType === 'CHESS' && (
              <PvpChess
                matchId={activeMatch.matchId}
                opponentName={activeMatch.opponentName}
                isBotMatch={activeMatch.isBot}
                wager={activeMatch.wager}
                onExit={() => setActiveMatch(null)}
                onGameEnd={(winner) => handleMatchCompleted(winner === 'White')}
              />
            )}
            {activeMatch.gameType === 'CHECKERS' && (
              <PvpCheckers
                matchId={activeMatch.matchId}
                opponentName={activeMatch.opponentName}
                isBotMatch={activeMatch.isBot}
                wager={activeMatch.wager}
                onExit={() => setActiveMatch(null)}
                onGameEnd={(winner) => handleMatchCompleted(winner === 'Red')}
              />
            )}
            {activeMatch.gameType === 'CAR_RACING' && (
              <PvpCarRacing
                matchId={activeMatch.matchId}
                opponentName={activeMatch.opponentName}
                isBotMatch={activeMatch.isBot}
                wager={activeMatch.wager}
                onExit={() => setActiveMatch(null)}
                onGameEnd={(winner) => handleMatchCompleted(winner === 'Player 1')}
              />
            )}
            {activeMatch.gameType === 'STUNT_BIKE' && (
              <PvpStuntBikeRacing
                matchId={activeMatch.matchId}
                opponentName={activeMatch.opponentName}
                isBotMatch={activeMatch.isBot}
                wager={activeMatch.wager}
                onExit={() => setActiveMatch(null)}
                onGameEnd={(winner) => handleMatchCompleted(winner === 'Player 1')}
              />
            )}
            {activeMatch.gameType === 'MECHA_STRIKE' && (
              <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 rounded-2xl border border-white/10 p-1.5 sm:p-4">
                <EncartoArena
                  playerName={currentUser.username}
                  initialOnline={!activeMatch.isBot}
                  initialMode="BOT_DUEL"
                  initialDifficulty="HARD"
                  initialBotCount={1}
                  onBackToHub={() => setActiveMatch(null)}
                />
              </div>
            )}
          </div>
        </div>
      </FullscreenGameShell>
    );
  }

  const fpProfile = fairPlayData?.profile;
  const fpRules = fairPlayData?.rules || [];

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner & Cross-Platform Game Selector */}
      <div className="p-5 sm:p-7 rounded-3xl bg-gradient-to-br from-red-600/20 via-zinc-900/95 to-zinc-950 border border-red-500/30 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 text-[10px] font-black uppercase tracking-widest mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Mobile & PC Cross-Play + Fair-Play Merit Guard
            </div>
            <h2 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter text-white">
              Encarto 3-Way Matchmaking & Social Hub
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Select any game below, set your escrow wager, and launch via <strong className="text-white">1. Instant (10s→Bot)</strong>, <strong className="text-white">2. Friend</strong>, <strong className="text-white">3. Challenger Board</strong>, or inspect <strong className="text-emerald-400">4. Fair-Play & Merit Rules</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Merit Score Pill */}
            {fpProfile && (
              <button
                type="button"
                onClick={() => setActiveTab('FAIRPLAY')}
                className={`px-3.5 py-2.5 rounded-2xl border flex items-center gap-2.5 transition-all ${
                  fpProfile.meritScore >= 80
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : fpProfile.meritScore >= 60
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-red-500/15 border-red-500/40 text-red-300'
                }`}
              >
                <Scale className="w-4 h-4" />
                <div className="text-left">
                  <span className="text-[9px] font-black uppercase block opacity-80">Merit Credit Score</span>
                  <span className="text-xs font-black uppercase">
                    {fpProfile.meritScore}/100 • {fpProfile.tierLabel}
                  </span>
                </div>
              </button>
            )}

            {/* Wager Selector */}
            <div className="flex items-center gap-2 bg-zinc-900/90 p-2.5 rounded-2xl border border-white/10">
              <span className="text-[10px] font-black uppercase text-zinc-400 px-2">Wager:</span>
              {[0, 25, 50, 100].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setWager(amt)}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs transition-all min-h-[38px] ${
                    wager === amt
                      ? 'bg-emerald-500 text-black shadow-lg'
                      : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                  }`}
                >
                  {amt === 0 ? 'FREE' : `$${amt}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 5 Cross-Platform Games Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {GAMES_META.map((game) => {
            const Icon = game.icon;
            const isSelected = selectedGame === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => setSelectedGame(game.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 min-h-[64px] ${
                  isSelected
                    ? 'bg-white/10 border-white shadow-[0_0_20px_rgba(255,255,255,0.12)]'
                    : 'bg-zinc-900/70 border-white/10 hover:border-white/25'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${game.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase text-white truncate">{game.name}</p>
                  <p className="text-[10px] text-zinc-400 truncate">{game.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Matchmaking Modes + Fair-Play Tab Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('INSTANT')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 min-h-[72px] ${
            activeTab === 'INSTANT'
              ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg'
              : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:text-white'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 block">Option 1</span>
            <span className="text-sm font-black uppercase text-white">1. Instant (10s → Bot)</span>
            <span className="text-[11px] text-zinc-400 block">Random player accepts or 10s Bot fallback</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('FRIEND')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 min-h-[72px] ${
            activeTab === 'FRIEND'
              ? 'bg-blue-500/15 border-blue-400 text-white shadow-lg'
              : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:text-white'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center shrink-0 relative">
            <Users className="w-6 h-6 text-blue-400" />
            {friendsData.incomingRequests.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center">
                {friendsData.incomingRequests.length}
              </span>
            )}
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-blue-400 block">Option 2</span>
            <span className="text-sm font-black uppercase text-white">2. Friends (Social Hub)</span>
            <span className="text-[11px] text-zinc-400 block">Add/Accept Friends & Invite to Play</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('CHALLENGER')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 min-h-[72px] ${
            activeTab === 'CHALLENGER'
              ? 'bg-purple-500/15 border-purple-400 text-white shadow-lg'
              : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:text-white'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-400 block">Option 3</span>
            <span className="text-sm font-black uppercase text-white">3. Challenger Board</span>
            <span className="text-[11px] text-zinc-400 block">Post Challenge & Agree Who to Battle</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('FAIRPLAY')}
          className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 min-h-[72px] ${
            activeTab === 'FAIRPLAY'
              ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-lg'
              : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:text-white'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
            <Scale className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">COD / Blood Strike</span>
            <span className="text-sm font-black uppercase text-white">4. Fair Play & Merit Code</span>
            <span className="text-[11px] text-zinc-400 block">Sportsmanship Rules, Merit & Tribunal</span>
          </div>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* OPTION 1: INSTANT MATCH (10S HUMAN QUEUE -> BOT FALLBACK)             */}
      {/* ===================================================================== */}
      {activeTab === 'INSTANT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-zinc-900/70 border border-white/10 rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase">
                  10-Second Smart Queue
                </span>
                <span className="text-xs font-bold text-zinc-400">
                  Selected: <strong className="text-white">{GAMES_META.find((g) => g.id === selectedGame)?.name}</strong>
                </span>
              </div>
              <h3 className="text-xl font-black uppercase text-white mb-2">
                Broadcast Instant Match Request
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                Your request is broadcast live to all online Encarto players. Any random player who sees your request can accept it immediately. If nobody accepts within <strong className="text-amber-400">10.0 seconds</strong>, you automatically drop into the arena against our calibrated AI Bot!
              </p>
            </div>

            {instantRequest ? (
              <div className="p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-400/50 text-center space-y-3">
                <div className="text-3xl font-black text-amber-400 font-mono">
                  {instantCountdown.toFixed(1)}s
                </div>
                <p className="text-xs font-black uppercase text-white">
                  Broadcasting to Online Players... Auto-Bot Fallback in {instantCountdown.toFixed(1)}s
                </p>
                <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${(instantCountdown / 10) * 100}%` }}
                  />
                </div>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await api.triggerInstantBotFallback(instantRequest.id);
                      const reqObj = res?.request || instantRequest;
                      setInstantRequest(null);
                      setActiveMatch({
                        matchId: reqObj.matchId || `match-bot-${Date.now()}`,
                        gameType: selectedGame,
                        opponentName: 'Encarto Tactical Bot',
                        isBot: true,
                        wager,
                        mode: 'INSTANT',
                      });
                    }}
                    className="px-4 py-2 bg-amber-500 text-black font-black uppercase text-xs rounded-xl"
                  >
                    Launch Bot Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstantRequest(null)}
                    className="px-4 py-2 bg-zinc-800 text-zinc-300 font-black uppercase text-xs rounded-xl"
                  >
                    Cancel Queue
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleStartInstantMatch}
                className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black font-black uppercase text-sm rounded-2xl shadow-xl flex items-center justify-center gap-2 min-h-[54px]"
              >
                <Zap className="w-5 h-5" /> Launch Instant Match ({GAMES_META.find((g) => g.id === selectedGame)?.name})
              </button>
            )}
          </div>

          {/* Live Open Instant Requests from Random Players */}
          <div className="lg:col-span-6 bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
            <h3 className="text-base font-black uppercase text-white mb-1 flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-400" /> Live Instant Requests From Random Players
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Accept any player's live request below before their timer expires to enter an instant head-to-head match.
            </p>

            <div className="space-y-3">
              {openInstantList.map((req) => {
                const hostName = req.hostUsername || req.creatorName || 'Online Pilot';
                const hostAvatar = req.hostAvatarUrl || req.creatorAvatar;
                return (
                  <div
                    key={req.id}
                    className="p-4 rounded-2xl bg-zinc-950/90 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img src={hostAvatar} alt={hostName} className="w-11 h-11 rounded-xl bg-zinc-800" />
                      <div>
                        <p className="text-sm font-black text-white">{hostName}</p>
                        <p className="text-[11px] font-bold text-amber-400 uppercase">
                          {req.gameTitle || req.gameType} • {req.wager > 0 ? `$${req.wager} Wager` : 'Free Play'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAcceptOpenInstant(req)}
                      className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase text-xs rounded-xl min-h-[42px]"
                    >
                      Accept Instant Match
                    </button>
                  </div>
                );
              })}
              {openInstantList.length === 0 && (
                <div className="p-8 text-center text-xs text-zinc-500 border border-dashed border-white/10 rounded-2xl">
                  No open human requests right now — click "Launch Instant Match" to broadcast yours or play against the AI Bot!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTION 2: FACEBOOK-STYLE FRIENDS & DIRECT FRIEND INVITE               */}
      {/* ===================================================================== */}
      {activeTab === 'FRIEND' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Column 1: Incoming Friend Requests & Your Friends List */}
          <div className="lg:col-span-7 space-y-6">
            {/* Incoming Friend Requests (Facebook Style Confirm / Delete) */}
            <div className="bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-black uppercase text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-blue-400" /> Friend Requests ({friendsData.incomingRequests.length})
                </h3>
                <span className="text-[10px] font-bold uppercase text-zinc-400">Social Connect</span>
              </div>

              {friendsData.incomingRequests.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {friendsData.incomingRequests.map((req) => {
                    const fromName = req.fromUsername || req.fromName || 'Encarto Pilot';
                    const fromAvatar = req.fromAvatarUrl || req.fromAvatar;
                    return (
                      <div key={req.id} className="p-4 rounded-2xl bg-zinc-950 border border-blue-500/30 flex flex-col justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img src={fromAvatar} alt={fromName} className="w-12 h-12 rounded-xl bg-zinc-800" />
                          <div>
                            <p className="text-sm font-black text-white">{fromName}</p>
                            <p className="text-[11px] text-zinc-400">Rank #{req.fromRank || 15} Competitor</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleRespondFriendRequest(req.id, 'ACCEPT', fromName)}
                            className="py-2 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-xs rounded-xl flex items-center justify-center gap-1 min-h-[40px]"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespondFriendRequest(req.id, 'DECLINE', fromName)}
                            className="py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-black uppercase text-xs rounded-xl flex items-center justify-center gap-1 min-h-[40px]"
                          >
                            <UserX className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">No pending incoming friend requests.</p>
              )}
            </div>

            {/* Your Friends List -> Invite Friend to Play */}
            <div className="bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-black uppercase text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-400" /> Your Friends ({friendsData.friends.length})
                </h3>
                <span className="text-xs text-zinc-400">
                  Invite to play <strong className="text-white">{GAMES_META.find((g) => g.id === selectedGame)?.name}</strong>
                </span>
              </div>

              <div className="space-y-3">
                {friendsData.friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="p-4 rounded-2xl bg-zinc-950/90 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img src={friend.avatarUrl} alt={friend.username} className="w-12 h-12 rounded-xl bg-zinc-800" />
                        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-zinc-950" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-white">{friend.username}</p>
                        <p className="text-[11px] text-zinc-400">
                          {friend.title} • Rank #{friend.rank}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInviteFriendToPlay(friend)}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-xs rounded-xl flex items-center gap-1.5 shadow-lg min-h-[42px]"
                    >
                      <Send className="w-3.5 h-3.5" /> Invite to Play ({selectedGame})
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Column 2: People You May Know (Send Friend Requests) */}
          <div className="lg:col-span-5 bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
            <h3 className="text-base font-black uppercase text-white mb-1 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-cyan-400" /> People You May Know
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Connect with players across the Encarto network just like Facebook to build your squad and send direct game invites.
            </p>

            <div className="space-y-3">
              {friendsData.suggestions.map((person) => {
                const alreadySent = friendsData.outgoingRequests.some((r) => r.toUserId === person.id);
                return (
                  <div
                    key={person.id}
                    className="p-3.5 rounded-2xl bg-zinc-950/90 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img src={person.avatarUrl} alt={person.username} className="w-11 h-11 rounded-xl bg-zinc-800" />
                      <div>
                        <p className="text-sm font-black text-white">{person.username}</p>
                        <p className="text-[10px] text-zinc-400">
                          {person.title} • Rank #{person.rank}
                        </p>
                      </div>
                    </div>

                    {alreadySent ? (
                      <span className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-[10px] font-black uppercase">
                        Request Sent
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendFriendRequest(person.id, person.username)}
                        className="px-3.5 py-2 bg-cyan-500/20 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-cyan-500/30 font-black uppercase text-xs rounded-xl flex items-center gap-1.5 transition-all min-h-[40px]"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Add Friend
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTION 3: CHALLENGER BOARD (POST CHALLENGE, REQUEST, AGREE TO BATTLE) */}
      {/* ===================================================================== */}
      {activeTab === 'CHALLENGER' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Post a Public Challenge Form */}
          <div className="lg:col-span-5 bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
            <h3 className="text-lg font-black uppercase text-white mb-1 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-400" /> Post a Public Challenge
            </h3>
            <p className="text-xs text-zinc-400 mb-5">
              Publish a challenge with your chosen game, wager, and time. All users on the platform can view it and send a Challenge Request — you then review applicants and agree who to battle!
            </p>

            <form onSubmit={handlePostChallenge} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-400 block mb-1">Selected Game</label>
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/10 text-xs font-black text-white uppercase">
                  {GAMES_META.find((g) => g.id === selectedGame)?.name} (${wager} Wager)
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-400 block mb-1">
                  Challenge Time / Schedule
                </label>
                <input
                  type="text"
                  value={challengeTime}
                  onChange={(e) => setChallengeTime(e.target.value)}
                  placeholder="e.g. Today at 21:00 UTC / In 15 mins"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-400 block mb-1">
                  Challenge Stipulations / Note
                </label>
                <input
                  type="text"
                  value={challengeNote}
                  onChange={(e) => setChallengeNote(e.target.value)}
                  placeholder="Best of 1, No assists..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white focus:border-purple-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black uppercase text-xs rounded-2xl shadow-lg min-h-[48px]"
              >
                Publish Challenge to Platform Board
              </button>
            </form>
          </div>

          {/* Global Open Challenges Feed */}
          <div className="lg:col-span-7 bg-zinc-900/70 border border-white/10 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black uppercase text-white flex items-center gap-2">
                <Swords className="w-5 h-5 text-amber-400" /> Platform Challenger Board ({challenges.length})
              </h3>
              <span className="text-[10px] font-bold uppercase text-zinc-400">Open to All Players</span>
            </div>

            <div className="space-y-4">
              {challenges.map((chal) => {
                const creatorId = chal.creatorUserId || chal.creatorId;
                const creatorName = chal.creatorUsername || chal.creatorName || 'Challenger';
                const creatorAvatar = chal.creatorAvatarUrl || chal.creatorAvatar;
                const isMyChallenge = creatorId === currentUser.id || chal.id?.startsWith('chal-') && !chal.id?.startsWith('chal-seed-');
                const myApplication = chal.applicants?.find((a: any) => (a.applicantUserId || a.userId) === currentUser.id);

                return (
                  <div
                    key={chal.id}
                    className="p-4 sm:p-5 rounded-2xl bg-zinc-950/90 border border-white/10 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <img src={creatorAvatar} alt={creatorName} className="w-11 h-11 rounded-xl bg-zinc-800" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-white">{creatorName}</span>
                            {isMyChallenge && (
                              <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[9px] font-black uppercase">
                                Your Post
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-bold text-amber-400 uppercase flex items-center gap-2">
                            <span>{chal.gameTitle || chal.gameType}</span>
                            <span>• ${chal.wager} Pot</span>
                            <span className="flex items-center gap-1 text-cyan-400">
                              <Clock className="w-3 h-3" /> {chal.scheduledTime}
                            </span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                          chal.status === 'OPEN'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {chal.status === 'OPEN' ? 'Open for Challengers' : `Agreed vs ${chal.selectedChallengerUsername || chal.agreedOpponentName}`}
                      </span>
                    </div>

                    {(chal.notes || chal.note) && <p className="text-xs text-zinc-400 italic">"{chal.notes || chal.note}"</p>}

                    {/* If this is another user's challenge: allow sending a Challenge Request */}
                    {chal.status === 'OPEN' && (
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={requestMsgMap[chal.id] || ''}
                          onChange={(e) => setRequestMsgMap((prev) => ({ ...prev, [chal.id]: e.target.value }))}
                          placeholder="Add challenge note (e.g. Ready at scheduled time!)"
                          className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white"
                        />
                        <button
                          type="button"
                          disabled={Boolean(myApplication)}
                          onClick={() => handleSendChallengeRequest(chal.id, creatorName)}
                          className={`px-4 py-2 rounded-xl font-black uppercase text-xs min-h-[40px] ${
                            myApplication
                              ? 'bg-zinc-800 text-emerald-400 cursor-default'
                              : 'bg-purple-600 hover:bg-purple-500 text-white'
                          }`}
                        >
                          {myApplication ? '✓ Challenge Request Sent' : 'Send Challenge Request'}
                        </button>
                      </div>
                    )}

                    {/* Applicants List: Poster can review and AGREE who to challenge */}
                    {chal.applicants && chal.applicants.length > 0 && (
                      <div className="pt-2 border-t border-white/10 space-y-2">
                        <p className="text-[10px] font-black uppercase text-zinc-400">
                          Challenge Requests Received ({chal.applicants.length}):
                        </p>
                        {chal.applicants.map((app: any) => {
                          const appName = app.applicantUsername || app.username || 'Contender';
                          const appAvatar = app.applicantAvatarUrl || app.avatarUrl;
                          const appRank = app.applicantRank || app.rank || 15;
                          return (
                            <div
                              key={app.id}
                              className="p-2.5 rounded-xl bg-zinc-900/90 border border-white/5 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5">
                                <img src={appAvatar} alt={appName} className="w-8 h-8 rounded-lg bg-zinc-800" />
                                <div>
                                  <p className="text-xs font-black text-white">
                                    {appName} <span className="text-[10px] text-zinc-400">(Rank #{appRank})</span>
                                  </p>
                                  <p className="text-[10px] text-zinc-400">{app.message}</p>
                                </div>
                              </div>

                              {chal.status === 'OPEN' ? (
                                <button
                                  type="button"
                                  onClick={() => handleAgreeToChallenger(chal, app)}
                                  className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase text-[10px] rounded-lg flex items-center gap-1 min-h-[36px]"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Agree & Battle {appName}
                                </button>
                              ) : (
                                <span className="text-[10px] font-bold uppercase text-zinc-500">{app.status}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* OPTION 4: COD & BLOOD STRIKE RULE-BASED FAIR-PLAY & MERIT SYSTEM      */}
      {/* ===================================================================== */}
      {activeTab === 'FAIRPLAY' && (
        <div className="space-y-6">
          {/* Top Overview: Merit Score Gauge + Privilege Matrix + Code of Conduct Pledge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Merit Credit Score Gauge Card */}
            <div className="lg:col-span-5 bg-zinc-900/80 border border-white/10 rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase">
                    COD Ricochet & Blood Strike Credit Engine
                  </span>
                  <span className="text-xs font-black uppercase text-zinc-400">
                    Tier: <strong className="text-white">{fpProfile?.tier || 'EXEMPLARY'}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-5 my-4">
                  <div
                    className={`w-24 h-24 rounded-3xl border-4 flex flex-col items-center justify-center shrink-0 shadow-2xl ${
                      (fpProfile?.meritScore ?? 100) >= 95
                        ? 'border-emerald-400 bg-emerald-500/10 text-emerald-300'
                        : (fpProfile?.meritScore ?? 100) >= 80
                        ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300'
                        : (fpProfile?.meritScore ?? 100) >= 60
                        ? 'border-amber-400 bg-amber-500/10 text-amber-300'
                        : 'border-red-500 bg-red-500/15 text-red-400'
                    }`}
                  >
                    <span className="text-3xl font-black leading-none">{fpProfile?.meritScore ?? 100}</span>
                    <span className="text-[9px] font-black uppercase mt-1">/ 100 MERIT</span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black uppercase text-white">
                      {fpProfile?.tierLabel || 'Exemplary Standing (Sovereign Honor)'}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Reward Multiplier: <strong className="text-emerald-400">{fpProfile?.permissions?.xpMultiplier ?? 1.15}x XP & Escrow Bonus</strong>
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2 text-[10px] font-bold text-zinc-300">
                      <span>Clean Streak: {fpProfile?.cleanMatchesStreak ?? 5}</span>
                      <span>•</span>
                      <span>Commendations: {fpProfile?.commendationsReceived ?? 3}</span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar with Threshold Markers */}
                <div className="space-y-1.5 mt-4">
                  <div className="flex justify-between text-[9px] font-black uppercase text-zinc-400">
                    <span className="text-red-400">0 Suspended (&lt;60)</span>
                    <span className="text-amber-400">60 Probation</span>
                    <span className="text-cyan-400">80 Good</span>
                    <span className="text-emerald-400">95+ Exemplary</span>
                  </div>
                  <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        (fpProfile?.meritScore ?? 100) >= 80
                          ? 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                          : (fpProfile?.meritScore ?? 100) >= 60
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${fpProfile?.meritScore ?? 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Code of Conduct Pledge Button + Clean Match Rehabilitation */}
              <div className="pt-5 mt-5 border-t border-white/10 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(fpProfile?.pledgeSigned)}
                  onClick={handleSignFairPlayPledge}
                  className={`flex-1 py-3 px-4 rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-2 min-h-[46px] ${
                    fpProfile?.pledgeSigned
                      ? 'bg-zinc-800 text-emerald-400 cursor-default'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg'
                  }`}
                >
                  <FileCheck2 className="w-4 h-4" />
                  {fpProfile?.pledgeSigned ? '✓ Code of Conduct Pledge Signed' : 'Sign Esports Code of Conduct (+5 Merit)'}
                </button>

                <button
                  type="button"
                  onClick={handleRehabilitateCleanMatch}
                  className="py-3 px-4 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/30 text-cyan-300 font-black uppercase text-xs flex items-center justify-center gap-1.5 min-h-[46px]"
                >
                  <Award className="w-4 h-4" /> Complete Clean Match (+5 Merit)
                </button>
              </div>
            </div>

            {/* Active Platform Privileges Matrix */}
            <div className="lg:col-span-7 bg-zinc-900/80 border border-white/10 rounded-3xl p-6">
              <h3 className="text-base font-black uppercase text-white mb-1 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" /> Site-Wide Rule Enforcement & Privilege Matrix
              </h3>
              <p className="text-xs text-zinc-400 mb-4">
                Just like Blood Strike Credit Score and Call of Duty Ranked restrictions, your Merit Score dynamically unlocks or restricts platform modes in real time.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    label: '1. Instant Matchmaking (Human Queue)',
                    allowed: fpProfile?.permissions?.canPlayInstantMatch ?? true,
                    req: 'Requires 60+ Merit (Below 60 restricted to Bot Training)',
                  },
                  {
                    label: '2. Facebook-Style Friend Invites & Social',
                    allowed: fpProfile?.permissions?.canUseFriendInvites ?? true,
                    req: 'Requires 60+ Merit (Protected by Anti-Harassment Rule)',
                  },
                  {
                    label: '3. Challenger Board Posting & Agreement',
                    allowed: fpProfile?.permissions?.canPostOrAgreeChallenger ?? true,
                    req: 'Requires 80+ Merit (Good Standing required for scheduled bouts)',
                  },
                  {
                    label: '4. High-Roller Wager Escrow (> $25)',
                    allowed: fpProfile?.permissions?.canWagerHighRoller ?? true,
                    req: 'Requires 80+ Merit (Probation caps wagers at $25 max)',
                  },
                ].map((perm, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl border flex items-start gap-3 ${
                      perm.allowed
                        ? 'bg-zinc-950/90 border-emerald-500/30'
                        : 'bg-red-950/20 border-red-500/40'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        perm.allowed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {perm.allowed ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase text-white">{perm.label}</p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">{perm.req}</p>
                      <span
                        className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          perm.allowed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/30 text-red-300'
                        }`}
                      >
                        {perm.allowed ? 'ACTIVE / UNLOCKED' : 'LOCKED BY MERIT RULE'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6 Core Esports Community Rules Catalog */}
          <div className="bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
            <h3 className="text-base font-black uppercase text-white mb-1 flex items-center gap-2">
              <Scale className="w-5 h-5 text-cyan-400" /> Encarto Esports Constitution (Covering All Platform Pillars)
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Every game (`Mecha Strike`, `Chess`, `Checkers`, `Car Racing`, `Stunt Bike`) and every social mode (`Instant`, `Friend`, `Challenger`, `Wagers`) is governed by these 6 enforceable articles:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {fpRules.map((rule: any) => (
                <div key={rule.id} className="p-4 rounded-2xl bg-zinc-950/90 border border-white/10 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[9px] font-black uppercase">
                        {rule.code} • {rule.category || rule.pillar}
                      </span>
                      <span className={`text-[10px] font-black ${(rule.meritDelta ?? rule.penaltyDelta ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {(rule.meritDelta ?? rule.penaltyDelta ?? 0) >= 0 ? `+${rule.meritDelta ?? rule.penaltyDelta}` : (rule.meritDelta ?? rule.penaltyDelta)} Merit
                      </span>
                    </div>
                    <h4 className="text-xs font-black uppercase text-white mb-1.5">{rule.title}</h4>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{rule.description}</p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px]">
                    <span className="text-zinc-500 font-bold">Enforcement:</span>
                    <span className="text-cyan-300 font-bold truncate max-w-[180px]">{rule.enforcementAction || `+${rule.rewardDelta} Merit`}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Sportsmanship Commendation + Tribunal Violation Report & Recent Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Commend & Report Console */}
            <div className="lg:col-span-6 bg-zinc-900/70 border border-white/10 rounded-3xl p-6 space-y-6">
              {/* Commendation Box */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                <h4 className="text-xs font-black uppercase text-emerald-300 flex items-center gap-2">
                  <ThumbsUp className="w-4 h-4" /> Send Sportsmanship Commendation (+GG)
                </h4>
                <p className="text-[11px] text-zinc-300">
                  Foster positive esports culture by commending honorable opponents or friends (+2 Merit).
                </p>
                <div className="flex gap-2">
                  <select
                    value={commendTargetId}
                    onChange={(e) => setCommendTargetId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white"
                  >
                    <option value="LuffyKing">LuffyKing (Grand Line Captain)</option>
                    <option value="ZoroSlash">ZoroSlash (Three-Sword Grandmaster)</option>
                    <option value="MikasaAckerman">MikasaAckerman (Scout Regiment Ace)</option>
                    <option value="SixEyesGojo">SixEyesGojo (Limitless Tactician)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCommendPlayer}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase text-xs rounded-xl min-h-[40px]"
                  >
                    Send +GG (+2 Merit)
                  </button>
                </div>
              </div>

              {/* Tribunal Violation Report / Rule Enforcement Simulator */}
              <form onSubmit={handleSubmitViolationReport} className="space-y-3">
                <h4 className="text-xs font-black uppercase text-red-400 flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4" /> Fair-Play Violation Report & Rule Enforcement Simulator
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-400 block mb-1">Reported Player</label>
                    <select
                      value={reportTargetId}
                      onChange={(e) => setReportTargetId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white"
                    >
                      <option value="BakugoBoom">BakugoBoom</option>
                      <option value="ShadowMonarch">ShadowMonarch</option>
                      <option value="LuffyKing">LuffyKing</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-zinc-400 block mb-1">Rule Infraction</label>
                    <select
                      value={reportViolationType}
                      onChange={(e) => setReportViolationType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white"
                    >
                      <option value="AFK_OR_RAGE_QUIT">ART-101: AFK / Rage-Quit (-8 Merit)</option>
                      <option value="CHALLENGER_NO_SHOW">ART-301: Challenger No-Show (-10 Merit)</option>
                      <option value="FRIEND_REQUEST_SPAM_OR_TOXICITY">ART-201: Toxic Social / Invite Spam (-6 Merit)</option>
                      <option value="WAGER_WIN_TRADING">ART-401: Escrow Win-Trading (-20 Merit)</option>
                      <option value="CHEAT_OR_ENGINE_EXPLOIT">ART-501: Macro / Exploit (-25 Merit)</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateSelfPenalty}
                    onChange={(e) => setSimulateSelfPenalty(e.target.checked)}
                    className="rounded border-white/20"
                  />
                  <span>Test mode: Apply penalty to my own Merit Score to preview Probation/Suspension locks</span>
                </label>

                <button
                  type="submit"
                  className="w-full py-3 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 font-black uppercase text-xs rounded-xl transition-all min-h-[44px]"
                >
                  Execute Rule Enforcement Check
                </button>
              </form>
            </div>

            {/* Live Merit Ledger History */}
            <div className="lg:col-span-6 bg-zinc-900/70 border border-white/10 rounded-3xl p-6">
              <h4 className="text-base font-black uppercase text-white mb-1">
                Personal Fair-Play Merit Ledger
              </h4>
              <p className="text-xs text-zinc-400 mb-4">
                Real-time audit log of every commendation, clean match, and rule enforcement action on your account.
              </p>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {(fpProfile?.ledger || fpProfile?.history || []).map((entry: any) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-2xl bg-zinc-950/90 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase text-cyan-400">{entry.ruleCode}</span>
                        <span className="text-[10px] text-zinc-500">• {entry.eventType || entry.pillar}</span>
                      </div>
                      <p className="text-xs font-bold text-white mt-0.5">{entry.title || entry.reason}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-black ${
                          entry.delta >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                      </span>
                      <span className="block text-[10px] text-zinc-500">Score: {entry.scoreAfter ?? entry.resultingScore}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
