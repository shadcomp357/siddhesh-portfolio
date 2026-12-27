// A small box of building bricks. Everything drawn with one kit ends up in a single mesh with painted faces.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { V3 } from './route'

type Place = { at?: V3; turn?: V3; size?: V3 | number; /** Leaves out the drawn line, for small lettering. */ bare?: boolean }
type Painter = (x: number, y: number, z: number, c: Color) => void
const paintCache = new Map<string, Color>()
const paint = (c: string) => paintCache.get(c) ?? paintCache.set(c, new Color(c)).get(c)!

export class Kit {
  private parts: BufferGeometry[] = []
  private base = new Matrix4()
  private flat: boolean
  /** Flat faces by default, for the folded-paper look of the world. */
  constructor(flat = true) {
    this.flat = flat
  }
  /** Everything added inside is placed relative to this spot. */
  group(at: V3, turn: V3, make: () => void, size: V3 | number = 1) {
    const was = this.base.clone(), s = typeof size === 'number' ? [size, size, size] : size
    this.base.multiply(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...(s as V3))))
    make()
    this.base = was
    return this
  }
  add(g: BufferGeometry, color: string | Painter, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, bare }: Place = {}, flat = this.flat) {
    const n = g.index ? g.toNonIndexed() : g.clone()
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k)
    const s = typeof size === 'number' ? ([size, size, size] as V3) : size
    const own = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...s))
    if (typeof color === 'function') this.colour(n, color)
    n.applyMatrix4(own.premultiply(this.base))
    if (flat) n.computeVertexNormals()
    n.setAttribute('lean', bare ? new BufferAttribute(new Float32Array(n.getAttribute('position').count * 3), 3) : lean(n))
    if (typeof color === 'string') this.colour(n, (_x, _y, _z, c) => c.copy(paint(color)))
    n.clearGroups()
    this.parts.push(n)
    return this
  }
  private colour(g: BufferGeometry, f: Painter) {
    const p = g.getAttribute('position'), out = new Float32Array(p.count * 3), c = new Color()
    for (let i = 0; i < p.count; i++) {
      f(p.getX(i), p.getY(i), p.getZ(i), c)
      c.toArray(out, i * 3)
    }
    g.setAttribute('color', new BufferAttribute(out, 3))
  }
  box(w: number, h: number, d: number, color: string, at?: V3, turn?: V3) {
    return this.add(new BoxGeometry(w, h, d), color, { at, turn })
  }
  /** A box with softened edges. */
  block(w: number, h: number, d: number, color: string, at?: V3, turn?: V3, r = 0.06) {
    return this.add(softBox(w, h, d, r), color, { at, turn }, false)
  }
  tube(top: number, foot: number, h: number, color: string, at?: V3, turn?: V3, sides = 8) {
    return this.add(new CylinderGeometry(top, foot, h, sides), color, { at, turn })
  }
  cone(r: number, h: number, color: string, at?: V3, turn?: V3, sides = 7) {
    return this.add(new ConeGeometry(r, h, sides), color, { at, turn })
  }
  ball(r: number, color: string, at?: V3, size?: V3, detail = 1, flat = this.flat) {
    return this.add(flat ? new IcosahedronGeometry(r, detail) : new SphereGeometry(r, r > 0.3 ? 20 : 14, r > 0.3 ? 14 : 9), color, { at, size }, flat)
  }
  ring(r: number, thick: number, color: string, at?: V3, turn?: V3, arc = Math.PI * 2) {
    return this.add(new TorusGeometry(r, thick, 6, 24, arc), color, { at, turn }, false)
  }
  wire(points: V3[], r: number, color: string, steps = 24) {
    return this.add(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, r, 5), color, {}, false)
  }
  done() {
    const g = this.parts.length ? mergeGeometries(this.parts)! : new BufferGeometry()
    this.parts = []
    return g
  }
}

/** For the drawn line round a shape: one shared direction per corner, so the line stays closed at the edges. */
function lean(g: BufferGeometry) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), sums = new Map<string, Vector3>(), keys: string[] = [], seen = new Set<string>()
  for (let i = 0; i < p.count; i++) {
    const at = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`, one = `${at}|${Math.round(n.getX(i) * 20)},${Math.round(n.getY(i) * 20)},${Math.round(n.getZ(i) * 20)}`
    keys.push(at)
    if (!sums.has(at)) sums.set(at, new Vector3())
    if (!seen.has(one)) sums.get(at)!.add(new Vector3(n.getX(i), n.getY(i), n.getZ(i)))
    seen.add(one)
  }
  const out = new Float32Array(p.count * 3)
  sums.forEach((v) => v.normalize())
  keys.forEach((k, i) => sums.get(k)!.toArray(out, i * 3))
  return new BufferAttribute(out, 3)
}

/** A box with rounded edges: a cube is cut near its edges, then the outer cuts are bent round. */
export function softBox(w: number, h: number, d: number, r: number, bend = 2) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)
  const cuts = 2 * bend + 1
  const g = new BoxGeometry(1, 1, 1, cuts, cuts, cuts).toNonIndexed(), p = g.getAttribute('position'), n = g.getAttribute('normal')
  const full = [w / 2, h / 2, d / 2], v = new Vector3(), c = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    for (let k = 0; k < 3; k++) {
      // Cut lines run -edge ... -flat, flat ... edge, so the middle stays one flat face.
      const j = Math.round((v.getComponent(k) + 0.5) * cuts), low = j <= bend
      const a = ((low ? bend - j : j - bend - 1) / bend) * (Math.PI / 4)
      v.setComponent(k, (low ? -1 : 1) * (full[k] - r + r * Math.tan(a)))
      c.setComponent(k, (low ? -1 : 1) * Math.min(full[k] - r, Math.abs(v.getComponent(k))))
    }
    v.sub(c).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r)
  }
  return g
}
