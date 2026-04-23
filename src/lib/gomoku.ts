export const BOARD_SIZE = 15
export const WIN_COUNT = 5

export type StoneColor = 'black' | 'white'

export interface Position {
  row: number
  col: number
}

export interface Move extends Position {
  color: StoneColor
}

export type Board = (StoneColor | null)[][]

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  )
}

export const DIRECTIONS = [
  [0, 1],   // horizontal
  [1, 0],   // vertical
  [1, 1],   // diagonal down-right
  [1, -1],  // diagonal down-left
] as const

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE
}

export function checkWin(
  board: Board,
  row: number,
  col: number,
  color: StoneColor
): Position[] | null {
  for (const [dr, dc] of DIRECTIONS) {
    const line: Position[] = [{ row, col }]

    // Count forward
    for (let i = 1; i < WIN_COUNT; i++) {
      const r = row + dr * i
      const c = col + dc * i
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break
      if (board[r][c] !== color) break
      line.push({ row: r, col: c })
    }

    // Count backward
    for (let i = 1; i < WIN_COUNT; i++) {
      const r = row - dr * i
      const c = col - dc * i
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break
      if (board[r][c] !== color) break
      line.push({ row: r, col: c })
    }

    if (line.length >= WIN_COUNT) {
      return line
    }
  }

  return null
}

// Star points (天元及星位) for 15x15 board
export const STAR_POINTS: Position[] = [
  { row: 3, col: 3 },
  { row: 3, col: 7 },
  { row: 3, col: 11 },
  { row: 7, col: 3 },
  { row: 7, col: 7 },   // tengen (天元)
  { row: 7, col: 11 },
  { row: 11, col: 3 },
  { row: 11, col: 7 },
  { row: 11, col: 11 },
]
