import { ExtrudeGeometry, type BufferGeometry } from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import font from './letters.json'

const outlines = font.glyphs as unknown as Record<string, [number, string]>
const shapesOf = (d: string) => new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap((p) => p.toShapes())

/** Raises a 24 x 24 outline into a solid symbol, centred, facing the visitor. */
export function symbol(d: string, size: number, depth: number): BufferGeometry {
  const k = size / 24
  const g = mergeGeometries(shapesOf(d).map((s) => new ExtrudeGeometry(s, { depth: depth / k, bevelEnabled: false, curveSegments: 5 })))!
  g.translate(-12, -12, 0)
  g.rotateX(Math.PI)
  g.translate(0, 0, depth / k)
  g.scale(k, k, k)
  return g
}
/** A word cut out of a board. Centred, or starting at x = 0. */
export function word(text: string, size: number, depth: number, centred = true): BufferGeometry {
  const k = size / font.em, parts: BufferGeometry[] = []
  let x = 0
  for (const c of text) {
    const [wide, d] = outlines[c] ?? outlines['-']
    if (d) for (const s of shapesOf(d)) parts.push(new ExtrudeGeometry(s, { depth: depth / k, bevelEnabled: false, curveSegments: 4 }).translate(x, 0, 0))
    x += wide - 12
  }
  const g = mergeGeometries(parts)!
  g.translate(centred ? -x / 2 : 0, -365, 0)
  g.scale(k, k, k)
  return g
}
