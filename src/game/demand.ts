import type { Brand, Shift } from './types';
import { BRANDS, SHIFTS, slotKeyToString } from './types';
import type { RNG } from './seed';
import { mulberry32, seededInt, seededFloat } from './seed';

export interface DemandPattern {
  baseLevel: number;
  trend: 'rising' | 'falling' | 'stable' | 'peaking';
  volatility: number;
  peakShift: Shift;
  seasonality: number;
}

export const BRAND_DEMAND_BASE: Record<Brand, number> = {
  KFC: 4,
  McDonald: 5,
  Wallace: 3,
};

export const SHIFT_DEMAND_MULTIPLIER: Record<Shift, number> = {
  Breakfast: 0.7,
  Lunch: 1.4,
  Dinner: 1.2,
};

export function generateDemandCurve(
  seed: number,
  maxRounds: number
): Record<string, number[]> {
  const rng = mulberry32(seed);
  const curve: Record<string, number[]> = {};

  for (const brand of BRANDS) {
    const brandPattern = generateBrandPattern(brand, rng);
    for (const shift of SHIFTS) {
      const key = slotKeyToString({ brand, shift });
      curve[key] = generateSlotDemandCurve(
        brandPattern,
        shift,
        maxRounds,
        rng
      );
    }
  }

  return curve;
}

function generateBrandPattern(brand: Brand, rng: RNG): DemandPattern {
  const baseTrends: DemandPattern['trend'][] = ['rising', 'falling', 'stable', 'peaking'];
  const trend = baseTrends[seededInt(rng, 0, 3)];
  const peakShifts: Shift[] = ['Breakfast', 'Lunch', 'Dinner'];
  const peakShift = peakShifts[seededInt(rng, 0, 2)];

  return {
    baseLevel: BRAND_DEMAND_BASE[brand] + seededFloat(rng, -0.5, 0.5),
    trend,
    volatility: seededFloat(rng, 0.1, 0.35),
    peakShift,
    seasonality: seededFloat(rng, 0.1, 0.25),
  };
}

function generateSlotDemandCurve(
  pattern: DemandPattern,
  shift: Shift,
  maxRounds: number,
  rng: RNG
): number[] {
  const curve: number[] = [];
  const shiftMultiplier = SHIFT_DEMAND_MULTIPLIER[shift];

  for (let round = 0; round < maxRounds; round++) {
    const roundProgress = round / maxRounds;
    let value = pattern.baseLevel * shiftMultiplier;

    switch (pattern.trend) {
      case 'rising':
        value *= 1 + roundProgress * 0.6;
        break;
      case 'falling':
        value *= 1 + (1 - roundProgress) * 0.4 - 0.2;
        break;
      case 'peaking':
        const peak = 0.5;
        value *= 1 + Math.sin(roundProgress * Math.PI) * 0.5;
        break;
      case 'stable':
      default:
        value *= 1 + Math.sin(roundProgress * Math.PI * 2) * 0.15;
    }

    if (shift === pattern.peakShift) {
      value *= 1.15;
    }

    const noise = (rng() - 0.5) * 2 * pattern.volatility * value;
    value += noise;

    const seasonal = Math.sin(roundProgress * Math.PI * 4) * pattern.seasonality * value;
    value += seasonal;

    curve[round] = Math.max(1, Math.round(value));
  }

  return curve;
}

export function getDemandForRound(
  demandCurve: Record<string, number[]>,
  round: number
): Record<string, number> {
  const demands: Record<string, number> = {};
  for (const [key, curve] of Object.entries(demandCurve)) {
    demands[key] = curve[Math.min(round - 1, curve.length - 1)] || 3;
  }
  return demands;
}

export function getFutureDemand(
  demandCurve: Record<string, number[]>,
  currentRound: number,
  roundsAhead: number = 3
): Record<string, number[]> {
  const future: Record<string, number[]> = {};
  for (const [key, curve] of Object.entries(demandCurve)) {
    const values: number[] = [];
    for (let i = 0; i < roundsAhead; i++) {
      const idx = currentRound + i - 1;
      values.push(curve[Math.min(idx, curve.length - 1)] || 3);
    }
    future[key] = values;
  }
  return future;
}

export function calculateSpoilageProbability(
  allocated: number,
  demand: number,
  workers: number,
  eventModifier: number = 0
): number {
  if (allocated <= 0) return 0;

  const oversupply = Math.max(0, allocated - demand);
  const oversupplyRatio = oversupply / Math.max(demand, 1);

  const baseProb = 0.15;
  const workerEfficiency = 1 - workers * 0.15;
  const oversupplyFactor = Math.min(0.8, oversupplyRatio * 0.6);

  let probability = (baseProb + oversupplyFactor) * Math.max(0.3, workerEfficiency);
  probability += eventModifier;

  return Math.max(0, Math.min(1, probability));
}

export function predictSpoilage(
  currentAllocated: number,
  demand: number,
  workers: number,
  eventModifier: number = 0
): Array<{ boxes: number; probability: number }> {
  const predictions: Array<{ boxes: number; probability: number }> = [];
  const maxBoxes = demand + 5;

  for (let boxes = 0; boxes <= maxBoxes; boxes++) {
    predictions.push({
      boxes,
      probability: calculateSpoilageProbability(boxes, demand, workers, eventModifier),
    });
  }

  return predictions;
}
