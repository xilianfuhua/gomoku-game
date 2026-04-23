import { type Board, BOARD_SIZE, DIRECTIONS, inBounds } from './gomoku'

export interface ForbiddenResult {
  forbidden: boolean
  reason?: '三三禁手' | '四四禁手' | '长连禁手'
}

interface LineInfo {
  consecutive: number
  openEnds: number
}

function getLineInfo(
  board: Board,
  row: number,
  col: number,
  dr: number,
  dc: number,
): LineInfo {
  let fCount = 0
  let fi = 1
  while (inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === 'black') {
    fCount++
    fi++
  }
  const fOpen = inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === null

  let bCount = 0
  let bi = 1
  while (inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === 'black') {
    bCount++
    bi++
  }
  const bOpen = inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === null

  return {
    consecutive: 1 + fCount + bCount,
    openEnds: (fOpen ? 1 : 0) + (bOpen ? 1 : 0),
  }
}

function countFoursInDirection(
  board: Board,
  row: number,
  col: number,
  dr: number,
  dc: number,
): number {
  const { consecutive, openEnds } = getLineInfo(board, row, col, dr, dc)
  let fours = 0

  // Continuous four
  if (consecutive === 4 && openEnds >= 1) fours++

  // Broken fours: look for gap patterns
  if (consecutive < 5) {
    // Forward: count continuous stones, then check for gap + more stones
    let fi = 1
    while (inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === 'black') fi++

    if (inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === null) {
      let extra = 0
      let j = fi + 1
      while (inBounds(row + dr * j, col + dc * j) && board[row + dr * j][col + dc * j] === 'black') {
        extra++
        j++
      }
      const fwdTotal = 1 + (fi - 1) + extra // fi - 1 = forward continuous
      // Need backward count too
      let bi = 1
      while (inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === 'black') bi++
      const fullTotal = (bi - 1) + 1 + (fi - 1) + extra
      if (extra > 0 && fullTotal === 4 && fwdTotal <= 4) fours++
    }

    // Backward
    let bi2 = 1
    while (inBounds(row - dr * bi2, col - dc * bi2) && board[row - dr * bi2][col - dc * bi2] === 'black') bi2++

    if (inBounds(row - dr * bi2, col - dc * bi2) && board[row - dr * bi2][col - dc * bi2] === null) {
      let extra = 0
      let j = bi2 + 1
      while (inBounds(row - dr * j, col - dc * j) && board[row - dr * j][col - dc * j] === 'black') {
        extra++
        j++
      }
      let fi2 = 1
      while (inBounds(row + dr * fi2, col + dc * fi2) && board[row + dr * fi2][col + dc * fi2] === 'black') fi2++
      const fullTotal = extra + (bi2 - 1) + 1 + (fi2 - 1)
      const bwdTotal = 1 + (bi2 - 1) + extra
      if (extra > 0 && fullTotal === 4 && bwdTotal <= 4) fours++
    }
  }

  return fours
}

function countOpenThreesInDirection(
  board: Board,
  row: number,
  col: number,
  dr: number,
  dc: number,
): number {
  const { consecutive, openEnds } = getLineInfo(board, row, col, dr, dc)
  let threes = 0

  // Continuous open three: 3 consecutive with both ends open
  if (consecutive === 3 && openEnds === 2) {
    // Verify at least one end has further space (can become open four)
    let fi = 1
    while (inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === 'black') fi++
    // fi points to first empty forward
    const fFarOpen = inBounds(row + dr * (fi + 1), col + dc * (fi + 1)) &&
      board[row + dr * (fi + 1)][col + dc * (fi + 1)] === null

    let bi = 1
    while (inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === 'black') bi++
    const bFarOpen = inBounds(row - dr * (bi + 1), col - dc * (bi + 1)) &&
      board[row - dr * (bi + 1)][col - dc * (bi + 1)] === null

    if (fFarOpen || bFarOpen) threes++
  }

  // Broken open three: patterns like .B.BB. or .BB.B.
  if (consecutive <= 2) {
    // Forward broken
    let fi = 1
    while (inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === 'black') fi++
    const fIsGap = inBounds(row + dr * fi, col + dc * fi) && board[row + dr * fi][col + dc * fi] === null

    if (fIsGap) {
      let extra = 0
      let j = fi + 1
      while (inBounds(row + dr * j, col + dc * j) && board[row + dr * j][col + dc * j] === 'black') {
        extra++
        j++
      }
      let bi = 1
      while (inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === 'black') bi++
      const total = (bi - 1) + 1 + (fi - 1) + extra
      if (total === 3 && extra > 0) {
        // Check both outer ends are open
        const outerF = inBounds(row + dr * j, col + dc * j) && board[row + dr * j][col + dc * j] === null
        const outerB = inBounds(row - dr * bi, col - dc * bi) && board[row - dr * bi][col - dc * bi] === null
        if (outerF && outerB) threes++
      }
    }

    // Backward broken
    let bi2 = 1
    while (inBounds(row - dr * bi2, col - dc * bi2) && board[row - dr * bi2][col - dc * bi2] === 'black') bi2++
    const bIsGap = inBounds(row - dr * bi2, col - dc * bi2) && board[row - dr * bi2][col - dc * bi2] === null

    if (bIsGap) {
      let extra = 0
      let j = bi2 + 1
      while (inBounds(row - dr * j, col - dc * j) && board[row - dr * j][col - dc * j] === 'black') {
        extra++
        j++
      }
      let fi2 = 1
      while (inBounds(row + dr * fi2, col + dc * fi2) && board[row + dr * fi2][col + dc * fi2] === 'black') fi2++
      const total = extra + (bi2 - 1) + 1 + (fi2 - 1)
      if (total === 3 && extra > 0) {
        const outerB = inBounds(row - dr * j, col - dc * j) && board[row - dr * j][col - dc * j] === null
        const outerF = inBounds(row + dr * fi2, col + dc * fi2) && board[row + dr * fi2][col + dc * fi2] === null
        if (outerB && outerF) threes++
      }
    }
  }

  return threes
}

export function checkForbidden(board: Board, row: number, col: number): ForbiddenResult {
  if (board[row][col] !== null) return { forbidden: false }

  // Temporarily place black stone
  const b = board.map((r) => [...r])
  b[row][col] = 'black'

  let hasExactFive = false
  let hasOverline = false
  let totalFours = 0
  let totalOpenThrees = 0

  for (const [dr, dc] of DIRECTIONS) {
    const { consecutive } = getLineInfo(b, row, col, dr, dc)

    if (consecutive === 5) hasExactFive = true
    if (consecutive >= 6) hasOverline = true

    totalFours += countFoursInDirection(b, row, col, dr, dc)
    totalOpenThrees += countOpenThreesInDirection(b, row, col, dr, dc)
  }

  // Exact five always allowed (winning move)
  if (hasExactFive && !hasOverline) return { forbidden: false }

  if (hasOverline) return { forbidden: true, reason: '长连禁手' }
  if (totalFours >= 2) return { forbidden: true, reason: '四四禁手' }
  if (totalOpenThrees >= 2) return { forbidden: true, reason: '三三禁手' }

  return { forbidden: false }
}

export function getForbiddenPositions(board: Board): Set<string> {
  const forbidden = new Set<string>()
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) continue
      if (checkForbidden(board, r, c).forbidden) {
        forbidden.add(`${r}-${c}`)
      }
    }
  }
  return forbidden
}
