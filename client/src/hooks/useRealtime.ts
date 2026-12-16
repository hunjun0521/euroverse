import { useCallback, useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import * as Y from 'yjs'
import { WebrtcProvider } from 'y-webrtc'
import { CHARACTERS, isCharacterId, type CharacterId } from '../data/characters'
import { useGameStore, type RemotePlayer } from '../store/gameStore'

const ROOM = 'euroverse-literary-metaverse-v1'
const PROXIMITY = 16
const STALE_MS = 6000

type ConnectionMode = 'socket' | 'webrtc' | 'local'
type AnimState = 'Idle' | 'Walk'

type AwarenessPlayer = {
  id: string
  name: string
  x: number
  z: number
  rotY: number
  character: CharacterId
  anim: AnimState
  ts: number
}

type ChatWire = {
  id: string
  userId: string
  name: string
  text: string
  ts: number
  x: number
  z: number
}

type WirePlayer = {
  id?: string
  nickname?: string
  name?: string
  character?: unknown
  characterModel?: unknown
  position?: { x?: unknown; y?: unknown; z?: unknown }
  rotationY?: unknown
  x?: unknown
  z?: unknown
  rotY?: unknown
  anim?: unknown
}

function socketUrl() {
  const fromEnv = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.trim()
  return fromEnv || window.location.origin
}

function sessionPeerId() {
  const key = 'euroverse-peer-id'
  let id = sessionStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(key, id)
  }
  return id
}

function characterFromWire(raw: WirePlayer): CharacterId {
  if (isCharacterId(raw.character)) return raw.character
  const model = typeof raw.characterModel === 'string' ? raw.characterModel : ''
  const match = Object.values(CHARACTERS).find((item) => item.model === model)
  return match?.id ?? 'casual_male'
}

function toRemote(id: string, raw: WirePlayer): RemotePlayer | null {
  const x = Number(raw.position?.x ?? raw.x)
  const z = Number(raw.position?.z ?? raw.z)
  const rotY = Number(raw.rotationY ?? raw.rotY)
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null
  return {
    id,
    name: String(raw.nickname ?? raw.name ?? '여행자').slice(0, 16) || '여행자',
    x,
    z,
    rotY: Number.isFinite(rotY) ? rotY : 0,
    character: characterFromWire(raw),
    anim: raw.anim === 'Walk' ? 'Walk' : 'Idle',
  }
}

