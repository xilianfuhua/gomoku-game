import { useCallback, useMemo, useState } from 'react'
import {
  type Board,
  type Move,
  type Position,
  type StoneColor,
  BOARD_SIZE,
  checkWin,
  createEmptyBoard,
} from '@/lib/gomoku'
import { checkForbidden, getForbiddenPositions } from '@/lib/forbidden'

export interface GameState {
  board: Board
  currentPlayer: StoneColor
  history: Move[]
  winner: StoneColor | null
  winLine: Position[] | null
  moveCount: number
  isDraw: boolean
  foulMessage: string | null
}

function createInitialState(): GameState {
  return {
    board: createEmptyBoard(),
    currentPlayer: 'black',
    history: [],
    winner: null,
    winLine: null,
    moveCount: 0,
    isDraw: false,
    foulMessage: null,
  }
}

export function useGomoku(forbiddenEnabled: boolean) {
  const [state, setState] = useState<GameState>(createInitialState)

  const forbiddenPositions = useMemo(() => {
    if (!forbiddenEnabled || state.currentPlayer !== 'black' || state.winner || state.isDraw) {
      return new Set<string>()
    }
    return getForbiddenPositions(state.board)
  }, [forbiddenEnabled, state.board, state.currentPlayer, state.winner, state.isDraw])

  const placeStone = useCallback((row: number, col: number) => {
    setState((prev) => {
      if (prev.winner || prev.isDraw) return prev
      if (prev.board[row][col] !== null) return prev

      // Forbidden move check (black only)
      if (forbiddenEnabled && prev.currentPlayer === 'black') {
        const result = checkForbidden(prev.board, row, col)
        if (result.forbidden) {
          return { ...prev, foulMessage: result.reason ?? '禁手' }
        }
      }

      const newBoard = prev.board.map((r) => [...r])
      newBoard[row][col] = prev.currentPlayer

      const winLine = checkWin(newBoard, row, col, prev.currentPlayer)
      const newMoveCount = prev.moveCount + 1
      const isDraw = !winLine && newMoveCount === BOARD_SIZE * BOARD_SIZE

      return {
        board: newBoard,
        currentPlayer: prev.currentPlayer === 'black' ? 'white' : 'black',
        history: [...prev.history, { row, col, color: prev.currentPlayer }],
        winner: winLine ? prev.currentPlayer : null,
        winLine,
        moveCount: newMoveCount,
        isDraw,
        foulMessage: null,
      }
    })
  }, [forbiddenEnabled])

  const undo = useCallback((steps = 1) => {
    setState((prev) => {
      if (prev.history.length === 0) return prev

      const undoCount = Math.min(steps, prev.history.length)
      const newHistory = prev.history.slice(0, -undoCount)
      const newBoard = createEmptyBoard()

      for (const move of newHistory) {
        newBoard[move.row][move.col] = move.color
      }

      const lastMove = newHistory[newHistory.length - 1]
      const currentPlayer = lastMove ? (lastMove.color === 'black' ? 'white' : 'black') : 'black'

      return {
        board: newBoard,
        currentPlayer,
        history: newHistory,
        winner: null,
        winLine: null,
        moveCount: newHistory.length,
        isDraw: false,
        foulMessage: null,
      }
    })
  }, [])

  const restart = useCallback(() => {
    setState(createInitialState())
  }, [])

  const lastMove = state.history[state.history.length - 1] ?? null

  return {
    ...state,
    lastMove,
    forbiddenPositions,
    placeStone,
    undo,
    restart,
  }
}
