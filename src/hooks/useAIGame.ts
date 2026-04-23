import { useCallback, useEffect, useRef } from 'react'
import { type StoneColor } from '@/lib/gomoku'
import { findBestMove } from '@/lib/ai'
import { useGomoku } from './useGomoku'

export function useAIGame(forbiddenEnabled: boolean, playerColor: StoneColor = 'black') {
  const aiColor: StoneColor = playerColor === 'black' ? 'white' : 'black'
  const game = useGomoku(forbiddenEnabled)
  const aiThinking = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout>>()

  const isAITurn = game.currentPlayer === aiColor && !game.winner && !game.isDraw

  useEffect(() => {
    if (!isAITurn || aiThinking.current) return

    aiThinking.current = true
    timerRef.current = setTimeout(() => {
      const move = findBestMove(game.board, aiColor, forbiddenEnabled)
      if (move) {
        game.placeStone(move.row, move.col)
      }
      aiThinking.current = false
    }, 300 + Math.random() * 200) // slight delay for natural feel

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      aiThinking.current = false
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAITurn, game.board])

  // AI mode: undo removes both AI and player moves
  const undo = useCallback(() => {
    if (isAITurn) {
      // If it's AI's turn, undo just the player's last move
      game.undo(1)
    } else {
      // If it's player's turn, undo player + AI move
      game.undo(2)
    }
  }, [game, isAITurn])

  return {
    ...game,
    undo,
    isAITurn,
    aiColor,
    playerColor,
  }
}
