import { useCallback, useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import type { CostumeId } from '../data/literarySpots'
import { useGameStore } from '../store/gameStore'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? ''

export function useRealtime() {
  const socketRef = useRef<Socket | null>(null)
  const [connected, setConnected] = useState(false)
  const playerName = useGameStore((s) => s.playerName)
  const equippedCloak = useGameStore((s) => s.equippedCloak)
  const equippedAccessory = useGameStore((s) => s.equippedAccessory)
  const equippedHat = useGameStore((s) => s.equippedHat)
  const addChatMessage = useGameStore((s) => s.addChatMessage)
  const upsertRemotePlayer = useGameStore((s) => s.upsertRemotePlayer)
  const removeRemotePlayer = useGameStore((s) => s.removeRemotePlayer)
  const setRemotePlayers = useGameStore((s) => s.setRemotePlayers)

  useEffect(() => {
    const socket = io(SOCKET_URL || undefined, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 5,
      timeout: 4000,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      socket.emit('join', {
        name: playerName,
        costume: equippedCloak,
        accessory: equippedAccessory,
        hat: equippedHat,
      })
    })
    socket.on('disconnect', () => setConnected(false))
    socket.on('connect_error', () => setConnected(false))

    socket.on('players:sync', (players: Record<string, unknown>) => {
      const mapped: Record<string, {
        id: string
        name: string
        x: number
        z: number
        rotY: number
        costume: CostumeId | null
        accessory: CostumeId | null
        hat: CostumeId | null
      }> = {}
      for (const [id, raw] of Object.entries(players)) {
        if (id === socket.id) continue
        const p = raw as {
          name: string
          x: number
          z: number
          rotY: number
          costume: CostumeId | null
          accessory: CostumeId | null
          hat: CostumeId | null
        }
        mapped[id] = { id, ...p }
      }
      setRemotePlayers(mapped)
    })

    socket.on('player:update', (p: {
      id: string
      name: string
      x: number
      z: number
      rotY: number
      costume: CostumeId | null
      accessory: CostumeId | null
      hat: CostumeId | null
    }) => {
      if (p.id === socket.id) return
      upsertRemotePlayer(p)
    })

    socket.on('player:leave', (id: string) => removeRemotePlayer(id))

    socket.on('chat:message', (msg: {
      id: string
      userId: string
      name: string
      text: string
      ts: number
    }) => {
      addChatMessage(msg)
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    socketRef.current?.emit('profile', {
      name: playerName,
      costume: equippedCloak,
      accessory: equippedAccessory,
      hat: equippedHat,
    })
  }, [playerName, equippedCloak, equippedAccessory, equippedHat])

  const sendMove = useCallback((payload: { x: number; z: number; rotY: number }) => {
    socketRef.current?.emit('move', payload)
  }, [])

  const sendChat = useCallback(
    (text: string) => {
      const local = {
        id: `local-${Date.now()}`,
        userId: socketRef.current?.id ?? 'local',
        name: playerName,
        text,
        ts: Date.now(),
      }
      if (!socketRef.current?.connected) {
        addChatMessage(local)
        return
      }
      socketRef.current.emit('chat', { text })
    },
    [addChatMessage, playerName],
  )

  return { connected, sendMove, sendChat }
}
