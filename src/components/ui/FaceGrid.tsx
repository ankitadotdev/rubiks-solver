'use client';

import { useCubeStore } from '@/store/cubeStore';
import { FACE_COLORS } from '@/lib/cubeConstants';
import { playClickSound } from '@/lib/sounds';

interface FaceGridProps {
  faceIndex: number; // 0-5: U, R, F, D, L, B
  label: string;
}

export default function FaceGrid({ faceIndex, label }: FaceGridProps) {
  const faces = useCubeStore((s) => s.faces);
  const selectedColor = useCubeStore((s) => s.selectedColor);
  const setSticker = useCubeStore((s) => s.setSticker);
  const isSoundEnabled = useCubeStore((s) => s.isSoundEnabled);

  const startIdx = faceIndex * 9;

  const handleClick = (stickerIdx: number) => {
    // Center stickers cannot be changed
    if (stickerIdx === startIdx + 4) return;
    setSticker(stickerIdx, selectedColor);
    if (isSoundEnabled) playClickSound();
  };

  return (
    <div className="bg-bg-secondary p-3 rounded-lg border border-border-subtle flex flex-col items-center">
      <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
        {label}
      </span>
      <div className="grid grid-cols-3 gap-1">
        {Array.from({ length: 9 }, (_, i) => {
          const idx = startIdx + i;
          const color = faces[idx];
          const isCenter = i === 4;

          return (
            <button
              key={i}
              onClick={() => handleClick(idx)}
              disabled={isCenter}
              className={`
                w-8 h-8 sm:w-9 sm:h-9 rounded border transition-all duration-150
                ${isCenter
                  ? 'cursor-not-allowed border-black/10 opacity-70'
                  : 'cursor-pointer border-border-subtle hover:scale-105 hover:border-border-accent active:scale-95'
                }
              `}
              style={{ backgroundColor: FACE_COLORS[color] }}
              aria-label={`Face ${label}, sticker ${i + 1}, color ${color}`}
            />
          );
        })}
      </div>
    </div>
  );
}
