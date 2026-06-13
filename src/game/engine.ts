import type {
  GameState,
  SlotState,
  SlotStatus,
  Difficulty,
  Settlement,
  RoundSnapshot,
  SlotKey,
} from './types';
import {
  CONSTANTS,
  BRANDS,
  SHIFTS,
  slotKeyToString,
  stringToSlotKey,
  getAllSlotKeys,
  MAX_WORKERS_PER_SLOT,
} from './types';
import { generateDemandCurve, getDemandForRound, calculateSpoilageProbability } from './demand';
import { calculateSettlement } from './scoring';
import { rollForEvent, applyEventToDemand, applyEventToSpoilage } from './events';
import { mulberry32 } from './seed';

export function createInitialState(
  seed: number,
  difficulty: Difficulty,
  ghostReplay: GameState['ghostReplay'] = null
): GameState {
  const demandCurve = generateDemandCurve(seed, CONSTANTS.MAX_ROUNDS);
  const slots = createInitialSlots(demandCurve, 1);

  return {
    seed,
    difficulty,
    round: 1,
    maxRounds: CONSTANTS.MAX_ROUNDS,
    cash: CONSTANTS.INITIAL_CASH,
    initialCash: CONSTANTS.INITIAL_CASH,
    boxesPerRound: CONSTANTS.BOXES_PER_ROUND,
    workersPerRound: CONSTANTS.WORKERS_PER_ROUND,
    boxesRemaining: CONSTANTS.BOXES_PER_ROUND,
    workersRemaining: CONSTANTS.WORKERS_PER_ROUND,
    slots,
    selectedSlot: null,
    totalScore: 0,
    lastSettlement: null,
    settlementHistory: [],
    currentEvent: null,
    phase: 'playing',
    ghostReplay,
    history: [],
    demandCurve,
  };
}

function createInitialSlots(
  demandCurve: Record<string, number[]>,
  round: number
): Record<string, SlotState> {
  const slots: Record<string, SlotState> = {};
  const demands = getDemandForRound(demandCurve, round);

  for (const key of getAllSlotKeys()) {
    const slotKey = slotKeyToString(key);
    const demand = demands[slotKey] || 3;
    slots[slotKey] = {
      demand,
      allocatedBoxes: 0,
      allocatedWorkers: 0,
      spoiled: 0,
      status: 'normal',
      spoilageProbability: 0,
    };
  }

  return slots;
}

export function saveSnapshot(state: GameState): RoundSnapshot {
  return {
    boxesRemaining: state.boxesRemaining,
    workersRemaining: state.workersRemaining,
    slots: JSON.parse(JSON.stringify(state.slots)),
  };
}

export function restoreSnapshot(state: GameState, snapshot: RoundSnapshot): GameState {
  return {
    ...state,
    boxesRemaining: snapshot.boxesRemaining,
    workersRemaining: snapshot.workersRemaining,
    slots: JSON.parse(JSON.stringify(snapshot.slots)),
  };
}

export function allocateBox(
  state: GameState,
  slotKey: SlotKey
): { state: GameState; success: boolean; message?: string } {
  const key = slotKeyToString(slotKey);
  const slot = state.slots[key];

  if (!slot) {
    return { state, success: false, message: '槽位不存在' };
  }

  if (state.boxesRemaining <= 0) {
    return { state, success: false, message: '冷链箱不足' };
  }

  const newSlots = { ...state.slots };
  const newSlot = { ...slot };
  newSlot.allocatedBoxes += 1;
  newSlot.spoilageProbability = calculateSpoilageProbability(
    newSlot.allocatedBoxes,
    newSlot.demand,
    newSlot.allocatedWorkers
  );
  newSlot.status = calculateSlotStatus(newSlot);
  newSlots[key] = newSlot;

  return {
    state: {
      ...state,
      boxesRemaining: state.boxesRemaining - 1,
      slots: newSlots,
    },
    success: true,
  };
}

export function allocateWorker(
  state: GameState,
  slotKey: SlotKey
): { state: GameState; success: boolean; message?: string } {
  const key = slotKeyToString(slotKey);
  const slot = state.slots[key];

  if (!slot) {
    return { state, success: false, message: '槽位不存在' };
  }

  if (state.workersRemaining <= 0) {
    return { state, success: false, message: '人力不足' };
  }

  if (slot.allocatedWorkers >= MAX_WORKERS_PER_SLOT) {
    return { state, success: false, message: `同槽位最多分配 ${MAX_WORKERS_PER_SLOT} 次人力` };
  }

  const newSlots = { ...state.slots };
  const newSlot = { ...slot };
  newSlot.allocatedWorkers += 1;
  newSlot.spoilageProbability = calculateSpoilageProbability(
    newSlot.allocatedBoxes,
    newSlot.demand,
    newSlot.allocatedWorkers
  );
  newSlot.status = calculateSlotStatus(newSlot);
  newSlots[key] = newSlot;

  return {
    state: {
      ...state,
      workersRemaining: state.workersRemaining - 1,
      slots: newSlots,
    },
    success: true,
  };
}

export function deallocateBox(
  state: GameState,
  slotKey: SlotKey
): { state: GameState; success: boolean; message?: string } {
  const key = slotKeyToString(slotKey);
  const slot = state.slots[key];

  if (!slot || slot.allocatedBoxes <= 0) {
    return { state, success: false, message: '没有可撤回的冷链箱' };
  }

  const newSlots = { ...state.slots };
  const newSlot = { ...slot };
  newSlot.allocatedBoxes -= 1;
  newSlot.spoilageProbability = calculateSpoilageProbability(
    newSlot.allocatedBoxes,
    newSlot.demand,
    newSlot.allocatedWorkers
  );
  newSlot.status = calculateSlotStatus(newSlot);
  newSlots[key] = newSlot;

  return {
    state: {
      ...state,
      boxesRemaining: state.boxesRemaining + 1,
      slots: newSlots,
    },
    success: true,
  };
}

