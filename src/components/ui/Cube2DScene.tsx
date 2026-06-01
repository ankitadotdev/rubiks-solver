'use client';

import { useCubeStore } from '@/store/cubeStore';
import { FACE_COLORS, FaceColor } from '@/lib/cubeConstants';
import { applyMoves } from '@/lib/cubeUtils';
import { useMemo } from 'react';
import { playClickSound } from '@/lib/sounds';

const FACE_GRID_POSITIONS: Record<number, string> = {
  0: 'row-start-1 col-start-2', // U
  4: 'row-start-2 col-start-1', // L
  2: 'row-start-2 col-start-2', // F
  1: 'row-start-2 col-start-3', // R
  5: 'row-start-2 col-start-4', // B
  3: 'row-start-3 col-start-2', // D
};

const FACE_LABELS: Record<number, string> = {
  0: 'U',
  4: 'L',
  2: 'F',
  1: 'R',
  5: 'B',
  3: 'D',
};

export default function Cube2DScene() {
  const faces = useCubeStore((s) => s.faces);
  const selectedColor = useCubeStore((s) => s.selectedColor);
  const setSticker = useCubeStore((s) => s.setSticker);
  const appMode = useCubeStore((s) => s.appMode);
  const solution = useCubeStore((s) => s.solution);
  const currentMoveIndex = useCubeStore((s) => s.currentMoveIndex);
  const isSoundEnabled = useCubeStore((s) => s.isSoundEnabled);

  // Calculate the display state: apply all moves up to currentMoveIndex
  const displayState = useMemo(() => {
    if (currentMoveIndex < 0 || solution.length === 0) return faces;
    const movesToApply = solution.slice(0, currentMoveIndex + 1);
    return applyMoves([...faces], movesToApply);
  }, [faces, solution, currentMoveIndex]);

  // Use the original faces for input mode, displayState for solving
  const stateToRender = appMode === 'input' ? faces : displayState;

  const handleStickerClick = (faceIdx: number, stickerIdx: number) => {
    if (appMode !== 'input') return;
    if (stickerIdx === 4) return; // Centers are locked
    const storeIdx = faceIdx * 9 + stickerIdx;
    setSticker(storeIdx, selectedColor);
    if (isSoundEnabled) playClickSound();
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-bg-primary/20 select-none">
      <div className="text-center mb-4">
        <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-bg-tertiary text-text-secondary border border-border-subtle font-semibold">
          Interactive 2D Preview (WebGL Fallback)
        </span>
      </div>

      <div className="grid grid-cols-4 grid-rows-3 gap-2 sm:gap-3 w-fit">
        {[0, 1, 2, 3, 4, 5].map((faceIdx) => {
          const gridPos = FACE_GRID_POSITIONS[faceIdx];
          const label = FACE_LABELS[faceIdx];
          return (
            <div
              key={faceIdx}
              className={`${gridPos} p-1.5 rounded-xl border border-border-subtle bg-bg-secondary relative`}
            >
              {/* Face Letter Badge */}
              <div className="absolute -top-1.5 -left-1.5 bg-bg-tertiary text-text-secondary rounded-full w-5 h-5 flex items-center justify-center text-[9px] font-bold border border-border-subtle">
                {label}
              </div>

              {/* 3x3 stickers */}
              <div className="grid grid-cols-3 gap-0.5">
                {Array.from({ length: 9 }, (_, stickerIdx) => {
                  const isCenter = stickerIdx === 4;
                  const storeIdx = faceIdx * 9 + stickerIdx;
                  const color = stateToRender[storeIdx];

                  return (
                    <button
                      key={stickerIdx}
                      onClick={() => handleStickerClick(faceIdx, stickerIdx)}
                      disabled={isCenter || appMode !== 'input'}
                      className={`
                        w-6 h-6 sm:w-8 sm:h-8 rounded-sm border border-black/30 transition-all
                        ${isCenter || appMode !== 'input' ? 'cursor-not-allowed opacity-90' : 'hover:scale-105 active:scale-95'}
                      `}
                      style={{ backgroundColor: FACE_COLORS[color] }}
                      title={isCenter ? 'Center locked' : 'Click to paint'}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
