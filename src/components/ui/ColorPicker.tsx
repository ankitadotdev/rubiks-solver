'use client';

import { useCubeStore } from '@/store/cubeStore';
import { FACE_COLORS, FACE_COLOR_LIST, FACE_COLOR_NAMES, FaceColor } from '@/lib/cubeConstants';
import { playClickSound } from '@/lib/sounds';

export default function ColorPicker() {
  const selectedColor = useCubeStore((s) => s.selectedColor);
  const setSelectedColor = useCubeStore((s) => s.setSelectedColor);
  const isSoundEnabled = useCubeStore((s) => s.isSoundEnabled);

  const handleSelect = (color: FaceColor) => {
    setSelectedColor(color);
    if (isSoundEnabled) playClickSound();
  };

  return (
    <div className="bg-bg-secondary p-4 rounded-xl border border-border-subtle space-y-3">
      <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
        Paint Brush Color
      </h3>
      <div className="flex gap-2.5 flex-wrap">
        {FACE_COLOR_LIST.map((color) => (
          <button
            key={color}
            onClick={() => handleSelect(color)}
            className={`
              w-9 h-9 rounded-md border transition-all duration-150 cursor-pointer
              ${selectedColor === color
                ? 'color-active border-text-primary'
                : 'border-border-subtle hover:scale-105 hover:border-border-accent'
              }
            `}
            style={{ backgroundColor: FACE_COLORS[color] }}
            aria-label={`Select ${FACE_COLOR_NAMES[color]}`}
            title={`${FACE_COLOR_NAMES[color]} (Key ${FACE_COLOR_LIST.indexOf(color) + 1})`}
          />
        ))}
      </div>
      <p className="text-xs text-text-muted">
        Select a color, then click or touch stickers on the 3D cube or 2D grids to paint them.
      </p>
    </div>
  );
}
