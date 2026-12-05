const btn =
  'rounded-lg border border-slate-700 bg-slate-800/90 px-3.5 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40';

export default function Controls({ cur, last, playing, speed, onPlay, onBack, onNext, onReset, onScrub, onSpeed }) {
  return (
    <div className="rounded-2xl border border-slate-700/90 bg-slate-900/90 p-3.5 shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={onReset} title="Reset to step 1">
          ↺ Reset
        </button>
        <button type="button" className={btn} onClick={onBack} disabled={cur <= 0} title="Previous step (Left arrow)">
          ◀ Back
        </button>
        <button
          type="button"
          onClick={onPlay}
          aria-pressed={playing}
          className="min-w-[6.25rem] rounded-lg bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 shadow transition hover:bg-sky-400"
        >
          {playing ? '⏸ Pause' : '▶ Play'}
        </button>
        <button type="button" className={btn} onClick={onNext} disabled={cur >= last} title="Next step (Right arrow)">
          Next ▶
        </button>
        <span className="ml-auto rounded-full border border-slate-700 bg-slate-950 px-3 py-1 font-mono text-xs font-semibold text-slate-200" aria-live="off">
          Step <strong className="text-sky-300">{cur + 1}</strong> / {last + 1}
        </span>
      </div>

      <div className="mt-3 grid items-center gap-4 sm:grid-cols-[1fr_11.5rem]">
        <label className="flex items-center gap-3 text-xs font-medium text-slate-300">
          <span className="shrink-0">Timeline</span>
          <input
            type="range"
            min={0}
            max={last}
            value={cur}
            onChange={(e) => onScrub(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-sky-400"
            aria-valuetext={'Step ' + (cur + 1) + ' of ' + (last + 1)}
          />
        </label>
        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-300">
          <span className="shrink-0">Speed {speed}x</span>
          <input
            type="range"
            min={1}
            max={10}
            value={speed}
            onChange={(e) => onSpeed(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-amber-400"
          />
        </label>
      </div>
    </div>
  );
}
