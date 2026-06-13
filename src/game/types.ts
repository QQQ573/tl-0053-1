export type Brand = 'KFC' | 'McDonald' | 'Wallace';
export type Shift = 'Breakfast' | 'Lunch' | 'Dinner';
export type Difficulty = 'normal' | 'hard';
export type SlotStatus = 'normal' | 'warn' | 'short' | 'spoiled';
export type GamePhase = 'playing' | 'settling' | 'gameover' | 'bankrupt';
export type EventType = 'RAIN_LIGHT' | 'RAIN_HEAVY' | 'HEAT_WAVE' | null;

export interface SlotKey {
  brand: Brand;
  shift: Shift;
}

export interface SlotState {
  demand: number;
  allocatedBoxes: number;
  allocatedWorkers: number;
  spoiled: number;
  status: SlotStatus;
  spoilageProbability: number;
}

export interface Settlement {
  satisfaction: number;
  spoilageCost: number;
  shortagePenalty: number;
  weightedTotal: number;
  round: number;
}

export interface GameEvent {
  id: EventType;
  name: string;
  description: string;
  capacityReduction: number;
  demandMultiplier: number;
  spoilageIncrease: number;
}

export interface GhostData {
  seed: number;
  decisions: Array<{
    round: number;
    slotKey: string;
    action: 'box' | 'worker';
  }>;
  finalScore: number;
  totalSettlement: Settlement[];
}

export interface RoundSnapshot {
  boxesRemaining: number;
  workersRemaining: number;
  slots: Record<string, SlotState>;
}

export interface GameState {
  seed: number;
  difficulty: Difficulty;
  round: number;
  maxRounds: number;
  cash: number;
  initialCash: number;
  boxesPerRound: number;
  workersPerRound: number;
  boxesRemaining: number;
  workersRemaining: number;
  slots: Record<string, SlotState>;
  selectedSlot: SlotKey | null;
  totalScore: number;
  lastSettlement: Settlement | null;
  settlementHistory: Settlement[];
  currentEvent: GameEvent | null;
  phase: GamePhase;
  ghostReplay: GhostData | null;
  history: RoundSnapshot[];
  demandCurve: Record<string, number[]>;
}

export interface SpoilagePrediction {
  slotKey: string;
  currentProbability: number;
  withExtraBox: number;
  curve: Array<{ boxes: number; probability: number }>;
}

export const BRANDS: Brand[] = ['KFC', 'McDonald', 'Wallace'];
export const SHIFTS: Shift[] = ['Breakfast', 'Lunch', 'Dinner'];

export const BRAND_COLORS: Record<Brand, { primary: string; secondary: string; logo: string }> = {
  KFC: { primary: '#E4002B', secondary: '#FFD700', logo: 'K' },
  McDonald: { primary: '#FFC72C', secondary: '#DA291C', logo: 'M' },
  Wallace: { primary: '#10B981', secondary: '#F59E0B', logo: 'W' },
};

export const SHIFT_LABELS: Record<Shift, string> = {
  Breakfast: '早市',
  Lunch: '午市',
  Dinner: '晚市',
};

export const MAX_WORKERS_PER_SLOT = 2;
export const SPOILAGE_WINDOW_HOURS = 4;

export const CONSTANTS = {
  BOX_COST: 50,
  SHORTAGE_PENALTY: 80,
  SATISFACTION_WEIGHT: 40,
  SPOILAGE_BASE_RATE: 0.15,
  DEMAND_SURGE_MULTIPLIER: 1.6,
  INITIAL_CASH: 5000,
  MAX_ROUNDS: 10,
  BOXES_PER_ROUND: 18,
  WORKERS_PER_ROUND: 9,
} as const;

export function slotKeyToString(key: SlotKey): string {
  return `${key.brand}_${key.shift}`;
}

export function stringToSlotKey(str: string): SlotKey {
  const [brand, shift] = str.split('_') as [Brand, Shift];
  return { brand, shift };
}

export function getAllSlotKeys(): SlotKey[] {
  const keys: SlotKey[] = [];
  for (const brand of BRANDS) {
    for (const shift of SHIFTS) {
      keys.push({ brand, shift });
    }
  }
  return keys;
}
