import { BoardGamePicker, type BoardMatch } from './BoardGamePicker.tsx';
import PvpChess from './PvpChess.tsx';
import PvpCheckers from './PvpCheckers.tsx';

interface BoardGamesPanelProps {
  match: BoardMatch | null;
  onPlay: (match: BoardMatch) => void;
  onExit: () => void;
}

export default function BoardGamesPanel({ match, onPlay, onExit }: BoardGamesPanelProps) {
  if (match) {
    const Game = match.game === 'chess' ? PvpChess : PvpCheckers;
    return (
      <div className="mx-auto max-w-3xl">
        <Game key={`${match.game}-${match.opponent}`} localTwoPlayer={match.opponent === 'local'} onExit={onExit} />
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-2xl space-y-4 pb-8" aria-labelledby="board-games-title">
      <h2 id="board-games-title" className="text-3xl font-bold text-white">Board games</h2>
      <p className="text-sm text-slate-300">Share a screen with a friend or practice against a bot.</p>
      <BoardGamePicker onPlay={onPlay} />
    </section>
  );
}