export function useRealtime(enabled: boolean) {
  const socketRef = useRef<Socket | null>(null)
  const providerRef = useRef<WebrtcProvider | null>(null)
  const docRef = useRef<Y.Doc | null>(null)
  const peerIdRef = useRef(sessionPeerId())
  const seenChats = useRef(new Set<string>())
  const [connected, setConnected] = useState(false)
  const [mode, setMode] = useState<ConnectionMode>('local')
  const [onlineCount, setOnlineCount] = useState(1)

  const playerName = useGameStore((s) => s.playerName)
  const equippedCharacter = useGameStore((s) => s.equippedCharacter)
  const playerPose = useGameStore((s) => s.playerPose)
  const addChatMessage = useGameStore((s) => s.addChatMessage)
  const upsertRemotePlayer = useGameStore((s) => s.upsertRemotePlayer)
  const removeRemotePlayer = useGameStore((s) => s.removeRemotePlayer)
  const setRemotePlayers = useGameStore((s) => s.setRemotePlayers)

  const poseRef = useRef(playerPose)
  const animRef = useRef<AnimState>('Idle')
  const profileRef = useRef({
    name: playerName,
    character: equippedCharacter,
  })
  poseRef.current = playerPose
  profileRef.current = {
    name: playerName,
    character: equippedCharacter,
  }

  const publishAwareness = useCallback(() => {
    const provider = providerRef.current
    if (!provider) return
    const pose = poseRef.current
    const profile = profileRef.current
    provider.awareness.setLocalStateField('player', {
      id: peerIdRef.current,
      name: profile.name,
      x: pose.x,
      z: pose.z,
      rotY: pose.rotY,
      character: profile.character,
      anim: animRef.current,
      ts: Date.now(),
    } satisfies AwarenessPlayer)
  }, [])

  const syncAwarenessPlayers = useCallback(() => {
    const provider = providerRef.current
    if (!provider) return
    const now = Date.now()
    const next: Record<string, RemotePlayer> = {}
    let online = 1
    provider.awareness.getStates().forEach((state) => {
      const p = state.player as AwarenessPlayer | undefined
      if (!p?.id || p.id === peerIdRef.current) return
      if (now - (p.ts || 0) > STALE_MS) return
      const remote = toRemote(p.id, p)
      if (!remote) return
      online += 1
      next[p.id] = remote
    })
    setRemotePlayers(next)
    setOnlineCount(online)
  }, [setRemotePlayers])

  const startWebRtc = useCallback(() => {
    if (providerRef.current) return
    const doc = new Y.Doc()
    docRef.current = doc
    const provider = new WebrtcProvider(ROOM, doc, {
      signaling: ['wss://signaling.yjs.dev', 'wss://y-webrtc-eu.fly.dev'],
      maxConns: 20,
      filterBcConns: true,
    })
    providerRef.current = provider
    setMode('webrtc')
    setConnected(true)

    const onAwareness = () => {
      syncAwarenessPlayers()
    }
    provider.awareness.on('change', onAwareness)
    publishAwareness()
    syncAwarenessPlayers()

    const chats = doc.getArray('chats')
    const onChat = () => {
      const pose = poseRef.current
      const arr = chats.toArray() as ChatWire[]
      for (let i = arr.length - 1; i >= Math.max(0, arr.length - 30); i--) {
        const msg = arr[i]
        if (!msg?.id || seenChats.current.has(msg.id)) continue
        if (msg.userId === peerIdRef.current) continue
        if (Date.now() - msg.ts > 30_000) continue
        const d = Math.hypot(msg.x - pose.x, msg.z - pose.z)
        if (d > PROXIMITY) continue
        seenChats.current.add(msg.id)
        addChatMessage({
          id: msg.id,
          userId: msg.userId,
          name: msg.name,
          text: msg.text,
          ts: msg.ts,
        })
      }
    }
    chats.observe(onChat)

    const heartbeat = window.setInterval(() => {
      publishAwareness()
      syncAwarenessPlayers()
    }, 1500)

    return () => {
      window.clearInterval(heartbeat)
      provider.awareness.off('change', onAwareness)
      chats.unobserve(onChat)
      provider.destroy()
      doc.destroy()
      providerRef.current = null
      docRef.current = null
    }
  }, [addChatMessage, publishAwareness, syncAwarenessPlayers])

  useEffect(() => {
    if (!enabled) {
      setConnected(false)
      setMode('local')
      setOnlineCount(1)
      setRemotePlayers({})
      return
    }

    let cancelled = false
    let cleanupRtc: (() => void) | undefined
    let failTimer: number | undefined
    let joined = false

    const goRtc = () => {
      if (cancelled || providerRef.current) return
      cleanupRtc = startWebRtc()
    }

    const socket = io(socketUrl(), {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 3,
      timeout: 2500,
    })
    socketRef.current = socket

    const joinPayload = () => {
      const profile = profileRef.current
      const pose = poseRef.current
      const character = profile.character
      return {
        id: socket.id,
        nickname: profile.name,
        character,
        characterModel: CHARACTERS[character].model,
        position: { x: pose.x, y: 0, z: pose.z },
        rotationY: pose.rotY,
        anim: animRef.current,
      }
    }

    const applyRemote = (raw: WirePlayer) => {
      const id = String(raw.id ?? '')
      if (!id || id === socket.id) return
      const remote = toRemote(id, raw)
      if (!remote) return
      upsertRemotePlayer(remote)
      setOnlineCount(1 + Object.keys(useGameStore.getState().remotePlayers).length)
    }

    const onConnect = () => {
      if (cancelled) return
      window.clearTimeout(failTimer)
      setConnected(true)
      setMode('socket')
      joined = true
      socket.emit('player:join', joinPayload())
    }

    const onFail = () => {
      if (cancelled || providerRef.current || joined) return
      socket.disconnect()
      socketRef.current = null
      setMode('local')
      setConnected(false)
      goRtc()
    }

    failTimer = window.setTimeout(() => {
      if (!socket.connected) onFail()
    }, 2800)

    socket.on('connect', onConnect)
    socket.on('disconnect', () => {
      if (cancelled) return
      setConnected(false)
      if (!providerRef.current && joined && !socket.active) onFail()
    })
    socket.io.on('reconnect_failed', () => {
      if (!socket.connected) onFail()
    })

    socket.on('players:sync', (players: Record<string, WirePlayer>) => {
      const mapped: Record<string, RemotePlayer> = {}
      for (const [id, raw] of Object.entries(players ?? {})) {
        if (id === socket.id) continue
        const remote = toRemote(id, raw)
        if (remote) mapped[id] = remote
      }
      setRemotePlayers(mapped)
      setOnlineCount(Object.keys(players ?? {}).length || 1)
    })

    socket.on('player:join', (raw: WirePlayer) => applyRemote(raw))
    socket.on('player:move', (raw: WirePlayer) => applyRemote(raw))
    socket.on('player:skinChange', (raw: WirePlayer) => {
      const id = String(raw.id ?? '')
      if (!id || id === socket.id) return
      const current = useGameStore.getState().remotePlayers[id]
      if (!current) return
      upsertRemotePlayer({
        ...current,
        character: characterFromWire(raw),
      })
    })
    socket.on('player:leave', (id: string) => {
      removeRemotePlayer(id)
      setOnlineCount(1 + Object.keys(useGameStore.getState().remotePlayers).length)
    })
    socket.on('chat:message', (msg: ChatWire) => {
      addChatMessage(msg)
    })

    return () => {
      cancelled = true
      window.clearTimeout(failTimer)
      socket.disconnect()
      socketRef.current = null
      cleanupRtc?.()
      setRemotePlayers({})
      setConnected(false)
      setMode('local')
      setOnlineCount(1)
    }
  }, [
    addChatMessage,
    enabled,
    removeRemotePlayer,
    setRemotePlayers,
    startWebRtc,
    upsertRemotePlayer,
  ])

  useEffect(() => {
    if (!enabled) return
    const character = equippedCharacter
    socketRef.current?.emit('player:skinChange', {
      character,
      characterModel: CHARACTERS[character].model,
    })
    if (socketRef.current?.connected) {
      socketRef.current.emit('player:join', {
        id: socketRef.current.id,
        nickname: playerName,
        character,
        characterModel: CHARACTERS[character].model,
        position: { x: poseRef.current.x, y: 0, z: poseRef.current.z },
        rotationY: poseRef.current.rotY,
        anim: animRef.current,
      })
    }
    publishAwareness()
  }, [enabled, playerName, equippedCharacter, publishAwareness])

  const sendMove = useCallback((payload: { x: number; z: number; rotY: number; anim?: AnimState }) => {
    const anim = payload.anim === 'Walk' ? 'Walk' : 'Idle'
    animRef.current = anim
    socketRef.current?.emit('player:move', {
      position: { x: payload.x, y: 0, z: payload.z },
      rotationY: payload.rotY,
      anim,
    })
    if (providerRef.current) {
      const profile = profileRef.current
      providerRef.current.awareness.setLocalStateField('player', {
        id: peerIdRef.current,
        name: profile.name,
        x: payload.x,
        z: payload.z,
        rotY: payload.rotY,
        character: profile.character,
        anim,
        ts: Date.now(),
      } satisfies AwarenessPlayer)
    }
  }, [])

  const sendChat = useCallback(
    (text: string) => {
      const trimmed = text.trim().slice(0, 120)
      if (!trimmed) return
      const pose = poseRef.current
      const msg = {
        id: `${peerIdRef.current}-${Date.now()}`,
        userId: socketRef.current?.id ?? peerIdRef.current,
        name: playerName,
        text: trimmed,
        ts: Date.now(),
        x: pose.x,
        z: pose.z,
      }

      if (socketRef.current?.connected) {
        socketRef.current.emit('chat', { text: trimmed })
        return
      }

      addChatMessage(msg)
      seenChats.current.add(msg.id)
      const doc = docRef.current
      if (doc) {
        const chats = doc.getArray('chats')
        chats.push([msg])
        if (chats.length > 40) chats.delete(0, chats.length - 40)
      }
    },
    [addChatMessage, playerName],
  )

  return { connected, sendMove, sendChat, mode, onlineCount }
}
