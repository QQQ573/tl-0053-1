import { useGameStore } from '@/store/useGameStore';
import { getEventIcon, getEventColor } from '@/game/events';
import { cn } from '@/lib/utils';

export default function EventBanner() {
  const currentEvent = useGameStore((s) => s.state.currentEvent);
  const round = useGameStore((s) => s.state.round);

  if (!currentEvent || !currentEvent.id) return null;

  const color = getEventColor(currentEvent.id);
  const icon = getEventIcon(currentEvent.id);

  return (
    <div
      className="animate-slide-down fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3"
      style={{
        background: `linear-gradient(135deg, ${color}dd, ${color}88)`,
        border: `1px solid ${color}`,
      }}
    >
      <span className="text-2xl">{icon}</span>
      <div>
        <div className="font-display font-bold text-white text-lg">
          {currentEvent.name}警报！
        </div>
        <div className="text-white/90 text-sm">
          {currentEvent.description}
          <span className="text-white/70 ml-2">（第 {round} 回合）</span>
        </div>
      </div>
    </div>
  );
}
