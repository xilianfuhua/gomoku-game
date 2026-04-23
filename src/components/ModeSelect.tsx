import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { Bot, Globe, Users } from 'lucide-react'

export type GameMode = 'local' | 'ai' | 'online'

interface ModeSelectProps {
  onSelect: (mode: GameMode, options: { forbiddenEnabled: boolean }) => void
}

export function ModeSelect({ onSelect }: ModeSelectProps) {
  const [forbidden, setForbidden] = useState(true)

  const modes: { mode: GameMode; icon: typeof Users; title: string; desc: string }[] = [
    { mode: 'local', icon: Users, title: '双人对弈', desc: '本地双人对战' },
    { mode: 'ai', icon: Bot, title: '人机对战', desc: '挑战电脑 AI' },
    { mode: 'online', icon: Globe, title: '在线对战', desc: '通过网络与好友对弈' },
  ]

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-primary/3 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/3 blur-[100px]" />
      </div>

      <div className="relative space-y-8 w-full max-w-md animate-fade-in">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-primary tracking-wider">五子棋</h1>
          <p className="text-muted-foreground text-sm">Gomoku</p>
        </div>

        <div className="space-y-3">
          {modes.map(({ mode, icon: Icon, title, desc }) => (
            <Card
              key={mode}
              className="cursor-pointer border-border/50 bg-card/80 backdrop-blur-sm hover:border-primary/40 hover:bg-card transition-all duration-200 active:scale-[0.98]"
              onClick={() => onSelect(mode, { forbiddenEnabled: forbidden })}
            >
              <CardContent className="flex items-center gap-4 p-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground font-normal">游戏设置</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="text-sm font-medium text-foreground">禁手规则</span>
                <p className="text-xs text-muted-foreground">黑棋禁止三三、四四、长连</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setForbidden(!forbidden) }}
                className={cn(
                  'relative w-11 h-6 rounded-full transition-colors duration-200',
                  forbidden ? 'bg-primary' : 'bg-secondary',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-primary-foreground transition-transform duration-200 shadow-sm',
                    forbidden ? 'translate-x-5' : 'translate-x-0',
                  )}
                />
              </button>
            </label>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
