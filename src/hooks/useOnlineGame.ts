import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type Board,
  type Move,
  type Position,
  type StoneColor,
  createEmptyBoard,
} from '@/lib/gomoku'

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected'
type OnlinePhase = 'lobby' | 'waiting' | 'playing' | 'ended'

interface ServerMessage {
  type: string
  [key: string]: unknown
}

interface OnlineGameState {
  board: Board
  currentPlayer: StoneColor
  history: Move[]
  winner: StoneColor | null
  winLine: Position[] | null
  isDraw: boolean
  moveCount: number
}

function createInitialOnlineState(): OnlineGameState {
  return {
    board: createEmptyBoard(),
    currentPlayer: 'black',
    history: [],
    winner: null,
    winLine: null,
    isDraw: false,
    moveCount: 0,
  }
}

export function useOnlineGame() {
  const wsRef = useRef<WebSocket | null>(null)
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [phase, setPhase] = useState<OnlinePhase>('lobby')
  const [roomId, setRoomId] = useState<string | null>(null)
  const [myColor, setMyColor] = useState<StoneColor | null>(null)
  const [gameState, setGameState] = useState<OnlineGameState>(createInitialOnlineState)
  const [message, setMessage] = useState<string | null>(null)
  const [forbiddenEnabled, setForbiddenEnabled] = useState(false)

  const showMessage = useCallback((msg: string, duration = 3000) => {
    setMessage(msg)
    setTimeout(() => setMessage(null), duration)
  }, [])

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    setStatus('connecting')
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const ws = new WebSocket(`${protocol}//${host}/ws`)

    ws.onopen = () => {
      setStatus('connected')
      wsRef.current = ws
    }

    ws.onmessage = (event) => {
      const msg: ServerMessage = JSON.parse(event.data)
      handleServerMessage(msg)
    }

    ws.onclose = () => {
      setStatus('disconnected')
      wsRef.current = null
    }

    ws.onerror = () => {
      setStatus('disconnected')
      showMessage('连接服务器失败，请确保服务器已启动')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const send = useCallback((data: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data))
    }
  }, [])

  const handleServerMessage = useCallback((msg: ServerMessage) => {
    switch (msg.type) {
      case 'room_created':
        setRoomId(msg.roomId as string)
        setMyColor(msg.color as StoneColor)
        setForbiddenEnabled(msg.forbiddenEnabled as boolean)
        setPhase('waiting')
        showMessage('房间已创建，等待对手加入...')
        break

      case 'room_joined':
        setRoomId(msg.roomId as string)
        setMyColor(msg.color as StoneColor)
        setForbiddenEnabled(msg.forbiddenEnabled as boolean)
        setPhase('playing')
        showMessage(`你执${msg.color === 'black' ? '黑' : '白'}棋`)
        break

      case 'opponent_joined':
        setPhase('playing')
        showMessage('对手已加入，游戏开始!')
        break

      case 'game_state':
        setGameState({
          board: msg.board as Board,
          currentPlayer: msg.currentPlayer as StoneColor,
          history: msg.history as Move[],
          winner: msg.winner as StoneColor | null,
          winLine: msg.winLine as Position[] | null,
          isDraw: msg.isDraw as boolean,
          moveCount: msg.moveCount as number,
        })
        if (msg.winner) setPhase('ended')
        if (msg.isDraw) setPhase('ended')
        break

      case 'move_rejected':
        showMessage(msg.reason as string)
        break

      case 'game_restarted':
        setGameState(createInitialOnlineState())
        setPhase('playing')
        showMessage('游戏已重新开始')
        break

      case 'restart_requested':
        showMessage('对手请求重新开始')
        break

      case 'opponent_disconnected':
        setPhase('ended')
        showMessage('对手已断开连接')
        break

      case 'error':
        showMessage(msg.message as string)
        break
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const createRoom = useCallback((forbidden: boolean) => {
    connect()
    // Wait for connection then send
    const waitAndSend = () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        send({ type: 'create_room', forbiddenEnabled: forbidden })
      } else {
        setTimeout(waitAndSend, 100)
      }
    }
    setTimeout(waitAndSend, 200)
  }, [connect, send])

  const joinRoom = useCallback((id: string) => {
    connect()
    const waitAndSend = () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        send({ type: 'join_room', roomId: id })
      } else {
        setTimeout(waitAndSend, 100)
      }
    }
    setTimeout(waitAndSend, 200)
  }, [connect, send])

  const placeStone = useCallback((row: number, col: number) => {
    send({ type: 'place_stone', row, col })
  }, [send])

  const requestRestart = useCallback(() => {
    send({ type: 'restart_request' })
    showMessage('已请求重新开始')
  }, [send, showMessage])

  const acceptRestart = useCallback(() => {
    send({ type: 'restart_accept' })
  }, [send])

  const disconnect = useCallback(() => {
    wsRef.current?.close()
    wsRef.current = null
    setStatus('disconnected')
    setPhase('lobby')
    setRoomId(null)
    setMyColor(null)
    setGameState(createInitialOnlineState())
    setMessage(null)
  }, [])

  useEffect(() => {
    return () => {
      wsRef.current?.close()
    }
  }, [])

  const lastMove = gameState.history[gameState.history.length - 1] ?? null
  const isMyTurn = myColor === gameState.currentPlayer

  return {
    // Connection
    status,
    phase,
    roomId,
    myColor,
    message,
    forbiddenEnabled,
    // Game state
    ...gameState,
    lastMove,
    isMyTurn,
    // Actions
    createRoom,
    joinRoom,
    placeStone,
    requestRestart,
    acceptRestart,
    disconnect,
  }
}
