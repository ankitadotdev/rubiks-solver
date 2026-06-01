'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { useCubeStore } from '@/store/cubeStore';
import { FACE_COLORS, FACE_COLOR_LIST, FACE_COLOR_NAMES, FaceColor } from '@/lib/cubeConstants';
import { validateCubeState } from '@/lib/cubeUtils';
import { Camera, X, Check, RotateCw, ChevronRight, RefreshCw, Zap, Hand, Sparkles, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSuccessSound, playClickSound, playErrorSound } from '@/lib/sounds';

// Helper functions for color calculation

function srgbToLinear(c: number): number {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lr = srgbToLinear(r), lg = srgbToLinear(g), lb = srgbToLinear(b);
  const x = lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375;
  const y = lr * 0.2126729 + lg * 0.7151522 + lb * 0.0721750;
  const z = lr * 0.0193339 + lg * 0.1191920 + lb * 0.9503041;
  const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const fx = f(x / 0.95047), fy = f(y / 1.0), fz = f(z / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h, s, v];
}

function hueDistance(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2);
  return d > 180 ? 360 - d : d;
}

function labDist(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt(
    Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)
  );
}

// Standard Rubik's cube sticker colors
interface ColorRef {
  lab: [number, number, number];
  hsv: [number, number, number];
}

const REFS: Record<FaceColor, ColorRef> = {
  W: { lab: rgbToLab(255, 255, 255), hsv: [0, 0, 95] },
  Y: { lab: rgbToLab(255, 213, 0),   hsv: [50, 85, 90] },
  R: { lab: rgbToLab(183, 18, 52),   hsv: [350, 90, 72] },
  O: { lab: rgbToLab(255, 88, 0),    hsv: [21, 100, 100] },
  B: { lab: rgbToLab(0, 70, 173),    hsv: [216, 100, 68] },
  G: { lab: rgbToLab(0, 155, 72),    hsv: [148, 100, 61] },
};

// Detect the color of a sticker using LAB and HSV values
function classifyColor(
  r: number,
  g: number,
  b: number,
  calibrated: Record<FaceColor, { r: number; g: number; b: number } | null>
): FaceColor {
  const [L, a, bVal] = rgbToLab(r, g, b);
  const [h, s, v] = rgbToHsv(r, g, b);

  // Match color using LAB distance
  let labGuess: FaceColor = 'W';
  let minLabDist = Infinity;
  for (const c of FACE_COLOR_LIST) {
    let targetLab: [number, number, number];
    if (calibrated[c]) {
      targetLab = rgbToLab(calibrated[c]!.r, calibrated[c]!.g, calibrated[c]!.b);
    } else {
      targetLab = REFS[c].lab;
    }

    const dL = L - targetLab[0];
    const da = a - targetLab[1];
    const db = bVal - targetLab[2];

    const dist = Math.sqrt(0.5 * dL * dL + da * da + db * db);
    if (dist < minLabDist) {
      minLabDist = dist;
      labGuess = c;
    }
  }

  // HSV fallback if LAB is unsure
  let hsvGuess: FaceColor;
  if (s < 20 && v > 40) {
    hsvGuess = 'W';
  } else if (h >= 35 && h <= 68 && s > 35) {
    hsvGuess = 'Y';
  } else if (h >= 10 && h < 35 && s > 35) {
    hsvGuess = 'O';
  } else if ((h >= 335 || h < 10) && s > 35) {
    hsvGuess = 'R';
  } else if (h >= 80 && h <= 170 && s > 25) {
    hsvGuess = 'G';
  } else if (h >= 180 && h <= 260 && s > 25) {
    hsvGuess = 'B';
  } else {
    hsvGuess = labGuess;
  }

  let finalColor = labGuess;

  // Check if it's Red or Orange
  if (finalColor === 'R' || finalColor === 'O') {
    const gToR = r > 0 ? g / r : 0;
    if (gToR < 0.22) {
      finalColor = 'R';
    } else if (gToR > 0.26) {
      finalColor = 'O';
    }
  }

  // Check if it's White or Yellow
  if (finalColor === 'W' && s > 30) {
    finalColor = 'Y';
  }
  if (finalColor === 'Y' && s < 22) {
    finalColor = 'W';
  }

  return finalColor;
}

