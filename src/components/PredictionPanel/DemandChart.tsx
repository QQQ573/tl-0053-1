import { useMemo } from 'react';
import { useGameStore } from '@/store/useGameStore';
import { getFutureDemand } from '@/game/demand';
import {
  BRANDS,
  SHIFTS,
  BRAND_COLORS,
  SHIFT_LABELS,
  slotKeyToString,
  type Brand,
  type Shift,
} from '@/game/types';

interface DemandChartProps {
  roundsAhead?: number;
}

export default function DemandChart({ roundsAhead = 3 }: DemandChartProps) {
  const state = useGameStore((s) => s.state);
  const selectedSlot = useGameStore((s) => s.state.selectedSlot);
  const selectSlot = useGameStore((s) => s.selectSlot);

  const futureDemand = useMemo(() => {
    return getFutureDemand(state.demandCurve, state.round, roundsAhead);
  }, [state.demandCurve, state.round, roundsAhead]);

  const maxDemand = useMemo(() => {
    let max = 0;
    for (const values of Object.values(futureDemand)) {
      for (const v of values) {
        if (v > max) max = v;
      }
    }
    return Math.max(max, 5);
  }, [futureDemand]);

  const chartWidth = 280;
  const chartHeight = 120;
  const barGap = 4;
  const groupGap = 12;
  const barWidth = (chartWidth - groupGap * (roundsAhead - 1) - barGap * 2 * roundsAhead) / (roundsAhead * 3);

  return (
    <div className="glass rounded-xl p-4">
      <h3 className="font-display font-semibold text-slate-200 mb-3 flex items-center gap-2">
        <span>📊</span>
        <span>需求预测</span>
        <span className="text-xs text-slate-500 font-normal ml-auto">
          未来 {roundsAhead} 回合
        </span>
      </h3>

      <svg width={chartWidth} height={chartHeight + 40} className="overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((ratio, i) => (
          <line
            key={i}
            x1={0}
            y1={chartHeight * (1 - ratio)}
            x2={chartWidth}
            y2={chartHeight * (1 - ratio)}
            stroke="#1e293b"
            strokeWidth={1}
            strokeDasharray="2,2"
          />
        ))}

        {Array.from({ length: roundsAhead }).map((_, roundIdx) => {
          const groupX = roundIdx * (barWidth * 3 + barGap * 2 + groupGap);

          return (
            <g key={roundIdx}>
              {BRANDS.map((brand, brandIdx) => {
                const key = slotKeyToString({ brand, shift: 'Lunch' as Shift });
                const demand = futureDemand[key]?.[roundIdx] || 0;
                const barHeight = (demand / maxDemand) * chartHeight;
                const x = groupX + brandIdx * (barWidth + barGap);
                const y = chartHeight - barHeight;

                const isSelected = selectedSlot?.brand === brand;
                const color = BRAND_COLORS[brand].primary;

                return (
                  <g key={brand}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      fill={color}
                      opacity={isSelected ? 1 : 0.7}
                      rx={3}
                      className="transition-all duration-200 cursor-pointer hover:opacity-100"
                      onClick={() => selectSlot({ brand, shift: 'Lunch' })}
                    />
                    {isSelected && (
                      <rect
                        x={x - 2}
                        y={y - 2}
                        width={barWidth + 4}
                        height={barHeight + 4}
                        fill="none"
                        stroke={color}
                        strokeWidth={2}
                        opacity={0.5}
                        rx={5}
                      />
                    )}
                  </g>
                );
              })}

              <text
                x={groupX + barWidth * 1.5 + barGap}
                y={chartHeight + 16}
                fill="#64748b"
                fontSize="11"
                textAnchor="middle"
              >
                R{state.round + roundIdx}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex justify-center gap-4 mt-2">
        {BRANDS.map((brand) => (
          <div key={brand} className="flex items-center gap-1.5">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: BRAND_COLORS[brand].primary }}
            />
            <span className="text-xs text-slate-400">
              {brand === 'KFC' ? '肯德基' : brand === 'McDonald' ? '麦当劳' : '华莱士'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
