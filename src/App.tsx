import { useCallback, useState } from 'react'
import { ModeSelect, type GameMode } from '@/components/ModeSelect'
import { GomokuBoard } from '@/components/GomokuBoard'
import { GamePanel } from '@/components/GamePanel'
import { OnlineLobby } from '@/components/OnlineLobby'
import { useGomoku } from '@/hooks/useGomoku'
import { useAIGame } from '@/hooks/useAIGame'
import { useOnlineGame } from '@/hooks/useOnlineGame'

type AppView = 'menu' | 'local' | 'ai' | 'online-lobby' | 'online-game'

function LocalGame({ forbiddenEnabled, onBack }: { forbiddenEnabled: boolean; onBack: () => void }) {
  const game = useGomoku(forbiddenEnabled)

  return (
    <GameLayout>
      <GomokuBoard
        board={game.board}
        lastMove={game.lastMove}
        winLine={game.winLine}
        winner={game.winner}
        isDraw={game.isDraw}
        forbiddenPositions={game.forbiddenPositions}
        onCellClick={game.placeStone}
      />
      <GamePanel
        mode="local"
        currentPlayer={game.currentPlayer}
        winner={game.winner}
        isDraw={game.isDraw}
        moveCount={game.moveCount}
        history={game.history}
        forbiddenEnabled={forbiddenEnabled}
        foulMessage={game.foulMessage}
        onUndo={() => game.undo(1)}
        onRestart={game.restart}
        onBack={onBack}
      />
    </GameLayout>
  )
}

function AIGame({ forbiddenEnabled, onBack }: { forbiddenEnabled: boolean; onBack: () => void }) {
  const game = useAIGame(forbiddenEnabled, 'black')

  return (
    <GameLayout>
      <GomokuBoard
        board={game.board}
        lastMove={game.lastMove}
        winLine={game.winLine}
        winner={game.winner}
        isDraw={game.isDraw}
        forbiddenPositions={game.forbiddenPositions}
        disabled={game.isAITurn}
        onCellClick={game.placeStone}
      />
      <GamePanel
        mode="ai"
        currentPlayer={game.currentPlayer}
        winner={game.winner}
        isDraw={game.isDraw}
        moveCount={game.moveCount}
        history={game.history}
        forbiddenEnabled={forbiddenEnabled}
        foulMessage={game.foulMessage}
        aiColor={game.aiColor}
        isAITurn={game.isAITurn}
        onUndo={game.undo}
        onRestart={game.restart}
        onBack={onBack}
      />
    </GameLayout>
  )
}

function OnlineGameView({ forbiddenEnabled, onBack }: { forbiddenEnabled: boolean; onBack: () => void }) {
  const online = useOnlineGame()

  const handleBack = useCallback(() => {
    online.disconnect()
    onBack()
  }, [online, onBack])

  if (online.phase === 'lobby' || online.phase === 'waiting') {
    return (
      <OnlineLobby
        forbiddenEnabled={forbiddenEnabled}
        onCreateRoom={online.createRoom}
        onJoinRoom={online.joinRoom}
        onBack={handleBack}
        status={online.status}
        roomId={online.roomId}
        phase={online.phase}
      />
    )
  }

  return (
    <GameLayout>
      <GomokuBoard
        board={online.board}
        lastMove={online.lastMove}
        winLine={online.winLine}
        winner={online.winner}
        isDraw={online.isDraw}
        disabled={!online.isMyTurn}
        onCellClick={online.placeStone}
      />
      <GamePanel
        mode="online"
        currentPlayer={online.currentPlayer}
        winner={online.winner}
        isDraw={online.isDraw}
        moveCount={online.moveCount}
        history={online.history}
        forbiddenEnabled={online.forbiddenEnabled}
        myColor={online.myColor}
        roomId={online.roomId}
        message={online.message}
        onRestart={online.requestRestart}
        onRequestRestart={online.requestRestart}
        onBack={handleBack}
      />
    </GameLayout>
  )
}

function GameLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-primary/3 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/3 blur-[100px]" />
      </div>
      <div className="relative flex flex-col lg:flex-row items-center gap-8">
        {children}
      </div>
    </main>
  )
}

function App() {
  const [view, setView] = useState<AppView>('menu')
  const [forbiddenEnabled, setForbiddenEnabled] = useState(true)

  const handleModeSelect = useCallback((mode: GameMode, options: { forbiddenEnabled: boolean }) => {
    setForbiddenEnabled(options.forbiddenEnabled)
    if (mode === 'online') {
      setView('online-lobby')
    } else {
      setView(mode)
    }
  }, [])

  const goToMenu = useCallback(() => setView('menu'), [])

  switch (view) {
    case 'menu':
      return <ModeSelect onSelect={handleModeSelect} />
    case 'local':
      return <LocalGame forbiddenEnabled={forbiddenEnabled} onBack={goToMenu} />
    case 'ai':
      return <AIGame forbiddenEnabled={forbiddenEnabled} onBack={goToMenu} />
    case 'online-lobby':
    case 'online-game':
      return <OnlineGameView forbiddenEnabled={forbiddenEnabled} onBack={goToMenu} />
  }
}

export default App
