'use client';

import { create } from 'zustand';
import {
  FaceColor,
  SOLVED_STATE,
  FACE_COLOR_LIST,
  type MoveNotation,
  type SpeedPreset,
  SPEED_PRESETS,
} from '@/lib/cubeConstants';
import {
  generateScramble,
  applyMoves,
  applyMove,
  validateCubeState,
  getDifficultyRating,
  getEstimatedTimes,
} from '@/lib/cubeUtils';

export type AppMode = 'input' | 'solving' | 'solved' | 'virtual';

interface CubeState {
  // Cube face state (54 stickers)
  faces: FaceColor[];

  // Color input
  selectedColor: FaceColor;

  // Solver state
  solution: MoveNotation[];
  currentMoveIndex: number;
  isPlaying: boolean;
  playbackSpeed: SpeedPreset;
  isSolving: boolean;
  solverReady: boolean;
  solverError: string | null;

  // Validation
  validationErrors: string[];

  // UI state
  appMode: AppMode;
  isLearnMode: boolean;
  isDarkMode: boolean;
  isSoundEnabled: boolean;
  showCameraMode: boolean;

  // Challenge mode stats
  challengeStats: {
    moveCount: number;
    difficulty: { label: string; level: number; color: string };
    estimatedTimes: { beginner: string; speedCuber: string };
  } | null;

  // Actions
  setSticker: (index: number, color: FaceColor) => void;
  setSelectedColor: (color: FaceColor) => void;
  resetCube: () => void;
  randomizeCube: () => void;
  setSolution: (moves: MoveNotation[]) => void;
  nextStep: () => void;
  prevStep: () => void;
  goToStep: (index: number) => void;
  togglePlay: () => void;
  setPlaybackSpeed: (speed: SpeedPreset) => void;
  setAppMode: (mode: AppMode) => void;
  toggleLearnMode: () => void;
  toggleDarkMode: () => void;
  toggleSound: () => void;
  toggleCameraMode: () => void;
  setSolverReady: (ready: boolean) => void;
  setSolving: (solving: boolean) => void;
  setSolverError: (error: string | null) => void;
  setFaces: (faces: FaceColor[]) => void;
  validateAndSetErrors: () => boolean;
  startSolving: () => void;
  completeSolve: () => void;
  restartAnimation: () => void;
}

export const useCubeStore = create<CubeState>((set, get) => ({
  // Initial state
  faces: [...SOLVED_STATE],
  selectedColor: 'R',
  solution: [],
  currentMoveIndex: -1,
  isPlaying: false,
  playbackSpeed: 'normal',
  isSolving: false,
  solverReady: false,
  solverError: null,
  validationErrors: [],
  appMode: 'input',
  isLearnMode: false,
  isDarkMode: true,
  isSoundEnabled: false,
  showCameraMode: false,
  challengeStats: null,

  // Actions
  setSticker: (index, color) =>
    set((state) => {
      const newFaces = [...state.faces];
      newFaces[index] = color;
      return { faces: newFaces, validationErrors: [] };
    }),

  setSelectedColor: (color) => set({ selectedColor: color }),

  resetCube: () =>
    set({
      faces: [...SOLVED_STATE],
      solution: [],
      currentMoveIndex: -1,
      isPlaying: false,
      validationErrors: [],
      appMode: 'input',
      challengeStats: null,
      solverError: null,
    }),

  randomizeCube: () => {
    const scramble = generateScramble(20);
    const scrambledState = applyMoves([...SOLVED_STATE], scramble);
    set({
      faces: scrambledState,
      solution: [],
      currentMoveIndex: -1,
      isPlaying: false,
      validationErrors: [],
      appMode: 'input',
      challengeStats: null,
      solverError: null,
    });
  },

  setSolution: (moves) =>
    set({
      solution: moves,
      currentMoveIndex: -1,
      isPlaying: false,
    }),

  nextStep: () =>
    set((state) => {
      const nextIndex = state.currentMoveIndex + 1;
      if (nextIndex >= state.solution.length) {
        return { isPlaying: false };
      }
      return { currentMoveIndex: nextIndex };
    }),

  prevStep: () =>
    set((state) => {
      if (state.currentMoveIndex <= -1) return {};
      return { currentMoveIndex: state.currentMoveIndex - 1 };
    }),

  goToStep: (index) =>
    set({ currentMoveIndex: index, isPlaying: false }),

  togglePlay: () =>
    set((state) => {
      if (state.currentMoveIndex >= state.solution.length - 1 && !state.isPlaying) {
        // Restart from beginning if at end
        return { isPlaying: true, currentMoveIndex: -1 };
      }
      return { isPlaying: !state.isPlaying };
    }),

  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

  setAppMode: (mode) => set({ appMode: mode }),

  toggleLearnMode: () =>
    set((state) => ({ isLearnMode: !state.isLearnMode })),

  toggleDarkMode: () =>
    set((state) => ({ isDarkMode: !state.isDarkMode })),

  toggleSound: () =>
    set((state) => ({ isSoundEnabled: !state.isSoundEnabled })),

  toggleCameraMode: () =>
    set((state) => ({ showCameraMode: !state.showCameraMode })),

  setSolverReady: (ready) => set({ solverReady: ready }),

  setSolving: (solving) => set({ isSolving: solving }),

  setSolverError: (error) => set({ solverError: error }),

  setFaces: (faces) => set({ faces, validationErrors: [] }),

  validateAndSetErrors: () => {
    const { faces } = get();
    const result = validateCubeState(faces);
    set({ validationErrors: result.errors });
    return result.valid;
  },

  startSolving: () =>
    set({
      appMode: 'solving',
      currentMoveIndex: -1,
      isPlaying: false,
    }),

  completeSolve: () => {
    const { solution } = get();
    const moveCount = solution.length;
    set({
      appMode: 'solved',
      isPlaying: false,
      challengeStats: {
        moveCount,
        difficulty: getDifficultyRating(moveCount),
        estimatedTimes: getEstimatedTimes(moveCount),
      },
    });
  },

  restartAnimation: () =>
    set({
      currentMoveIndex: -1,
      isPlaying: false,
      appMode: 'solving',
    }),
}));
