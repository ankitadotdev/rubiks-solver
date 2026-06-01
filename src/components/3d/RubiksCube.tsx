'use client';

import { useRef, useMemo, useState, useCallback, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Cubelet from './Cubelet';
import { FaceColor, FACE_COLORS, type MoveNotation } from '@/lib/cubeConstants';
import { useCubeStore } from '@/store/cubeStore';
import { applyMove, applyMoves, invertMove } from '@/lib/cubeUtils';

/**
 * Map from our flat 54-sticker array to 3D cubelet positions and face indices.
 * 
 * Cubelet grid positions: x,y,z each in {-1, 0, 1}
 * 26 cubelets (excluding center)
 * 
 * Face sticker indices (0-8, top-left to bottom-right when looking at face):
 * 0 1 2
 * 3 4 5
 * 6 7 8
 * 
 * Our flat array: U(0-8), R(9-17), F(18-26), D(27-35), L(36-44), B(45-53)
 */

interface CubeletData {
  position: [number, number, number];
  // Colors for [+x, -x, +y, -y, +z, -z] — null if not visible
  colors: (FaceColor | null)[];
  // Map from visible face index to flat sticker index
  stickerMap: { faceIdx: number; stickerIdx: number }[];
}

function buildCubelets(faces: FaceColor[]): CubeletData[] {
  const cubelets: CubeletData[] = [];

  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue; // Skip center

        const colors: (FaceColor | null)[] = [null, null, null, null, null, null];
        const stickerMap: { faceIdx: number; stickerIdx: number }[] = [];

        // Right face (+x = 1): sticker from R face (9-17)
        if (x === 1) {
          // R face sticker layout when looking at it:
          // Row is determined by y (1=top, -1=bottom), col by z (-1=left, 1=right... wait, facing right)
          // Actually when looking at R face from outside:
          // top-left is (y=1, z=1), top-right is (y=1, z=-1)
          const row = 1 - y; // y=1→row0, y=0→row1, y=-1→row2
          const col = 1 - z; // z=1→col0, z=0→col1, z=-1→col2  (reversed when looking from outside)
          const idx = 9 + row * 3 + col;
          colors[0] = faces[idx];
          stickerMap.push({ faceIdx: 0, stickerIdx: idx });
        }

        // Left face (-x = -1): sticker from L face (36-44)
        if (x === -1) {
          const row = 1 - y;
          const col = z + 1; // z=-1→col0, z=0→col1, z=1→col2
          const idx = 36 + row * 3 + col;
          colors[1] = faces[idx];
          stickerMap.push({ faceIdx: 1, stickerIdx: idx });
        }

        // Up face (+y = 1): sticker from U face (0-8)
        if (y === 1) {
          const row = 1 - z; // z=1→row0 (front/top when looking down), z=-1→row2
          const col = x + 1; // x=-1→col0, x=0→col1, x=1→col2
          const idx = 0 + row * 3 + col;
          colors[2] = faces[idx];
          stickerMap.push({ faceIdx: 2, stickerIdx: idx });
        }

        // Down face (-y = -1): sticker from D face (27-35)
        if (y === -1) {
          const row = z + 1; // z=-1→row0, z=1→row2
          const col = x + 1;
          const idx = 27 + row * 3 + col;
          colors[3] = faces[idx];
          stickerMap.push({ faceIdx: 3, stickerIdx: idx });
        }

        // Front face (+z = 1): sticker from F face (18-26)
        if (z === 1) {
          const row = 1 - y;
          const col = x + 1;
          const idx = 18 + row * 3 + col;
          colors[4] = faces[idx];
          stickerMap.push({ faceIdx: 4, stickerIdx: idx });
        }

        // Back face (-z = -1): sticker from B face (45-53)
        if (z === -1) {
          const row = 1 - y;
          const col = 1 - x; // reversed
          const idx = 45 + row * 3 + col;
          colors[5] = faces[idx];
          stickerMap.push({ faceIdx: 5, stickerIdx: idx });
        }

        cubelets.push({
          position: [x, y, z],
          colors,
          stickerMap,
        });
      }
    }
  }

  return cubelets;
}

