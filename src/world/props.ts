// Small things shared by the landmarks: solid pieces with a drawn line, helper robots, books and houses.
import { ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, Shape, type BufferGeometry, type Object3D } from 'three'
import { Kit } from './kit'
import { paint } from './land'
import type { V3 } from './route'
import { inkLine } from './toon'

export const ink = inkLine(0.95, '#33232c', 0.2, 'bricks')
export const solid = (g: BufferGeometry, cast = true) => {
  const m = new Mesh(g, paint)
  m.castShadow = cast
  m.receiveShadow = true
  m.add(new Mesh(g, ink))
  return m
}
export const put = <T extends Object3D>(o: T, at: V3, parent: Object3D) => {
  o.position.set(...at)
  parent.add(o)
  return o
}
export const WOOD = '#b98552', WOOD2 = '#a06f42', DARKWOOD = '#7b5232', METAL = '#8d99a6', STEEL = '#c6d0d8', CONCRETE = '#c9c3b6'

/** A small helper robot. The arms are separate, so they can work. */
export function robot(body: string, trim: string) {
  const g = new Group(), k = new Kit()
  k.block(0.62, 0.5, 0.46, body, [0, 0.72, 0], undefined, 0.1).block(0.5, 0.36, 0.4, '#f3f0e6', [0, 1.2, 0.0], undefined, 0.1).block(0.4, 0.2, 0.06, '#24313d', [0, 1.21, 0.19], undefined, 0.05)
  k.ball(0.045, '#7ef0d2', [-0.09, 1.215, 0.225], undefined, 1).ball(0.045, '#7ef0d2', [0.09, 1.215, 0.225], undefined, 1)
  k.tube(0.02, 0.02, 0.2, METAL, [0, 1.46, 0]).ball(0.055, trim, [0, 1.58, 0])
  k.tube(0.17, 0.17, 0.14, '#3a4652', [-0.24, 0.17, 0], [0, 0, Math.PI / 2], 12).tube(0.17, 0.17, 0.14, '#3a4652', [0.24, 0.17, 0], [0, 0, Math.PI / 2], 12).box(0.36, 0.26, 0.22, METAL, [0, 0.36, 0]).box(0.2, 0.08, 0.02, trim, [0, 0.8, 0.235])
  g.add(solid(k.done()))
  const arms = [-1, 1].map((s) => {
    const a = new Kit().ball(0.09, trim, [0, 0, 0]).tube(0.05, 0.05, 0.42, METAL, [0, -0.22, 0]).ball(0.075, '#3a4652', [0, -0.45, 0]).box(0.04, 0.12, 0.1, METAL, [-0.05, -0.54, 0]).box(0.04, 0.12, 0.1, METAL, [0.05, -0.54, 0]).done()
    return put(solid(a), [s * 0.38, 0.88, 0], g)
  })
  return { g, arms }
}


/** Lamps and screens: they keep their colour in the shade. */
const glowing = new MeshBasicMaterial({ vertexColors: true })
export const glow = (g: BufferGeometry) => new Mesh(g, glowing)

/** A block with a pitched roof end: the wall of a small house, seen from the front. */
export function gable(w: number, h: number, peak: number, d: number) {
  const s = new Shape()
  s.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h).lineTo(0, h + peak).lineTo(-w / 2, h)
  s.closePath()
  return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
}
export function house(k: Kit, at: V3, turn: number, wall: string, roof: string, [w, h, d]: V3 = [2, 1.5, 2]) {
  const peak = w * 0.46, slope = Math.atan2(peak, w / 2), long = Math.hypot(w / 2, peak) + 0.28
  k.group(at, [0, turn, 0], () => {
    k.add(gable(w, h, peak, d), wall).box(w + 0.12, 0.2, d + 0.12, '#a89f94', [0, 0.1, 0])
    for (const s of [-1, 1]) k.box(long, 0.13, d + 0.42, roof, [s * (w / 4 + 0.06), h + peak / 2 + 0.03, 0], [0, 0, -s * slope])
    k.box(0.3, 0.8, 0.3, '#b5674a', [w * 0.27, h + peak * 0.9, -d * 0.2]).box(0.38, 0.1, 0.38, '#8d4e38', [w * 0.27, h + peak * 0.9 + 0.42, -d * 0.2])
    k.box(0.46, 0.9, 0.08, '#8a5a3a', [-w * 0.2, 0.55, d / 2 + 0.03]).box(0.58, 0.98, 0.05, '#fffaf0', [-w * 0.2, 0.58, d / 2 + 0.02]).ball(0.03, '#f2c14e', [-w * 0.2 + 0.15, 0.55, d / 2 + 0.09], undefined, 1)
    k.box(0.58, 0.58, 0.05, '#fffaf0', [w * 0.23, 0.95, d / 2 + 0.02]).box(0.7, 0.08, 0.16, roof, [w * 0.23, 0.62, d / 2 + 0.07])
    k.box(0.4, 0.4, 0.05, '#fffaf0', [0, h + peak * 0.32, d / 2 + 0.02])
  })
  /** Where its windows are, so they can be lit. */
  return (g: Kit) => g.group(at, [0, turn, 0], () => {
    for (const [x, y, s] of [[w * 0.23, 0.95, 0.46], [0, h + peak * 0.32, 0.3]]) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(s * 0.44, s * 0.44, 0.03, '#ffe38a', [x + i * s * 0.25, y + j * s * 0.25, d / 2 + 0.05])
  })
}
export function bookRow(k: Kit, x0: number, x1: number, y: number, z: number, tall: number, rnd: () => number) {
  const tones = ['#e2574c', '#3f8fd0', '#f2b63c', '#4aa36c', '#8a63c2', '#f08a4b', '#f3ead8', '#2f6f86']
  for (let x = x0; x < x1 - 0.06; ) {
    const w = 0.07 + rnd() * 0.08, h = tall * (0.72 + rnd() * 0.26)
    if (rnd() < 0.93) k.box(w - 0.012, h, 0.3, tones[Math.floor(rnd() * tones.length)], [x + w / 2, y + h / 2, z], [0, 0, rnd() < 0.08 ? -0.14 : 0])
    x += w
  }
}
