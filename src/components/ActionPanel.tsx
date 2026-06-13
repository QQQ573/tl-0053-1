import { useGameStore } from '@/store/useGameStore';
import { slotKeyToString, MAX_WORKERS_PER_SLOT } from '@/game/types';
import { cn } from '@/lib/utils';
import { Package, Users, Minus, Plus, Info } from 'lucide-react';

export default function ActionPanel() {
  const state = useGameStore((s) => s.state);
  const allocateBox = useGameStore((s) => s.allocateBox);
  const allocateWorker = useGameStore((s) => s.allocateWorker);
  const deallocateBox = useGameStore((s) => s.deallocateBox);
  const deallocateWorker = useGameStore((s) => s.deallocateWorker);

  const selectedSlot = state.selectedSlot;
  const slotKey = selectedSlot ? slotKeyToString(selectedSlot) : null;
  const slot = slotKey ? state.slots[slotKey] : null;

  const isPlaying = state.phase === 'playing';
  const canAllocateBox = isPlaying && state.boxesRemaining > 0;
  const canAllocateWorker = isPlaying && state.workersRemaining > 0 &&
    slot && slot.allocatedWorkers < MAX_WORKERS_PER_SLOT;

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="font-display font-semibold text-slate-200 mb-3 flex items-center gap-2">
        <span>🎮</span>
        <span>快捷操作</span>
      </h3>

      {!selectedSlot || !slot ? (
        <div className="py-8 text-center text-slate-500 text-sm">
          选择一个棋盘格开始分配
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package size={18} className="text-cold-blue" />
                <span className="text-slate-300 text-sm font-medium">冷链箱</span>
              </div>
              <div className="font-mono text-lg font-bold text-cold-blue-light">
                {slot.allocatedBoxes}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => deallocateBox(selectedSlot)}
                disabled={!isPlaying || slot.allocatedBoxes <= 0}
                className={cn(
                  'flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-1 transition-all',
                  isPlaying && slot.allocatedBoxes > 0
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                )}
              >
                <Minus size={16} />
                减少
              </button>
              <button
                onClick={() => allocateBox(selectedSlot)}
                disabled={!canAllocateBox}
                className={cn(
                  'flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-1 transition-all',
                  canAllocateBox
                    ? 'bg-cold-blue hover:bg-cold-blue-light text-white'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                )}
              >
                <Plus size={16} />
                增加
              </button>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-worker-amber" />
                <span className="text-slate-300 text-sm font-medium">预处理人力</span>
              </div>
              <div className="font-mono text-lg font-bold text-worker-amber">
                {slot.allocatedWorkers}
                <span className="text-slate-600 text-sm font-normal">
                  /{MAX_WORKERS_PER_SLOT}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => deallocateWorker(selectedSlot)}
                disabled={!isPlaying || slot.allocatedWorkers <= 0}
                className={cn(
                  'flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-1 transition-all',
                  isPlaying && slot.allocatedWorkers > 0
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                )}
              >
                <Minus size={16} />
                撤回
              </button>
              <button
                onClick={() => allocateWorker(selectedSlot)}
                disabled={!canAllocateWorker}
                className={cn(
                  'flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-1 transition-all',
                  canAllocateWorker
                    ? 'bg-worker-amber hover:bg-amber-500 text-slate-900'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                )}
              >
                <Plus size={16} />
                投入
              </button>
            </div>
          </div>

          <div className="bg-slate-800/30 rounded-lg p-3 text-xs text-slate-500 leading-relaxed">
            <p className="flex items-start gap-2">
              <Info size={14} className="mt-0.5 text-slate-600" />
              <span>
                左键点击格 = 分配一箱
                <br />
                Shift+点击 / 右键 = 撤回一箱
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