// Map move to rotation axis and affected cubelets
const MOVE_CONFIG: Record<string, { axis: THREE.Vector3; filter: (p: [number, number, number]) => boolean; angle: number }> = {
  R: { axis: new THREE.Vector3(1, 0, 0), filter: (p) => p[0] === 1, angle: -Math.PI / 2 },
  "R'": { axis: new THREE.Vector3(1, 0, 0), filter: (p) => p[0] === 1, angle: Math.PI / 2 },
  R2: { axis: new THREE.Vector3(1, 0, 0), filter: (p) => p[0] === 1, angle: -Math.PI },
  L: { axis: new THREE.Vector3(1, 0, 0), filter: (p) => p[0] === -1, angle: Math.PI / 2 },
  "L'": { axis: new THREE.Vector3(1, 0, 0), filter: (p) => p[0] === -1, angle: -Math.PI / 2 },
  L2: { axis: new THREE.Vector3(1, 0, 0), filter: (p) => p[0] === -1, angle: Math.PI },
  U: { axis: new THREE.Vector3(0, 1, 0), filter: (p) => p[1] === 1, angle: -Math.PI / 2 },
  "U'": { axis: new THREE.Vector3(0, 1, 0), filter: (p) => p[1] === 1, angle: Math.PI / 2 },
  U2: { axis: new THREE.Vector3(0, 1, 0), filter: (p) => p[1] === 1, angle: -Math.PI },
  D: { axis: new THREE.Vector3(0, 1, 0), filter: (p) => p[1] === -1, angle: Math.PI / 2 },
  "D'": { axis: new THREE.Vector3(0, 1, 0), filter: (p) => p[1] === -1, angle: -Math.PI / 2 },
  D2: { axis: new THREE.Vector3(0, 1, 0), filter: (p) => p[1] === -1, angle: Math.PI },
  F: { axis: new THREE.Vector3(0, 0, 1), filter: (p) => p[2] === 1, angle: -Math.PI / 2 },
  "F'": { axis: new THREE.Vector3(0, 0, 1), filter: (p) => p[2] === 1, angle: Math.PI / 2 },
  F2: { axis: new THREE.Vector3(0, 0, 1), filter: (p) => p[2] === 1, angle: -Math.PI },
  B: { axis: new THREE.Vector3(0, 0, 1), filter: (p) => p[2] === -1, angle: Math.PI / 2 },
  "B'": { axis: new THREE.Vector3(0, 0, 1), filter: (p) => p[2] === -1, angle: -Math.PI / 2 },
  B2: { axis: new THREE.Vector3(0, 0, 1), filter: (p) => p[2] === -1, angle: Math.PI },
};

interface RubiksCubeProps {
  interactive?: boolean; // Allow clicking to paint
  animateMove?: MoveNotation | null;
  onAnimationComplete?: () => void;
  highlightFace?: string | null; // Face letter to highlight (R, L, U, D, F, B)
}

