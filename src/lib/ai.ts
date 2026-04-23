import { type Board, type StoneColor, type Position, BOARD_SIZE, DIRECTIONS, inBounds } from './gomoku'
import { checkForbidden } from './forbidden'

function hasNeighbor(board: Board, row: number, col: number, dist: number): boolean {
  for (let dr = -dist; dr <= dist; dr++) {
    for (let dc = -dist; dc <= dist; dc++) {
      if (dr === 0 && dc === 0) continue
      const r = row + dr
      const c = col + dc
      if (inBounds(r, c) && board[r][c] !== null) return true
    }
  }
  return false
}

function getLineScore(
  board: Board,
  row: number,
  col: number,
  dr: number,
  dc: number,
  color: StoneColor,
): { consecutive: number; openEnds: number } {
  let fCount = 0
  let fi = 1
  while (inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === color) {
    fCount++
    fi++
  }
  const fOpen = inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === null

  let bCount = 0
  let bi = 1
  while (inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === color) {
    bCount++
    bi++
  }
  const bOpen = inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === null

  return {
    consecutive: 1 + fCount + bCount,
    openEnds: (fOpen ? 1 : 0) + (bOpen ? 1 : 0),
  }
}

function patternScore(count: number, openEnds: number): number {
  if (count >= 5) return 1000000
  if (count === 4) {
    if (openEnds === 2) return 100000
    if (openEnds === 1) return 10000
    return 0
  }
  if (count === 3) {
    if (openEnds === 2) return 5000
    if (openEnds === 1) return 500
    return 0
  }
  if (count === 2) {
    if (openEnds === 2) return 200
    if (openEnds === 1) return 50
    return 0
  }
  if (count === 1) {
    if (openEnds === 2) return 10
    if (openEnds === 1) return 2
  }
  return 0
}

function evaluatePoint(board: Board, row: number, col: number, color: StoneColor): number {
  let score = 0
  const b = board.map((r) => [...r])
  b[row][col] = color

  for (const [dr, dc] of DIRECTIONS) {
    const { consecutive, openEnds } = getLineScore(b, row, col, dr, dc, color)
    score += patternScore(consecutive, openEnds)
  }

  return score
}

export function findBestMove(
  board: Board,
  aiColor: StoneColor,
  forbiddenEnabled: boolean,
): Position | null {
  const opponent: StoneColor = aiColor === 'black' ? 'white' : 'black'
  let bestScore = -Infinity
  let bestMoves: Position[] = []

  const hasMoves = board.some((r) => r.some((c) => c !== null))

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) continue

      // Skip cells far from any stone (optimization)
      if (hasMoves && !hasNeighbor(board, r, c, 2)) continue

      // Skip forbidden moves for black AI
      if (forbiddenEnabled && aiColor === 'black') {
        if (checkForbidden(board, r, c).forbidden) continue
      }

      // Offensive score (slightly favored)
      const offenseScore = evaluatePoint(board, r, c, aiColor) * 1.05

      // Defensive score (block opponent)
      const defenseScore = evaluatePoint(board, r, c, opponent)

      // Center bonus
      const centerDist = Math.abs(r - 7) + Math.abs(c - 7)
      const positionBonus = Math.max(0, 15 - centerDist) * 0.5

      const score = offenseScore + defenseScore + positionBonus

      if (score > bestScore) {
        bestScore = score
        bestMoves = [{ row: r, col: c }]
      } else if (Math.abs(score - bestScore) < 0.01) {
        bestMoves.push({ row: r, col: c })
      }
    }
  }

  if (bestMoves.length === 0) {
    // First move or no valid moves
    if (board[7][7] === null) return { row: 7, col: 7 }
    return null
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)]
}
