import { Router, Request, Response } from 'express';
import {
  socialMatchmakingService,
  SupportedGameType,
  FairPlayEventType,
  RuleCategory,
} from '../services/socialMatchmakingService.ts';
import { verifySessionToken } from '../utils/session.js';

const router = Router();

function resolveRequestUser(req: Request): {
  id: string;
  username: string;
  rank: number;
} {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)encarto_session=([^;]*)/);
  const token = match ? decodeURIComponent(match[1]) : null;
  if (token) {
    const session = verifySessionToken(token);
    if (session) {
      return {
        id: session.userId,
        username: session.username,
        rank: 14,
      };
    }
  }

  const headerId =
    (req.headers['x-player-id'] as string) ||
    (req.body?.userId as string) ||
    (req.query?.userId as string);
  const headerName =
    (req.headers['x-player-name'] as string) ||
    (req.body?.username as string) ||
    (req.query?.username as string);
  const headerRank = Number(
    req.headers['x-player-rank'] || req.body?.rank || req.query?.rank || 12
  );

  const safeName = (headerName || 'CyberPilot').trim();
  const safeId = (
    headerId || `pilot-${safeName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
  ).trim();

  return {
    id: safeId,
    username: safeName,
    rank: Number.isFinite(headerRank) && headerRank > 0 ? headerRank : 12,
  };
}

// ============================================================================
// OPTION 2: FACEBOOK-STYLE FRIENDS & DIRECT FRIEND INVITES
// ============================================================================

router.get('/friends', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const data = socialMatchmakingService.getSocialOverview(user.id, user.username);
    res.json(data);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to load friends hub' });
  }
});

router.post('/friends/request', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { toUserId } = req.body;
    if (!toUserId) {
      return res.status(400).json({ error: 'toUserId is required' });
    }
    const request = socialMatchmakingService.sendFriendRequest(user, toUserId);
    const overview = socialMatchmakingService.getSocialOverview(user.id, user.username);
    res.status(201).json({ request, overview });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not send friend request' });
  }
});

router.post('/friends/respond', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { requestId, action } = req.body;
    if (!requestId || (action !== 'ACCEPT' && action !== 'DECLINE')) {
      return res.status(400).json({ error: 'requestId and action (ACCEPT|DECLINE) are required' });
    }
    const updated = socialMatchmakingService.respondToFriendRequest(user.id, requestId, action);
    const overview = socialMatchmakingService.getSocialOverview(user.id, user.username);
    res.json({ request: updated, overview });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not respond to friend request' });
  }
});

router.post('/friends/invite', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { toUserId, gameType, gameTitle, wager } = req.body;
    if (!toUserId || !gameType) {
      return res.status(400).json({ error: 'toUserId and gameType are required' });
    }
    const result = socialMatchmakingService.inviteFriendToGame({
      fromUserId: user.id,
      fromUsername: user.username,
      toUserId,
      gameType: gameType as SupportedGameType,
      gameTitle: gameTitle || 'Encarto Match',
      wager: Number(wager) || 0,
    });
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not send friend invite' });
  }
});

// ============================================================================
// OPTION 1: INSTANT MATCHMAKING (10s Human Request -> Auto Bot Fallback)
// ============================================================================

router.get('/instant/open', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const requests = socialMatchmakingService.listOpenInstantRequests(user.id);
    res.json({ requests });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to fetch open instant requests' });
  }
});

router.post('/instant/request', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { gameType, gameTitle, wager } = req.body;
    const request = socialMatchmakingService.createInstantMatchRequest({
      userId: user.id,
      username: user.username,
      rank: user.rank,
      gameType: (gameType || 'encarto-arena') as SupportedGameType,
      gameTitle: gameTitle || 'Encarto Mecha Strike',
      wager: Number(wager) || 0,
    });
    res.status(201).json({
      request,
      timeoutMs: socialMatchmakingService.INSTANT_FALLBACK_MS,
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to create instant match request' });
  }
});

router.get('/instant/:requestId/status', (req: Request, res: Response) => {
  try {
    const status = socialMatchmakingService.getInstantRequestStatus(req.params.requestId);
    res.json(status);
  } catch (err: any) {
    res.status(404).json({ error: err.message || 'Instant request not found' });
  }
});

router.post('/instant/:requestId/accept', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const result = socialMatchmakingService.acceptInstantMatchRequest(req.params.requestId, {
      userId: user.id,
      username: user.username,
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not accept instant request' });
  }
});

router.post('/instant/:requestId/fallback-bot', (req: Request, res: Response) => {
  try {
    const result = socialMatchmakingService.triggerBotFallbackIfExpired(
      req.params.requestId,
      Date.now(),
      true
    );
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not fallback to bot' });
  }
});

// ============================================================================
// OPTION 3: CHALLENGER BOARD (Post Challenge & Time -> Requests -> Agree)
// ============================================================================

router.get('/challenges', (_req: Request, res: Response) => {
  try {
    const challenges = socialMatchmakingService.listChallenges();
    res.json({ challenges });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to fetch challenges' });
  }
});

router.post('/challenges', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { gameType, gameTitle, wager, scheduledTime, notes } = req.body;
    const challenge = socialMatchmakingService.createChallengePost({
      userId: user.id,
      username: user.username,
      rank: user.rank,
      gameType: (gameType || 'encarto-arena') as SupportedGameType,
      gameTitle: gameTitle || 'Encarto Mecha Strike',
      wager: Number(wager) || 0,
      scheduledTime: scheduledTime || 'Today, Live Now',
      notes,
    });
    res.status(201).json({ challenge });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to post challenge' });
  }
});

router.post('/challenges/:challengeId/request', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { message } = req.body;
    const challenge = socialMatchmakingService.sendChallengeRequest({
      challengeId: req.params.challengeId,
      applicantUserId: user.id,
      applicantUsername: user.username,
      applicantRank: user.rank,
      message,
    });
    const room = challenge.matchId
      ? socialMatchmakingService.getRoom(challenge.matchId)
      : undefined;
    res.status(201).json({ challenge, room });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not send challenge request' });
  }
});

router.post('/challenges/:challengeId/agree', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { applicantId } = req.body;
    if (!applicantId) {
      return res.status(400).json({ error: 'applicantId is required' });
    }
    const result = socialMatchmakingService.agreeToChallengeApplicant({
      challengeId: req.params.challengeId,
      creatorUserId: user.id,
      applicantId,
    });
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not agree to challenger' });
  }
});

// ============================================================================
// COD & BLOOD STRIKE FAIR-PLAY & SPORTSMANSHIP RULE ENGINE ROUTES
// ============================================================================

router.get('/fairplay/status', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const status = socialMatchmakingService.getFairPlayStatus(user.id, user.username);
    res.json({ status });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not load Fair-Play status' });
  }
});

router.post('/fairplay/pledge', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const status = socialMatchmakingService.signFairPlayPledge(user.id, user.username);
    res.json({ status });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not sign Fair-Play pledge' });
  }
});

router.post('/fairplay/commend', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { targetUsername, gameTitle } = req.body;
    const status = socialMatchmakingService.commendOpponent({
      fromUserId: user.id,
      fromUsername: user.username,
      targetUsername: targetUsername || 'ArenaRival',
      gameTitle,
    });
    res.json({ status });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not commend player' });
  }
});

router.post('/fairplay/report', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { targetUsername, category, reason, details, simulateOnSelf } = req.body;
    const result = socialMatchmakingService.reportFairPlayViolation({
      reporterId: user.id,
      reporterUsername: user.username,
      targetUsername: targetUsername || 'ReportedPilot',
      category: (category || 'INSTANT_MATCH') as RuleCategory,
      reason: (reason || 'AFK_OR_RAGE_QUIT') as FairPlayEventType,
      details,
      simulateOnSelf: Boolean(simulateOnSelf),
    });
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not submit Fair-Play report' });
  }
});

router.post('/fairplay/event', (req: Request, res: Response) => {
  try {
    const user = resolveRequestUser(req);
    const { eventType, notes } = req.body;
    const status = socialMatchmakingService.recordFairPlayEvent({
      userId: user.id,
      username: user.username,
      eventType: (eventType || 'CLEAN_MATCH_COMPLETED') as FairPlayEventType,
      notes,
    });
    res.json({ status });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not record Fair-Play event' });
  }
});

// ============================================================================
// LIVE ROOM STATE SYNC
// ============================================================================

router.get('/rooms/:matchId', (req: Request, res: Response) => {
  const room = socialMatchmakingService.getRoom(req.params.matchId);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json({ room });
});

router.post('/rooms/:matchId/sync', (req: Request, res: Response) => {
  const room = socialMatchmakingService.updateRoomState(req.params.matchId, req.body || {});
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json({ room });
});

export default router;
