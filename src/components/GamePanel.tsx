import { type StoneColor, type Move } from '@/lib/gomoku'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { ArrowLeft, RotateCcw, Undo2 } from 'lucide-react'

export type PanelMode = 'local' | 'ai' | 'online'

interface GamePanelProps {
  mode: PanelMode
  currentPlayer: StoneColor
  winner: StoneColor | null
  isDraw: boolean
  moveCount: number
  history: Move[]
  forbiddenEnabled: boolean
  foulMessage?: string | null
  // Online-specific
  myColor?: StoneColor | null
  roomId?: string | null
  message?: string | null
  // AI-specific
  aiColor?: StoneColor
  isAITurn?: boolean
  // Actions
  onUndo?: () => void
  onRestart: () => void
  onBack: () => void
  onRequestRestart?: () => void
}

function StoneIndicator({ color, size = 'md' }: { color: StoneColor; size?: 'sm' | 'md' }) {
  const sizeClass = size === 'md' ? 'w-6 h-6' : 'w-4 h-4'
  return (
    <span
      className={cn(
        'inline-block rounded-full border',
        sizeClass,
        color === 'black'
          ? 'stone-black border-transparent'
          : 'stone-white border-muted-foreground/20',
      )}
    />
  )
}

function StatusMessage({
  mode,
  currentPlayer,
  winner,
  isDraw,
  myColor,
  isAITurn,
  aiColor,
}: {
  mode: PanelMode
  currentPlayer: StoneColor
  winner: StoneColor | null
  isDraw: boolean
  myColor?: StoneColor | null
  isAITurn?: boolean
  aiColor?: StoneColor
}) {
  if (winner) {
    let text = `${winner === 'black' ? '黑棋' : '白棋'}获胜!`
    if (mode === 'ai') {
      text = winner === aiColor ? '电脑获胜!' : '你赢了!'
    } else if (mode === 'online') {
      text = winner === myColor ? '你赢了!' : '对手获胜!'
    }
    return (
      <div className="flex items-center gap-3 animate-fade-in">
        <StoneIndicator color={winner} />
        <span className="text-lg font-semibold text-primary">{text}</span>
      </div>
    )
  }

  if (isDraw) {
    return (
      <div className="animate-fade-in">
        <span className="text-lg font-semibold text-muted-foreground">平局!</span>
      </div>
    )
  }

  let label: string
  if (mode === 'ai') {
    label = isAITurn ? '电脑思考中...' : '轮到你落子'
  } else if (mode === 'online') {
    label = currentPlayer === myColor ? '轮到你落子' : '等待对手...'
  } else {
    label = `轮到${currentPlayer === 'black' ? '黑棋' : '白棋'}落子`
  }

  return (
    <div className="flex items-center gap-3">
      <div className={cn(!winner && 'animate-pulse-glow', 'rounded-full')}>
        <StoneIndicator color={currentPlayer} />
      </div>
      <span className="text-base text-foreground">{label}</span>
    </div>
  )
}

export function GamePanel({
  mode,
  currentPlayer,
  winner,
  isDraw,
  moveCount,
  history,
  forbiddenEnabled,
  foulMessage,
  myColor,
  roomId,
  message,
  aiColor,
  isAITurn,
  onUndo,
  onRestart,
  onBack,
  onRequestRestart,
}: GamePanelProps) {
  const modeLabel = mode === 'local' ? '双人对弈' : mode === 'ai' ? '人机对战' : '在线对战'

  const canUndo = mode !== 'online' && history.length > 0 && !isAITurn

  return (
    <Card className="w-[260px] border-border/50 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl text-primary tracking-wide">五子棋</CardTitle>
          <button
            onClick={onBack}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">{modeLabel}</p>
          {forbiddenEnabled && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/10 text-destructive font-medium">
              禁手
            </span>
          )}
        </div>
        {mode === 'online' && roomId && (
          <p className="text-xs text-muted-foreground">
            房间: <span className="font-mono text-foreground">{roomId}</span>
            {myColor && <span> / 你执{myColor === 'black' ? '黑' : '白'}棋</span>}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status */}
        <div className="p-4 rounded-lg bg-secondary/50 border border-border/30">
          <StatusMessage
            mode={mode}
            currentPlayer={currentPlayer}
            winner={winner}
            isDraw={isDraw}
            myColor={myColor}
            isAITurn={isAITurn}
            aiColor={aiColor}
          />
        </div>

        {/* Foul / Online message */}
        {foulMessage && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 animate-fade-in">
            <p className="text-sm text-destructive font-medium">{foulMessage}</p>
          </div>
        )}
        {message && (
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 animate-fade-in">
            <p className="text-sm text-primary">{message}</p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-secondary/30 text-center">
            <p className="text-xs text-muted-foreground mb-1">回合数</p>
            <p className="text-lg font-semibold text-foreground">{Math.ceil(moveCount / 2)}</p>
          </div>
          <div className="p-3 rounded-lg bg-secondary/30 text-center">
            <p className="text-xs text-muted-foreground mb-1">总步数</p>
            <p className="text-lg font-semibold text-foreground">{moveCount}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          {canUndo && (
            <Button
              variant="game"
              size="lg"
              className="w-full"
              onClick={onUndo}
              disabled={history.length === 0}
            >
              <Undo2 className="w-4 h-4 mr-2" />
              悔棋
            </Button>
          )}
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={mode === 'online' && onRequestRestart ? onRequestRestart : onRestart}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            {mode === 'online' ? '请求重开' : '重新开始'}
          </Button>
        </div>

        {/* Recent moves */}
        {history.length > 0 && (
          <div>
            <p className="text-xs text-muted-foreground mb-2">最近落子</p>
            <div className="space-y-1 max-h-[120px] overflow-y-auto pr-1">
              {[...history].reverse().slice(0, 6).map((move, i) => (
                <div
                  key={history.length - 1 - i}
                  className={cn(
                    'flex items-center gap-2 text-xs px-2 py-1.5 rounded',
                    i === 0 ? 'bg-primary/10 text-foreground' : 'text-muted-foreground',
                  )}
                >
                  <span className="text-muted-foreground w-5">#{history.length - i}</span>
                  <StoneIndicator color={move.color} size="sm" />
                  <span>
                    ({move.row + 1}, {move.col + 1})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
