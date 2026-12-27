// The lie of the land: where the road runs, how high the ground is, and where each stop stands.
// Everything is a plain function of position, so feet, trees and buildings can all ask how high the ground is.
export type V3 = [number, number, number]
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Where the guide stands at each stop: z along the road, and height. */
export const STOPS_AT = [
  { z: 0, y: 0 },
  { z: -18, y: 0.5 },
  { z: -37, y: 1.6 },
  { z: -56, y: 3.2 },
  { z: -75, y: 5.2 },
  { z: -94, y: 7.6 },
  { z: -112, y: 10.2 },
  { z: -131, y: 13.4 },
  { z: -160, y: 21.5 },
] as const
export const END = STOPS_AT[STOPS_AT.length - 1].z
export const START = 26

/** The road winds left and right as it goes. */
export const roadX = (z: number) => 3.6 * Math.sin(z * 0.083 + 0.4) + 2.2 * Math.sin(z * 0.031 + 2.1) - 3.3
/** It climbs between stops and levels out around each one. */
export function roadY(z: number) {
  if (z >= 0) return -0.012 * z * z * smooth(4, 26, z)
  let y = 0
  for (let i = 0; i < STOPS_AT.length - 1; i++) {
    const a = STOPS_AT[i], b = STOPS_AT[i + 1]
    y += (b.y - a.y) * smooth(-(a.z - 8), -(b.z + 2.5), -z)
  }
  return y
}
/** 0 in the valley, 1 at the top. */
export const altitude = (z: number) => clamp(-z / -END)

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b)
}

/** Half the width of the road. */
export const ROAD = 1.25
/** The right side of the road is kept level this far out, for the landmarks. */
const YARD = 10.5

/** A small lake beside the first stretch. */
export const LAKE = { x: -17, z: -15, r: 7.5, y: -0.55 }

export function groundY(x: number, z: number) {
  const h = openGround(x, z), wet = smooth(LAKE.r + 6, LAKE.r - 1.5, Math.hypot((x - LAKE.x) * 0.9, z - LAKE.z))
  return wet ? mix(h, LAKE.y - 1.1, wet) : h
}
function openGround(x: number, z: number) {
  const d = x - roadX(z), side = Math.abs(d), y = roadY(z) - 15 * smooth(166, 192, -z), up = altitude(z)
  const flat = d > 0 ? mix(YARD, 6.5, smooth(148, 156, -z)) : 3.2
  const out = Math.max(0, side - flat)
  if (out === 0) return y
  const rough = (noise(x * 0.11, z * 0.11) - 0.35) * 2.4 + (noise(x * 0.31 + 9, z * 0.31) - 0.5) * 0.7
  const lift = smooth(0, 9, out)
  const valley = lift * (2.6 + rough) + smooth(8, 46, out) * (7 + 9 * noise(x * 0.045 + 3, z * 0.045))
  const slope = -(0.32 * out + 0.012 * out * out) + rough * lift * 0.8
  return y + mix(valley, slope, smooth(0.28, 0.72, up))
}

/** Length along the road, measured once, so the guide walks at an even pace round the bends. */
const N = 1200, table = new Float32Array(N + 1)
const zAt = (i: number) => START + ((END - 6 - START) * i) / N
for (let i = 1; i <= N; i++) {
  const a = zAt(i - 1), b = zAt(i)
  table[i] = table[i - 1] + Math.hypot(b - a, roadX(b) - roadX(a), roadY(b) - roadY(a))
}
export function lengthAt(z: number) {
  const f = clamp((z - START) / (END - 6 - START)) * N, i = Math.min(N - 1, Math.floor(f))
  return mix(table[i], table[i + 1], f - i)
}
export function zAtLength(s: number) {
  let a = 0, b = N
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (table[m] <= s) a = m
    else b = m
  }
  return mix(zAt(a), zAt(b), clamp((s - table[a]) / (table[b] - table[a] || 1)))
}
const stopLengths = STOPS_AT.map((s) => lengthAt(s.z))
/** Place on the journey (2.5 is halfway between stops 2 and 3) to a point on the road. */
export function onRoad(progress: number) {
  const i = Math.min(stopLengths.length - 2, Math.max(0, Math.floor(progress)))
  const s = mix(stopLengths[i], stopLengths[i + 1], progress - i), z = zAtLength(s), x = roadX(z)
  return { s, x, y: roadY(z), z }
}
/** Direction of the road at z, as an angle around the upright axis. 0 looks along minus z. */
export const roadTurn = (z: number, reach = 0.5) => Math.atan2(roadX(z + reach) - roadX(z - reach), 2 * reach)
