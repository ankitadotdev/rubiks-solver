'use client';

import { useCubeStore } from '@/store/cubeStore';
import { RotateCcw, Shuffle, CheckCircle, Play, Camera, Loader2 } from 'lucide-react';
import { playClickSound, playErrorSound } from '@/lib/sounds';
import { initSolver, solveCube, isSolverReady } from '@/lib/solver';
import { useEffect, useState } from 'react';

export default function ActionButtons() {
  const resetCube = useCubeStore((s) => s.resetCube);
  const randomizeCube = useCubeStore((s) => s.randomizeCube);
  const validateAndSetErrors = useCubeStore((s) => s.validateAndSetErrors);
  const faces = useCubeStore((s) => s.faces);
  const setSolution = useCubeStore((s) => s.setSolution);
  const startSolving = useCubeStore((s) => s.startSolving);
  const isSolving = useCubeStore((s) => s.isSolving);
  const setSolving = useCubeStore((s) => s.setSolving);
  const setSolverError = useCubeStore((s) => s.setSolverError);
  const setSolverReady = useCubeStore((s) => s.setSolverReady);
  const solverReady = useCubeStore((s) => s.solverReady);
  const isSoundEnabled = useCubeStore((s) => s.isSoundEnabled);
  const toggleCameraMode = useCubeStore((s) => s.toggleCameraMode);
  const handleSolve = async () => {
    if (isSolving) return;

    // Validate first
    const valid = validateAndSetErrors();
    if (!valid) {
      if (isSoundEnabled) playErrorSound();
      return;
    }

    setSolving(true);
    setSolverError(null);

    // Wait a bit so the loading spinner can show on screen
    await new Promise((r) => setTimeout(r, 50));

    try {
      // Ensure solver is ready on first solve click
      if (!isSolverReady()) {
        await initSolver();
        setSolverReady(true);
      }

      const solution = await solveCube(faces);
      setSolution(solution);
      startSolving();
      if (isSoundEnabled) playClickSound();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Solving failed';
      setSolverError(message);
      if (isSoundEnabled) playErrorSound();
    } finally {
      setSolving(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => {
          resetCube();
          if (isSoundEnabled) playClickSound();
        }}
        className="btn-secondary flex items-center gap-2"
      >
        <RotateCcw className="w-4 h-4" />
        Reset
      </button>

      <button
        onClick={() => {
          randomizeCube();
          if (isSoundEnabled) playClickSound();
        }}
        className="btn-secondary flex items-center gap-2"
      >
        <Shuffle className="w-4 h-4" />
        Random
      </button>

      <button
        onClick={toggleCameraMode}
        className="btn-secondary flex items-center gap-2"
      >
        <Camera className="w-4 h-4" />
        Scan
      </button>

      <button
        onClick={() => {
          const valid = validateAndSetErrors();
          if (valid && isSoundEnabled) playClickSound();
          if (!valid && isSoundEnabled) playErrorSound();
        }}
        className="btn-secondary flex items-center gap-2"
      >
        <CheckCircle className="w-4 h-4" />
        Validate
      </button>

      <button
        onClick={handleSolve}
        disabled={isSolving}
        className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSolving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Solving…
          </>
        ) : (
          <>
            <Play className="w-4 h-4" />
            Solve
          </>
        )}
      </button>
    </div>
  );
}
