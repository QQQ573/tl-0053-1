import type { GameEvent, EventType, Difficulty } from './types';
import type { RNG } from './seed';

export interface EventDefinition {
  id: EventType;
  name: string;
  description: string;
  minRound: number;
  probability: number;
  difficulty: Difficulty[];
  effects: {
    capacityReduction: number;
    demandMultiplier: number;
    spoilageIncrease: number;
  };
}

export const EVENT_TABLE: EventDefinition[] = [
  {
    id: 'RAIN_LIGHT',
    name: '小雨',
    description: '配送运力 -15%，需求小幅上升',
    minRound: 3,
    probability: 0.2,
    difficulty: ['hard'],
    effects: {
      capacityReduction: 0.15,
      demandMultiplier: 1.1,
      spoilageIncrease: 0,
    },
  },
  {
    id: 'RAIN_HEAVY',
    name: '暴雨',
    description: '配送运力 -30%，需求显著上升',
    minRound: 5,
    probability: 0.1,
    difficulty: ['hard'],
    effects: {
      capacityReduction: 0.3,
      demandMultiplier: 1.25,
      spoilageIncrease: 0.05,
    },
  },
  {
    id: 'HEAT_WAVE',
    name: '高温',
    description: '腐败风险 +30%',
    minRound: 2,
    probability: 0.08,
    difficulty: ['normal', 'hard'],
    effects: {
      capacityReduction: 0,
      demandMultiplier: 1.05,
      spoilageIncrease: 0.3,
    },
  },
];

export function rollForEvent(
  rng: RNG,
  round: number,
  difficulty: Difficulty
): GameEvent | null {
  const eligibleEvents = EVENT_TABLE.filter(
    (e) => round >= e.minRound && e.difficulty.includes(difficulty)
  );

  for (const eventDef of eligibleEvents) {
    if (rng() < eventDef.probability) {
      return {
        id: eventDef.id,
        name: eventDef.name,
        description: eventDef.description,
        capacityReduction: eventDef.effects.capacityReduction,
        demandMultiplier: eventDef.effects.demandMultiplier,
        spoilageIncrease: eventDef.effects.spoilageIncrease,
      };
    }
  }

  return null;
}

export function applyEventToDemand(
  demand: number,
  event: GameEvent | null
): number {
  if (!event) return demand;
  return Math.round(demand * event.demandMultiplier);
}

export function applyEventToCapacity(
  capacity: number,
  event: GameEvent | null
): number {
  if (!event) return capacity;
  return Math.floor(capacity * (1 - event.capacityReduction));
}

export function applyEventToSpoilage(
  probability: number,
  event: GameEvent | null
): number {
  if (!event) return probability;
  return probability + event.spoilageIncrease;
}

export function getEventIcon(id: EventType): string {
  switch (id) {
    case 'RAIN_LIGHT':
      return '🌦️';
    case 'RAIN_HEAVY':
      return '🌧️';
    case 'HEAT_WAVE':
      return '🔥';
    default:
      return '⚠️';
  }
}

export function getEventColor(id: EventType): string {
  switch (id) {
    case 'RAIN_LIGHT':
      return '#60A5FA';
    case 'RAIN_HEAVY':
      return '#3B82F6';
    case 'HEAT_WAVE':
      return '#F97316';
    default:
      return '#6B7280';
  }
}
