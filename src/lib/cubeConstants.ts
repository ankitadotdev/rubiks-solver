// Cube face colors and their standard positions
export const FACE_COLORS = {
  W: '#FFFFFF', // White - Up
  Y: '#FFD500', // Yellow - Down
  R: '#B71234', // Red - Front
  O: '#FF5800', // Orange - Back
  B: '#0046AD', // Blue - Right
  G: '#009B48', // Green - Left
} as const;

export type FaceColor = keyof typeof FACE_COLORS;

export const FACE_COLOR_LIST: FaceColor[] = ['W', 'Y', 'R', 'O', 'B', 'G'];

export const FACE_COLOR_NAMES: Record<FaceColor, string> = {
  W: 'White',
  Y: 'Yellow',
  R: 'Red',
  O: 'Orange',
  B: 'Blue',
  G: 'Green',
};

// Standard cube face indices
// U=0, R=1, F=2, D=3, L=4, B=5
export const FACE_NAMES = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
export type FaceName = (typeof FACE_NAMES)[number];

export const FACE_LABELS: Record<FaceName, string> = {
  U: 'Up (White)',
  R: 'Right (Blue)',
  F: 'Front (Red)',
  D: 'Down (Yellow)',
  L: 'Left (Green)',
  B: 'Back (Orange)',
};

// Default solved state: 9 stickers per face, 6 faces = 54 stickers
// Order: U(9) R(9) F(9) D(9) L(9) B(9)
export const SOLVED_STATE: FaceColor[] = [
  // Up face (White)
  'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W',
  // Right face (Blue)
  'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
  // Front face (Red)
  'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R',
  // Down face (Yellow)
  'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y',
  // Left face (Green)
  'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G',
  // Back face (Orange)
  'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O',
];

// Map our face colors to cubejs face letters
// cubejs uses: U R F D L B
export const COLOR_TO_CUBEJS: Record<FaceColor, string> = {
  W: 'U',
  B: 'R',
  R: 'F',
  Y: 'D',
  G: 'L',
  O: 'B',
};

export const CUBEJS_TO_COLOR: Record<string, FaceColor> = {
  U: 'W',
  R: 'B',
  F: 'R',
  D: 'Y',
  L: 'G',
  B: 'O',
};

// Move notation types
export type MoveNotation =
  | 'R' | "R'" | 'R2'
  | 'L' | "L'" | 'L2'
  | 'U' | "U'" | 'U2'
  | 'D' | "D'" | 'D2'
  | 'F' | "F'" | 'F2'
  | 'B' | "B'" | 'B2';

// Speed presets (ms per move)
export const SPEED_PRESETS = {
  slow: 1200,
  normal: 600,
  fast: 300,
} as const;

export type SpeedPreset = keyof typeof SPEED_PRESETS;