// Find the median value in an array
function median(arr: number[]): number {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m];
}

// Order of scanning faces
interface FaceScanConfig {
  faceIndex: number;
  centerColor: FaceColor;
  label: string;
  instruction: string;
  emoji: string;
}

const SCAN_ORDER: FaceScanConfig[] = [
  { faceIndex: 0, centerColor: 'W', label: 'Top (White)', instruction: 'Point camera at the WHITE center face', emoji: '⬜' },
  { faceIndex: 2, centerColor: 'R', label: 'Front (Red)', instruction: 'Rotate cube forward — show RED center', emoji: '🟥' },
  { faceIndex: 1, centerColor: 'B', label: 'Right (Blue)', instruction: 'Rotate cube left — show BLUE center', emoji: '🟦' },
  { faceIndex: 5, centerColor: 'O', label: 'Back (Orange)', instruction: 'Rotate cube left — show ORANGE center', emoji: '🟧' },
  { faceIndex: 4, centerColor: 'G', label: 'Left (Green)', instruction: 'Rotate cube left — show GREEN center', emoji: '🟩' },
  { faceIndex: 3, centerColor: 'Y', label: 'Bottom (Yellow)', instruction: 'Tilt cube forward — show YELLOW center', emoji: '🟨' },
];

const FACE_GRID_POSITIONS: Record<number, string> = {
  0: 'row-start-1 col-start-2', // U
  4: 'row-start-2 col-start-1', // L
  2: 'row-start-2 col-start-2', // F
  1: 'row-start-2 col-start-3', // R
  5: 'row-start-2 col-start-4', // B
  3: 'row-start-3 col-start-2', // D
};

// Main camera scanning component

