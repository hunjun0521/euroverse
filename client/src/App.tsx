import { useRef } from 'react'
import { Scene } from './components/3d/Scene'
import { ArchiveModal } from './components/ui/ArchiveModal'
import { ChatPanel } from './components/ui/ChatPanel'
import { HUD } from './components/ui/HUD'
import { PassportPanel } from './components/ui/PassportPanel'
import { WardrobePanel } from './components/ui/WardrobePanel'
import { useRealtime } from './hooks/useRealtime'

export default function App() {
  const { connected, sendMove, sendChat } = useRealtime()
  const lastSent = useRef(0)

  return (
    <div className="relative h-[100vh] w-[100vw] overflow-hidden">
      <Scene
        onMove={(payload) => {
          const now = performance.now()
          if (now - lastSent.current > 50) {
            lastSent.current = now
            sendMove(payload)
          }
        }}
      />
      <HUD />
      <ChatPanel onSend={sendChat} connected={connected} />
      <PassportPanel />
      <WardrobePanel />
      <ArchiveModal />
    </div>
  )
}
