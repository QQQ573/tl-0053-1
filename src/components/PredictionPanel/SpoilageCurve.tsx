import { useMemo, useState } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { predictSpoilage, calculateSpoilageProbability } from '@/game/demand';
import {
  slotKeyToString,
  BRAND_COLORS,
  SHIFT_LABELS,
} from '@/game/types';
import { cn } from '@/lib/utils';

export default function SpoilageCurve() {
  const state = useGameStore((s) => s.state);
  const [hoverBoxes, setHoverBoxes] = useState<number | null>(null);

  const selectedSlot = state.selectedSlot;
  const slotKey = selectedSlot ? slotKeyToString(selectedSlot) : null;
  const slot = slotKey ? state.slots[slotKey] : null;

  const predictions = useMemo(() => {
    if (!slot) return [];
    return predictSpoilage(
      slot.allocatedBoxes,
      slot.demand,
      slot.allocatedWorkers,
      state.currentEvent?.spoilageIncrease || 0
    );
  }, [slot, state.currentEvent]);

  const withExtraBoxProb = useMemo(() => {
    if (!slot) return 0;
    return calculateSpoilageProbability(
      slot.allocatedBoxes + 1,
      slot.demand,
      slot.allocatedWorkers,
      state.currentEvent?.spoilageIncrease || 0
    );
  }, [slot, state.currentEvent]);

  if (!selectedSlot || !slot) {
    return (
      <div className="glass rounded-xl p-4">
        <h3 className="font-display font-semibold text-slate-200 mb-3 flex items-center gap-2">
          <span>📈</span>
          <span>报废预测</span>
        </h3>
        <div className="h-32 flex items-center justify-center text-slate-500 text-sm">
          点击棋盘格查看详细预测
        </div>
      </div>
    );
  }

  const chartWidth = 280;
  const chartHeight = 120;
  const paddingLeft = 30;
  const paddingBottom = 20;
  const innerWidth = chartWidth - paddingLeft;
  const innerHeight = chartHeight - paddingBottom;

  const maxBoxes = predictions.length - 1;
  const xScale = (boxes: number) => paddingLeft + (boxes / maxBoxes) * innerWidth;
  const yScale = (prob: number) => innerHeight - prob * innerHeight;

  const brandColor = BRAND_COLORS[selectedSlot.brand];

  const pathData = predictions
    .map((p, i) => {
      const x = xScale(i);
      const y = yScale(p.probability);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const areaData =
    pathData +
    ` L ${xScale(maxBoxes).toFixed(1)} ${innerHeight}` +
    ` L ${paddingLeft} ${innerHeight} Z`;

  const currentX = xScale(slot.allocatedBoxes);
  const currentY = yScale(slot.spoilageProbability);

  const extraX = xScale(slot.allocatedBoxes + 1);
  const extraY = yScale(withExtraBoxProb);

  const displayProb = hoverBoxes !== null
    ? predictions[hoverBoxes]?.probability || 0
    : slot.spoilageProbability;

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="font-display font-semibold text-slate-200 mb-2 flex items-center gap-2">
        <span>📈</span>
        <span>报废预测</span>
      </h3>

      <div className="flex items-center gap-2 mb-3">
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
          style={{ backgroundColor: brandColor.primary }}
        >
          {brandColor.logo}
        </div>
        <span className="text-sm text-slate-300">
          {SHIFT_LABELS[selectedSlot.shift]}
        </span>
        <span className="text-xs text-slate-500 ml-auto">
          需求 {slot.demand} · 已分配 {slot.allocatedBoxes}
        </span>
      </div>

      <div className="relative">
        <svg
          width={chartWidth}
          height={chartHeight}
          className="overflow-visible"
          onMouseLeave={() => setHoverBoxes(null)}
        >
          <defs>
            <linearGradient id="spoilageGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
            <line
              key={i}
              x1={paddingLeft}
              y1={innerHeight * (1 - ratio)}
              x2={chartWidth}
              y2={innerHeight * (1 - ratio)}
              stroke="#1e293b"
              strokeWidth={1}
              strokeDasharray="2,2"
            />
          ))}

          {[0, 0.5, 1].map((ratio, i) => (
            <text
              key={i}
              x={paddingLeft - 6}
              y={innerHeight * (1 - ratio) + 4}
              fill="#64748b"
              fontSize="10"
              textAnchor="end"
            >
              {Math.round(ratio * 100)}%
            </text>
          ))}

          <path d={areaData} fill="url(#spoilageGradient)" />

          <path
            d={pathData}
            fill="none"
            stroke="#EF4444"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {slot.allocatedBoxes + 1 <= maxBoxes && (
            <line
              x1={extraX}
              y1={0}
              x2={extraX}
              y2={innerHeight}
              stroke="#8B5CF6"
              strokeWidth={1.5}
              strokeDasharray="4,4"
              opacity={0.7}
            />
          )}

          {slot.allocatedBoxes + 1 <= maxBoxes && (
            <circle cx={extraX} cy={extraY} r={5} fill="#8B5CF6" opacity={0.8} />
          )}

          <circle
            cx={currentX}
            cy={currentY}
            r={6}
            fill="#EF4444"
            stroke="white"
            strokeWidth={2}
          />

          <line
            x1={paddingLeft}
            y1={innerHeight}
            x2={chartWidth}
            y2={innerHeight}
            stroke="#334155"
            strokeWidth={1}
          />

          {predictions.map((p, i) => (
            <rect
              key={i}
              x={xScale(i) - 8}
              y={0}
              width={16}
              height={innerHeight}
              fill="transparent"
              onMouseEnter={() => setHoverBoxes(i)}
              className="cursor-pointer"
            />
          ))}
        </svg>

        {hoverBoxes !== null && (
          <div
            className="absolute pointer-events-none px-2 py-1 bg-slate-800 border border-slate-600 rounded text-xs text-slate-200"
            style={{
              left: xScale(hoverBoxes) - 20,
              top: yScale(predictions[hoverBoxes]?.probability || 0) - 28,
            }}
          >
            {hoverBoxes} 箱 · {Math.round((predictions[hoverBoxes]?.probability || 0) * 100)}%
          </div>
        )}
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">当前概率</span>
          <span className={cn(
            'font-mono font-bold',
            displayProb > 0.5 ? 'text-spoil-red' : displayProb > 0.3 ? 'text-warn-orange' : 'text-fresh-green'
          )}>
            {Math.round(displayProb * 100)}%
          </span>
        </div>

        {slot.allocatedBoxes + 1 <= maxBoxes && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400 flex items-center gap-1">
              <span className="w-2 h-0.5 bg-chain-violet" style={{ borderStyle: 'dashed' }} />
              再加 1 箱
            </span>
            <span className="font-mono text-chain-violet">
              {Math.round(withExtraBoxProb * 100)}%
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">👷 人力投入</span>
          <span className="font-mono text-worker-amber">
            {slot.allocatedWorkers} 次
          </span>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-700">
        <p className="text-xs text-slate-500 leading-relaxed">
          💡 人力可降低腐败概率。同槽位最多投入 2 次人力。
        </p>
      </div>
    </div>
  );
}