export default function CameraScanMode() {
  const showCameraMode = useCubeStore((s) => s.showCameraMode);
  const toggleCameraMode = useCubeStore((s) => s.toggleCameraMode);
  const setSticker = useCubeStore((s) => s.setSticker);
  const faces = useCubeStore((s) => s.faces);
  const resetCube = useCubeStore((s) => s.resetCube);
  const isSoundEnabled = useCubeStore((s) => s.isSoundEnabled);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dispRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [step, setStep] = useState(0);
  const [detected, setDetected] = useState<FaceColor[]>([]);
  const [scannedSteps, setScannedSteps] = useState<boolean[]>([false, false, false, false, false, false]);
  const [autoMode, setAutoMode] = useState(true);
  const [stability, setStability] = useState(0);

  const [torchOn, setTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);

  const [calibratedColors, setCalibratedColors] = useState<Record<FaceColor, { r: number; g: number; b: number } | null>>({
    W: null,
    Y: null,
    R: null,
    O: null,
    B: null,
    G: null,
  });

  const avgRgbsRef = useRef<Array<{ r: number; g: number; b: number }>>([]);

  // Store color values over a few frames to get accurate colors
  const BUF_SIZE = 25;
  const bufRef = useRef<Array<Array<{ r: number; g: number; b: number }>>>([]);

  const config = SCAN_ORDER[step];

  // Check if cube state is valid
  const { valid: isCubeValid, errors: validationErrors } = validateCubeState(faces);

  // Camera settings
  const startCamera = useCallback(async () => {
    try {
      const ms = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      setStream(ms);
      if (videoRef.current) videoRef.current.srcObject = ms;
      
      const track = ms.getVideoTracks()[0];
      if (track) {
        setTimeout(() => {
          try {
            const caps = track.getCapabilities() as any;
            if (caps && caps.torch) {
              setHasTorch(true);
            } else {
              setHasTorch(false);
            }
          } catch (e) {
            console.log('Error getting capabilities:', e);
          }
        }, 500);
      }
    } catch (err) {
      console.error('Camera denied:', err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach((t) => t.stop());
    setStream(null);
    setTorchOn(false);
    setHasTorch(false);
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
  }, [stream]);

  const toggleTorch = useCallback(async () => {
    const next = !torchOn;
    setTorchOn(next);
    const track = stream?.getVideoTracks()[0];
    if (track) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next }]
        } as any);
      } catch (err) {
        console.error('Failed to toggle torch:', err);
      }
    }
  }, [stream, torchOn]);

  useEffect(() => {
    if (showCameraMode) {
      startCamera();
      setStep(0);
      setScannedSteps([false, false, false, false, false, false]);
      bufRef.current = [];
    } else {
      stopCamera();
    }
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [showCameraMode]);

  useEffect(() => {
    bufRef.current = [];
    setDetected([]);
    setStability(0);
  }, [step]);

  // Read camera frames and detect colors
  const processFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !dispRef.current) {
      rafRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const video = videoRef.current;
    if (video.readyState < video.HAVE_CURRENT_DATA) {
      rafRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const proc = canvasRef.current;
    const pCtx = proc.getContext('2d', { willReadFrequently: true });
    const disp = dispRef.current;
    const dCtx = disp.getContext('2d');
    if (!pCtx || !dCtx) { rafRef.current = requestAnimationFrame(processFrame); return; }

    const w = video.videoWidth, h = video.videoHeight;
    proc.width = w; proc.height = h;
    disp.width = w; disp.height = h;

    pCtx.drawImage(video, 0, 0, w, h);
    dCtx.drawImage(video, 0, 0, w, h);

    // Define camera scanning box area
    const roiSize = Math.round(Math.min(w, h) * 0.58);
    const roiX = Math.floor((w - roiSize) / 2);
    const roiY = Math.floor((h - roiSize) / 2);

    const imgData = pCtx.getImageData(roiX, roiY, roiSize, roiSize);
    const px = imgData.data;
    const cellSize = roiSize / 3;

    // Sample colors from each of the 9 cells
    const cellRgbs: Array<{ r: number; g: number; b: number }> = [];

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const cx1 = Math.floor(col * cellSize);
        const cy1 = Math.floor(row * cellSize);
        const cx2 = Math.floor((col + 1) * cellSize);
        const cy2 = Math.floor((row + 1) * cellSize);

        const margin = 0.38;
        const sx1 = Math.floor(cx1 + (cx2 - cx1) * margin);
        const sx2 = Math.floor(cx2 - (cx2 - cx1) * margin);
        const sy1 = Math.floor(cy1 + (cy2 - cy1) * margin);
        const sy2 = Math.floor(cy2 - (cy2 - cy1) * margin);

        const rs: number[] = [], gs: number[] = [], bs: number[] = [];
        for (let y = sy1; y < sy2; y++) {
          for (let x = sx1; x < sx2; x++) {
            const i = (y * roiSize + x) * 4;
            rs.push(px[i]); gs.push(px[i + 1]); bs.push(px[i + 2]);
          }
        }

        cellRgbs.push({ r: median(rs), g: median(gs), b: median(bs) });
      }
    }

    // Add to list of frames
    bufRef.current.push(cellRgbs);
    if (bufRef.current.length > BUF_SIZE) bufRef.current.shift();
    const nFrames = bufRef.current.length;

    // Average color values
    const avgRgbsRaw: Array<{ r: number; g: number; b: number }> = [];
    for (let cell = 0; cell < 9; cell++) {
      let sr = 0, sg = 0, sb = 0;
      for (let f = 0; f < nFrames; f++) {
        sr += bufRef.current[f][cell].r;
        sg += bufRef.current[f][cell].g;
        sb += bufRef.current[f][cell].b;
      }
      avgRgbsRaw.push({ r: sr / nFrames, g: sg / nFrames, b: sb / nFrames });
    }

    // Use raw temporally-averaged colors directly
    const avgRgbs = avgRgbsRaw;
    avgRgbsRef.current = avgRgbs;

    // Identify colors for all 9 cells
    const classified: FaceColor[] = [];
    const cc = config.centerColor;
    for (let i = 0; i < 9; i++) {
      if (i === 4) {
        classified.push(cc);
      } else {
        const { r, g, b } = avgRgbs[i];
        classified.push(classifyColor(r, g, b, calibratedColors));
      }
    }

    setDetected(classified);

    // Check if camera is stable/not moving
    const prevClassified = (processFrame as any)._prev as FaceColor[] | undefined;
    if (prevClassified && prevClassified.length === 9 && nFrames >= 15) {
      const same = classified.every((c, i) => c === prevClassified[i]);
      if (same) {
        setStability((prev) => Math.min(BUF_SIZE, prev + 1));
      } else {
        setStability(0);
      }
    }
    (processFrame as any)._prev = classified;

    // Draw visual guides on canvas
    // Darken outside area
    dCtx.fillStyle = 'rgba(0,0,0,0.5)';
    dCtx.fillRect(0, 0, w, roiY);
    dCtx.fillRect(0, roiY + roiSize, w, h - roiY - roiSize);
    dCtx.fillRect(0, roiY, roiX, roiSize);
    dCtx.fillRect(roiX + roiSize, roiY, w - roiX - roiSize, roiSize);

    // Border of scanning box
    const isReady = nFrames >= 15;
    const isStable = stability >= 15;
    dCtx.strokeStyle = isStable ? '#22c55e' : isReady ? '#3b82f6' : 'rgba(255,255,255,0.4)';
    dCtx.lineWidth = isStable ? 3.5 : 2;
    dCtx.strokeRect(roiX, roiY, roiSize, roiSize);

    // Draw 3x3 grid lines
    dCtx.strokeStyle = 'rgba(255,255,255,0.3)';
    dCtx.lineWidth = 1.5;
    for (let i = 1; i < 3; i++) {
      const off = Math.floor(i * cellSize);
      dCtx.beginPath(); dCtx.moveTo(roiX + off, roiY); dCtx.lineTo(roiX + off, roiY + roiSize); dCtx.stroke();
      dCtx.beginPath(); dCtx.moveTo(roiX, roiY + off); dCtx.lineTo(roiX + roiSize, roiY + off); dCtx.stroke();
    }

    // Draw colored dots in cells
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const idx = row * 3 + col;
        const cx = roiX + col * cellSize + cellSize / 2;
        const cy = roiY + row * cellSize + cellSize / 2;
        const color = classified[idx];
        const hex = FACE_COLORS[color];
        const sz = Math.max(14, cellSize * 0.2);

        dCtx.fillStyle = hex;
        dCtx.strokeStyle = 'rgba(0,0,0,0.6)';
        dCtx.lineWidth = 1.5;
        dCtx.beginPath();
        if (typeof dCtx.roundRect === 'function') {
          dCtx.roundRect(cx - sz, cy - sz, sz * 2, sz * 2, 4);
        } else {
          dCtx.rect(cx - sz, cy - sz, sz * 2, sz * 2);
        }
        dCtx.fill(); dCtx.stroke();

        dCtx.fillStyle = color === 'W' || color === 'Y' ? '#000' : '#fff';
        dCtx.font = `bold ${Math.max(11, sz)}px system-ui, sans-serif`;
        dCtx.textAlign = 'center';
        dCtx.textBaseline = 'middle';
        dCtx.fillText(FACE_COLOR_NAMES[color][0], cx, cy + 1);
      }
    }

    // Show readiness loader
    if (nFrames < 15) {
      const pct = nFrames / 15;
      dCtx.fillStyle = 'rgba(0,0,0,0.5)';
      dCtx.fillRect(roiX, roiY + roiSize + 6, roiSize, 4);
      dCtx.fillStyle = '#3b82f6';
      dCtx.fillRect(roiX, roiY + roiSize + 6, roiSize * pct, 4);
    }

    // Show stability loader for auto-capture
    if (autoMode && isReady && stability > 0) {
      const pct = stability / 20;
      dCtx.fillStyle = 'rgba(0,0,0,0.5)';
      dCtx.fillRect(roiX, roiY - 8, roiSize, 4);
      dCtx.fillStyle = '#22c55e';
      dCtx.fillRect(roiX, roiY - 8, roiSize * Math.min(1, pct), 4);
    }

    rafRef.current = requestAnimationFrame(processFrame);
  }, [step, config, autoMode, stability, calibratedColors]);

  // Frame loop logic
  useEffect(() => {
    if (stream) {
      rafRef.current = requestAnimationFrame(processFrame);
    }
    return () => {
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    };
  }, [stream, processFrame]);

  // Capture if stable
  useEffect(() => {
    if (autoMode && stability >= 20 && detected.length === 9) {
      confirmFace();
    }
  }, [autoMode, stability, detected]);

  // User actions
  const confirmFace = useCallback(() => {
    if (detected.length !== 9) return;

    // Calibrate color values
    const centerRGB = avgRgbsRef.current[4];
    if (centerRGB) {
      setCalibratedColors(prev => ({
        ...prev,
        [config.centerColor]: centerRGB
      }));
      console.log(`Calibrated color ${config.centerColor} with RGB:`, centerRGB);
    }

    // Save scan result
    const fi = config.faceIndex;
    detected.forEach((color, i) => {
      if (i !== 4) setSticker(fi * 9 + i, color);
    });

    setScannedSteps(prev => {
      const next = [...prev];
      next[step] = true;
      return next;
    });

    if (isSoundEnabled) playSuccessSound();

    // Go to next face
    let nextStepIndex = -1;
    for (let i = 1; i <= 6; i++) {
      const candidateIdx = (step + i) % 6;
      const candidateFaceIndex = SCAN_ORDER[candidateIdx].faceIndex;
      const isAlreadyScanned = scannedSteps[candidateIdx];
      if (!isAlreadyScanned && candidateIdx !== step) {
        nextStepIndex = candidateIdx;
        break;
      }
    }

    if (nextStepIndex !== -1) {
      setStep(nextStepIndex);
    }
  }, [detected, config, step, scannedSteps, setSticker, isSoundEnabled, setCalibratedColors]);

  const selectStepForFaceIndex = (faceIdx: number) => {
    const stepIdx = SCAN_ORDER.findIndex(c => c.faceIndex === faceIdx);
    if (stepIdx !== -1) {
      setStep(stepIdx);
      if (isSoundEnabled) playClickSound();
    }
  };

  const cycleStickerColor = (faceIdx: number, stickerIdx: number) => {
    if (stickerIdx === 4) return; // Center blocks can't be changed
    const currentIdx = faceIdx * 9 + stickerIdx;
    const currentColor = faces[currentIdx];
    const nextColorIdx = (FACE_COLOR_LIST.indexOf(currentColor) + 1) % 6;
    const nextColor = FACE_COLOR_LIST[nextColorIdx];
    setSticker(currentIdx, nextColor);
    if (isSoundEnabled) playClickSound();
  };

  const handleResetAll = () => {
    resetCube();
    setStep(0);
    setScannedSteps([false, false, false, false, false, false]);
    setCalibratedColors({
      W: null,
      Y: null,
      R: null,
      O: null,
      B: null,
      G: null,
    });
    if (isSoundEnabled) playClickSound();
  };

  const handleDone = () => {
    stopCamera();
    toggleCameraMode();
    if (isSoundEnabled) playClickSound();
  };

  if (!showCameraMode) return null;

  const scannedCount = scannedSteps.filter(Boolean).length;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-zinc-950 flex flex-col text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-900 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <Camera className="w-5 h-5 text-blue-400" />
            <div>
              <h1 className="text-sm font-bold tracking-tight">Interactive Scanner</h1>
              <p className="text-[10px] text-zinc-400">Scan faces or tap the 2D map to correct stickers</p>
            </div>
          </div>
          <button
            onClick={handleDone}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5 text-zinc-400 hover:text-white" />
          </button>
        </div>

        {/* Main dashboard */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col items-center justify-start lg:justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-5xl">
            
            {/* Video feed */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-zinc-900/60 rounded-2xl border border-white/5 overflow-hidden shadow-2xl p-4 flex flex-col gap-4">
                
                {/* Face guide */}
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{config.emoji}</span>
                    <div>
                      <span className="text-xs font-semibold text-zinc-400">Scanning face</span>
                      <h2 className="text-sm font-bold text-white leading-tight">
                        {config.label} Center
                      </h2>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/15 font-semibold">
                    Face {step + 1} of 6
                  </span>
                </div>

                {/* Video element */}
                <div className="relative aspect-video w-full bg-black rounded-xl overflow-hidden border border-white/10 shadow-inner">
                  <video ref={videoRef} autoPlay playsInline muted
                    className="absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none" />
                  <canvas ref={dispRef} className="w-full h-full object-cover" />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Loading overlay */}
                  {autoMode && stability > 0 && stability < 20 && (
                    <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-green-500 text-black px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg animate-pulse">
                      <Sparkles className="w-3 h-3 fill-black" />
                      Hold still… {Math.round((stability / 20) * 100)}%
                    </div>
                  )}
                </div>

                {/* Video settings */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex gap-2">
                    {hasTorch && (
                      <button
                        onClick={toggleTorch}
                        className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                          torchOn
                            ? 'bg-yellow-500/25 text-yellow-300 border-yellow-500/35 shadow-lg shadow-yellow-500/10'
                            : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white hover:bg-zinc-700'
                        }`}
                        title="Toggle Flashlight"
                      >
                        <Zap className={`w-4 h-4 ${torchOn ? 'fill-yellow-300' : ''}`} />
                        <span>Flash</span>
                      </button>
                    )}

                    <button
                      onClick={() => setAutoMode((p) => !p)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                        autoMode
                          ? 'bg-blue-500/25 text-blue-300 border-blue-500/35'
                          : 'bg-zinc-800 text-zinc-400 border-white/5 hover:text-white hover:bg-zinc-700'
                      }`}
                    >
                      {autoMode ? <Sparkles className="w-3.5 h-3.5" /> : <Hand className="w-3.5 h-3.5" />}
                      <span>{autoMode ? 'Auto Scan' : 'Manual Scan'}</span>
                    </button>
                  </div>

                  {!autoMode && (
                    <button
                      onClick={confirmFace}
                      disabled={detected.length !== 9}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-lg shadow-blue-600/20"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Capture
                    </button>
                  )}
                </div>
              </div>

              {/* Instruction card */}
              <div className="bg-blue-500/5 rounded-2xl border border-blue-500/10 p-4 flex items-start gap-3">
                <RotateCw className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-blue-200">Rotation Guide:</h4>
                  <p className="text-xs text-blue-300/80 mt-1 leading-relaxed">
                    {config.instruction}
                  </p>
                  <div className="flex gap-1.5 mt-2.5 items-center text-[10px] text-blue-400">
                    <span>Order:</span>
                    {SCAN_ORDER.map((c, i) => (
                      <span key={i} className={`flex items-center gap-0.5 ${i === step ? 'font-bold text-blue-300 underline' : 'opacity-50'}`}>
                        {c.emoji}
                        {i < 5 && <ChevronRight className="w-2.5 h-2.5 opacity-50" />}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 2D cube map layout */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="bg-zinc-900/60 rounded-2xl border border-white/5 p-4 sm:p-5 flex flex-col gap-5 shadow-2xl">
                
                <div className="border-b border-white/5 pb-3">
                  <h2 className="text-sm font-bold text-white">2D Unfolded Cube Map</h2>
                  <p className="text-[10px] text-zinc-400 mt-0.5 mb-2">
                    Click any face block to scan it. Tap stickers to manually cycle colors.
                  </p>
                  
                  {/* Calibration status */}
                  <div className="flex gap-1.5 flex-wrap items-center bg-zinc-950/40 p-2 rounded-lg border border-white/5">
                    <span className="text-[9px] text-zinc-400 font-semibold uppercase tracking-wider">Calibrated:</span>
                    <div className="flex gap-1">
                      {FACE_COLOR_LIST.map((color) => {
                        const isCalibrated = !!calibratedColors[color];
                        return (
                          <span
                            key={color}
                            className={`w-3.5 h-3.5 rounded-full border border-black/40 flex items-center justify-center text-[8px] font-black transition-all ${
                              isCalibrated 
                                ? 'opacity-100 scale-100 ring-1 ring-green-500/50' 
                                : 'opacity-25 scale-90'
                            }`}
                            style={{ 
                              backgroundColor: FACE_COLORS[color], 
                              color: color === 'W' || color === 'Y' ? '#000' : '#fff' 
                            }}
                            title={isCalibrated ? `${color} Center Calibrated` : `${color} Pending Scan`}
                          >
                            {isCalibrated ? '✓' : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Grid layout */}
                <div className="flex justify-center py-2">
                  <div className="grid grid-cols-4 grid-rows-3 gap-3 w-fit">
                    {Object.keys(FACE_GRID_POSITIONS).map((faceIdxStr) => {
                      const faceIdx = parseInt(faceIdxStr);
                      const gridPos = FACE_GRID_POSITIONS[faceIdx];
                      
                      const stepIdx = SCAN_ORDER.findIndex(c => c.faceIndex === faceIdx);
                      const isCurrent = faceIdx === config.faceIndex;
                      const isScanned = scannedSteps[stepIdx];

                      return (
                        <div
                          key={faceIdx}
                          onClick={() => selectStepForFaceIndex(faceIdx)}
                          className={`
                            ${gridPos} p-1.5 rounded-xl border transition-all cursor-pointer relative group
                            ${isCurrent 
                              ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/40 scale-105 shadow-[0_0_20px_rgba(59,130,246,0.25)]' 
                              : 'border-white/5 bg-zinc-900/90 hover:border-white/20 hover:bg-zinc-900'
                            }
                          `}
                        >
                          {/* Face label */}
                          <div className="absolute -top-2 -left-2 bg-zinc-800 text-white rounded-full w-5 h-5 flex items-center justify-center text-[9px] font-bold border border-white/10 group-hover:scale-105 transition-transform">
                            {SCAN_ORDER[stepIdx].emoji}
                          </div>

                          {/* Scanned indicator */}
                          {isScanned && (
                            <div className="absolute -bottom-1 -right-1 bg-green-500 text-black rounded-full w-4 h-4 flex items-center justify-center text-[8px] font-bold border border-black shadow">
                              ✓
                            </div>
                          )}

                          {/* 3x3 grid */}
                          <div className="grid grid-cols-3 gap-0.5">
                            {Array.from({ length: 9 }, (_, stickerIdx) => {
                              const isCenter = stickerIdx === 4;
                              const storeIdx = faceIdx * 9 + stickerIdx;
                              
                              // Show detected colors
                              const color = (isCurrent && detected.length === 9) 
                                ? detected[stickerIdx] 
                                : faces[storeIdx];

                              return (
                                <button
                                  key={stickerIdx}
                                  onClick={(e) => {
                                    e.stopPropagation(); // Stop click propagation
                                    cycleStickerColor(faceIdx, stickerIdx);
                                  }}
                                  disabled={isCenter}
                                  className={`
                                    w-5 h-5 sm:w-6 sm:h-6 rounded-sm border border-black/40 transition-colors
                                    ${isCenter ? 'cursor-not-allowed opacity-90' : 'hover:scale-105 active:scale-95'}
                                  `}
                                  style={{ backgroundColor: FACE_COLORS[color] }}
                                  title={isCenter ? 'Center locked' : 'Tap to cycle color'}
                                />
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Validation errors */}
                <div className="border-t border-white/5 pt-4">
                  {scannedCount < 6 ? (
                    <div className="bg-zinc-800/40 rounded-xl p-3 border border-white/5 text-center">
                      <p className="text-xs text-zinc-400">
                        Please scan all faces to validate. Progress: <span className="font-bold text-white">{scannedCount}/6</span>
                      </p>
                      <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-2">
                        <div className="bg-blue-500 h-full transition-all duration-300" style={{ width: `${(scannedCount / 6) * 100}%` }} />
                      </div>
                    </div>
                  ) : isCubeValid ? (
                    <div className="bg-green-500/10 rounded-xl p-3 border border-green-500/20 flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-green-400">✓ Valid State detected</h4>
                        <p className="text-[10px] text-green-300/80 mt-0.5 leading-relaxed">
                          All 54 stickers mapped successfully. Cube configuration is solvable.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-red-500/10 rounded-xl p-3 border border-red-500/20 flex flex-col gap-2">
                      <div className="flex items-start gap-2.5">
                        <X className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-red-400">✗ Invalid sticker count</h4>
                          <p className="text-[10px] text-red-300/80 mt-0.5 leading-relaxed">
                            Each of the 6 colors must appear exactly 9 times on the cube. Tap incorrect stickers to correct them.
                          </p>
                        </div>
                      </div>
                      <div className="max-h-24 overflow-y-auto bg-black/20 rounded p-1.5 border border-red-500/10 space-y-1">
                        {validationErrors.map((err, i) => (
                          <p key={i} className="text-[9px] text-red-400">
                            • {err}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex gap-3 mt-1">
                  <button
                    onClick={handleResetAll}
                    className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border border-white/5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Reset Map
                  </button>

                  <button
                    onClick={handleDone}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      isCubeValid 
                        ? 'bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-600/15'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/15'
                    }`}
                  >
                    {isCubeValid ? <Check className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    <span>{isCubeValid ? 'Done (Go to Solver)' : 'Return to Solver'}</span>
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
