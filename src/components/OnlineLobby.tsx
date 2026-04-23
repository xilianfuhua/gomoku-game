import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Copy, Check } from 'lucide-react'

interface OnlineLobbyProps {
  forbiddenEnabled: boolean
  onCreateRoom: (forbidden: boolean) => void
  onJoinRoom: (roomId: string) => void
  onBack: () => void
  status: string
  roomId: string | null
  phase: string
}

export function OnlineLobby({
  forbiddenEnabled,
  onCreateRoom,
  onJoinRoom,
  onBack,
  status,
  roomId,
  phase,
}: OnlineLobbyProps) {
  const [joinCode, setJoinCode] = useState('')
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const isWaiting = phase === 'waiting'

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-primary/3 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/3 blur-[100px]" />
      </div>

      <div className="relative space-y-6 w-full max-w-sm animate-fade-in">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回
        </button>

        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-primary tracking-wider">在线对战</h1>
          <p className="text-sm text-muted-foreground">
            {status === 'connecting' ? '连接中...' : status === 'connected' ? '已连接' : '未连接'}
          </p>
        </div>

        {isWaiting && roomId ? (
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">等待对手加入</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground mb-2">房间号</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-2xl font-mono font-bold text-primary tracking-widest text-center py-3 bg-secondary/50 rounded-lg">
                    {roomId}
                  </code>
                  <Button variant="outline" size="icon" onClick={handleCopy}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                将房间号分享给好友即可开始对弈
              </p>
              <div className="flex justify-center">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">创建房间</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  variant="game"
                  size="lg"
                  className="w-full"
                  onClick={() => onCreateRoom(forbiddenEnabled)}
                >
                  创建新房间
                </Button>
              </CardContent>
            </Card>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">或</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">加入房间</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <input
                  type="text"
                  placeholder="输入房间号"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 rounded-lg bg-secondary/50 border border-border/50 text-foreground text-center font-mono text-lg tracking-widest placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
                  maxLength={6}
                />
                <Button
                  variant="game"
                  size="lg"
                  className="w-full"
                  onClick={() => joinCode && onJoinRoom(joinCode)}
                  disabled={joinCode.length < 4}
                >
                  加入房间
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
