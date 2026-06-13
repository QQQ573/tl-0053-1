import { useGameStore } from '@/store/useGameStore';
import { cn } from '@/lib/utils';
import { Undo2, Play } from 'lucide-react';

export default function ResourceBar() {
  const state = useGameStore((s) => s.state);
  const endRound = useGameStore((s) => s.endRound);
  const undo = useGameStore((s) => s.undo);
  const message = useGameStore((s) => s.message);
  const clearMessage = useGameStore((s) => s.clearMessage);

  const isPlaying = state.phase === 'playing';
  const canUndo = state.history.length > 0 && isPlaying;

  const cashColor = state.cash < state.initialCash * 0.3
    ? 'text-spoil-red'
    : state.cash < state.initialCash * 0.6
    ? 'text-warn-orange'
    : 'text-fresh-green';

  return (
    <div className="glass rounded-xl p-4 flex items-center justify-between gap-6">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🧊</span>
          <div>
            <div className="text-xs text-slate-400">冷链箱</div>
            <div className="font-mono text-lg font-bold text-cold-blue-light">
              {state.boxesRemaining}
              <span className="text-slate-500 text-sm font-normal">
                /{state.boxesPerRound}
              </span>
            </div>
          </div>
        </div>

        <div className="w-px h-10 bg-slate-700" />

        <div className="flex items-center gap-2">
          <span className="text-2xl">👷</span>
          <div>
            <div className="text-xs text-slate-400">人力</div>
            <div className="font-mono text-lg font-bold text-worker-amber">
              {state.workersRemaining}
              <span className="text-slate-500 text-sm font-normal">
                /{state.workersPerRound}
              </span>
            </div>
          </div>
        </div>

        <div className="w-px h-10 bg-slate-700" />

        <div className="flex items-center gap-2">
          <span className="text-2xl">💵</span>
          <div>
            <div className="text-xs text-slate-400">现金</div>
            <div className={cn('font-mono text-lg font-bold', cashColor)}>
              ¥{state.cash.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-xs text-slate-400">回合</div>
          <div className="font-display text-xl font-bold text-slate-200">
            <span className="text-cold-blue">{state.round}</span>
            <span className="text-slate-500 text-sm">/{state.maxRounds}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={undo}
            disabled={!canUndo}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all',
              canUndo
                ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
            )}
            title="撤销上一步"
          >
            <Undo2 size={16} />
            <span>撤销</span>
          </button>

          <button
            onClick={endRound}
            disabled={!isPlaying}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold transition-all',
              isPlaying
                ? 'bg-gradient-to-r from-cold-blue to-chain-indigo hover:shadow-glow-blue text-white'
                : 'bg-slate-700 text-slate-500 cursor-not-allowed'
            )}
          >
            <Play size={18} fill="currentColor" />
            结束回合
          </button>
        </div>
      </div>

      {message && (
        <div
          className="absolute top-full mt-2 right-4 px-3 py-2 bg-spoil-red/20 border border-spoil-red/40 rounded-lg text-sm text-spoil-red animate-tally-up"
          onAnimationEnd={clearMessage}
        >
          {message}
        </div>
      )}
    </div>
  );
}
