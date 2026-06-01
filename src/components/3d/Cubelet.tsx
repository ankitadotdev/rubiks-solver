'use client';

import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { FACE_COLORS, FaceColor } from '@/lib/cubeConstants';

interface CubeletProps {
  position: [number, number, number];
  colors: (FaceColor | null)[];
  onClick?: (faceIndex: number) => void;
  highlight?: boolean;
}

// Sticker face order: +x(R), -x(L), +y(U), -y(D), +z(F), -z(B)
const FACE_NORMALS = [
  new THREE.Vector3(1, 0, 0),   // Right
  new THREE.Vector3(-1, 0, 0),  // Left
  new THREE.Vector3(0, 1, 0),   // Up
  new THREE.Vector3(0, -1, 0),  // Down
  new THREE.Vector3(0, 0, 1),   // Front
  new THREE.Vector3(0, 0, -1),  // Back
];

const DARK_PLASTIC = '#1a1a1a';
const STICKER_SIZE = 0.85;
const STICKER_OFFSET = 0.501;

export default function Cubelet({ position, colors, onClick, highlight }: CubeletProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Create the black body material
  const bodyMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: DARK_PLASTIC,
      roughness: 0.3,
      metalness: 0.1,
    }),
    []
  );

  // Create sticker meshes
  const stickers = useMemo(() => {
    const stickerGeom = new THREE.PlaneGeometry(STICKER_SIZE, STICKER_SIZE);
    const stickerElements: {
      position: [number, number, number];
      rotation: [number, number, number];
      color: string;
      faceIdx: number;
    }[] = [];

    colors.forEach((color, idx) => {
      if (!color) return;

      const normal = FACE_NORMALS[idx];
      const stickerPos: [number, number, number] = [
        normal.x * STICKER_OFFSET,
        normal.y * STICKER_OFFSET,
        normal.z * STICKER_OFFSET,
      ];

      let rotation: [number, number, number] = [0, 0, 0];
      if (idx === 0) rotation = [0, Math.PI / 2, 0];       // +x
      else if (idx === 1) rotation = [0, -Math.PI / 2, 0];  // -x
      else if (idx === 2) rotation = [-Math.PI / 2, 0, 0];  // +y
      else if (idx === 3) rotation = [Math.PI / 2, 0, 0];   // -y
      else if (idx === 4) rotation = [0, 0, 0];              // +z
      else if (idx === 5) rotation = [0, Math.PI, 0];        // -z

      stickerElements.push({
        position: stickerPos,
        rotation,
        color: FACE_COLORS[color],
        faceIdx: idx,
      });
    });

    return { geometry: stickerGeom, elements: stickerElements };
  }, [colors]);

  return (
    <group position={position}>
      {/* Black body */}
      <mesh ref={meshRef} material={bodyMaterial}>
        <boxGeometry args={[0.95, 0.95, 0.95]} />
      </mesh>

      {/* Colored stickers */}
      {stickers.elements.map((sticker, i) => (
        <mesh
          key={i}
          position={sticker.position}
          rotation={sticker.rotation}
          onClick={(e) => {
            e.stopPropagation();
            onClick?.(sticker.faceIdx);
          }}
        >
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial
            color={sticker.color}
            roughness={0.2}
            metalness={0.05}
            emissive={highlight ? sticker.color : '#000000'}
            emissiveIntensity={highlight ? 0.3 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}
