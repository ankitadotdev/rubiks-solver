'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useCubeStore } from '@/store/cubeStore';
import { SPEED_PRESETS, type SpeedPreset } from '@/lib/cubeConstants';
import { getDetailedMoveExplanation } from '@/lib/cubeUtils';
import { playRotateSound, playSuccessSound } from '@/lib/sounds';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Gauge,
  BookOpen,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AnimationPlayer() {
  const solution = useCubeStore((s) => s.solution);
  const currentMoveIndex = useCubeStore((s) => s.currentMoveIndex);
  const isPlaying = useCubeStore((s) => s.isPlaying);
  const playbackSpeed = useCubeStore((s) => s.playbackSpeed);
  const isLearnMode = useCubeStore((s) => s.isLearnMode);
  const isSoundEnabled = useCubeStore((s) => s.isSoundEnabled);

  const nextStep = useCubeStore((s) => s.nextStep);
  const prevStep = useCubeStore((s) => s.prevStep);
  const togglePlay = useCubeStore((s) => s.togglePlay);
  const setPlaybackSpeed = useCubeStore((s) => s.setPlaybackSpeed);
  const toggleLearnMode = useCubeStore((s) => s.toggleLearnMode);
  const restartAnimation = useCubeStore((s) => s.restartAnimation);
  const completeSolve = useCubeStore((s) => s.completeSolve);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentMove = currentMoveIndex >= 0 && currentMoveIndex < solution.length
    ? solution[currentMoveIndex]
    : null;

  const progress = solution.length > 0
    ? ((currentMoveIndex + 1) / solution.length) * 100
    : 0;

  // Auto-play timer
  useEffect(() => {
    if (isPlaying) {
      const interval = SPEED_PRESETS[playbackSpeed];
      timerRef.current = setInterval(() => {
        const store = useCubeStore.getState();
        if (store.currentMoveIndex >= store.solution.length - 1) {
          // Completed solving!
          useCubeStore.getState().completeSolve();
          if (isSoundEnabled) playSuccessSound();
          if (timerRef.current) clearInterval(timerRef.current);
          return;
        }
        useCubeStore.getState().nextStep();
        if (isSoundEnabled) playRotateSound();
      }, interval);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, playbackSpeed, isSoundEnabled]);

  const handleNextStep = useCallback(() => {
    if (currentMoveIndex >= solution.length - 1) {
      completeSolve();
      if (isSoundEnabled) playSuccessSound();
      return;
    }
    nextStep();
    if (isSoundEnabled) playRotateSound();
  }, [currentMoveIndex, solution.length, nextStep, completeSolve, isSoundEnabled]);

  const handlePrevStep = useCallback(() => {
    prevStep();
    if (isSoundEnabled) playRotateSound();
  }, [prevStep, isSoundEnabled]);

  const moveExplanation = currentMove
    ? getDetailedMoveExplanation(currentMove)
    : null;

  if (solution.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-bg-secondary border border-border-subtle p-5 rounded-xl space-y-4 shadow-sm relative overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border-subtle pb-3">
        <div>
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
            Animation Controller
          </h3>
          <p className="text-[10px] text-text-muted mt-0.5">Control solve speed and watch rotations</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-bg-primary text-text-secondary border border-border-subtle">
            {solution.length} moves
          </span>
          <button
            onClick={toggleLearnMode}
            className={`
              p-1.5 rounded-lg transition-all cursor-pointer active:scale-95 border
              ${isLearnMode
                ? 'bg-accent-primary/10 text-accent-secondary border-accent-secondary/20'
                : 'text-text-muted border-border-subtle hover:text-text-primary hover:bg-bg-tertiary'
              }
            `}
            title="Toggle Guide Explanations"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Current Move Display */}
      <div className="flex items-center justify-between p-4 bg-bg-primary/50 rounded-lg border border-border-subtle relative overflow-hidden">
        <div className="space-y-1.5 z-10 w-full">
          <span className="text-[9px] uppercase font-bold tracking-widest text-accent-secondary bg-accent-primary/10 px-2 py-0.5 rounded-full border border-accent-primary/15">
            Active Rotation
          </span>
          {currentMove ? (
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-3xl font-bold text-text-primary flex items-center gap-2 tracking-tight">
                  {currentMove}
                  <span className="text-[10px] font-bold text-text-secondary bg-bg-secondary px-2 py-0.5 rounded border border-border-subtle uppercase tracking-wide">
                    {moveExplanation?.direction}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed max-w-sm">
                  {moveExplanation?.description}
                </p>
              </div>
            </div>
          ) : (
            <div className="pt-2">
              <div className="text-lg font-semibold text-text-muted">Ready to Solve</div>
              <p className="text-xs text-text-muted mt-0.5">
                Press the Play button below to watch the solution step-by-step.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Learn Mode Details */}
      <AnimatePresence>
        {isLearnMode && moveExplanation && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-bg-primary p-4 rounded-lg border border-border-subtle space-y-3 relative overflow-hidden">
              {/* Vertical indicator strip */}
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent-primary" />
              
              <div className="flex items-start gap-2.5 pl-1.5">
                <BookOpen className="w-4 h-4 text-accent-secondary shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-[9px] font-bold uppercase tracking-wider text-text-muted">Step Explanation</h4>
                  <p className="text-xs text-text-secondary font-medium leading-relaxed">
                    {moveExplanation.description}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 pl-1.5 text-text-secondary text-xs">
                <ChevronRight className="w-4 h-4 shrink-0 text-text-muted mt-0.5" />
                <p className="italic leading-relaxed">{moveExplanation.tip}</p>
              </div>

              <div className="flex gap-2 pl-8 pt-0.5">
                <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-bg-secondary text-text-secondary border border-border-subtle uppercase tracking-wider">
                  {moveExplanation.face} Face
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-bg-secondary text-text-secondary border border-border-subtle uppercase tracking-wider">
                  {moveExplanation.direction}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="h-2 bg-bg-primary rounded-full overflow-hidden border border-border-subtle relative">
          <motion.div
            className="h-full bg-accent-primary rounded-full"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-text-muted font-mono">
          <span>{Math.round(progress)}% solved</span>
          <span>{currentMoveIndex + 1} / {solution.length}</span>
        </div>
      </div>

      {/* Play Controls Panel */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-bg-primary/40 p-3 rounded-lg border border-border-subtle">
        <div className="flex items-center gap-1">
          <button
            onClick={restartAnimation}
            className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-tertiary transition-colors active:scale-95 cursor-pointer"
            title="Restart solve"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          
          <button
            onClick={handlePrevStep}
            disabled={currentMoveIndex <= -1}
            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors disabled:opacity-20 disabled:hover:bg-transparent active:scale-95 cursor-pointer"
            title="Previous step"
          >
            <SkipBack className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={togglePlay}
            className="p-3 rounded-full bg-accent-primary hover:bg-accent-secondary text-white transition-transform active:scale-95 cursor-pointer mx-1"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <Pause className="w-4.5 h-4.5 fill-current" />
            ) : (
              <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
            )}
          </button>

          <button
            onClick={handleNextStep}
            disabled={currentMoveIndex >= solution.length - 1}
            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors disabled:opacity-20 disabled:hover:bg-transparent active:scale-95 cursor-pointer"
            title="Next step"
          >
            <SkipForward className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Speed presets dial */}
        <div className="flex items-center gap-1 bg-bg-primary p-1 rounded-md border border-border-subtle">
          <Gauge className="w-3.5 h-3.5 text-text-muted ml-1.5 mr-0.5" />
          {(['slow', 'normal', 'fast'] as SpeedPreset[]).map((speed) => (
            <button
              key={speed}
              onClick={() => setPlaybackSpeed(speed)}
              className={`
                text-[9px] px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer uppercase tracking-wider
                ${playbackSpeed === speed
                  ? 'bg-accent-primary text-white shadow-sm'
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-secondary'
                }
              `}
            >
              {speed === 'slow' ? '0.5x' : speed === 'normal' ? '1x' : '2x'}
            </button>
          ))}
        </div>
      </div>

      {/* Wrapped Timeline Step Grid */}
      <div className="relative border border-border-subtle bg-bg-primary/30 p-3 rounded-lg">
        <div className="text-[10px] uppercase font-bold tracking-wider text-text-muted mb-2">
          Solution Steps
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
          {solution.map((move, idx) => {
            const isActive = idx === currentMoveIndex;
            const isCompleted = idx < currentMoveIndex;
            
            return (
              <button
                key={idx}
                onClick={() => useCubeStore.getState().goToStep(idx)}
                className={`
                  px-2.5 py-1 rounded text-xs font-mono font-bold border transition-colors cursor-pointer
                  ${isActive
                    ? 'bg-accent-primary text-white border-accent-primary shadow-sm'
                    : isCompleted
                    ? 'bg-bg-secondary text-text-muted border-border-subtle line-through opacity-60'
                    : 'bg-bg-secondary text-text-secondary border-border-subtle hover:bg-bg-tertiary hover:border-border-accent'
                  }
                `}
              >
                {idx + 1}:{move}
              </button>
            );
          })}
        </div>
      </div>

    </motion.div>
  );
}
