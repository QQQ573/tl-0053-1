import { useGameStore } from '@/store/useGameStore';
import { getGhostSummary } from '@/game/ai';
import { calculateFinalRank } from '@/game/scoring';
import { cn } from '@/lib/utils';
import { Trophy, RotateCcw, Shuffle, TrendingUp, TrendingDown } from 'lucide-react';

export default function EndGameModal() {
  const state = useGameStore((s) => s.state);
  const ghost = useGameStore((s) => s.ghost);
  const initGame = useGameStore((s) => s.initGame);
  const setSeed = useGameStore((s) => s.setSeed);
  const generateRandomSeed = () => {
    const seed = Math.floor(Math.random() * 100000);
    setSeed(seed);
  };

  const isGameOver = state.phase === 'gameover' || state.phase === 'bankrupt';
  const isBankrupt = state.phase === 'bankrupt';

  if (!isGameOver) return null;

  const ghostSummary = ghost ? getGhostSummary(ghost) : null;
  const rankInfo = ghost ? calculateFinalRank(state.totalScore, ghost.finalScore) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <div className="relative glass-strong rounded-2xl p-8 w-full max-w-md mx-4 animate-tally-up">
        <div className="text-center mb-6">
          <div className="text-6xl mb-3">
            {isBankrupt ? '💸' : '🏆'}
          </div>
          <h2 className="font-display text-3xl font-bold text-white mb-1">
            {isBankrupt ? '破产了' : '通关成功'}
          </h2>
          <p className="text-slate-400 text-sm">
            {isBankrupt
              ? '现金耗尽，排产失败'
              : `完成 ${state.maxRounds} 回合挑战`}
          </p>
        </div>

        <div className="bg-gradient-to-br from-cold-blue/20 to-chain-indigo/20 rounded-xl p-5 text-center mb-5 border border-cold-blue/30">
          <div className="text-xs text-slate-400 mb-1">最终得分</div>
          <div className="font-display text-5xl font-bold text-white glow-text">
            {state.totalScore.toLocaleString()}
          </div>
        </div>

        {ghost && ghostSummary && rankInfo && (
          <div className="bg-slate-800/50 rounded-xl p-4 mb-5">
            <div className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
              <Trophy size={16} className="text-worker-amber" />
              同种子 AI 幽灵对比
            </div>

            <div className="flex items-end justify-between mb-4">
              <div className="text-center flex-1">
                <div className="text-xs text-slate-500 mb-1">你</div>
                <div className={cn(
                  'font-mono text-xl font-bold',
                  rankInfo.beatGhost ? 'text-fresh-green' : 'text-slate-300'
                )}>
                  {state.totalScore.toLocaleString()}
                </div>
                {rankInfo.beatGhost && (
                  <div className="text-xs text-fresh-green mt-0.5">👑 领先</div>
                )}
              </div>

              <div className="text-slate-600 text-2xl font-bold mx-4 pb-1">VS</div>

              <div className="text-center flex-1">
                <div className="text-xs text-slate-500 mb-1">AI 幽灵</div>
                <div className={cn(
                  'font-mono text-xl font-bold',
                  !rankInfo.beatGhost ? 'text-spoil-red' : 'text-slate-300'
                )}>
                  {ghost.finalScore.toLocaleString()}
                </div>
                {!rankInfo.beatGhost && (
                  <div className="text-xs text-spoil-red mt-0.5">领先</div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-sm">
              {rankInfo.beatGhost ? (
                <>
                  <TrendingUp className="text-fresh-green" size={16} />
                  <span className="text-fresh-green">
                    领先 {rankInfo.diff.toLocaleString()} 分
                  </span>
                </>
              ) : (
                <>
                  <TrendingDown className="text-spoil-red" size={16} />
                  <span className="text-spoil-red">
                    落后 {Math.abs(rankInfo.diff).toLocaleString()} 分
                  </span>
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-700 text-center text-xs">
              <div>
                <div className="text-slate-500">平均满意度</div>
                <div className="font-mono text-fresh-green">
                  {ghostSummary.avgSatisfaction}
                </div>
              </div>
              <div>
                <div className="text-slate-500">总报废</div>
                <div className="font-mono text-spoil-red">
                  {Math.abs(ghostSummary.totalSpoilage)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">总缺货</div>
                <div className="font-mono text-warn-orange">
                  {Math.abs(ghostSummary.totalShortage)}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => initGame()}
            className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl font-medium text-slate-200 flex items-center justify-center gap-2 transition-all"
          >
            <RotateCcw size={18} />
            再来一次
          </button>
          <button
            onClick={generateRandomSeed}
            className="flex-1 py-3 bg-gradient-to-r from-cold-blue to-chain-indigo hover:shadow-glow-blue rounded-xl font-medium text-white flex items-center justify-center gap-2 transition-all"
          >
            <Shuffle size={18} />
            换个种子
          </button>
        </div>

        <div className="text-center text-xs text-slate-500 mt-4">
          种子：{state.seed} · 难度：{state.difficulty === 'normal' ? '普通' : '困难'}
        </div>
      </div>
    </div>
  );
}
