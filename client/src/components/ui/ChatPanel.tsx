import { useState, type FormEvent } from 'react'
import { useGameStore } from '../../store/gameStore'

type ConnectionMode = 'socket' | 'webrtc' | 'local'

interface ChatPanelProps {
  onSend: (text: string) => void
  connected: boolean
  onlineCount?: number
  connectionMode?: ConnectionMode
}

export function ChatPanel({
  onSend,
  connected,
  onlineCount = 1,
  connectionMode = 'local',
}: ChatPanelProps) {
  const messages = useGameStore((s) => s.chatMessages)
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const archiveSpotId = useGameStore((s) => s.archiveSpotId)
  const wardrobeOpen = useGameStore((s) => s.wardrobeOpen)
  const passportOpen = useGameStore((s) => s.passportOpen)
  const minimapExpanded = useGameStore((s) => s.minimapExpanded)
  const [text, setText] = useState('')

  if (archiveSpotId || wardrobeOpen || passportOpen || minimapExpanded) return null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onSend(trimmed)
    setText('')
  }

  const status =
    connectionMode === 'local' || !connected
      ? '로컬 모드'
      : connectionMode === 'webrtc'
        ? `P2P · ${onlineCount}명`
        : `서버 · ${onlineCount}명`

  return (
    <div
      data-ui-root
      className="fixed bottom-4 left-4 z-30 flex w-[min(92vw,360px)] flex-col rounded-2xl border border-white/40 bg-white/65 p-3 shadow-lg backdrop-blur-md"
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="font-serif text-sm text-[#2c2418]">근접 채팅</p>
        <span className="font-serif text-[11px] text-[#6b5a3e]">
          {status}
          {nearSpotId ? ` · ${nearSpotId}` : ''}
        </span>
      </div>
      <div className="mb-2 h-28 space-y-1 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <p className="font-serif text-xs text-[#9a8b74]">
            근처 여행자에게만 들리는 속삭임 — 메시지와 말풍선이 함께 표시됩니다.
          </p>
        )}
        {messages.map((m) => (
          <p key={m.id} className="font-serif text-xs leading-snug text-[#2c2418]">
            <span className="text-[#b08d57]">{m.name}</span> {m.text}
          </p>
        ))}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={120}
          placeholder="메시지를 입력…"
          className="min-w-0 flex-1 rounded-full border border-white/50 bg-white/55 px-3 py-1.5 font-serif text-sm outline-none placeholder:text-[#9a8b74]"
        />
        <button
          type="submit"
          className="rounded-full border border-[#b08d57]/40 bg-[#b08d57]/15 px-3 py-1.5 font-serif text-sm text-[#2c2418]"
        >
          전송
        </button>
      </form>
    </div>
  )
}
