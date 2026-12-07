export default function AboutPanel() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 pb-12 text-slate-300">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-white sm:text-4xl">About Encarto</h1>
        <p className="leading-7">Play arena games as a guest, or sign in to join teams and track your rank.</p>
      </header>
      <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.03]">
        <div className="p-5">
          <dt className="font-semibold text-white">Practice matches</dt>
          <dd className="mt-1 text-sm leading-6">Choose a game, set the difficulty, and play against bots.</dd>
        </div>
        <div className="p-5">
          <dt className="font-semibold text-white">Duels</dt>
          <dd className="mt-1 text-sm leading-6">Find an opponent, invite a friend, or post a challenge.</dd>
        </div>
        <div className="p-5">
          <dt className="font-semibold text-white">Tournaments</dt>
          <dd className="mt-1 text-sm leading-6">View event rules and brackets. When registration is open, find your ticket in Passes.</dd>
        </div>
      </dl>
    </article>
  );
}
