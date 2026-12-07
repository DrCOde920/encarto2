export default function AboutPanel() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 pb-12 text-slate-300">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-white sm:text-4xl">About Encarto</h1>
        <p className="leading-7">Play Chess or Checkers as a guest, or sign in to join a team.</p>
      </header>
      <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.03]">
        <div className="p-5">
          <dt className="font-semibold text-white">Practice matches</dt>
          <dd className="mt-1 text-sm leading-6">Practice Chess or Checkers against a bot.</dd>
        </div>
        <div className="p-5">
          <dt className="font-semibold text-white">Two-player games</dt>
          <dd className="mt-1 text-sm leading-6">Take turns with a friend on the same device.</dd>
        </div>
        <div className="p-5">
          <dt className="font-semibold text-white">Tournaments</dt>
          <dd className="mt-1 text-sm leading-6">View event rules and brackets. When registration is open, find your ticket in Passes.</dd>
        </div>
      </dl>
    </article>
  );
}
