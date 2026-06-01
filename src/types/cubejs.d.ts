declare module 'cubejs' {
  export default class Cube {
    static initSolver(): void;
    static fromString(str: string): Cube;
    static scramble(): string;
    identity(): void;
    asString(): string;
    isSolved(): boolean;
    move(moves: string): void;
    solve(): string;
  }
}
