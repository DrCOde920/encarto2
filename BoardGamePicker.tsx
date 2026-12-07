import { Circle, Crown } from 'lucide-react';

export type BoardGame = 'chess' | 'checkers';

export interface BoardMatch {
  game: BoardGame;
  opponent: 'local' | 'bot';
}

const games = [
  { id: 'chess', name: 'Chess', icon: Crown, description: 'Capture the opposing king in this simplified version of chess.' },
  { id: 'checkers', name: 'Checkers', icon: Circle, description: 'Jump opposing pieces and crown your own.' },
] as const;

export function BoardGamePicker({ onPlay }: { onPlay: (match: BoardMatch) => void }) {
  return (
    <div className="space-y-3">
      {games.map(({ id, name, icon: Icon, description }) => (
        <article key={id} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <Icon size={18} className="text-cyan-200" aria-hidden="true" />
            {name}
          </h3>
          <p className="mt-1 text-sm leading-5 text-slate-300">{description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => onPlay({ game: id, opponent: 'local' })} aria-label={`Play ${name} with two players`} className="min-h-11 rounded-lg bg-cyan-300 px-3 text-sm font-bold text-slate-950 hover:bg-cyan-200">Two players</button>
            <button type="button" onClick={() => onPlay({ game: id, opponent: 'bot' })} aria-label={`Practice ${name} against a bot`} className="min-h-11 rounded-lg border border-slate-600 px-3 text-sm font-medium hover:bg-white/10">Practice vs. bot</button>
          </div>
        </article>
      ))}
    </div>
  );
}
