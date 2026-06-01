import Cube from 'cubejs';
import {
  FaceColor,
  FACE_COLOR_LIST,
  SOLVED_STATE,
  COLOR_TO_CUBEJS,
  CUBEJS_TO_COLOR,
  type MoveNotation,
} from './cubeConstants';

// Convert color array to cubejs format string
export function stateToCubeJSString(state: FaceColor[]): string {
  return state.map((c) => COLOR_TO_CUBEJS[c]).join('');
}

// Convert cubejs string back to color array
export function cubeJSStringToState(str: string): FaceColor[] {
  return str.split('').map((c) => CUBEJS_TO_COLOR[c]);
}

// Parse solution string to array of moves
export function parseSolution(solutionStr: string): MoveNotation[] {
  if (!solutionStr || solutionStr.trim() === '') return [];
  return solutionStr.trim().split(/\s+/) as MoveNotation[];
}

// Validate cube state is solvable and correct
export function validateCubeState(state: FaceColor[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (state.length !== 54) {
    errors.push(`Expected 54 stickers, got ${state.length}`);
    return { valid: false, errors };
  }

  // Check color counts
  const colorCounts: Record<string, number> = {};
  for (const color of state) {
    colorCounts[color] = (colorCounts[color] || 0) + 1;
  }

  for (const color of FACE_COLOR_LIST) {
    const count = colorCounts[color] || 0;
    if (count !== 9) {
      errors.push(
        `${color} has ${count} stickers (expected 9)`
      );
    }
  }

  // Check centers (index 4 of each face of 9)
  const expectedCenters: FaceColor[] = ['W', 'B', 'R', 'Y', 'G', 'O'];
  for (let face = 0; face < 6; face++) {
    const centerIdx = face * 9 + 4;
    if (state[centerIdx] !== expectedCenters[face]) {
      errors.push(
        `Center of face ${face} should be ${expectedCenters[face]}, got ${state[centerIdx]}`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Get simple move description for Learn Mode
export function getMoveDescription(move: string): string {
  const faceNames: Record<string, string> = {
    R: 'Right',
    L: 'Left',
    U: 'Upper',
    D: 'Down',
    F: 'Front',
    B: 'Back',
  };

  const base = move[0];
  const faceName = faceNames[base] || base;

  if (move.endsWith("'")) {
    return `Rotate the ${faceName} face counter-clockwise (90°)`;
  } else if (move.endsWith('2')) {
    return `Rotate the ${faceName} face 180°`;
  } else {
    return `Rotate the ${faceName} face clockwise (90°)`;
  }
}

// Get detailed explanation for beginners
export function getDetailedMoveExplanation(move: string): {
  face: string;
  direction: string;
  description: string;
  tip: string;
} {
  const faceDescriptions: Record<string, { face: string; tip: string }> = {
    R: {
      face: 'Right',
      tip: 'Hold the cube facing you. This is the right side.',
    },
    L: {
      face: 'Left',
      tip: 'Hold the cube facing you. This is the left side.',
    },
    U: {
      face: 'Upper',
      tip: 'This is the top layer of the cube.',
    },
    D: {
      face: 'Down',
      tip: 'This is the bottom layer of the cube.',
    },
    F: {
      face: 'Front',
      tip: 'This is the face directly facing you.',
    },
    B: {
      face: 'Back',
      tip: 'This is the face away from you.',
    },
  };

  const base = move[0];
  const info = faceDescriptions[base] || {
    face: base,
    tip: '',
  };

  let direction: string;
  let description: string;

  if (move.endsWith("'")) {
    direction = 'counter-clockwise';
    description = `Turn the ${info.face} face counter-clockwise by 90°`;
  } else if (move.endsWith('2')) {
    direction = '180°';
    description = `Turn the ${info.face} face 180° (half turn)`;
  } else {
    direction = 'clockwise';
    description = `Turn the ${info.face} face clockwise by 90°`;
  }

  return {
    face: info.face,
    direction,
    description,
    tip: info.tip,
  };
}

// Generate random scramble sequence
export function generateScramble(length: number = 20): MoveNotation[] {
  const faces = ['R', 'L', 'U', 'D', 'F', 'B'];
  const modifiers = ['', "'", '2'];
  const moves: MoveNotation[] = [];
  let lastFace = '';

  for (let i = 0; i < length; i++) {
    let face: string;
    do {
      face = faces[Math.floor(Math.random() * faces.length)];
    } while (face === lastFace);
    lastFace = face;

    const modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
    moves.push((face + modifier) as MoveNotation);
  }

  return moves;
}

// Apply one move to cube state
export function applyMove(state: FaceColor[], move: string): FaceColor[] {
  const cubejsStr = stateToCubeJSString(state);
  const cube = Cube.fromString(cubejsStr);
  cube.move(move);
  return cubeJSStringToState(cube.asString());
}

// Apply a list of moves to cube state
export function applyMoves(state: FaceColor[], moves: MoveNotation[]): FaceColor[] {
  let current = [...state];
  for (const move of moves) {
    current = applyMove(current, move);
  }
  return current;
}

// Get the opposite of a move
export function invertMove(move: string): string {
  if (move.endsWith("'")) return move[0];
  if (move.endsWith('2')) return move;
  return move + "'";
}

// Estimate solve time based on move count
export function getEstimatedTimes(moveCount: number): {
  beginner: string;
  speedCuber: string;
} {
  // Average beginner: ~3-5 seconds per move
  // Average speed-cuber: ~0.3-0.5 seconds per move
  const beginnerSeconds = moveCount * 4;
  const speedCuberSeconds = moveCount * 0.4;

  return {
    beginner: beginnerSeconds > 60
      ? `${Math.floor(beginnerSeconds / 60)}m ${Math.round(beginnerSeconds % 60)}s`
      : `${Math.round(beginnerSeconds)}s`,
    speedCuber: `${speedCuberSeconds.toFixed(1)}s`,
  };
}

// Rate difficulty based on move count
export function getDifficultyRating(moveCount: number): {
  label: string;
  level: number;
  color: string;
} {
  if (moveCount <= 5) return { label: 'Easy', level: 1, color: '#4ade80' };
  if (moveCount <= 10) return { label: 'Medium', level: 2, color: '#fbbf24' };
  if (moveCount <= 15) return { label: 'Hard', level: 3, color: '#f97316' };
  if (moveCount <= 20) return { label: 'Expert', level: 4, color: '#ef4444' };
  return { label: 'Insane', level: 5, color: '#a855f7' };
}