export function deallocateWorker(
  state: GameState,
  slotKey: SlotKey
): { state: GameState; success: boolean; message?: string } {
  const key = slotKeyToString(slotKey);
  const slot = state.slots[key];

  if (!slot || slot.allocatedWorkers <= 0) {
    return { state, success: false, message: '没有可撤回的人力' };
  }

  const newSlots = { ...state.slots };
  const newSlot = { ...slot };
  newSlot.allocatedWorkers -= 1;
  newSlot.spoilageProbability = calculateSpoilageProbability(
    newSlot.allocatedBoxes,
    newSlot.demand,
    newSlot.allocatedWorkers
  );
  newSlot.status = calculateSlotStatus(newSlot);
  newSlots[key] = newSlot;

  return {
    state: {
      ...state,
      workersRemaining: state.workersRemaining + 1,
      slots: newSlots,
    },
    success: true,
  };
}

function calculateSlotStatus(slot: SlotState): SlotStatus {
  const shortage = slot.demand - slot.allocatedBoxes;
  const oversupplyRatio = slot.allocatedBoxes > 0
    ? Math.max(0, slot.allocatedBoxes - slot.demand) / slot.demand
    : 0;

  if (shortage > 0) {
    return shortage >= slot.demand * 0.5 ? 'short' : 'warn';
  }

  if (oversupplyRatio >= 0.5 || slot.spoilageProbability >= 0.5) {
    return 'spoiled';
  }

  if (oversupplyRatio >= 0.25 || slot.spoilageProbability >= 0.3) {
    return 'warn';
  }

  return 'normal';
}

export function endRound(state: GameState): GameState {
  if (state.phase !== 'playing') return state;

  const rng = mulberry32(state.seed + state.round * 1000);
  const event = rollForEvent(rng, state.round, state.difficulty);

  const slotsWithEvent: Record<string, SlotState> = {};
  for (const [key, slot] of Object.entries(state.slots)) {
    const eventDemand = applyEventToDemand(slot.demand, event);
    const eventSpoilage = applyEventToSpoilage(slot.spoilageProbability, event);
    slotsWithEvent[key] = {
      ...slot,
      demand: eventDemand,
      spoilageProbability: eventSpoilage,
      spoiled: Math.round(
        Math.max(0, slot.allocatedBoxes - slot.demand) * eventSpoilage
      ),
    };
  }

  const settlement = calculateSettlement(slotsWithEvent, state.round);

  const newCash = state.cash + settlement.weightedTotal;
  const newTotalScore = state.totalScore + settlement.weightedTotal;

  if (newCash < 0) {
    return {
      ...state,
      slots: slotsWithEvent,
      currentEvent: event,
      lastSettlement: settlement,
      settlementHistory: [...state.settlementHistory, settlement],
      cash: newCash,
      totalScore: newTotalScore,
      phase: 'bankrupt',
    };
  }

  const isGameOver = state.round >= state.maxRounds;

  if (isGameOver) {
    return {
      ...state,
      slots: slotsWithEvent,
      currentEvent: event,
      lastSettlement: settlement,
      settlementHistory: [...state.settlementHistory, settlement],
      cash: newCash,
      totalScore: newTotalScore,
      phase: 'gameover',
    };
  }

  const nextRound = state.round + 1;
  const nextSlots = prepareNextRoundSlots(slotsWithEvent, state.demandCurve, nextRound);

  return {
    ...state,
    round: nextRound,
    slots: nextSlots,
    boxesRemaining: state.boxesPerRound,
    workersRemaining: state.workersPerRound,
    cash: newCash,
    totalScore: newTotalScore,
    currentEvent: event,
    lastSettlement: settlement,
    settlementHistory: [...state.settlementHistory, settlement],
    history: [...state.history, saveSnapshot(state)],
    selectedSlot: null,
  };
}

function prepareNextRoundSlots(
  currentSlots: Record<string, SlotState>,
  demandCurve: Record<string, number[]>,
  nextRound: number
): Record<string, SlotState> {
  const baseDemands = getDemandForRound(demandCurve, nextRound);
  const nextSlots: Record<string, SlotState> = {};

  for (const key of getAllSlotKeys()) {
    const slotKey = slotKeyToString(key);
    const currentSlot = currentSlots[slotKey];
    const baseDemand = baseDemands[slotKey] || 3;

    let demand = baseDemand;
    if (currentSlot && currentSlot.allocatedBoxes < currentSlot.demand) {
      const shortageRatio = (currentSlot.demand - currentSlot.allocatedBoxes) / currentSlot.demand;
      demand = Math.round(baseDemand * (1 + shortageRatio * (CONSTANTS.DEMAND_SURGE_MULTIPLIER - 1)));
    }

    nextSlots[slotKey] = {
      demand,
      allocatedBoxes: 0,
      allocatedWorkers: 0,
      spoiled: 0,
      status: 'normal',
      spoilageProbability: 0,
    };
  }

  return nextSlots;
}

export function selectSlot(state: GameState, slotKey: SlotKey | null): GameState {
  return {
    ...state,
    selectedSlot: slotKey,
  };
}

export function getSettlementDetail(
  slots: Record<string, SlotState>
): { satisfaction: number; spoilageCost: number; shortagePenalty: number; total: number } {
  const settlement = calculateSettlement(slots, 0);
  return {
    satisfaction: settlement.satisfaction,
    spoilageCost: settlement.spoilageCost,
    shortagePenalty: settlement.shortagePenalty,
    total: settlement.weightedTotal,
  };
}