export default function RubiksCube({
  interactive = false,
  animateMove = null,
  onAnimationComplete,
  highlightFace,
}: RubiksCubeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const rotatingGroupRef = useRef<THREE.Group>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationProgress = useRef(0);
  const targetAngle = useRef(0);

  const faces = useCubeStore((s) => s.faces);
  const selectedColor = useCubeStore((s) => s.selectedColor);
  const setSticker = useCubeStore((s) => s.setSticker);
  const appMode = useCubeStore((s) => s.appMode);
  const solution = useCubeStore((s) => s.solution);
  const currentMoveIndex = useCubeStore((s) => s.currentMoveIndex);

  const [prevMoveIndex, setPrevMoveIndex] = useState(currentMoveIndex);
  const [animatingMove, setAnimatingMove] = useState<string | null>(null);
  const [isForward, setIsForward] = useState(true);

  // Sync state and trigger animation on move index changes
  useEffect(() => {
    if (currentMoveIndex !== prevMoveIndex) {
      if (currentMoveIndex === prevMoveIndex + 1 && currentMoveIndex >= 0) {
        // Forward rotation animation
        const move = solution[currentMoveIndex];
        setAnimatingMove(move);
        setIsForward(true);
      } else if (currentMoveIndex === prevMoveIndex - 1 && prevMoveIndex >= 0) {
        // Backward rotation animation
        const move = solution[prevMoveIndex];
        setAnimatingMove(invertMove(move));
        setIsForward(false);
      } else {
        // Immediate jump (scramble, reset, etc.) without animation
        setPrevMoveIndex(currentMoveIndex);
        setAnimatingMove(null);
      }
    }
  }, [currentMoveIndex, prevMoveIndex, solution]);

  // Calculate the display state: apply all moves up to currentMoveIndex
  const displayState = useMemo(() => {
    if (currentMoveIndex < 0 || solution.length === 0) return faces;
    const movesToApply = solution.slice(0, currentMoveIndex + 1);
    return applyMoves([...faces], movesToApply);
  }, [faces, solution, currentMoveIndex]);

  // Render the state before the move during animation, so we animate the transition
  const stateToRender = useMemo(() => {
    if (appMode !== 'solving' && appMode !== 'solved') return faces;
    if (animatingMove !== null) {
      const idx = isForward ? currentMoveIndex - 1 : currentMoveIndex + 1;
      if (idx < 0) return faces;
      const movesToApply = solution.slice(0, idx + 1);
      return applyMoves([...faces], movesToApply);
    }
    return displayState;
  }, [faces, solution, currentMoveIndex, animatingMove, isForward, appMode, displayState]);

  const cubelets = useMemo(() => buildCubelets(stateToRender), [stateToRender]);

  // Trigger animation when animatingMove changes
  useEffect(() => {
    if (animatingMove) {
      const config = MOVE_CONFIG[animatingMove];
      if (config) {
        targetAngle.current = config.angle;
        animationProgress.current = 0;
        setIsAnimating(true);
      } else {
        // Fallback if move notation is not found in MOVE_CONFIG
        setPrevMoveIndex(currentMoveIndex);
        setAnimatingMove(null);
      }
    }
  }, [animatingMove, currentMoveIndex]);

  // Frame loop for 3D rotation
  useFrame((_, delta) => {
    if (isAnimating && animatingMove) {
      const speedPreset = useCubeStore.getState().playbackSpeed;
      // Complete animation in 75% of the preset interval for a small pause feel
      const durationMs = speedPreset === 'slow' ? 800 : speedPreset === 'normal' ? 400 : 200;
      const speed = 1000 / durationMs; // fraction per second

      animationProgress.current += delta * speed;

      if (animationProgress.current >= 1) {
        setIsAnimating(false);
        if (rotatingGroupRef.current) {
          rotatingGroupRef.current.rotation.set(0, 0, 0);
        }
        setPrevMoveIndex(currentMoveIndex);
        setAnimatingMove(null);
        onAnimationComplete?.();
      } else if (rotatingGroupRef.current) {
        const config = MOVE_CONFIG[animatingMove];
        if (config) {
          const progress = easeInOutCubic(animationProgress.current);
          const angle = targetAngle.current * progress;
          rotatingGroupRef.current.rotation.set(
            config.axis.x * angle,
            config.axis.y * angle,
            config.axis.z * angle
          );
        }
      }
    }
  });

  const handleStickerClick = useCallback(
    (cubeletIdx: number, faceIdx: number) => {
      if (!interactive || appMode !== 'input') return;
      const cubelet = cubelets[cubeletIdx];
      const mapping = cubelet.stickerMap.find((m) => m.faceIdx === faceIdx);
      if (mapping) {
        setSticker(mapping.stickerIdx, selectedColor);
      }
    },
    [interactive, appMode, cubelets, selectedColor, setSticker]
  );

  // Determine which cubelets should be in the rotating group
  const moveConfig = animatingMove ? MOVE_CONFIG[animatingMove] : null;

  return (
    <group ref={groupRef}>
      {/* Static cubelets */}
      {cubelets.map((cubelet, idx) => {
        const isRotating = isAnimating && moveConfig?.filter(cubelet.position);

        if (isRotating) return null;

        const isHighlighted = highlightFace
          ? cubelet.stickerMap.some(
              (m) => getHighlightedFaceIdx(highlightFace) === m.faceIdx
            )
          : false;

        return (
          <Cubelet
            key={idx}
            position={cubelet.position}
            colors={cubelet.colors}
            onClick={(faceIdx) => handleStickerClick(idx, faceIdx)}
            highlight={isHighlighted}
          />
        );
      })}

      {/* Rotating group for animated cubelets */}
      <group ref={rotatingGroupRef}>
        {isAnimating &&
          cubelets.map((cubelet, idx) => {
            const isRotating = moveConfig?.filter(cubelet.position);
            if (!isRotating) return null;

            return (
              <Cubelet
                key={`rot-${idx}`}
                position={cubelet.position}
                colors={cubelet.colors}
                highlight={true}
              />
            );
          })}
      </group>
    </group>
  );
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getHighlightedFaceIdx(face: string): number {
  const map: Record<string, number> = {
    R: 0,
    L: 1,
    U: 2,
    D: 3,
    F: 4,
    B: 5,
  };
  return map[face] ?? -1;
}
