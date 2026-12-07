import { useEffect, useState } from 'react'
import * as THREE from 'three'

export interface TransparentTextureResult {
  texture: THREE.Texture | null
  aspect: number
  loading: boolean
  error: string | null
}

const WHITE_THRESHOLD = 248
const cache = new Map<string, { texture: THREE.Texture; aspect: number }>()

function labelFromUrl(url: string) {
  const file = url.split('/').pop()?.replace(/\.[^.]+$/, '') ?? 'EUROVERSE'
  return file.toUpperCase()
}

/** Cream/gold architectural silhouette when a landmark image is missing. */
export function createPlaceholderTexture(label: string): { texture: THREE.CanvasTexture; aspect: number } {
  const w = 640
  const h = 800
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, w, h)

  // Soft parchment panel
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, 'rgba(244,239,230,0)')
  grad.addColorStop(0.12, 'rgba(244,239,230,0.92)')
  grad.addColorStop(1, 'rgba(232,220,200,0.98)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(80, 120)
  ctx.lineTo(w - 80, 120)
  ctx.lineTo(w - 48, h - 40)
  ctx.lineTo(48, h - 40)
  ctx.closePath()
  ctx.fill()

  // Gold architectural silhouette
  ctx.fillStyle = '#b08d57'
  ctx.globalAlpha = 0.88
  const cx = w / 2
  ctx.beginPath()
  ctx.moveTo(cx - 110, h - 80)
  ctx.lineTo(cx - 90, 280)
  ctx.lineTo(cx - 40, 300)
  ctx.lineTo(cx - 20, 180)
  ctx.lineTo(cx, 140)
  ctx.lineTo(cx + 20, 180)
  ctx.lineTo(cx + 40, 300)
  ctx.lineTo(cx + 90, 280)
  ctx.lineTo(cx + 110, h - 80)
  ctx.closePath()
  ctx.fill()

  ctx.globalAlpha = 0.55
  ctx.fillStyle = '#d4b896'
  ctx.fillRect(cx - 55, 320, 110, h - 400)

  ctx.globalAlpha = 1
  ctx.fillStyle = '#8a6a30'
  ctx.font = '600 36px "Cormorant Garamond", Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText(label.slice(0, 14), cx, 90)

  ctx.strokeStyle = 'rgba(176,141,87,0.55)'
  ctx.lineWidth = 3
  ctx.strokeRect(56, 108, w - 112, h - 160)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return { texture, aspect: w / h }
}

function keyWhiteBackground(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D unavailable')
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = imageData.data

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    if (r >= WHITE_THRESHOLD && g >= WHITE_THRESHOLD && b >= WHITE_THRESHOLD) {
      data[i + 3] = 0
    }
  }

  const w = canvas.width
  const h = canvas.height
  const copy = new Uint8ClampedArray(data)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4
      if (copy[idx + 3] === 0) continue
      const r = copy[idx]
      const g = copy[idx + 1]
      const b = copy[idx + 2]
      if (Math.min(r, g, b) < 230) continue
      let transparentNeighbors = 0
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue
          const n = ((y + dy) * w + (x + dx)) * 4
          if (copy[n + 3] === 0) transparentNeighbors++
        }
      }
      if (transparentNeighbors > 0) {
        const whiteness = (r + g + b) / (255 * 3)
        const fade = Math.max(0, 1 - (whiteness - 0.9) * 8)
        const neighborFade = 1 - transparentNeighbors / 8
        data[idx + 3] = Math.round(255 * fade * Math.max(0.15, neighborFade))
      }
    }
  }

  ctx.putImageData(imageData, 0, 0)
}

/**
 * Loads a landmark image, keys near-white backgrounds to alpha 0 with soft edges,
 * and falls back to a cream/gold silhouette placeholder if loading fails.
 */
export function useTransparentTexture(url: string, fallbackLabel?: string): TransparentTextureResult {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  const [aspect, setAspect] = useState(0.8)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const label = fallbackLabel ?? labelFromUrl(url)

    const cached = cache.get(url)
    if (cached) {
      setTexture(cached.texture)
      setAspect(cached.aspect)
      setLoading(false)
      setError(null)
      return
    }

    setLoading(true)
    setError(null)

    const finishPlaceholder = (reason: string) => {
      const placeholder = createPlaceholderTexture(label)
      cache.set(url, placeholder)
      if (!cancelled) {
        setTexture(placeholder.texture)
        setAspect(placeholder.aspect)
        setLoading(false)
        setError(reason)
      }
    }

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || 640
        canvas.height = img.naturalHeight || 800
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) throw new Error('Canvas 2D unavailable')
        ctx.drawImage(img, 0, 0)
        keyWhiteBackground(canvas)

        const tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = 8
        tex.needsUpdate = true
        const ratio = canvas.width / canvas.height
        cache.set(url, { texture: tex, aspect: ratio })
        if (!cancelled) {
          setTexture(tex)
          setAspect(ratio)
          setLoading(false)
          setError(null)
        }
      } catch (e) {
        finishPlaceholder(e instanceof Error ? e.message : 'Texture processing failed')
      }
    }
    img.onerror = () => finishPlaceholder(`Failed to load ${url}`)
    img.src = url

    return () => {
      cancelled = true
    }
  }, [url, fallbackLabel])

  return { texture, aspect, loading, error }
}
