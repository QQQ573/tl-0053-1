import { useGameStore } from '@/store/useGameStore';
import { cn } from '@/lib/utils';
import { Smile, Trash2, AlertTriangle, ChevronRight, Trophy } from 'lucide-react';

export default function SettlementModal() {
  const showSettlement = useGameStore((s) => s.showSettlement);
  const state = useGameStore((s) => s.state);
  const dismissSettlement = useGameStore((s) => s.dismissSettlement);

  const settlement = state.lastSettlement;
  const isGameOver = state.phase === 'gameover' || state.phase === 'bankrupt';

  if (!showSettlement || !settlement) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={dismissSettlement}
      />

      <div className="relative glass-strong rounded-2xl p-8 w-full max-w-lg mx-4 animate-tally-up">
        <div className="text-center mb-6">
          <div className="text-sm text-slate-400 mb-1">
            {isGameOver ? '游戏结束' : `第 ${settlement.round} 回合结算`}
          </div>
          <h2 className="font-display text-3xl font-bold text-white">
            {state.phase === 'bankrupt' ? '💸 破产了' : '回合结算'}
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-800/50 rounded-xl p-4 text-center">
            <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-fresh-green/20 flex items-center justify-center">
              <Smile className="text-fresh-green" size={20} />
            </div>
            <div className="text-xs text-slate-400 mb-1">满意度</div>
            <div className="font-mono text-xl font-bold text-fresh-green">
              +{settlement.satisfaction}
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4 text-center">
            <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-spoil-red/20 flex items-center justify-center">
              <Trash2 className="text-spoil-red" size={20} />
            </div>
            <div className="text-xs text-slate-400 mb-1">报废金额</div>
            <div className="font-mono text-xl font-bold text-spoil-red">
              {settlement.spoilageCost}
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-4 text-center">
            <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-warn-orange/20 flex items-center justify-center">
              <AlertTriangle className="text-warn-orange" size={20} />
            </div>
            <div className="text-xs text-slate-400 mb-1">缺货罚款</div>
            <div className="font-mono text-xl font-bold text-warn-orange">
              {settlement.shortagePenalty}
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-cold-blue/20 to-chain-indigo/20 rounded-xl p-5 text-center mb-6 border border-cold-blue/30">
          <div className="text-sm text-slate-400 mb-1">本回合加权总分</div>
          <div className={cn(
            'font-display text-4xl font-bold',
            settlement.weightedTotal >= 0 ? 'text-fresh-green' : 'text-spoil-red'
          )}>
            {settlement.weightedTotal > 0 ? '+' : ''}
            {settlement.weightedTotal.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            累计得分：{state.totalScore.toLocaleString()}
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-slate-400 mb-6">
          <span>剩余现金</span>
          <span className={cn(
            'font-mono font-bold',
            state.cash < 0 ? 'text-spoil-red' : 'text-slate-200'
          )}>
            ¥{state.cash.toLocaleString()}
          </span>
        </div>

        {!isGameOver && (
          <button
            onClick={dismissSettlement}
            className="w-full py-3 bg-gradient-to-r from-cold-blue to-chain-indigo hover:shadow-glow-blue rounded-xl font-semibold text-white flex items-center justify-center gap-2 transition-all"
          >
            下一回合
            <ChevronRight size={20} />
          </button>
        )}

        {isGameOver && (
          <div className="text-center">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="text-center">
                <div className="text-xs text-slate-400">最终得分</div>
                <div className="font-display text-3xl font-bold text-cold-blue">
                  {state.totalScore.toLocaleString()}
                </div>
              </div>
            </div>
            <p className="text-sm text-slate-400">
              {state.phase === 'bankrupt'
                ? '现金耗尽，排产失败。试试更保守的策略？'
                : '恭喜通关！对比下 AI 幽灵的表现吧。'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
