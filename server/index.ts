import express from 'express'
import { createServer } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import { fileURLToPath } from 'url'
import path from 'path'

// ─── Game Logic (self-contained for server) ─────────────────

const BOARD_SIZE = 15
const WIN_COUNT = 5

type StoneColor = 'black' | 'white'
type Board = (StoneColor | null)[][]
interface Position { row: number; col: number }
interface Move extends Position { color: StoneColor }

const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [1, -1]] as const

function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  )
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE
}

function checkWin(board: Board, row: number, col: number, color: StoneColor): Position[] | null {
  for (const [dr, dc] of DIRECTIONS) {
    const line: Position[] = [{ row, col }]
    for (let i = 1; i < WIN_COUNT; i++) {
      const r = row + dr * i, c = col + dc * i
      if (!inBounds(r, c) || board[r][c] !== color) break
      line.push({ row: r, col: c })
    }
    for (let i = 1; i < WIN_COUNT; i++) {
      const r = row - dr * i, c = col - dc * i
      if (!inBounds(r, c) || board[r][c] !== color) break
      line.push({ row: r, col: c })
    }
    if (line.length >= WIN_COUNT) return line
  }
  return null
}

function checkForbidden(board: Board, row: number, col: number): boolean {
  const b = board.map(r => [...r])
  b[row][col] = 'black'

  let hasExactFive = false
  let hasOverline = false
  let fourCount = 0
  let openThreeCount = 0

  for (const [dr, dc] of DIRECTIONS) {
    let fCount = 0, fi = 1
    while (inBounds(row + dr * fi, col + dc * fi) && b[row + dr * fi][col + dc * fi] === 'black') { fCount++; fi++ }
    const fOpen = inBounds(row + dr * fi, col + dc * fi) && b[row + dr * fi][col + dc * fi] === null

    let bCount = 0, bi = 1
    while (inBounds(row - dr * bi, col - dc * bi) && b[row - dr * bi][col - dc * bi] === 'black') { bCount++; bi++ }
    const bOpen = inBounds(row - dr * bi, col - dc * bi) && b[row - dr * bi][col - dc * bi] === null

    const consecutive = 1 + fCount + bCount
    const openEnds = (fOpen ? 1 : 0) + (bOpen ? 1 : 0)

    if (consecutive === 5) hasExactFive = true
    if (consecutive >= 6) hasOverline = true
    if (consecutive === 4 && openEnds >= 1) fourCount++
    if (consecutive === 3 && openEnds === 2) openThreeCount++
  }

  if (hasExactFive && !hasOverline) return false
  return hasOverline || fourCount >= 2 || openThreeCount >= 2
}

// ─── Room Management ────────────────────────────────────────

interface Room {
  id: string
  players: (WebSocket | null)[]
  board: Board
  currentPlayer: StoneColor
  history: Move[]
  winner: StoneColor | null
  winLine: Position[] | null
  isDraw: boolean
  forbiddenEnabled: boolean
}

const rooms = new Map<string, Room>()
const playerRooms = new Map<WebSocket, string>()

function generateRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 4; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return rooms.has(id) ? generateRoomId() : id
}

function send(ws: WebSocket, data: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data))
  }
}

function broadcastGameState(room: Room) {
  const state = {
    type: 'game_state',
    board: room.board,
    currentPlayer: room.currentPlayer,
    history: room.history,
    winner: room.winner,
    winLine: room.winLine,
    isDraw: room.isDraw,
    moveCount: room.history.length,
  }
  for (const p of room.players) {
    if (p) send(p, state)
  }
}

function getPlayerIndex(ws: WebSocket, room: Room): number {
  return room.players.indexOf(ws)
}

function getPlayerColor(ws: WebSocket, room: Room): StoneColor | null {
  const idx = getPlayerIndex(ws, room)
  if (idx === 0) return 'black'
  if (idx === 1) return 'white'
  return null
}

// ─── Message Handlers ───────────────────────────────────────

function handleCreateRoom(ws: WebSocket, forbiddenEnabled: boolean) {
  const id = generateRoomId()
  const room: Room = {
    id,
    players: [ws, null],
    board: createEmptyBoard(),
    currentPlayer: 'black',
    history: [],
    winner: null,
    winLine: null,
    isDraw: false,
    forbiddenEnabled,
  }
  rooms.set(id, room)
  playerRooms.set(ws, id)

  send(ws, { type: 'room_created', roomId: id, color: 'black', forbiddenEnabled })
  console.log(`Room ${id} created (forbidden: ${forbiddenEnabled})`)
}

