import { useRef } from 'react'
import { Scene } from './components/3d/Scene'
import { SceneErrorBoundary } from './components/SceneErrorBoundary'
import { ChatPanel } from './components/ui/ChatPanel'
import { HUD } from './components/ui/HUD'
import { LoadOverlay } from './components/ui/LoadOverlay'
import { StartGate } from './components/ui/StartGate'
import { useRealtime } from './hooks/useRealtime'
import { useGameStore } from './store/gameStore'

export default function App() {
  const journeyStarted = useGameStore((s) => s.journeyStarted)
  const { connected, sendMove, sendChat, mode, onlineCount } = useRealtime(journeyStarted)
  const lastSent = useRef(0)

  return (
    <div className="relative h-[100vh] w-[100vw] overflow-hidden bg-[#f4efe6]">
      <SceneErrorBoundary>
        <Scene
          onMove={(payload) => {
            const now = performance.now()
            if (now - lastSent.current > 50) {
              lastSent.current = now
              sendMove(payload)
            }
          }}
        />
      </SceneErrorBoundary>
      <LoadOverlay />
      <HUD onlineCount={onlineCount} connectionMode={mode} />
      <ChatPanel
        onSend={sendChat}
        connected={connected}
        onlineCount={onlineCount}
        connectionMode={mode}
      />
      <StartGate />
    </div>
  )
}
