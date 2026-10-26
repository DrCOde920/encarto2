import { describe, it, expect, beforeEach } from 'vitest';
import { SocialMatchmakingService } from '../server/services/socialMatchmakingService';
import { getValidChessMoves } from '../PvpChess';
import { createInitialCheckersBoard, getValidCheckersMoves } from '../PvpCheckers';

describe('3-Mode Matchmaking, Social Hub & Cross-Platform Game Engines', () => {
  let service: SocialMatchmakingService;

  beforeEach(() => {
    service = new SocialMatchmakingService();
  });

  describe('Option 1: Instant Matchmaking (10s Human Queue -> Bot Fallback)', () => {
    it('creates an instant match request and falls back to Bot after 10s expiry', () => {
      const req = service.createInstantMatchRequest({
        userId: 'user-1',
        username: 'PilotOne',
        rank: 15,
        gameType: 'chess',
        gameTitle: 'Quantum Cyber Chess',
        wager: 25,
      });
      expect(req.status).toBe('OPEN');
      expect(req.gameType).toBe('chess');

      // Force expire to simulate 10s elapsed
      const futureNow = req.expiresAt + 500;
      const checked = service.getInstantRequestStatus(req.id, futureNow);
      expect(checked.request.status).toBe('FALLBACK_BOT');
      expect(checked.request.botOpponentName).toBeDefined();
      expect(checked.request.matchId).toBeDefined();
    });

    it('allows a random player on the platform to accept an open instant request before 10s', () => {
      const req = service.createInstantMatchRequest({
        userId: 'user-1',
        username: 'PilotOne',
        rank: 15,
        gameType: 'car',
        gameTitle: 'Neon Hypercar Grand Prix',
        wager: 50,
      });
      const accepted = service.acceptInstantMatchRequest(req.id, {
        userId: 'user-2',
        username: 'RivalTwo',
      });
      expect(accepted.request.status).toBe('MATCHED_HUMAN');
      expect(accepted.request.acceptedByUserId).toBe('user-2');
      expect(accepted.request.acceptedByUsername).toBe('RivalTwo');
      expect(accepted.room.matchId).toBeDefined();
    });
  });

  describe('Option 2: Facebook-Style Friends & Direct Game Invites', () => {
    it('supports sending and accepting friend requests and inviting friends to play', () => {
      const overviewBefore = service.getSocialOverview('user-alpha', 'AlphaUser');
      expect(overviewBefore.suggestions.length).toBeGreaterThan(0);

      const target = overviewBefore.suggestions.find((s) => s.requestStatus === 'NONE')!;
      const friendReq = service.sendFriendRequest({ id: 'user-alpha', username: 'AlphaUser' }, target.id);
      expect(friendReq.status).toBe('PENDING');

      // Target accepts request
      const accepted = service.respondToFriendRequest(target.id, friendReq.id, 'ACCEPT');
      expect(accepted.status).toBe('ACCEPTED');

      // Invite friend to play Stunt Bike
      const inviteRes = service.inviteFriendToGame({
        fromUserId: 'user-alpha',
        fromUsername: 'AlphaUser',
        toUserId: target.id,
        gameType: 'bike',
        gameTitle: 'Cyber Stunt Bike Trials',
        wager: 25,
      });
      expect(inviteRes.invite.gameType).toBe('bike');
      expect(inviteRes.room.matchId).toBeDefined();
    });
  });

  describe('Option 3: Challenger Board (Post Challenge, Request, Agree)', () => {
    it('allows posting a challenge with a scheduled time, receiving requests, and agreeing who to challenge', () => {
      const post = service.createChallengePost({
        userId: 'poster-1',
        username: 'PosterPro',
        rank: 20,
        gameType: 'checkers',
        gameTitle: 'Cyber Checkers Strike',
        wager: 100,
        scheduledTime: 'Today, 22:00 UTC',
        notes: 'High stakes checkers!',
      });
      expect(post.status).toBe('OPEN');
      expect(post.scheduledTime).toBe('Today, 22:00 UTC');

      // Another user sends a challenge request
      const updated = service.sendChallengeRequest({
        challengeId: post.id,
        applicantUserId: 'contender-9',
        applicantUsername: 'ContenderNine',
        applicantRank: 12,
        message: 'I accept your terms!',
      });
      const contender = updated.applicants.find((a) => a.applicantUserId === 'contender-9');
      expect(contender).toBeDefined();

      // Poster agrees to challenge ContenderNine
      const agreed = service.agreeToChallengeApplicant({
        challengeId: post.id,
        creatorUserId: 'poster-1',
        applicantId: contender!.id,
      });
      expect(agreed.challenge.status).toBe('AGREED');
      expect(agreed.challenge.selectedChallengerUserId).toBe('contender-9');
      expect(agreed.room.matchId).toBeDefined();
    });
  });

  describe('COD & Blood Strike Style Fair-Play & Merit Rule Engine', () => {
    it('initializes players at 100 Merit (EXEMPLARY) with full permissions and 6 core rules', () => {
      const status = service.getFairPlayStatus('user-honor', 'HonorPilot');
      expect(status.meritScore).toBe(100);
      expect(status.tier).toBe('EXEMPLARY');
      expect(status.permissions.canPostOrAgreeChallenger).toBe(true);
      expect(status.rulesCatalog.length).toBe(6);
    });

    it('enforces Challenger & High-Roller locks on Probation (<80) and Full Suspension (<60), then rehabilitates', () => {
      // Simulate Win-Trading (-20) + AFK (-8) => 72 Merit (PROBATION)
      service.recordFairPlayEvent({
        userId: 'user-test',
        username: 'TestUser',
        eventType: 'WAGER_WIN_TRADING',
      });
      const prob = service.recordFairPlayEvent({
        userId: 'user-test',
        username: 'TestUser',
        eventType: 'AFK_OR_RAGE_QUIT',
      });
      expect(prob.meritScore).toBe(72);
      expect(prob.tier).toBe('PROBATION');
      expect(prob.permissions.canPostOrAgreeChallenger).toBe(false);
      expect(prob.permissions.canWagerHighRoller).toBe(false);
      expect(prob.permissions.canPlayInstantMatch).toBe(true);

      // Attempting to post on Challenger Board while in Probation throws enforcement error
      expect(() =>
        service.createChallengePost({
          userId: 'user-test',
          username: 'TestUser',
          gameType: 'chess',
          gameTitle: 'Quantum Cyber Chess',
          wager: 50,
          scheduledTime: '21:00 UTC',
        })
      ).toThrow(/Fair-Play Probation/);

      // Simulate Exploit (-25) => 47 Merit (SUSPENDED)
      const susp = service.recordFairPlayEvent({
        userId: 'user-test',
        username: 'TestUser',
        eventType: 'CHEAT_OR_ENGINE_EXPLOIT',
      });
      expect(susp.meritScore).toBe(47);
      expect(susp.tier).toBe('SUSPENDED');
      expect(susp.permissions.canPlayInstantMatch).toBe(false);

      // Rehabilitate via Pledge (+5) and Rehab Bot Matches (+5 each)
      const afterPledge = service.signFairPlayPledge('user-test', 'TestUser');
      expect(afterPledge.meritScore).toBe(52);
      service.recordFairPlayEvent({
        userId: 'user-test',
        username: 'TestUser',
        eventType: 'REHAB_BOT_MATCH_COMPLETED',
      });
      const recovered = service.recordFairPlayEvent({
        userId: 'user-test',
        username: 'TestUser',
        eventType: 'REHAB_BOT_MATCH_COMPLETED',
      });
      expect(recovered.meritScore).toBe(62);
      expect(recovered.tier).toBe('PROBATION');
    });
  });

  describe('Cross-Platform Board Game Move Generators', () => {
    it('calculates legal opening pawn and knight moves in Chess', () => {
      const board = [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', ''],
        ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
      ];
      const pawnMoves = getValidChessMoves(board, 6, 4);
      expect(pawnMoves).toEqual([
        [5, 4],
        [4, 4],
      ]);
      const knightMoves = getValidChessMoves(board, 7, 6);
      expect(knightMoves).toEqual([
        [5, 5],
        [5, 7],
      ]);
    });

    it('calculates legal diagonal moves in Checkers', () => {
      const board = createInitialCheckersBoard();
      const moves = getValidCheckersMoves(board, 5, 0);
      expect(moves.length).toBe(1);
      expect(moves[0].to).toEqual([4, 1]);
    });
  });
});
