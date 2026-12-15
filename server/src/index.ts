import cors from 'cors'
import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'

interface PlayerState {
  id: string
  name: string
  x: number
  z: number
  rotY: number
  costume: string | null
  accessory: string | null
  hat: string | null
}

const PORT = Number(process.env.PORT ?? 4522)
/** Chat / whisper radius in world units (wide literary continent). */
const PROXIMITY = 16

const app = express()
app.use(cors({ origin: true }))
app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'euroverse-realtime' })
})

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: true },
  path: '/socket.io',
})

const players = new Map<string, PlayerState>()

function nearbyRecipients(sender: PlayerState) {
  const ids: string[] = []
  for (const p of players.values()) {
    if (p.id === sender.id) continue
    const d = Math.hypot(p.x - sender.x, p.z - sender.z)
    if (d <= PROXIMITY) ids.push(p.id)
  }
  return ids
}

io.on('connection', (socket) => {
  const player: PlayerState = {
    id: socket.id,
    name: '여행자',
    x: -6,
    z: 6,
    rotY: 0,
    costume: null,
    accessory: null,
    hat: null,
  }
  players.set(socket.id, player)

  socket.emit('players:sync', Object.fromEntries(players))
  socket.broadcast.emit('player:update', player)

  socket.on('join', (payload: Partial<PlayerState>) => {
    Object.assign(player, {
      name: String(payload.name ?? player.name).slice(0, 16),
      costume: payload.costume ?? null,
      accessory: payload.accessory ?? null,
      hat: payload.hat ?? null,
      x: Number.isFinite(Number(payload.x)) ? Number(payload.x) : player.x,
      z: Number.isFinite(Number(payload.z)) ? Number(payload.z) : player.z,
      rotY: Number.isFinite(Number(payload.rotY)) ? Number(payload.rotY) : player.rotY,
    })
    players.set(socket.id, player)
    socket.emit('players:sync', Object.fromEntries(players))
    socket.broadcast.emit('player:update', player)
  })

  socket.on('profile', (payload: Partial<PlayerState>) => {
    Object.assign(player, {
      name: String(payload.name ?? player.name).slice(0, 16),
      costume: payload.costume ?? null,
      accessory: payload.accessory ?? null,
      hat: payload.hat ?? null,
    })
    players.set(socket.id, player)
    socket.broadcast.emit('player:update', player)
  })

  socket.on('move', (payload: { x: number; z: number; rotY: number }) => {
    player.x = Number(payload.x) || 0
    player.z = Number(payload.z) || 0
    player.rotY = Number(payload.rotY) || 0
    players.set(socket.id, player)
    socket.broadcast.emit('player:update', player)
  })

  socket.on('chat', (payload: { text: string }) => {
    const text = String(payload.text ?? '').trim().slice(0, 120)
    if (!text) return
    const msg = {
      id: `${socket.id}-${Date.now()}`,
      userId: socket.id,
      name: player.name,
      text,
      ts: Date.now(),
    }
    // Proximity chat: sender + nearby players
    const recipients = nearbyRecipients(player)
    socket.emit('chat:message', msg)
    for (const id of recipients) {
      io.to(id).emit('chat:message', msg)
    }
  })

  socket.on('disconnect', () => {
    players.delete(socket.id)
    io.emit('player:leave', socket.id)
  })
})

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`EUROVERSE realtime listening on :${PORT}`)
})
