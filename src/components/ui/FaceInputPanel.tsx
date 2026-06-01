'use client';

import FaceGrid from './FaceGrid';

/**
 * Layout all 6 face grids in a cross/unfolded cube pattern:
 *        [U]
 *   [L] [F] [R] [B]
 *        [D]
 */
export default function FaceInputPanel() {
  return (
    <div className="w-full overflow-x-auto pb-1 scrollbar-none">
      <div className="min-w-[440px] max-w-md mx-auto">
        {/* Cross layout */}
        <div className="grid grid-cols-4 gap-2 justify-items-center">
          {/* Row 1: U face in second column */}
          <div className="col-start-2">
            <FaceGrid faceIndex={0} label="Up (U)" />
          </div>

          {/* Row 2: L, F, R, B */}
          <div className="col-start-1 row-start-2">
            <FaceGrid faceIndex={4} label="Left (L)" />
          </div>
          <div className="col-start-2 row-start-2">
            <FaceGrid faceIndex={2} label="Front (F)" />
          </div>
          <div className="col-start-3 row-start-2">
            <FaceGrid faceIndex={1} label="Right (R)" />
          </div>
          <div className="col-start-4 row-start-2">
            <FaceGrid faceIndex={5} label="Back (B)" />
          </div>

          {/* Row 3: D face in second column */}
          <div className="col-start-2 row-start-3">
            <FaceGrid faceIndex={3} label="Down (D)" />
          </div>
        </div>
      </div>
    </div>
  );
}
