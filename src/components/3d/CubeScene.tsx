'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import RubiksCube from './RubiksCube';
import { type MoveNotation } from '@/lib/cubeConstants';

interface CubeSceneProps {
  interactive?: boolean;
  animateMove?: MoveNotation | null;
  onAnimationComplete?: () => void;
  highlightFace?: string | null;
  className?: string;
  autoRotate?: boolean;
}

export default function CubeScene({
  interactive = false,
  animateMove = null,
  onAnimationComplete,
  highlightFace,
  className = '',
  autoRotate = false,
}: CubeSceneProps) {
  return (
    <div className={`w-full h-full ${className}`}>
      <Canvas
        camera={{
          position: [4, 3, 4],
          fov: 45,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        dpr={[1, 1.5]} // Limit DPR to 1.5 on high-res mobile to prevent memory limits
      >
        <Suspense fallback={null}>
          {/* Lighting */}
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 8, 5]} intensity={1} />
          <directionalLight position={[-5, 3, -5]} intensity={0.4} />
          <pointLight position={[0, 5, 0]} intensity={0.2} />

          {/* Cube */}
          <RubiksCube
            interactive={interactive}
            animateMove={animateMove}
            onAnimationComplete={onAnimationComplete}
            highlightFace={highlightFace}
          />

          {/* Controls */}
          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={4}
            maxDistance={12}
            autoRotate={autoRotate}
            autoRotateSpeed={1}
            makeDefault
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
