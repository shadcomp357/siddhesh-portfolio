// The colours of the land and the light, stretch by stretch, from the valley to the hilltop.
import { Color } from 'three'
import { clamp } from './route'

type Stretch = { z: number; grass: string; grass2: string; top: string; mid: string; low: string; fog: string; sun: string; shade: string; petal: string }
const stretches: Stretch[] = [
  // morning in the meadow, by the lake
  { z: 26, grass: '#8fd14f', grass2: '#62b24a', top: '#2f86df', mid: '#74c0f4', low: '#d9f1fa', fog: '#cdeaf0', sun: '#fff6e0', shade: '#b3bfee', petal: '#ffb3cf' },
  { z: -20, grass: '#86cc4e', grass2: '#57aa48', top: '#2b80dd', mid: '#6fbdf4', low: '#d3eefb', fog: '#c6e7f2', sun: '#fff7e6', shade: '#b0beee', petal: '#ffc0d6' },
  // full day over farms and villages
  { z: -48, grass: '#7dc64b', grass2: '#4fa547', top: '#2478d8', mid: '#66b7f2', low: '#cdebfb', fog: '#bfe2f3', sun: '#fffaf0', shade: '#adbcee', petal: '#ffffff' },
  { z: -72, grass: '#cfc451', grass2: '#a0b549', top: '#2679d8', mid: '#6bbaf2', low: '#d4ecf8', fog: '#cbe5ef', sun: '#fff8e8', shade: '#b2bcec', petal: '#ffe27a' },
  // autumn woods
  { z: -92, grass: '#cdb54a', grass2: '#9da546', top: '#2f7dd4', mid: '#7cc0ee', low: '#f1ece0', fog: '#e0e4dc', sun: '#fff1d6', shade: '#b8b2e2', petal: '#f2883c' },
  // pines, then open high ground
  { z: -113, grass: '#7fbb54', grass2: '#4c944f', top: '#2a74cf', mid: '#78bcec', low: '#dfeef4', fog: '#cfe2e8', sun: '#fff3dc', shade: '#aebbe8', petal: '#cfe8a0' },
  { z: -132, grass: '#a9cc62', grass2: '#76ab56', top: '#2a70cb', mid: '#79b9ea', low: '#fbeedb', fog: '#e4e8e0', sun: '#ffeed2', shade: '#b4b8e6', petal: '#ffffff' },
  // golden light at the top
  { z: -160, grass: '#b9d25c', grass2: '#86b252', top: '#2c6fc8', mid: '#82bbe6', low: '#ffe2b8', fog: '#f3e3cb', sun: '#ffe9c4', shade: '#bab2e2', petal: '#ffd6e4' },
]
export type Hue = Exclude<keyof Stretch, 'z'>
const cache = new Map<string, Color>()
const col = (c: string) => cache.get(c) ?? cache.set(c, new Color(c)).get(c)!

export const tint = (key: Hue, z: number, out: Color) => {
  let i = 0
  while (i < stretches.length - 2 && stretches[i + 1].z > z) i++
  const a = stretches[i], b = stretches[i + 1]
  return out.copy(col(a[key])).lerp(col(b[key]), clamp((z - a.z) / (b.z - a.z)))
}
