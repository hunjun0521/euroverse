import { useCallback, useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import * as Y from 'yjs'
import { WebrtcProvider } from 'y-webrtc'
import type { CostumeId } from '../data/literarySpots'
import { useGameStore, type RemotePlayer } from '../store/gameStore'

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.trim() || ''
const ROOM = 'euroverse-literary-metaverse-v1'
const PROXIMITY = 16
const STALE_MS = 6000

type ConnectionMode = 'socket' | 'webrtc' | 'local'

type AwarenessPlayer = {
  id: string
  name: string
  x: number
  z: number
  rotY: number
  costume: CostumeId | null
  accessory: CostumeId | null
  hat: CostumeId | null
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

function sessionPeerId() {
  const key = 'euroverse-peer-id'
  let id = sessionStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(key, id)
  }
  return id
}

function toRemote(p: AwarenessPlayer): RemotePlayer {
  return {
    id: p.id,
    name: p.name,
    x: p.x,
    z: p.z,
    rotY: p.rotY,
    costume: p.costume,
    accessory: p.accessory,
    hat: p.hat,
  }
}

export function useRealtime() {
  const socketRef = useRef<Socket | null>(null)
  const providerRef = useRef<WebrtcProvider | null>(null)
  const docRef = useRef<Y.Doc | null>(null)
  const peerIdRef = useRef(sessionPeerId())
  const seenChats = useRef(new Set<string>())
  const [connected, setConnected] = useState(false)
  const [mode, setMode] = useState<ConnectionMode>('local')
  const [onlineCount, setOnlineCount] = useState(1)

  const playerName = useGameStore((s) => s.playerName)
  const equippedCloak = useGameStore((s) => s.equippedCloak)
  const equippedAccessory = useGameStore((s) => s.equippedAccessory)
  const equippedHat = useGameStore((s) => s.equippedHat)
  const playerPose = useGameStore((s) => s.playerPose)
  const addChatMessage = useGameStore((s) => s.addChatMessage)
  const upsertRemotePlayer = useGameStore((s) => s.upsertRemotePlayer)
  const removeRemotePlayer = useGameStore((s) => s.removeRemotePlayer)
  const setRemotePlayers = useGameStore((s) => s.setRemotePlayers)

  const poseRef = useRef(playerPose)
  const profileRef = useRef({
    name: playerName,
    costume: equippedCloak,
    accessory: equippedAccessory,
    hat: equippedHat,
  })
  poseRef.current = playerPose
  profileRef.current = {
    name: playerName,
    costume: equippedCloak,
    accessory: equippedAccessory,
    hat: equippedHat,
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
      costume: profile.costume,
      accessory: profile.accessory,
      hat: profile.hat,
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
      online += 1
      next[p.id] = toRemote(p)
    })
    setRemotePlayers(next)
    setOnlineCount(online)
  }, [setRemotePlayers])

  const startWebRtc = useCallback(() => {
    if (providerRef.current) return
    const doc = new Y.Doc()
    docRef.current = doc
    const provider = new WebrtcProvider(ROOM, doc, {
      signaling: [
        'wss://signaling.yjs.dev',
        'wss://y-webrtc-eu.fly.dev',
      ],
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
    let cancelled = false
    let cleanupRtc: (() => void) | undefined
    let failTimer: number | undefined

    const preferSocket = Boolean(SOCKET_URL) || import.meta.env.DEV

    const goRtc = () => {
      if (cancelled || providerRef.current) return
      cleanupRtc = startWebRtc()
    }

    if (!preferSocket) {
      goRtc()
      return () => {
        cancelled = true
        cleanupRtc?.()
        setRemotePlayers({})
        setConnected(false)
        setMode('local')
        setOnlineCount(1)
      }
    }

    const socket = io(SOCKET_URL || undefined, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 4,
      timeout: 3500,
    })
    socketRef.current = socket

    const onConnect = () => {
      if (cancelled) return
      window.clearTimeout(failTimer)
      setConnected(true)
      setMode('socket')
      socket.emit('join', {
        name: profileRef.current.name,
        costume: profileRef.current.costume,
        accessory: profileRef.current.accessory,
        hat: profileRef.current.hat,
        x: poseRef.current.x,
        z: poseRef.current.z,
        rotY: poseRef.current.rotY,
      })
    }

    const onFail = () => {
      if (cancelled || providerRef.current) return
      socket.disconnect()
      socketRef.current = null
      setMode('local')
      setConnected(false)
      goRtc()
    }

    failTimer = window.setTimeout(() => {
      if (!socket.connected) onFail()
    }, 4000)

    socket.on('connect', onConnect)
    socket.on('disconnect', () => {
      if (cancelled) return
      setConnected(false)
      if (!providerRef.current) onFail()
    })
    socket.on('connect_error', () => {
      if (!socket.connected) onFail()
    })

    socket.on('players:sync', (players: Record<string, unknown>) => {
      const mapped: Record<string, RemotePlayer> = {}
      for (const [id, raw] of Object.entries(players)) {
        if (id === socket.id) continue
        const p = raw as Omit<RemotePlayer, 'id'>
        mapped[id] = { id, ...p }
      }
      setRemotePlayers(mapped)
      setOnlineCount(Object.keys(players).length)
    })

    socket.on('player:update', (p: RemotePlayer & { id: string }) => {
      if (p.id === socket.id) return
      upsertRemotePlayer(p)
      setOnlineCount((n) => Math.max(n, Object.keys(useGameStore.getState().remotePlayers).length + 1))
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
    removeRemotePlayer,
    setRemotePlayers,
    startWebRtc,
    upsertRemotePlayer,
  ])

  useEffect(() => {
    socketRef.current?.emit('profile', {
      name: playerName,
      costume: equippedCloak,
      accessory: equippedAccessory,
      hat: equippedHat,
    })
    publishAwareness()
  }, [playerName, equippedCloak, equippedAccessory, equippedHat, publishAwareness])

  const sendMove = useCallback((payload: { x: number; z: number; rotY: number }) => {
    socketRef.current?.emit('move', payload)
    if (providerRef.current) {
      const profile = profileRef.current
      providerRef.current.awareness.setLocalStateField('player', {
        id: peerIdRef.current,
        name: profile.name,
        x: payload.x,
        z: payload.z,
        rotY: payload.rotY,
        costume: profile.costume,
        accessory: profile.accessory,
        hat: profile.hat,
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

      // Local echo + mesh broadcast
      addChatMessage(msg)
      seenChats.current.add(msg.id)
      const doc = docRef.current
      if (doc) {
        doc.getArray('chats').push([msg])
      }
    },
    [addChatMessage, playerName],
  )

  return { connected, sendMove, sendChat, mode, onlineCount }
}
