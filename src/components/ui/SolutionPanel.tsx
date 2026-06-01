'use client';

import { useCubeStore } from '@/store/cubeStore';
import { Trophy, Clock, Zap, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SolutionPanel() {
  const solution = useCubeStore((s) => s.solution);
  const challengeStats = useCubeStore((s) => s.challengeStats);
  const appMode = useCubeStore((s) => s.appMode);

  if (solution.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >


      {/* Challenge / Solution Stats */}
      {appMode === 'solved' && challengeStats && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="bg-bg-secondary p-5 rounded-xl border border-border-subtle space-y-4"
        >
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
              Solve Summary
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Move count */}
            <div className="bg-bg-primary p-3 rounded-lg border border-border-subtle text-center">
              <Zap className="w-4 h-4 text-accent-secondary mx-auto mb-1" />
              <div className="text-2xl font-bold text-text-primary">
                {challengeStats.moveCount}
              </div>
              <div className="text-xs text-text-muted">Moves</div>
            </div>

            {/* Difficulty rating */}
            <div className="bg-bg-primary p-3 rounded-lg border border-border-subtle text-center">
              <BarChart3 className="w-4 h-4 mx-auto mb-1" style={{ color: challengeStats.difficulty.color }} />
              <div
                className="text-2xl font-bold"
                style={{ color: challengeStats.difficulty.color }}
              >
                {challengeStats.difficulty.label}
              </div>
              <div className="text-xs text-text-muted">Complexity</div>
            </div>

            {/* Beginner Time Estimate */}
            <div className="bg-bg-primary p-3 rounded-lg border border-border-subtle text-center">
              <Clock className="w-4 h-4 text-green-500 mx-auto mb-1" />
              <div className="text-2xl font-bold text-green-500">
                {challengeStats.estimatedTimes.beginner}
              </div>
              <div className="text-xs text-text-muted">Beginner Est.</div>
            </div>

            {/* Speedcuber Time Estimate */}
            <div className="bg-bg-primary p-3 rounded-lg border border-border-subtle text-center">
              <Clock className="w-4 h-4 text-blue-500 mx-auto mb-1" />
              <div className="text-2xl font-bold text-blue-500">
                {challengeStats.estimatedTimes.speedCuber}
              </div>
              <div className="text-xs text-text-muted">Pro Est.</div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
