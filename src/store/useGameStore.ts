import { create } from 'zustand';
import type { GameState, SlotKey, Difficulty, GhostData } from '../game/types';
import {
  createInitialState,
  allocateBox,
  allocateWorker,
  deallocateBox,
  deallocateWorker,
  endRound,
  selectSlot,
  saveSnapshot,
  restoreSnapshot,
} from '../game/engine';
import { simulateGhost } from '../game/ai';
import { generateRandomSeed } from '../game/seed';

interface GameStore {
  state: GameState;
  ghost: GhostData | null;
  isLoadingGhost: boolean;
  showSettlement: boolean;
  message: string | null;

  initGame: (seed?: number, difficulty?: Difficulty) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setSeed: (seed: number) => void;

  selectSlot: (slotKey: SlotKey | null) => void;
  allocateBox: (slotKey: SlotKey) => void;
  allocateWorker: (slotKey: SlotKey) => void;
  deallocateBox: (slotKey: SlotKey) => void;
  deallocateWorker: (slotKey: SlotKey) => void;

  undo: () => void;
  endRound: () => void;

  loadGhost: () => void;
  dismissSettlement: () => void;
  clearMessage: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: createInitialState(generateRandomSeed(), 'normal'),
  ghost: null,
  isLoadingGhost: false,
  showSettlement: false,
  message: null,

  initGame: (seed?: number, difficulty?: Difficulty) => {
    const currentState = get().state;
    const newSeed = seed ?? currentState.seed;
    const newDifficulty = difficulty ?? currentState.difficulty;
    const newState = createInitialState(newSeed, newDifficulty);

    set({
      state: newState,
      ghost: null,
      isLoadingGhost: false,
      showSettlement: false,
      message: null,
    });

    get().loadGhost();
  },

  setDifficulty: (difficulty: Difficulty) => {
    const seed = get().state.seed;
    get().initGame(seed, difficulty);
  },

  setSeed: (seed: number) => {
    const difficulty = get().state.difficulty;
    get().initGame(seed, difficulty);
  },

  selectSlot: (slotKey: SlotKey | null) => {
    set((state) => ({
      state: selectSlot(state.state, slotKey),
    }));
  },

  allocateBox: (slotKey: SlotKey) => {
    const { state } = get();
    const snapshot = saveSnapshot(state);
    const result = allocateBox(state, slotKey);

    if (result.success) {
      set({
        state: {
          ...result.state,
          history: [...state.history, snapshot],
        },
        message: null,
      });
    } else {
      set({ message: result.message || null });
    }
  },

  allocateWorker: (slotKey: SlotKey) => {
    const { state } = get();
    const snapshot = saveSnapshot(state);
    const result = allocateWorker(state, slotKey);

    if (result.success) {
      set({
        state: {
          ...result.state,
          history: [...state.history, snapshot],
        },
        message: null,
      });
    } else {
      set({ message: result.message || null });
    }
  },

  deallocateBox: (slotKey: SlotKey) => {
    const { state } = get();
    const snapshot = saveSnapshot(state);
    const result = deallocateBox(state, slotKey);

    if (result.success) {
      set({
        state: {
          ...result.state,
          history: [...state.history, snapshot],
        },
        message: null,
      });
    } else {
      set({ message: result.message || null });
    }
  },

  deallocateWorker: (slotKey: SlotKey) => {
    const { state } = get();
    const snapshot = saveSnapshot(state);
    const result = deallocateWorker(state, slotKey);

    if (result.success) {
      set({
        state: {
          ...result.state,
          history: [...state.history, snapshot],
        },
        message: null,
      });
    } else {
      set({ message: result.message || null });
    }
  },

  undo: () => {
    const { state } = get();
    if (state.history.length === 0) return;

    const history = [...state.history];
    const snapshot = history.pop()!;
    const restored = restoreSnapshot(state, snapshot);

    set({
      state: {
        ...restored,
        history,
      },
    });
  },

  endRound: () => {
    const { state } = get();
    const newState = endRound(state);

    set({
      state: newState,
      showSettlement: true,
    });
  },

  loadGhost: () => {
    const { state } = get();
    set({ isLoadingGhost: true });

    setTimeout(() => {
      try {
        const ghost = simulateGhost(state.seed, state.difficulty);
        set({ ghost, isLoadingGhost: false });
      } catch {
        set({ isLoadingGhost: false });
      }
    }, 50);
  },

  dismissSettlement: () => {
    set({ showSettlement: false });
  },

  clearMessage: () => {
    set({ message: null });
  },
}));
