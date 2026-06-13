import { useEffect } from 'react';
import BoardStage from '@/components/Board/BoardStage';
import ResourceBar from '@/components/ResourceBar';
import SettingsBar from '@/components/SettingsBar';
import ActionPanel from '@/components/ActionPanel';
import DemandChart from '@/components/PredictionPanel/DemandChart';
import SpoilageCurve from '@/components/PredictionPanel/SpoilageCurve';
import EventBanner from '@/components/EventBanner';
import SettlementModal from '@/components/SettlementModal';
import EndGameModal from '@/components/EndGameModal';
import { useGameStore } from '@/store/useGameStore';

export default function GamePage() {
  const loadGhost = useGameStore((s) => s.loadGhost);

  useEffect(() => {
    loadGhost();
  }, [loadGhost]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      <EventBanner />

      <header className="p-4 pb-2">
        <ResourceBar />
      </header>

      <main className="flex-1 flex gap-4 p-4 pt-2 min-h-0">
        <aside className="w-64 flex flex-col gap-4 flex-shrink-0">
          <SettingsBar />
          <ActionPanel />
        </aside>

        <section className="flex-1 min-w-0 glass rounded-xl overflow-hidden relative">
          <BoardStage />
        </section>

        <aside className="w-80 flex flex-col gap-4 flex-shrink-0 overflow-y-auto">
          <DemandChart />
          <SpoilageCurve />

          <div className="glass rounded-xl p-4">
            <h3 className="font-display font-semibold text-slate-200 mb-3 flex items-center gap-2">
              <span>📖</span>
              <span>游戏规则</span>
            </h3>
            <ul className="text-xs text-slate-400 space-y-2 leading-relaxed">
              <li>• 每回合分配冷链箱与人力到 9 个槽位</li>
              <li>• 同槽位人力最多投入 2 次</li>
              <li>• 缺货 → 罚款 + 下回合需求飙升</li>
              <li>• 超配 → 腐败报废损失金钱</li>
              <li>• 现金 &lt; 0 则破产失败</li>
              <li>• 困难模式有随机暴雨/高温事件</li>
            </ul>
          </div>
        </aside>
      </main>

      <SettlementModal />
      <EndGameModal />
    </div>
  );
}
