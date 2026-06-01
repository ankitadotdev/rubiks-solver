'use client';

import { useCubeStore } from '@/store/cubeStore';
import { AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ValidationErrors() {
  const validationErrors = useCubeStore((s) => s.validationErrors);
  const solverError = useCubeStore((s) => s.solverError);

  const errors = [...validationErrors];
  if (solverError) errors.push(solverError);

  return (
    <AnimatePresence>
      {errors.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="p-4 rounded-lg border border-red-500/20 bg-red-950/10 text-red-400"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-red-500 mb-1">
                Invalid Cube Configuration
              </h4>
              <ul className="space-y-1">
                {errors.map((error, i) => (
                  <li key={i} className="text-xs text-text-secondary">
                    • {error}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
