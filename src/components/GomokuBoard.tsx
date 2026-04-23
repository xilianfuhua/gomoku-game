import { memo, useCallback, useState } from 'react'
import { cn } from '@/lib/utils'
import { type Board, type Move, type Position, type StoneColor, BOARD_SIZE, STAR_POINTS } from '@/lib/gomoku'

interface GomokuBoardProps {
  board: Board
  lastMove: Move | null
  winLine: Position[] | null
  winner: StoneColor | null
  isDraw: boolean
  forbiddenPositions?: Set<string>
  disabled?: boolean
  onCellClick: (row: number, col: number) => void
}

const CELL_SIZE = 36
const PADDING = 24
const BOARD_PX = CELL_SIZE * (BOARD_SIZE - 1) + PADDING * 2

function isWinPosition(winLine: Position[] | null, row: number, col: number): boolean {
  if (!winLine) return false
  return winLine.some((p) => p.row === row && p.col === col)
}

function isStarPoint(row: number, col: number): boolean {
  return STAR_POINTS.some((p) => p.row === row && p.col === col)
}

interface StoneProps {
  color: StoneColor
  isLast: boolean
  isWin: boolean
  isNew: boolean
}

const Stone = memo(function Stone({ color, isLast, isWin, isNew }: StoneProps) {
  return (
    <div
      className={cn(
        'absolute rounded-full',
        'w-[30px] h-[30px] -translate-x-1/2 -translate-y-1/2',
        color === 'black' ? 'stone-black' : 'stone-white',
        isLast && 'stone-last-move',
        isWin && 'win-stone',
        isNew && 'animate-stone-place',
      )}
    />
  )
})

interface IntersectionProps {
  row: number
  col: number
  stone: StoneColor | null
  isLast: boolean
  isWin: boolean
  isNew: boolean
  isForbidden: boolean
  disabled: boolean
  onClick: () => void
}

const Intersection = memo(function Intersection({
  row,
  col,
  stone,
  isLast,
  isWin,
  isNew,
  isForbidden,
  disabled,
  onClick,
}: IntersectionProps) {
  const [hovered, setHovered] = useState(false)

  const left = PADDING + col * CELL_SIZE
  const top = PADDING + row * CELL_SIZE

  return (
    <div
      className="absolute"
      style={{ left, top, width: 1, height: 1 }}
    >
      {/* Clickable area */}
      <button
        className={cn(
          'absolute w-[34px] h-[34px] -translate-x-1/2 -translate-y-1/2 rounded-full z-10',
          'focus:outline-none',
          !stone && !disabled && 'cursor-pointer hover:bg-foreground/10',
          (stone || disabled) && 'cursor-default',
        )}
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        disabled={!!stone || disabled}
        aria-label={`Row ${row + 1}, Column ${col + 1}`}
      />

      {/* Hover ghost stone */}
      {hovered && !stone && !disabled && !isForbidden && (
        <div
          className="absolute rounded-full w-[30px] h-[30px] -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-30 bg-foreground/40"
        />
      )}

      {/* Forbidden marker */}
      {isForbidden && !stone && (
        <div className="absolute w-[16px] h-[16px] -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
          <svg width="14" height="14" viewBox="0 0 14 14" className="opacity-50">
            <line x1="2" y1="2" x2="12" y2="12" stroke="hsl(0 72% 51%)" strokeWidth="2" strokeLinecap="round" />
            <line x1="12" y1="2" x2="2" y2="12" stroke="hsl(0 72% 51%)" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {/* Star point */}
      {isStarPoint(row, col) && !stone && !isForbidden && (
        <div className="absolute w-[8px] h-[8px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-board-dot pointer-events-none" />
      )}

      {/* Actual stone */}
      {stone && (
        <Stone color={stone} isLast={isLast} isWin={isWin} isNew={isNew} />
      )}
    </div>
  )
})

export function GomokuBoard({
  board,
  lastMove,
  winLine,
  winner,
  isDraw,
  forbiddenPositions,
  disabled: externalDisabled,
  onCellClick,
}: GomokuBoardProps) {
  const disabled = !!winner || isDraw || !!externalDisabled

  const handleClick = useCallback(
    (row: number, col: number) => {
      onCellClick(row, col)
    },
    [onCellClick]
  )

  return (
    <div
      className="relative board-surface rounded-xl shadow-board select-none overflow-hidden"
      style={{
        width: BOARD_PX,
        height: BOARD_PX,
        backgroundImage: 'url(/images/board-texture.png)',
        backgroundSize: 'cover',
        backgroundBlendMode: 'overlay',
      }}
    >
      {/* Grid lines */}
      <svg
        className="absolute inset-0 pointer-events-none"
        width={BOARD_PX}
        height={BOARD_PX}
      >
        {Array.from({ length: BOARD_SIZE }).map((_, i) => (
          <g key={i}>
            <line
              x1={PADDING}
              y1={PADDING + i * CELL_SIZE}
              x2={PADDING + (BOARD_SIZE - 1) * CELL_SIZE}
              y2={PADDING + i * CELL_SIZE}
              stroke="hsl(30 30% 25%)"
              strokeWidth={i === 0 || i === BOARD_SIZE - 1 ? 1.5 : 0.8}
            />
            <line
              x1={PADDING + i * CELL_SIZE}
              y1={PADDING}
              x2={PADDING + i * CELL_SIZE}
              y2={PADDING + (BOARD_SIZE - 1) * CELL_SIZE}
              stroke="hsl(30 30% 25%)"
              strokeWidth={i === 0 || i === BOARD_SIZE - 1 ? 1.5 : 0.8}
            />
          </g>
        ))}
      </svg>

      {/* Intersections */}
      {Array.from({ length: BOARD_SIZE }).map((_, row) =>
        Array.from({ length: BOARD_SIZE }).map((_, col) => {
          const stone = board[row][col]
          const isLast = lastMove?.row === row && lastMove?.col === col
          const isWin = isWinPosition(winLine, row, col)
          const isNew = isLast && !winner
          const isForbidden = forbiddenPositions?.has(`${row}-${col}`) ?? false

          return (
            <Intersection
              key={`${row}-${col}`}
              row={row}
              col={col}
              stone={stone}
              isLast={isLast}
              isWin={isWin}
              isNew={isNew}
              isForbidden={isForbidden}
              disabled={disabled}
              onClick={() => handleClick(row, col)}
            />
          )
        })
      )}
    </div>
  )
}
