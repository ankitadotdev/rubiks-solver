'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useCubeStore } from '@/store/cubeStore';
import { FACE_COLOR_LIST } from '@/lib/cubeConstants';
import ColorPicker from '@/components/ui/ColorPicker';
import FaceInputPanel from '@/components/ui/FaceInputPanel';
import ActionButtons from '@/components/ui/ActionButtons';
import ValidationErrors from '@/components/ui/ValidationErrors';
import AnimationPlayer from '@/components/ui/AnimationPlayer';
import SolutionPanel from '@/components/ui/SolutionPanel';
import CameraScanMode from '@/components/ui/CameraScanMode';
import Cube2DScene from '@/components/ui/Cube2DScene';
import CanvasErrorBoundary from '@/components/ui/CanvasErrorBoundary';
import { motion } from 'framer-motion';
import { Cuboid, Keyboard, Gamepad2 } from 'lucide-react';

// Lazy load 3D scene to prevent SSR issues
const CubeScene = dynamic(() => import('@/components/3d/CubeScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center border border-border-subtle bg-bg-secondary rounded-xl">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 border-2 border-text-muted/30 border-t-text-primary rounded-full animate-spin mx-auto" />
        <p className="text-sm text-text-muted">Loading 3D cube...</p>
      </div>
    </div>
  ),
});

function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}

