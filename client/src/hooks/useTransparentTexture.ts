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

/**
 * Loads an image, converts near-white backgrounds (RGB >= 248) to transparent
 * with soft edge anti-aliasing, and returns a Three.js texture + aspect ratio.
 */
export function useTransparentTexture(url: string): TransparentTextureResult {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)
  const [aspect, setAspect] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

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

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) throw new Error('Canvas 2D unavailable')

        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data

        // Pass 1: hard key pure whites
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]
          if (r >= WHITE_THRESHOLD && g >= WHITE_THRESHOLD && b >= WHITE_THRESHOLD) {
            data[i + 3] = 0
          }
        }

        // Pass 2: edge anti-aliasing — soften near-white fringe pixels
        const w = canvas.width
        const h = canvas.height
        const copy = new Uint8ClampedArray(data)

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = (y * w + x) * 4
            const a = copy[idx + 3]
            if (a === 0) continue

            const r = copy[idx]
            const g = copy[idx + 1]
            const b = copy[idx + 2]
            const minC = Math.min(r, g, b)

            // Soften bright fringe near keyed whites
            if (minC >= 230) {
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
        }

        ctx.putImageData(imageData, 0, 0)

        const tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = 8
        tex.needsUpdate = true

        const ratio = img.naturalWidth / img.naturalHeight
        cache.set(url, { texture: tex, aspect: ratio })

        if (!cancelled) {
          setTexture(tex)
          setAspect(ratio)
          setLoading(false)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Texture processing failed')
          setLoading(false)
        }
      }
    }
    img.onerror = () => {
      if (!cancelled) {
        setError(`Failed to load ${url}`)
        setLoading(false)
      }
    }
    img.src = url

    return () => {
      cancelled = true
    }
  }, [url])

  return { texture, aspect, loading, error }
}
