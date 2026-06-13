import { useState } from 'react';
import { useGameStore } from '@/store/useGameStore';
import type { Difficulty } from '@/game/types';
import { generateRandomSeed, benchmarkHundredSeeds } from '@/game/seed';
import { cn } from '@/lib/utils';
import { Settings, RefreshCw, Shuffle, Info } from 'lucide-react';

export default function SettingsBar() {
  const state = useGameStore((s) => s.state);
  const setSeed = useGameStore((s) => s.setSeed);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const initGame = useGameStore((s) => s.initGame);
  const ghost = useGameStore((s) => s.ghost);
  const isLoadingGhost = useGameStore((s) => s.isLoadingGhost);

  const [seedInput, setSeedInput] = useState(String(state.seed));
  const [showSeedInfo, setShowSeedInfo] = useState(false);

  const handleSeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSeedInput(e.target.value);
  };

  const handleSeedSubmit = () => {
    const seed = parseInt(seedInput, 10);
    if (!isNaN(seed) && seed >= 0) {
      setSeed(seed);
    }
  };

  const handleRandomSeed = () => {
    const newSeed = generateRandomSeed();
    setSeedInput(String(newSeed));
    setSeed(newSeed);
  };

  const handleRestart = () => {
    initGame();
  };

  const handleDifficultyChange = (diff: Difficulty) => {
    setDifficulty(diff);
  };

  const handleBenchmark = () => {
    const time = benchmarkHundredSeeds();
    alert(`100种子生成耗时: ${time.toFixed(2)}ms (目标: <80ms)`);
  };

  return (
    <div className="glass rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2 text-slate-300">
        <Settings size={18} />
        <span className="font-display font-semibold">游戏设置</span>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-slate-400 mb-1.5 block">难度模式</label>
          <div className="flex gap-2">
            {(['normal', 'hard'] as Difficulty[]).map((diff) => (
              <button
                key={diff}
                onClick={() => handleDifficultyChange(diff)}
                className={cn(
                  'flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all',
                  state.difficulty === diff
                    ? 'bg-cold-blue text-white shadow-glow-blue'
                    : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                )}
              >
                {diff === 'normal' ? '普通' : '困难'}
              </button>
            ))}
          </div>
          {state.difficulty === 'hard' && (
            <p className="text-xs text-warn-orange mt-1.5">
              🌧️ 困难模式：暴雨/高温随机事件
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs text-slate-400">关卡种子</label>
            <button
              onClick={() => setShowSeedInfo(!showSeedInfo)}
              className="text-slate-500 hover:text-slate-300"
            >
              <Info size={14} />
            </button>
          </div>
          {showSeedInfo && (
            <p className="text-xs text-slate-500 mb-2 leading-relaxed">
              固定种子 → 固定需求曲线 → 可复现对局。同种子下与AI幽灵对比得分。
            </p>
          )}
          <div className="flex gap-2">
            <input
              type="number"
              value={seedInput}
              onChange={handleSeedChange}
              onBlur={handleSeedSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleSeedSubmit()}
              className="flex-1 bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-cold-blue focus:ring-1 focus:ring-cold-blue"
            />
            <button
              onClick={handleRandomSeed}
              className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 transition-all"
              title="随机种子"
            >
              <Shuffle size={18} />
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 mb-1.5 block">
            AI幽灵得分
            {isLoadingGhost && <span className="ml-2 text-cold-blue">计算中...</span>}
          </label>
          <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
            {ghost ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-lg font-bold text-chain-violet">
                    {ghost.finalScore > 0 ? '+' : ''}
                    {ghost.finalScore.toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500">
                    同种子 · 贪心策略
                  </div>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>共 {ghost.totalSettlement.length} 回合</div>
                  <div>
                    {state.totalScore > ghost.finalScore ? (
                      <span className="text-fresh-green">你领先 ✓</span>
                    ) : (
                      <span className="text-spoil-red">AI领先</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-sm">幽灵数据加载中...</div>
            )}
          </div>
        </div>

        <button
          onClick={handleRestart}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-200 font-medium transition-all"
        >
          <RefreshCw size={16} />
          重新开始
        </button>

        <button
          onClick={handleBenchmark}
          className="w-full py-1.5 text-xs text-slate-500 hover:text-slate-400 transition-all"
        >
          测试种子生成性能
        </button>
      </div>
    </div>
  );
}
