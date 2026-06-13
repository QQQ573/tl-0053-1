import type { SlotState, Settlement } from './types';
import { CONSTANTS, getAllSlotKeys, slotKeyToString } from './types';

export function calculateSatisfaction(slots: Record<string, SlotState>): number {
  let totalRatio = 0;
  let count = 0;

  for (const key of getAllSlotKeys()) {
    const slotKey = slotKeyToString(key);
    const slot = slots[slotKey];
    if (!slot) continue;

    const coverage = Math.min(slot.allocatedBoxes, slot.demand);
    const ratio = slot.demand > 0 ? coverage / slot.demand : 1;
    totalRatio += ratio;
    count++;
  }

  const avgRatio = count > 0 ? totalRatio / count : 0;
  return avgRatio * CONSTANTS.SATISFACTION_WEIGHT * 100;
}

export function calculateSpoilageCost(
  slots: Record<string, SlotState>,
  spoilageModifier: number = 1
): number {
  let totalCost = 0;

  for (const key of getAllSlotKeys()) {
    const slotKey = slotKeyToString(key);
    const slot = slots[slotKey];
    if (!slot) continue;

    const oversupply = Math.max(0, slot.allocatedBoxes - slot.demand);
    const spoilageRate = slot.spoilageProbability * spoilageModifier;
    const spoiled = oversupply * spoilageRate;
    totalCost += spoiled * CONSTANTS.BOX_COST;
  }

  return -Math.round(totalCost);
}

export function calculateShortagePenalty(slots: Record<string, SlotState>): number {
  let totalPenalty = 0;

  for (const key of getAllSlotKeys()) {
    const slotKey = slotKeyToString(key);
    const slot = slots[slotKey];
    if (!slot) continue;

    const shortage = Math.max(0, slot.demand - slot.allocatedBoxes);
    totalPenalty += shortage * CONSTANTS.SHORTAGE_PENALTY;
  }

  return -Math.round(totalPenalty);
}

export function calculateSettlement(
  slots: Record<string, SlotState>,
  round: number,
  spoilageModifier: number = 1
): Settlement {
  const satisfaction = Math.round(calculateSatisfaction(slots));
  const spoilageCost = calculateSpoilageCost(slots, spoilageModifier);
  const shortagePenalty = calculateShortagePenalty(slots);
  const weightedTotal = satisfaction + spoilageCost + shortagePenalty;

  return {
    satisfaction,
    spoilageCost,
    shortagePenalty,
    weightedTotal,
    round,
  };
}

export function getWeightBreakdown() {
  return {
    satisfaction: {
      weight: CONSTANTS.SATISFACTION_WEIGHT,
      description: '满意度权重',
      formula: 'Σ min(分配, 需求) / 需求 × 权重 × 100 / 槽位数',
    },
    spoilage: {
      perBox: CONSTANTS.BOX_COST,
      description: '单箱报废成本',
      formula: '- Σ max(分配 - 需求, 0) × 腐败概率 × 单箱成本',
    },
    shortage: {
      perBox: CONSTANTS.SHORTAGE_PENALTY,
      description: '单箱缺货罚款',
      formula: '- Σ max(需求 - 分配, 0) × 单箱罚款',
    },
  };
}

export function calculateFinalRank(
  playerScore: number,
  ghostScore: number
): { rank: number; total: number; diff: number; beatGhost: boolean } {
  const diff = playerScore - ghostScore;
  const beatGhost = playerScore > ghostScore;

  let rank = 1;
  if (ghostScore > playerScore) rank = 2;

  return {
    rank,
    total: 2,
    diff,
    beatGhost,
  };
}
