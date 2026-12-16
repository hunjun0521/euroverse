import cors from 'cors'
import express from 'express'
import { createServer } from 'http'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { Server } from 'socket.io'

type AnimState = 'Idle' | 'Walk'

interface PlayerState {
  id: string
  nickname: string
  character: string
  characterModel: string
  position: { x: number; y: number; z: number }
  rotationY: number
  anim: AnimState
}

const PORT = Number(process.env.PORT ?? 4522)
const PROXIMITY = 16
const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(here, '../../client/dist')

const app = express()
app.use(cors({ origin: true }))
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'euroverse-realtime' })
})

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/socket.io') || req.path.startsWith('/health')) {
      next()
      return
    }
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: true },
  path: '/socket.io',
})

const players = new Map<string, PlayerState>()

function cleanName(value: unknown) {
  return String(value ?? '여행자').trim().slice(0, 16) || '여행자'
}

function cleanCharacter(value: unknown) {
  const id = String(value ?? 'casual_male')
  return /^[a-z0-9_]{1,32}$/.test(id) ? id : 'casual_male'
}

function cleanModel(value: unknown, character: string) {
  const model = String(value ?? '')
  if (/^\/models\/characters\/[a-z0-9_]+\.glb$/.test(model)) return model
  return `/models/characters/${character}.glb`
}

function cleanNumber(value: unknown, fallback: number) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function readPosition(payload: unknown, fallback: PlayerState['position']) {
  const raw = (payload ?? {}) as { x?: unknown; y?: unknown; z?: unknown; position?: { x?: unknown; y?: unknown; z?: unknown } }
  const src = raw.position ?? raw
  return {
    x: cleanNumber(src.x, fallback.x),
    y: cleanNumber(src.y, fallback.y),
    z: cleanNumber(src.z, fallback.z),
  }
}

function nearbyRecipients(sender: PlayerState) {
  const ids: string[] = []
  for (const player of players.values()) {
    if (player.id === sender.id) continue
    const d = Math.hypot(player.position.x - sender.position.x, player.position.z - sender.position.z)
    if (d <= PROXIMITY) ids.push(player.id)
  }
  return ids
}

function publicPlayer(player: PlayerState) {
  return {
    id: player.id,
    nickname: player.nickname,
    name: player.nickname,
    character: player.character,
    characterModel: player.characterModel,
    position: player.position,
    rotationY: player.rotationY,
    x: player.position.x,
    z: player.position.z,
    rotY: player.rotationY,
    anim: player.anim,
  }
}

io.on('connection', (socket) => {
  socket.on('player:join', (payload: Record<string, unknown> = {}) => {
    const character = cleanCharacter(payload.character)
    const player: PlayerState = {
      id: socket.id,
      nickname: cleanName(payload.nickname ?? payload.name),
      character,
      characterModel: cleanModel(payload.characterModel, character),
      position: readPosition(payload, { x: -6, y: 0, z: 6 }),
      rotationY: cleanNumber(payload.rotationY ?? payload.rotY, 0),
      anim: payload.anim === 'Walk' ? 'Walk' : 'Idle',
    }
    players.set(socket.id, player)
    socket.emit(
      'players:sync',
      Object.fromEntries([...players.values()].map((item) => [item.id, publicPlayer(item)])),
    )
    socket.broadcast.emit('player:join', publicPlayer(player))
  })

  socket.on('player:move', (payload: Record<string, unknown> = {}) => {
    const player = players.get(socket.id)
    if (!player) return
    player.position = readPosition(payload, player.position)
    player.rotationY = cleanNumber(payload.rotationY ?? payload.rotY, player.rotationY)
    player.anim = payload.anim === 'Walk' ? 'Walk' : 'Idle'
    players.set(socket.id, player)
    socket.broadcast.emit('player:move', publicPlayer(player))
  })

  socket.on('player:skinChange', (payload: Record<string, unknown> = {}) => {
    const player = players.get(socket.id)
    if (!player) return
    player.character = cleanCharacter(payload.character ?? player.character)
    player.characterModel = cleanModel(payload.characterModel, player.character)
    players.set(socket.id, player)
    socket.broadcast.emit('player:skinChange', {
      id: player.id,
      character: player.character,
      characterModel: player.characterModel,
    })
  })

  socket.on('chat', (payload: { text?: string }) => {
    const player = players.get(socket.id)
    if (!player) return
    const text = String(payload.text ?? '').trim().slice(0, 120)
    if (!text) return
    const msg = {
      id: `${socket.id}-${Date.now()}`,
      userId: socket.id,
      name: player.nickname,
      text,
      ts: Date.now(),
    }
    socket.emit('chat:message', msg)
    for (const id of nearbyRecipients(player)) {
      io.to(id).emit('chat:message', msg)
    }
  })

  socket.on('disconnect', () => {
    if (!players.has(socket.id)) return
    players.delete(socket.id)
    io.emit('player:leave', socket.id)
  })
})

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`EUROVERSE realtime listening on :${PORT}`)
})