export default function SolverPage() {
  const appMode = useCubeStore((s) => s.appMode);
  const solution = useCubeStore((s) => s.solution);
  const currentMoveIndex = useCubeStore((s) => s.currentMoveIndex);
  const setSelectedColor = useCubeStore((s) => s.setSelectedColor);
  const setAppMode = useCubeStore((s) => s.setAppMode);
  const randomizeCube = useCubeStore((s) => s.randomizeCube);
  const resetCube = useCubeStore((s) => s.resetCube);
  const isDarkMode = useCubeStore((s) => s.isDarkMode);

  const [webGLSupported, setWebGLSupported] = useState<boolean | null>(null);

  useEffect(() => {
    setWebGLSupported(checkWebGLSupport());
  }, []);

  // Update HTML data-theme attribute based on store state
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    }
  }, [isDarkMode]);

  // Get the current move's face for highlighting
  const currentMove = currentMoveIndex >= 0 && currentMoveIndex < solution.length
    ? solution[currentMoveIndex]
    : null;
  const highlightFace = currentMove ? currentMove[0] : null;

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Number keys 1-6 for color selection
      if (e.key >= '1' && e.key <= '6') {
        const idx = parseInt(e.key) - 1;
        setSelectedColor(FACE_COLOR_LIST[idx]);
        return;
      }

      // Space for play/pause in solving mode
      if (e.key === ' ' && appMode === 'solving') {
        e.preventDefault();
        useCubeStore.getState().togglePlay();
        return;
      }

      // Arrow keys for step navigation in solving mode
      if (e.key === 'ArrowRight' && appMode === 'solving') {
        useCubeStore.getState().nextStep();
        return;
      }
      if (e.key === 'ArrowLeft' && appMode === 'solving') {
        useCubeStore.getState().prevStep();
        return;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [appMode, setSelectedColor]);

  return (
    <div className="min-h-screen flex flex-col bg-bg-primary text-text-primary">
      <CameraScanMode />

      <main className="flex-1 pt-8 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border-subtle">
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <Cuboid className="w-5 h-5 text-accent-secondary" />
                Rubik&apos;s Cube Solver
              </h1>
              <p className="text-sm text-text-muted mt-1">
                {appMode === 'input'
                  ? 'Paint colors on the 3D cube or use the 2D face grids below'
                  : appMode === 'solving'
                  ? 'Watch the solution play step by step'
                  : appMode === 'solved'
                  ? 'Puzzle solved! 🎉'
                  : 'Practice scrambling and solving the virtual cube'}
              </p>
            </div>

            {/* Mode Selector */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  resetCube();
                }}
                className={`btn-secondary text-xs flex items-center gap-1.5 ${
                  appMode === 'input' || appMode === 'solving' || appMode === 'solved'
                    ? 'border-text-primary/30 bg-bg-tertiary'
                    : ''
                }`}
              >
                <Cuboid className="w-3.5 h-3.5" />
                Solver Mode
              </button>
              <button
                onClick={() => {
                  setAppMode('virtual');
                  randomizeCube();
                }}
                className={`btn-secondary text-xs flex items-center gap-1.5 ${
                  appMode === 'virtual' ? 'border-text-primary/30 bg-bg-tertiary' : ''
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                Virtual Cube
              </button>
            </div>
          </div>

          {/* Grid Layout */}
          <div className="grid lg:grid-cols-2 gap-8 items-start">
            {/* Left: 3D Cube Container / 2D Fallback */}
            <div className="h-[350px] sm:h-[450px] lg:h-[500px] rounded-xl border border-border-subtle bg-bg-secondary overflow-hidden relative">
              {webGLSupported === null ? (
                <div className="w-full h-full flex items-center justify-center bg-bg-secondary">
                  <div className="text-center space-y-3">
                    <div className="w-10 h-10 border-2 border-text-muted/30 border-t-text-primary rounded-full animate-spin mx-auto" />
                    <p className="text-sm text-text-muted">Initializing canvas...</p>
                  </div>
                </div>
              ) : webGLSupported ? (
                <CanvasErrorBoundary
                  fallback={<Cube2DScene />}
                  onError={() => setWebGLSupported(false)}
                >
                  <CubeScene
                    interactive={appMode === 'input'}
                    highlightFace={highlightFace}
                    autoRotate={appMode === 'solved' || appMode === 'virtual'}
                  />
                </CanvasErrorBoundary>
              ) : (
                <Cube2DScene />
              )}
            </div>

            {/* Right: Controls & Input Panel */}
            <div className="space-y-6">
              {/* Input Mode */}
              {appMode === 'input' && (
                <div className="space-y-6">
                  <ColorPicker />
                  <FaceInputPanel />
                  <ActionButtons />
                  <ValidationErrors />

                  {/* Keyboard Shortcut Hint */}
                  <div className="flex items-center gap-2 text-xs text-text-muted bg-bg-secondary p-3 rounded-lg border border-border-subtle">
                    <Keyboard className="w-4 h-4 text-text-muted" />
                    <span>Keys <strong>1-6</strong>: Select color • Click faces directly to paint</span>
                  </div>
                </div>
              )}

              {/* Solving / Solved Mode */}
              {(appMode === 'solving' || appMode === 'solved') && (
                <div className="space-y-6">
                  <AnimationPlayer />
                  <SolutionPanel />

                  {/* Keyboard Shortcut Hint */}
                  <div className="flex items-center gap-2 text-xs text-text-muted bg-bg-secondary p-3 rounded-lg border border-border-subtle">
                    <Keyboard className="w-4 h-4 text-text-muted" />
                    <span><strong>Space</strong>: Play/Pause • <strong>← →</strong>: Step navigation</span>
                  </div>
                </div>
              )}

              {/* Virtual Mode */}
              {appMode === 'virtual' && (
                <div className="space-y-6">
                  <div className="bg-bg-secondary p-5 rounded-xl border border-border-subtle space-y-4">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="w-5 h-5 text-accent-secondary" />
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
                        Virtual Sandbox
                      </h3>
                    </div>
                    <p className="text-sm text-text-secondary">
                      Scramble the cube and try solving it manually, or click Solve to watch the Kociemba algorithm solve it instantly!
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={randomizeCube}
                        className="btn-secondary text-sm"
                      >
                        🔀 Scramble
                      </button>
                      <button
                        onClick={resetCube}
                        className="btn-secondary text-sm"
                      >
                        🔄 Reset Solved
                      </button>
                      <button
                        onClick={() => {
                          setAppMode('input');
                        }}
                        className="btn-primary text-sm"
                      >
                        🧩 Load into Solver
                      </button>
                    </div>
                  </div>
                  <ActionButtons />
                  <ValidationErrors />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
