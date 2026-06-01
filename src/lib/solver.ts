// Rubik's Cube Solver using cubejs library
// Runs synchronously on the main thread

import Cube from 'cubejs';
import { FaceColor, SOLVED_STATE, type MoveNotation } from './cubeConstants';
import { stateToCubeJSString, applyMoves, generateScramble, parseSolution } from './cubeUtils';

let solverInitialized = false;

// Initialize the solver tables
export function initSolver(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    try {
      if (!solverInitialized) {
        Cube.initSolver();
        solverInitialized = true;
      }
      resolve();
    } catch (err) {
      console.error('Solver init failed:', err);
      reject(err);
    }
  });
}

export function isSolverReady(): boolean {
  return solverInitialized;
}

// Main function to solve the cube using 54-sticker color array
export async function solveCube(faces: FaceColor[]): Promise<MoveNotation[]> {
  if (!solverInitialized) {
    await initSolver();
  }

  const cubejsStr = stateToCubeJSString(faces);
  console.log('cubejs string:', cubejsStr);

  try {
    const cube = Cube.fromString(cubejsStr);

    if (cube.isSolved()) {
      return [];
    }

    const solutionStr = cube.solve();
    return parseSolution(solutionStr);
  } catch (err) {
    console.error('solve error:', err);
    throw new Error(
      'Could not solve this cube configuration. Please check that all colors are entered correctly — each color must appear exactly 9 times.'
    );
  }
}

// Generate a random scramble and its solution
export async function generateScrambledCubeWithSolution(): Promise<{
  scramble: MoveNotation[];
  scrambledState: FaceColor[];
  solution: MoveNotation[];
}> {
  const scramble = generateScramble(20);
  const scrambledState = applyMoves([...SOLVED_STATE], scramble);
  const solution = await solveCube(scrambledState);

  return { scramble, scrambledState, solution };
}


