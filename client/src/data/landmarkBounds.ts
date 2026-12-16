import { literarySpots, type LiterarySpot } from './literarySpots'

export interface LandmarkBound {
  x: number
  z: number
  radius: number
  top: number
}

const bounds = new Map<string, LandmarkBound>()
const listeners = new Set<() => void>()

export function setLandmarkBound(id: string, bound: LandmarkBound) {
  const prev = bounds.get(id)
  if (
    prev &&
    Math.abs(prev.x - bound.x) < 0.01 &&
    Math.abs(prev.z - bound.z) < 0.01 &&
    Math.abs(prev.radius - bound.radius) < 0.01 &&
    Math.abs(prev.top - bound.top) < 0.01
  ) {
    return
  }
  bounds.set(id, bound)
  listeners.forEach((listener) => listener())
}

export function getLandmarkBound(id: string) {
  return bounds.get(id)
}

export function subscribeLandmarkBounds(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function fallbackBound(spot: LiterarySpot): LandmarkBound {
  return {
    x: spot.position[0],
    z: spot.position[2],
    radius: spot.boundRadius,
    top: spot.modelHeight ?? 4,
  }
}

export function boundFor(spot: LiterarySpot) {
  return getLandmarkBound(spot.id) ?? fallbackBound(spot)
}

/** Trees, lamps, and props stay outside the landmark radius plus this margin. */
export const PROP_CLEARANCE = 6
export const TREE_SPOT_CLEARANCE = 18
export const TREE_SPACING = 2.05
export const AVATAR_RADIUS = 0.55

export function pushOutOfLandmarks(x: number, z: number) {
  let px = x
  let pz = z
  for (let pass = 0; pass < 3; pass++) {
    for (const spot of literarySpots) {
      const bound = boundFor(spot)
      const dx = px - bound.x
      const dz = pz - bound.z
      const dist = Math.hypot(dx, dz)
      const minDist = bound.radius + AVATAR_RADIUS
      if (dist >= minDist) continue
      if (dist < 1e-4) {
        px = bound.x + minDist
        pz = bound.z
      } else {
        px = bound.x + (dx / dist) * minDist
        pz = bound.z + (dz / dist) * minDist
      }
    }
  }
  return { x: px, z: pz }
}