function handleJoinRoom(ws: WebSocket, roomId: string) {
  const room = rooms.get(roomId.toUpperCase())
  if (!room) {
    send(ws, { type: 'error', message: '房间不存在' })
    return
  }
  if (room.players[1] !== null) {
    send(ws, { type: 'error', message: '房间已满' })
    return
  }

  room.players[1] = ws
  playerRooms.set(ws, room.id)

  send(ws, { type: 'room_joined', roomId: room.id, color: 'white', forbiddenEnabled: room.forbiddenEnabled })
  if (room.players[0]) {
    send(room.players[0], { type: 'opponent_joined' })
  }
  broadcastGameState(room)
  console.log(`Player joined room ${room.id}`)
}

function handlePlaceStone(ws: WebSocket, row: number, col: number) {
  const roomId = playerRooms.get(ws)
  if (!roomId) return
  const room = rooms.get(roomId)
  if (!room) return

  const color = getPlayerColor(ws, room)
  if (!color) return
  if (color !== room.currentPlayer) {
    send(ws, { type: 'move_rejected', reason: '还没轮到你' })
    return
  }
  if (room.winner || room.isDraw) return
  if (!inBounds(row, col) || room.board[row][col] !== null) {
    send(ws, { type: 'move_rejected', reason: '无效位置' })
    return
  }

  if (room.forbiddenEnabled && color === 'black') {
    if (checkForbidden(room.board, row, col)) {
      send(ws, { type: 'move_rejected', reason: '禁手！不能落子于此' })
      return
    }
  }

  room.board[row][col] = color
  room.history.push({ row, col, color })

  const winLine = checkWin(room.board, row, col, color)
  if (winLine) {
    room.winner = color
    room.winLine = winLine
  } else if (room.history.length === BOARD_SIZE * BOARD_SIZE) {
    room.isDraw = true
  }

  room.currentPlayer = color === 'black' ? 'white' : 'black'
  broadcastGameState(room)
}

function handleRestartRequest(ws: WebSocket) {
  const roomId = playerRooms.get(ws)
  if (!roomId) return
  const room = rooms.get(roomId)
  if (!room) return

  const otherIdx = getPlayerIndex(ws, room) === 0 ? 1 : 0
  const other = room.players[otherIdx]
  if (other) send(other, { type: 'restart_requested' })
}

function handleRestartAccept(ws: WebSocket) {
  const roomId = playerRooms.get(ws)
  if (!roomId) return
  const room = rooms.get(roomId)
  if (!room) return

  room.board = createEmptyBoard()
  room.currentPlayer = 'black'
  room.history = []
  room.winner = null
  room.winLine = null
  room.isDraw = false

  for (const p of room.players) {
    if (p) send(p, { type: 'game_restarted' })
  }
  broadcastGameState(room)
}

function handleDisconnect(ws: WebSocket) {
  const roomId = playerRooms.get(ws)
  if (!roomId) return
  const room = rooms.get(roomId)

  playerRooms.delete(ws)

  if (room) {
    const idx = getPlayerIndex(ws, room)
    if (idx >= 0) room.players[idx] = null

    const other = room.players.find(p => p !== null)
    if (other) {
      send(other, { type: 'opponent_disconnected' })
    } else {
      rooms.delete(roomId)
      console.log(`Room ${roomId} deleted (empty)`)
    }
  }
}

// ─── Express + WebSocket Server ─────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = parseInt(process.env.PORT || '3000', 10)

const app = express()

// Serve built frontend
app.use(express.static(path.join(__dirname, '..', 'dist')))

// SPA fallback (Express v5 syntax)
app.use((_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'))
})

const server = createServer(app)

// WebSocket on the same HTTP server at /ws path
const wss = new WebSocketServer({ server, path: '/ws' })

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString())
      switch (msg.type) {
        case 'create_room':
          handleCreateRoom(ws, !!msg.forbiddenEnabled)
          break
        case 'join_room':
          handleJoinRoom(ws, msg.roomId)
          break
        case 'place_stone':
          handlePlaceStone(ws, msg.row, msg.col)
          break
        case 'restart_request':
          handleRestartRequest(ws)
          break
        case 'restart_accept':
          handleRestartAccept(ws)
          break
      }
    } catch (e) {
      console.error('Invalid message:', e)
    }
  })

  ws.on('close', () => handleDisconnect(ws))
})

server.listen(PORT, () => {
  console.log(`Gomoku server running on port ${PORT}`)
})
