import type { GameState, SlotKey, GhostData, Difficulty } from './types';
import {
  CONSTANTS,
  getAllSlotKeys,
  slotKeyToString,
  stringToSlotKey,
  MAX_WORKERS_PER_SLOT,
} from './types';
import { createInitialState, allocateBox, allocateWorker, endRound } from './engine';
import { calculateSpoilageProbability } from './demand';
import { mulberry32, seededInt } from './seed';

export interface AIDecision {
  slotKey: string;
  action: 'box' | 'worker';
  scoreDelta: number;
}

export function simulateGhost(
  seed: number,
  difficulty: Difficulty
): GhostData {
  let state = createInitialState(seed, difficulty);
  const decisions: GhostData['decisions'] = [];

  while (state.phase === 'playing') {
    const roundDecisions = planRound(state);

    for (const decision of roundDecisions) {
      const slotKey = stringToSlotKey(decision.slotKey);
      if (decision.action === 'box') {
        const result = allocateBox(state, slotKey);
        if (result.success) {
          state = result.state;
          decisions.push({
            round: state.round,
            slotKey: decision.slotKey,
            action: 'box',
          });
        }
      } else {
        const result = allocateWorker(state, slotKey);
        if (result.success) {
          state = result.state;
          decisions.push({
            round: state.round,
            slotKey: decision.slotKey,
            action: 'worker',
          });
        }
      }
    }

    state = endRound(state);
  }

  return {
    seed,
    decisions,
    finalScore: state.totalScore,
    totalSettlement: state.settlementHistory,
  };
}

function planRound(state: GameState): AIDecision[] {
  const decisions: AIDecision[] = [];
  let simState = { ...state, slots: { ...state.slots } };

  let boxesLeft = state.boxesRemaining;
  let workersLeft = state.workersRemaining;

  while (boxesLeft > 0 || workersLeft > 0) {
    const bestAction = findBestAction(simState, boxesLeft > 0, workersLeft > 0);

    if (!bestAction) break;

    decisions.push(bestAction);

    const slotKey = stringToSlotKey(bestAction.slotKey);
    if (bestAction.action === 'box') {
      const result = allocateBox(simState, slotKey);
      if (result.success) {
        simState = result.state;
        boxesLeft--;
      } else {
        break;
      }
    } else {
      const result = allocateWorker(simState, slotKey);
      if (result.success) {
        simState = result.state;
        workersLeft--;
      } else {
        break;
      }
    }
  }

  return decisions;
}

function findBestAction(
  state: GameState,
  canBox: boolean,
  canWorker: boolean
): AIDecision | null {
  let best: AIDecision | null = null;
  let bestScore = -Infinity;

  for (const key of getAllSlotKeys()) {
    const slotKey = slotKeyToString(key);
    const slot = state.slots[slotKey];
    if (!slot) continue;

    if (canBox) {
      const score = evaluateBoxAllocation(state, slotKey);
      if (score > bestScore) {
        bestScore = score;
        best = { slotKey, action: 'box', scoreDelta: score };
      }
    }

    if (canWorker && slot.allocatedWorkers < MAX_WORKERS_PER_SLOT) {
      const score = evaluateWorkerAllocation(state, slotKey);
      if (score > bestScore) {
        bestScore = score;
        best = { slotKey, action: 'worker', scoreDelta: score };
      }
    }
  }

  return best;
}

function evaluateBoxAllocation(state: GameState, slotKey: string): number {
  const slot = state.slots[slotKey];
  if (!slot) return -Infinity;

  const newAllocated = slot.allocatedBoxes + 1;
  const shortage = Math.max(0, slot.demand - slot.allocatedBoxes);
  const newShortage = Math.max(0, slot.demand - newAllocated);

  const satisfactionGain = (newShortage < shortage ? 1 : 0) * CONSTANTS.SATISFACTION_WEIGHT * 100 / 9;
  const shortagePenaltySaved = (shortage - newShortage) * CONSTANTS.SHORTAGE_PENALTY;

  const newSpoilageProb = calculateSpoilageProbability(
    newAllocated,
    slot.demand,
    slot.allocatedWorkers
  );
  const oldSpoilageProb = slot.spoilageProbability;

  const newOversupply = Math.max(0, newAllocated - slot.demand);
  const oldOversupply = Math.max(0, slot.allocatedBoxes - slot.demand);

  const spoilageCostIncrease =
    newOversupply * newSpoilageProb * CONSTANTS.BOX_COST -
    oldOversupply * oldSpoilageProb * CONSTANTS.BOX_COST;

  const demandSurgeRisk = evaluateDemandSurgeRisk(slot.demand, newAllocated);

  const totalScore = satisfactionGain + shortagePenaltySaved - spoilageCostIncrease + demandSurgeRisk;

  return totalScore;
}

function evaluateWorkerAllocation(state: GameState, slotKey: string): number {
  const slot = state.slots[slotKey];
  if (!slot || slot.allocatedWorkers >= MAX_WORKERS_PER_SLOT) return -Infinity;
  if (slot.allocatedBoxes <= 0) return -10;

  const newWorkers = slot.allocatedWorkers + 1;
  const newSpoilageProb = calculateSpoilageProbability(
    slot.allocatedBoxes,
    slot.demand,
    newWorkers
  );

  const spoilageSaved = (slot.spoilageProbability - newSpoilageProb) *
    Math.max(0, slot.allocatedBoxes - slot.demand) *
    CONSTANTS.BOX_COST;

  const workerEfficiencyBonus = slot.allocatedBoxes > slot.demand ? spoilageSaved * 1.2 : spoilageSaved * 0.5;

  return workerEfficiencyBonus;
}

function evaluateDemandSurgeRisk(demand: number, allocated: number): number {
  const shortage = Math.max(0, demand - allocated);
  if (shortage === 0) return 0;

  const shortageRatio = shortage / demand;
  const surgeMultiplier = 1 + shortageRatio * (CONSTANTS.DEMAND_SURGE_MULTIPLIER - 1);
  const futureDemandIncrease = demand * (surgeMultiplier - 1);
  const futurePenaltyRisk = futureDemandIncrease * CONSTANTS.SHORTAGE_PENALTY * 0.3;

  return -futurePenaltyRisk;
}

export function getGhostSummary(ghost: GhostData): {
  finalScore: number;
  avgSatisfaction: number;
  totalSpoilage: number;
  totalShortage: number;
} {
  if (ghost.totalSettlement.length === 0) {
    return { finalScore: 0, avgSatisfaction: 0, totalSpoilage: 0, totalShortage: 0 };
  }

  const totalSat = ghost.totalSettlement.reduce((sum, s) => sum + s.satisfaction, 0);
  const totalSp = ghost.totalSettlement.reduce((sum, s) => sum + s.spoilageCost, 0);
  const totalSh = ghost.totalSettlement.reduce((sum, s) => sum + s.shortagePenalty, 0);

  return {
    finalScore: ghost.finalScore,
    avgSatisfaction: Math.round(totalSat / ghost.totalSettlement.length),
    totalSpoilage: totalSp,
    totalShortage: totalSh,
  };
}
