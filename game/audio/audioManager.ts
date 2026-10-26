import { juice } from '../../utils/juice.ts';

/**
 * Unified AudioManager for Arena games.
 * Delegates all synthesized Web Audio SFX and mute/masterVolume state to utils/juice.ts
 * so user audio preferences in Settings apply globally across every game.
 */
export class AudioManager {
  public setMuted(muted: boolean) {
    juice.updateSettings({ isMuted: muted });
  }

  public toggleMute(): boolean {
    return juice.toggleMute();
  }

  public getMuted(): boolean {
    return juice.getSettings().isMuted;
  }

  public playAttack() {
    juice.sfx('attack');
  }

  public playSpecialAttack() {
    juice.sfx('special');
  }

  public playHit() {
    juice.sfx('hit');
  }

  public playDash() {
    juice.sfx('dash');
  }

  public playVictory() {
    juice.sfx('victory');
  }

  public playDefeat() {
    juice.sfx('defeat');
  }

  public playPlayerHurt() {
    juice.sfx('player_hurt');
  }
}
