// The guide: a drawn, anime-style version of me, built from shapes in code. One skin over a small skeleton.
import {
  Bone, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, Skeleton, SkinnedMesh, Texture, TubeGeometry, Uint16BufferAttribute, Vector3,
} from 'three'
import { softBox } from './kit'
import { clamp, mix, smooth, type V3 } from './route'
import { cel, inkLine } from './toon'

export const look = {
  skin: '#e6a77c', skinDark: '#cf8a62', hair: '#2c2633', hairLit: '#362f3f', blazer: '#2b3a67', lapel: '#334478', lining: '#1c2648', shirt: '#cfe4f7', shirtLine: '#a9c6e4', belt: '#6b432c', buckle: '#e8c25a',
  trousers: '#d9bf94', shoe: '#8a4f33', sole: '#f1e6d2', glasses: '#17171f', pack: '#e2683c', packDark: '#b94c2a', strap: '#8a5a3a', roll: '#5b9c62', pocket: '#f0f4fb',
}
const B = { hips: 0, chest: 1, head: 2, armR: 3, foreR: 4, handR: 5, fingR: 6, armL: 7, foreL: 8, handL: 9, fingL: 10, legR: 11, shinR: 12, footR: 13, legL: 14, shinL: 15, footL: 16 } as const
type Weights = [number, number, number, number]
const only = (b: number): Weights => [b, 1, 0, 0]
const HIP = 1.2, KNEE = 0.64, ANKLE = 0.1, HIP_X = 0.092, CHEST = 1.38, SHOULDER: V3 = [0.232, 1.832, -0.005], ELBOW = 1.5, WRIST = 1.18, HEAD: V3 = [0, 2.222, 0.022]
const THIGH = HIP - 0.02 - KNEE, SHIN = KNEE - ANKLE

/* ---------- a sewing box: every piece adds its points, colours and bones to one skin ---------- */
const colours = new Map<string, Color>()
const col = (c: string) => colours.get(c) ?? colours.set(c, new Color(c)).get(c)!
class Skin {
  pos: number[] = []
  nor: number[] = []
  colr: number[] = []
  idx: number[] = []
  wgt: number[] = []
  ext: number[] = []
  add(g: BufferGeometry, colour: string | ((v: Vector3, i: number) => string), bones: Weights | ((v: Vector3) => Weights), extra: (v: Vector3, uv: [number, number]) => V3 = () => [0, 0, 0]) {
    const f = g.index ? g.toNonIndexed() : g, p = f.getAttribute('position'), n = f.getAttribute('normal'), t = f.getAttribute('uv'), v = new Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const c = col(typeof colour === 'string' ? colour : colour(v, i)), [a, wa, b, wb] = typeof bones === 'function' ? bones(v) : bones
      this.pos.push(v.x, v.y, v.z)
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i))
      this.colr.push(c.r, c.g, c.b)
      this.idx.push(a, b, 0, 0)
      this.wgt.push(wa, wb, 0, 0)
      this.ext.push(...extra(v, t ? [t.getX(i), t.getY(i)] : [0, 0]))
    }
    return this
  }
  done() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colr, 3))
    g.setAttribute('skinIndex', new Uint16BufferAttribute(this.idx, 4))
    g.setAttribute('skinWeight', new Float32BufferAttribute(this.wgt, 4))
    g.setAttribute('extra', new Float32BufferAttribute(this.ext, 3))
    return g
  }
}
/** Stretches a smooth sheet over a row of loops. Loops run anticlockwise seen from the end they grow towards. */
function sheet(loops: V3[][], { wrap = true, caps = true, outward }: { wrap?: boolean; caps?: boolean; outward?: (p: Vector3) => Vector3 } = {}) {
  const n = loops[0].length, pos: number[] = [], ix: number[] = [], uv: number[] = []
  // Where each point sits on the sheet: along the loops, and around each loop.
  loops.forEach((l, k) => l.forEach((p, i) => (pos.push(...p), uv.push(k / (loops.length - 1), i / n))))
  const across = wrap ? n : n - 1
  for (let r = 0; r < loops.length - 1; r++)
    for (let i = 0; i < across; i++) {
      const a = r * n + i, b = r * n + ((i + 1) % n), c = a + n, d = b + n
      ix.push(a, b, d, a, d, c)
    }
  if (caps && wrap)
    for (const [r, flip] of [[0, true], [loops.length - 1, false]] as const) {
      const at = pos.length / 3, m = [0, 0, 0]
      loops[r].forEach((p) => p.forEach((v, k) => (m[k] += v / n)))
      pos.push(...m)
      uv.push(r ? 1 : 0, 0.5)
      for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + ((i + 1) % n); ix.push(...(flip ? [b, a, at] : [a, b, at])) }
    }
  if (wrap && caps) {
    // Turn the sheet the right way out: a closed shape has to hold a positive volume.
    let volume = 0
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]
      volume += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c])
    }
    if (volume < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  if (outward) {
    const p = g.getAttribute('position'), q = g.getAttribute('normal'), v = new Vector3()
    for (let i = 0; i < p.count; i++) { const o = outward(v.fromBufferAttribute(p, i)); q.setXYZ(i, o.x, o.y, o.z) }
  }
  return g
}
const power = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
/** A flat ring at height y, seen from above. */
const ring = (cx: number, y: number, cz: number, rx: number, rz: number, n = 22, square = 2, rzBack = rz): V3[] =>
  [...Array(n)].map((_, i) => { const a = (i / n) * Math.PI * 2, s = power(Math.sin(a), 2 / square), c = power(Math.cos(a), 2 / square); return [cx + rx * s, y, cz + (c > 0 ? rz : rzBack) * c] })
/** Reads a table of rows [key, a, b, ...] with smooth joins between the rows. */
const table = (rows: number[][]) => {
  const slope = (i: number, k: number) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)]
    return (b[k] - a[k]) / (b[0] - a[0])
  }
  return (key: number, k: number) => {
    let i = 0
    while (i < rows.length - 2 && rows[i + 1][0] < key) i++
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], t = clamp((key - a[0]) / h), t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * slope(i, k) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * slope(i + 1, k)
  }
}
const spread = (a: number, b: number, n: number) => [...Array(n + 1)].map((_, i) => mix(a, b, i / n))

/* ---------- body ---------- */
// height, half width, depth in front, depth behind
const trunk = table([[1.05, 0.224, 0.146, 0.182], [1.2, 0.208, 0.134, 0.15], [1.4, 0.19, 0.122, 0.12], [1.56, 0.208, 0.134, 0.126], [1.7, 0.232, 0.142, 0.136], [1.8, 0.232, 0.126, 0.128], [1.87, 0.196, 0.1, 0.11], [1.92, 0.142, 0.08, 0.094], [1.96, 0.09, 0.068, 0.08], [1.985, 0.078, 0.066, 0.076]])
const front = (x: number, y: number, out = 0) => (trunk(y, 2) + out) * Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, (Math.abs(x) / (trunk(y, 1) + out)) ** 2.3)))
const chestBones = (v: Vector3): Weights => { const w = smooth(1.22, 1.46, v.y); return [B.chest, w, B.hips, 1 - w] }

/** A flat patch laid on the chest: corners in x and y, seen from the front. */
function patch(points: [number, number][], out: number, thick = 0.008) {
  const c: [number, number] = [0, 1].map((k) => points.reduce((a, p) => a + p[k], 0) / points.length) as [number, number]
  const turn = points.reduce((a, p, i) => { const q = points[(i + 1) % points.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? points : [...points].reverse()
  const dense = turn.flatMap((p, i) => { const q = turn[(i + 1) % turn.length]; return [0, 0.5].map((t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)] as [number, number]) })
  const at = (p: [number, number], o: number): V3 => [p[0], p[1], front(p[0], p[1], o)]
  const pos: number[] = [], n = dense.length
  for (let i = 0; i < n; i++) {
    const p = dense[i], q = dense[(i + 1) % n], pm: [number, number] = [mix(c[0], p[0], 0.55), mix(c[1], p[1], 0.55)], qm: [number, number] = [mix(c[0], q[0], 0.55), mix(c[1], q[1], 0.55)], T = out + thick
    pos.push(...at(c, T), ...at(pm, T), ...at(qm, T), ...at(pm, T), ...at(p, T), ...at(q, T), ...at(pm, T), ...at(q, T), ...at(qm, T))
    pos.push(...at(p, out - 0.01), ...at(q, out - 0.01), ...at(q, T), ...at(p, out - 0.01), ...at(q, T), ...at(p, T))
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  // Sides lean outwards, so the drawn line runs all the way round.
  const q = g.getAttribute('normal'), p = g.getAttribute('position'), v = new Vector3()
  for (let i = 0; i < p.count; i++) { v.set((p.getX(i) - c[0]) * 7, (p.getY(i) - c[1]) * 4 + 0.1, 1).normalize(); q.setXYZ(i, v.x, v.y, v.z) }
  return g
}
const flipX = (g: BufferGeometry) => {
  const f = (g.index ? g.toNonIndexed() : g.clone()), p = f.getAttribute('position'), n = f.getAttribute('normal')
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)) }
  for (const a of [p, n] as BufferAttribute[]) for (let i = 0; i < a.count; i += 3) { const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1); a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, x, y, z) }
  return f
}
const strip = (points: V3[], r: number, steps = 18, sides = 6) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, r, sides)

function body(s: Skin) {
  const c = look
  // shirt and trousers top
  s.add(sheet(spread(1.18, 1.985, 14).map((y) => ring(0, y, 0, trunk(y, 1) - 0.02, trunk(y, 2) - 0.012, 26, 2.3, trunk(y, 3) - 0.02))), c.shirt, chestBones)
  s.add(sheet([[1.03, 0.1, 0.09], [1.06, 0.17, 0.118], [1.14, 0.196, 0.128], [1.225, 0.192, 0.124]].map(([y, w, d]) => ring(0, y, 0, w, d, 26, 2.3, d + 0.006))), c.trousers, only(B.hips))
  s.add(sheet([[1.215, 0.194, 0.127], [1.22, 0.199, 0.131], [1.252, 0.197, 0.13], [1.257, 0.19, 0.125]].map(([y, w, d]) => ring(0, y, 0, w, d, 26, 2.3))), c.belt, only(B.hips))
  s.add(softBox(0.05, 0.036, 0.012, 0.006).translate(0, 1.236, 0.134), c.buckle, only(B.hips))
  // shirt front: placket and buttons
  s.add(patch([[-0.013, 1.93], [0.013, 1.93], [0.013, 1.27], [-0.013, 1.27]], -0.007, 0.006), c.shirtLine, chestBones)
  for (const y of [1.85, 1.75, 1.65, 1.55, 1.45, 1.35]) s.add(softBox(0.014, 0.014, 0.006, 0.0028).translate(0, y, front(0, y) - 0.002), '#ffffff', chestBones)

  // blazer: an open shell, thick enough to have an edge
  const gap = table([[1.05, 0.105], [1.2, 0.082], [1.42, 0.064], [1.66, 0.07], [1.84, 0.075], [1.93, 0.062], [1.98, 0.055]])
  const shell = spread(1.05, 1.965, 20).map((y) => {
    const w = trunk(y, 1), f = trunk(y, 2), b = trunk(y, 3), a0 = Math.asin(clamp((gap(y, 1) / w) ** 1.15)), arc = (o: number, back: boolean) => spread(a0, Math.PI * 2 - a0, 30).map((a): V3 => { const sn = power(Math.sin(a), 2 / 2.3), cs = power(Math.cos(a), 2 / 2.3); return [(w + o) * sn, y, (cs > 0 ? f + o : b + o) * cs + (back ? 0 : 0)] })
    return [...arc(0, false), ...arc(-0.012, true).reverse()]
  })
  s.add(sheet(shell), c.blazer, (v) => {
    const go = v.y < 1.22 ? smooth(1.22, 1.05, v.y) * 0.5 * smooth(0.0, 0.07, Math.abs(v.x)) * smooth(0.1, -0.02, v.z) : 0
    return go > 0 ? [B.hips, 1 - go, v.x > 0 ? B.legL : B.legR, go] : chestBones(v)
  })
  // lapels, collar and pockets
  for (const side of [1, -1]) {
    const put = (g: BufferGeometry, colour: string) => s.add(side > 0 ? g : flipX(g), colour, chestBones)
    put(patch([[0.066, 1.475], [0.072, 1.7], [0.072, 1.86], [0.108, 1.862], [0.121, 1.835], [0.142, 1.838], [0.137, 1.77], [0.108, 1.62]], 0.004), c.lapel)
    put(patch([[0.062, 1.962], [0.074, 1.862], [0.108, 1.868], [0.118, 1.9], [0.095, 1.95]], 0.012), c.lapel)
    put(patch([[0.115, 1.235], [0.185, 1.245], [0.185, 1.215], [0.115, 1.205]], 0.001, 0.006), c.lapel)
    if (side > 0) put(patch([[0.115, 1.655], [0.17, 1.668], [0.17, 1.65], [0.115, 1.637]], 0.001, 0.006), c.lapel)
    // shirt collar
    const top: V3[] = [[0.005, 1.968, 0.088], [0.05, 1.99, 0.079], [0.084, 2.0, 0.034], [0.088, 2.002, -0.02]], low: V3[] = [[0.024, 1.94, 0.104], [0.068, 1.905, 0.108], [0.103, 1.945, 0.052], [0.105, 1.955, -0.02]]
    s.add(sheet([0, 1, 2, 3].map((i) => { const a = top[i], b = low[i], k = 0.86; return [[a[0] * side, a[1], a[2]], [b[0] * side, b[1], b[2]], [b[0] * k * side, b[1], b[2] * k - 0.004], [a[0] * k * side, a[1] - 0.004, a[2] * k]] as V3[] })), c.shirt, only(B.chest))
  }
  s.add(sheet([[1.93, 0.115, 0.1], [1.985, 0.1, 0.094], [1.992, 0.092, 0.086], [1.95, 0.085, 0.07]].map(([y, w, d]) => ring(0, y, -0.012, w, 0.02, 22, 2, d)), { caps: false }), c.lapel, only(B.chest))
  // neck
  s.add(sheet([[1.9, 0.078, -0.012], [1.97, 0.067, -0.01], [2.02, 0.063, -0.002], [2.1, 0.066, 0.008]].map(([y, r, z]) => ring(0, y, z, r, r, 18))), (v) => (v.y > 1.965 && v.z > 0 ? c.skinDark : c.skin), (v) => { const w = smooth(1.94, 2.06, v.y); return [B.head, w, B.chest, 1 - w] })

  for (const side of [1, -1]) arm(s, side)
  for (const side of [1, -1]) leg(s, side)
  pack(s)
}
function arm(s: Skin, side: number) {
  const c = look, x = SHOULDER[0] * side, z = SHOULDER[2], b = side > 0 ? { a: B.armL, f: B.foreL, h: B.handL, g: B.fingL } : { a: B.armR, f: B.foreR, h: B.handR, g: B.fingR }
  const sleeve = table([[1.215, 0.047, 0.05], [1.3, 0.052, 0.055], [1.42, 0.057, 0.06], [1.5, 0.059, 0.063], [1.62, 0.061, 0.068], [1.74, 0.064, 0.077], [1.81, 0.058, 0.072], [1.85, 0.044, 0.055], [1.87, 0.024, 0.03]])
  s.add(sheet(spread(1.215, 1.87, 20).map((y) => ring(x - side * 0.05 * smooth(1.76, 1.88, y), y, z, sleeve(y, 1), sleeve(y, 2), 18))), c.blazer, (v) => { const w = smooth(ELBOW - 0.05, ELBOW + 0.05, v.y); return [b.a, w, b.f, 1 - w] })
  s.add(sheet([[1.192, 0.04, 0.043], [1.196, 0.044, 0.047], [1.24, 0.043, 0.046]].map(([y, w, d]) => ring(x, y, z, w, d, 18))), c.shirt, only(b.f))
  // hand: the palm faces the leg, the thumb points ahead
  const palm = sheet([[1.09, 0.013, 0.038], [1.105, 0.0165, 0.041], [1.14, 0.018, 0.04], [1.17, 0.02, 0.031], [1.21, 0.021, 0.027]].map(([y, w, d]) => ring(x - side * 0.002, y, z + 0.002, w, d, 14, 2.4)))
  s.add(palm, c.skin, only(b.h))
  ;[[-0.029, 0.062, -0.004], [-0.0098, 0.076, 0], [0.0102, 0.08, 0], [0.0298, 0.07, 0.004]].forEach(([dz, len, lean]) => {
    const at = (t: number, r: number): V3[] => ring(x - side * (0.002 + 0.016 * t * t), 1.1 - len * t, z + 0.002 + dz + lean * t, r, r * 1.02, 9)
    s.add(sheet([at(1.03, 0.002), at(0.99, 0.0062), at(0.86, 0.0092), at(0.5, 0.0103), at(0, 0.0108), at(-0.15, 0.009)]), c.skin, (v) => { const w = smooth(1.105, 1.085, v.y); return [b.g, w, b.h, 1 - w] })
  })
  const thumb = (t: number, r: number): V3[] => ring(x - side * (0.008 + 0.014 * t), 1.165 - 0.078 * t, z + 0.026 + 0.034 * Math.sin(t * 1.9), r, r, 9)
  s.add(sheet([thumb(1.04, 0.003), thumb(0.98, 0.0085), thumb(0.8, 0.0115), thumb(0.45, 0.012), thumb(0, 0.013)]), c.skin, only(b.h))
}

function leg(s: Skin, side: number) {
  const c = look, x = HIP_X * side, b = side > 0 ? { t: B.legL, s: B.shinL, f: B.footL } : { t: B.legR, s: B.shinR, f: B.footR }
  const shape = table([[0.095, 0.058, 0.066, 0], [0.18, 0.057, 0.065, -0.002], [0.36, 0.064, 0.073, -0.01], [0.52, 0.066, 0.074, -0.004], [0.64, 0.068, 0.076, 0.004], [0.8, 0.079, 0.089, 0.002], [1.0, 0.091, 0.104, 0], [1.12, 0.094, 0.11, 0], [1.2, 0.08, 0.098, 0]])
  s.add(sheet(spread(0.095, 1.2, 26).map((y) => ring(x, y, shape(y, 3), shape(y, 1), shape(y, 2), 18, 2.15))), c.trousers, (v) => { const w = smooth(KNEE - 0.07, KNEE + 0.07, v.y); return [b.t, w, b.s, 1 - w] })
  s.add(sheet([[0.093, 0.056, 0.064], [0.092, 0.063, 0.071], [0.12, 0.0625, 0.0705], [0.124, 0.055, 0.063]].map(([y, w, d]) => ring(x, y, 0, w, d, 18, 2.15))), '#c9ab7c', only(b.s))
  // shoe: slices from heel to toe
  const slice = (z: number, w: number, top: number, low: number, n = 14): V3[] => [...Array(n)].map((_, i) => { const a = (i / n) * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a); return [x + side * 0.004 - power(sn, 0.8) * w, cs > 0 ? low + 0.02 + (top - low - 0.02) * power(cs, 0.8) : low + 0.02 + 0.02 * power(cs, 0.4), z] })
  s.add(sheet([[-0.085, 0.014, 0.085], [-0.078, 0.034, 0.1], [-0.045, 0.047, 0.118], [0, 0.05, 0.116], [0.05, 0.05, 0.092], [0.1, 0.053, 0.074], [0.145, 0.05, 0.062], [0.176, 0.036, 0.05], [0.19, 0.014, 0.036]].map(([z, w, t]) => slice(z, w, t, 0.014))), c.shoe, only(b.f))
  s.add(sheet([[-0.09, 0.016], [-0.082, 0.038], [-0.04, 0.051], [0.05, 0.053], [0.1, 0.057], [0.15, 0.053], [0.182, 0.038], [0.196, 0.015]].map(([z, w]) => slice(z, w, 0.027, 0.0))), c.sole, only(b.f))
}

function pack(s: Skin) {
  const c = look, on = only(B.chest)
  s.add(softBox(0.3, 0.4, 0.15, 0.06, 3).translate(0, 1.66, -0.215), c.pack, on)
  s.add(softBox(0.315, 0.15, 0.17, 0.05, 3).translate(0, 1.83, -0.215), c.packDark, on)
  s.add(softBox(0.22, 0.17, 0.06, 0.028, 3).translate(0, 1.57, -0.3), c.packDark, on)
  s.add(softBox(0.026, 0.1, 0.014, 0.005).translate(-0.06, 1.775, -0.303), c.strap, on).add(softBox(0.026, 0.1, 0.014, 0.005).translate(0.06, 1.775, -0.303), c.strap, on)
  s.add(softBox(0.034, 0.026, 0.02, 0.005).translate(-0.06, 1.735, -0.305), c.buckle, on).add(softBox(0.034, 0.026, 0.02, 0.005).translate(0.06, 1.735, -0.305), c.buckle, on)
  const loop = (x: number, r: number) => [...Array(16)].map((_, i): V3 => [x, 1.955 + Math.cos((i / 16) * 6.2832) * r, -0.215 - Math.sin((i / 16) * 6.2832) * r])
  s.add(sheet([loop(-0.2, 0.03), loop(-0.195, 0.05), loop(-0.18, 0.056), loop(0.18, 0.056), loop(0.195, 0.05), loop(0.2, 0.03)]), c.roll, on)
  for (const x of [-0.1, 0.1]) s.add(sheet([loop(x - 0.012, 0.05), loop(x - 0.012, 0.0605), loop(x + 0.012, 0.0605), loop(x + 0.012, 0.05)]), c.strap, on)
  // straps over the shoulders
  for (const side of [-1, 1]) {
    const path: V3[] = [[0.14, 1.5, -0.14], [0.2, 1.52, -0.05], [0.2, 1.6, 0.068], [0.187, 1.72, 0.116], [0.176, 1.82, 0.094], [0.163, 1.895, 0.004], [0.145, 1.89, -0.09], [0.12, 1.83, -0.15]]
    const curve = new CatmullRomCurve3(path.map(([x, y, z]) => new Vector3(x * side, y, z))), loops = spread(0, 1, 28).map((t) => {
      const p = curve.getPoint(t), d = curve.getTangent(t), out = new Vector3(p.x * 0.8, 0.0, p.z).normalize().lerp(new Vector3(0, 1, 0), smooth(1.78, 1.9, p.y)).normalize(), w = new Vector3().crossVectors(d, out).normalize(), o = new Vector3().crossVectors(w, d).normalize()
      return [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b2]): V3 => { const q = p.clone().addScaledVector(w, a * 0.021).addScaledVector(o, b2 * 0.009); return [q.x, q.y, q.z] })
    })
    s.add(sheet(loops), c.strap, on)
  }
}

/* ---------- head ---------- */
// height, half width, face, back, squareness
const skull = table([[-0.2, 0.004, 0.1, -0.06, 2], [-0.195, 0.034, 0.118, -0.03, 2], [-0.172, 0.064, 0.126, 0.01, 2], [-0.135, 0.097, 0.125, 0.07, 2.05], [-0.09, 0.1225, 0.122, 0.115, 2.15], [-0.04, 0.1375, 0.118, 0.145, 2.25], [0.02, 0.1445, 0.12, 0.162, 2.3], [0.08, 0.1445, 0.124, 0.168, 2.2], [0.13, 0.133, 0.113, 0.158, 2.1], [0.17, 0.107, 0.086, 0.13, 2], [0.196, 0.064, 0.052, 0.082, 2], [0.206, 0.004, 0.004, 0.004, 2]])
const noseOut = (x: number, y: number) => 0.03 * Math.exp(-((x / (0.0125 + 0.05 * Math.max(0, 0.02 - y - 0.03))) ** 2)) * smooth(0.012, -0.058, y) * smooth(-0.078, -0.064, y)
const HC = new Vector3(0, 0.02, -0.02)

function head(s: Skin) {
  const c = look, on = only(B.head), put = (g: BufferGeometry) => g.translate(...HEAD)
  const ys = [-0.2, -0.197, -0.19, -0.18, -0.165, ...spread(-0.15, -0.082, 5), -0.077, -0.073, -0.069, -0.065, -0.061, -0.056, -0.05, ...spread(-0.04, 0.17, 12), 0.185, 0.196, 0.202, 0.206]
  const angles = [...spread(0, 0.36, 9), ...spread(0.44, Math.PI, 15)], all = [...angles, ...angles.slice(1, -1).reverse().map((a) => Math.PI * 2 - a)]
  const loops = ys.map((y) => all.map((a): V3 => {
    const e = 2 / skull(y, 4), sn = power(Math.sin(a), e), cs = power(Math.cos(a), e), x = skull(y, 1) * sn, f = skull(y, 2), b = skull(y, 3)
    return [x, y, cs > 0 ? f * cs + (Math.cos(a) > 0.5 ? noseOut(x, y) : 0) : (y < -0.13 ? b : b) * cs]
  }))
  // Shade falls across the face as if it were a simple egg, which keeps it clean from every side.
  const egg = (p: Vector3) => new Vector3(p.x / 0.021, (p.y - 0.0) / 0.075, (p.z + 0.03) / 0.024).normalize()
  s.add(put(sheet(loops, { outward: egg })), c.skin, on, (v) => {
    const x = v.x - HEAD[0], y = v.y - HEAD[1], z = v.z - HEAD[2]
    return z > -0.01 && y > -0.199 ? [0.5 + x / 0.4, 0.5 + y / 0.4, 1] : [0, 0, 0]
  })
  // ears
  for (const side of [-1, 1]) {
    const ear = (k: number, out: number): V3[] => [...Array(14)].map((_, i) => { const a = (i / 14) * Math.PI * 2, u = Math.sin(a), v = Math.cos(a); return [side * (0.136 + out), -0.024 + v * 0.046 * k + (v > 0 ? 0.004 : 0), -0.022 - side * u * (0.026 + 0.007 * v) * k - out * 0.55] })
    const g = sheet([ear(0.8, 0), ear(1, 0.012), ear(1.02, 0.02), ear(0.8, 0.026), ear(0.62, 0.019)])
    s.add(put(side > 0 ? g : g), (v) => (Math.abs(v.x) > 0.154 && Math.hypot(v.y - HEAD[1] + 0.02, v.z - HEAD[2] + 0.034) < 0.03 ? c.skinDark : c.skin), on)
  }
  hair(s, put)
  // glasses
  const fine = (): V3 => [0, 0, 3]
  const lens = [[190, 440], [262, 428], [330, 426], [400, 430], [458, 444], [470, 480], [466, 540], [444, 598], [396, 634], [330, 642], [258, 634], [206, 596], [186, 530], [182, 474]]
  const plane = (x: number) => 0.152 - 2.9 * x * x
  for (const side of [-1, 1]) {
    const pts = lens.map(([X, Y]) => { const x = side * ((500 - X) / 2500); return new Vector3(x, (500 - Y) / 2500, plane(x)) })
    s.add(put(new TubeGeometry(new CatmullRomCurve3(pts, true, 'centripetal'), 56, 0.0038, 6, true)), c.glasses, on, fine)
    s.add(put(strip([[side * 0.125, 0.018, plane(0.125)], [side * 0.137, 0.018, 0.088], [side * 0.15, 0.016, 0.03], [side * 0.152, 0.01, -0.02], [side * 0.15, -0.006, -0.05]], 0.0046)), c.glasses, on, fine)
  }
  s.add(put(strip([[-0.0135, 0.012, plane(0.0135)], [0, 0.017, 0.154], [0.0135, 0.012, plane(0.0135)]], 0.0042, 8)), c.glasses, on, fine)
}

/** A spot on the hair, from the head's middle: turn left or right of the face, tilt up, and height above the skull, in degrees and units. */
function crown(yaw: number, tilt: number, lift: number) {
  const a = (yaw * Math.PI) / 180, b = (tilt * Math.PI) / 180, d = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
  const r = 1 / Math.sqrt((d.x / 0.147) ** 2 + (d.y / (d.y > 0 ? 0.19 : 0.2)) ** 2 + (d.z / (d.z > 0 ? 0.146 : 0.152)) ** 2)
  return d.multiplyScalar(r + lift).add(HC)
}
type Lock = [path: V3[], width: number, thick: number]
function hair(s: Skin, put: (g: BufferGeometry) => BufferGeometry) {
  const on = only(B.head), plain = (): V3 => [0, 0.5, 2]
  // the cap underneath
  const line = table([[0, 47], [30, 44], [55, 36], [72, 20], [82, 2], [92, -4], [104, 2], [118, -22], [150, -38], [180, -41]])
  const cap = spread(-1, 1, 16).map((t) => spread(0, 1, 35).map((u): V3 => {
    const yaw = 180 - u * 360, low = line(Math.abs(yaw), 1), tilt = mix(low, 90, ((t + 1) / 2) ** 0.85), p = crown(yaw, tilt, t === -1 ? -0.022 : 0.012)
    return [p.x, p.y, p.z]
  }).slice(0, -1))
  s.add(put(sheet(cap.map((l) => [...l].reverse()))), look.hair, on, plain)
  const locks: Lock[] = [
    // the big sweep, from the parting on his right over to his left
    [[[-34, 47, 0.012], [-16, 49, 0.05], [10, 45, 0.062], [34, 34, 0.054], [50, 17, 0.03]], 0.05, 0.026],
    [[[-37, 54, 0.014], [-12, 58, 0.066], [22, 53, 0.078], [50, 37, 0.068], [66, 14, 0.036]], 0.056, 0.03],
    [[[-40, 62, 0.014], [-5, 69, 0.074], [40, 60, 0.082], [66, 40, 0.066], [80, 12, 0.03]], 0.058, 0.03],
    [[[-52, 70, 0.012], [0, 82, 0.07], [66, 68, 0.076], [84, 42, 0.058], [94, 12, 0.026]], 0.06, 0.03],
    [[[-80, 72, 0.012], [150, 86, 0.062], [108, 66, 0.068], [104, 40, 0.05], [110, 8, 0.022]], 0.06, 0.03],
    // strands over the forehead
    [[[-26, 47, 0.03], [-10, 40, 0.046], [2, 30, 0.036], [8, 21, 0.018]], 0.026, 0.014],
    [[[-4, 46, 0.045], [14, 38, 0.052], [28, 27, 0.04], [32, 15, 0.02]], 0.03, 0.015],
    [[[22, 44, 0.05], [40, 33, 0.05], [54, 18, 0.034], [58, 4, 0.018]], 0.03, 0.015],
    // the short side of the parting
    [[[-36, 50, 0.016], [-50, 44, 0.034], [-62, 30, 0.028], [-70, 14, 0.012]], 0.036, 0.018],
    [[[-40, 58, 0.016], [-62, 50, 0.04], [-78, 34, 0.032], [-86, 12, 0.012]], 0.044, 0.02],
    [[[-50, 68, 0.014], [-82, 58, 0.044], [-98, 38, 0.036], [-106, 12, 0.012]], 0.05, 0.022],
    // sideburns
    [[[-74, 24, 0.012], [-78, 8, 0.012], [-78, -8, 0.007], [-77, -20, 0.004]], 0.022, 0.009],
    [[[74, 24, 0.012], [78, 8, 0.012], [78, -8, 0.007], [77, -20, 0.004]], 0.022, 0.009],
  ]
  // the back of the head: long locks from the crown, then shorter ones that thin out towards the neck
  const j = (n: number) => Math.sin(n * 12.9898) * 0.5
  for (let i = 0; i < 8; i++) { const y = 104 + i * 21.5 + j(i) * 6; locks.push([[[y + 26, 80 + j(i) * 6, 0.03], [y + 12, 56, 0.05 + j(i + 3) * 0.012], [y, 28, 0.042], [y - 10 + j(i + 7) * 14, -2 + j(i + 1) * 14, 0.02]], 0.05 + j(i + 5) * 0.01, 0.026]) }
  for (let i = 0; i < 8; i++) { const y = 112 + i * 19.5 + j(i + 20) * 7; locks.push([[[y + 12, 34 + j(i) * 10, 0.016], [y + 5, 8, 0.024], [y - 3, -16, 0.015], [y - 10 + j(i + 9) * 10, -36 + j(i + 2) * 8, 0.004]], 0.038, 0.017]) }
  for (let i = 0; i < 9; i++) { const y = 134 + i * 11.6 + j(i + 40) * 6; locks.push([[[y + 4, -26, 0.006], [y, -40, 0.009], [y - 3 + j(i) * 6, -52 + j(i + 4) * 7, 0.003]], 0.02, 0.008]) }
  // a loose curl or two on top
  locks.push([[[-20, 74, 0.05], [10, 78, 0.092], [48, 66, 0.1], [70, 52, 0.098]], 0.03, 0.017], [[[-150, 80, 0.03], [170, 74, 0.075], [140, 58, 0.074], [126, 44, 0.07]], 0.03, 0.017])
  let odd = 0
  for (const [path, width, thick] of locks) {
    // Turns run the short way round.
    const pts: Vector3[] = []
    let last = path[0][0]
    for (const [yaw, tilt, lift] of path) { let y = yaw; while (y - last > 180) y -= 360; while (y - last < -180) y += 360; last = y; pts.push(crown(y, tilt, lift)) }
    const curve = new CatmullRomCurve3(pts), n = 13
    const loops = spread(0, 1, n).map((t) => {
      const p = curve.getPoint(t), d = curve.getTangent(t), out = p.clone().sub(HC), w = new Vector3().crossVectors(out, d).normalize(), o = new Vector3().crossVectors(d, w).normalize()
      const k = t < 0.32 ? mix(0.5, 1, smooth(0, 0.32, t)) : Math.max(0.03, 1 - ((t - 0.32) / 0.68) ** 2.1), kt = mix(0.6, 1, smooth(0, 0.3, t)) * Math.max(0.05, 1 - t ** 3)
      return [...Array(10)].map((_, i): V3 => { const a = (i / 10 + 0.5) * Math.PI * 2, q = p.clone().addScaledVector(w, Math.sin(a) * width * k).addScaledVector(o, power(Math.cos(a), 1.25) * thick * kt); return [q.x, q.y, q.z] })
    })
    s.add(put(sheet(loops)), odd++ % 2 ? look.hairLit : look.hair, on, (_v, [along, around]) => [along, around, 2])
  }
}

let shared: { skin: BufferGeometry } | null = null
const makeSkin = () => { const s = new Skin(); body(s); head(s); return s.done() }

export type Pose = {
  /** Steps taken, in full strides. Left foot leads. */
  stride: number
  /** Length of one stride, two steps, in world units. */
  length: number
  /** 0 standing, 1 walking. */
  walk: number
  /** 0 walking, 1 running. */
  run?: number
  time: number
  wave: number
  /** Shows something with an open hand, on his own right (negative) or left (positive). */
  show: number
  /** Turn and tip of the head, in radians. */
  look: [number, number]
  /** Ground height at each foot, relative to where he stands. */
  under?: (side: number, forward: number) => number
}

export function makeGuide(faceMap: Texture | null, shadows = true) {
  shared ??= { skin: makeSkin() }
  const bone = (parent: Bone | null, at: V3, from: V3 = [0, 0, 0]) => {
    const b = new Bone()
    b.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2])
    parent?.add(b)
    return b
  }
  const bones: Bone[] = [], H: V3 = [0, HIP, 0], C: V3 = [0, CHEST, 0], N: V3 = [0, 2.02, -0.004]
  bones[B.hips] = bone(null, H)
  bones[B.chest] = bone(bones[B.hips], C, H)
  bones[B.head] = bone(bones[B.chest], N, C)
  const arms = [-1, 1].map((s) => {
    const at: V3 = [SHOULDER[0] * s, SHOULDER[1], SHOULDER[2]], el: V3 = [at[0], ELBOW, at[2]], wr: V3 = [at[0], WRIST, at[2]], kn: V3 = [at[0], 1.1, at[2]]
    const upper = bone(bones[B.chest], at, C), fore = bone(upper, el, at), hand = bone(fore, wr, el), fing = bone(hand, kn, wr), i = s > 0 ? B.armL : B.armR
    ;[upper, fore, hand, fing].forEach((b, k) => (bones[i + k] = b))
    return { s, upper, fore, hand, fing }
  })
  const legs = [-1, 1].map((s) => {
    const at: V3 = [HIP_X * s, HIP - 0.02, 0], kn: V3 = [at[0], KNEE, 0], an: V3 = [at[0], ANKLE, 0]
    const top = bone(bones[B.hips], at, H), low = bone(top, kn, at), foot = bone(low, an, kn), i = s > 0 ? B.legL : B.legR
    ;[top, low, foot].forEach((b, k) => (bones[i + k] = b))
    return { s, top, low, foot }
  })
  let source: { value: Texture | null } = { value: faceMap }
  const root = new Group(), map: { value: Texture | null } = { value: faceMap }, frame = { value: 0 }, mood = { value: 0 }
  const mesh = new SkinnedMesh(shared.skin, cel({ face: { map: { get value() { return source.value } } as typeof map, frame, mood }, cut: 0.02, soft: 0.012, glow: 0.05 }))
  root.add(bones[B.hips])
  root.updateMatrixWorld(true)
  const skeleton = new Skeleton(bones), ink = new SkinnedMesh(shared.skin, inkLine(1.1, '#2a1c2a', 0.16, 'guide'))
  for (const m of [mesh, ink]) { root.add(m); m.bind(skeleton, m.matrixWorld); m.frustumCulled = false }
  mesh.castShadow = shadows
  const [hips, chest, head2] = bones

  function pose(p: Pose) {
    const w = p.walk, run = (p.run ?? 0) * w, cyc = (v: number) => v - Math.floor(v), breath = Math.sin(p.time * 1.7), turn = p.stride * Math.PI * 2
    const bob = w * mix(0.022, 0.05, run) * Math.cos(turn * 2 - run * 0.9) - w * 0.03 + (1 - w) * breath * 0.003
    const feet = legs.map(({ s }) => {
      const u = cyc(p.stride + (s > 0 ? 0.5 : 0)), stance = mix(0.58, 0.44, run), half = (p.length * stance) / 2
      // On the ground the foot stays put while he passes over it. Then it swings ahead.
      const on = u < stance, t = on ? u / stance : (u - stance) / (1 - stance)
      const z = on ? mix(half, -half, t) : mix(-half, half, smooth(0, 1, t))
      const lift = on ? 0 : Math.sin(t * Math.PI) ** 1.2 * mix(0.12, 0.3, run)
      const pitch = on ? mix(-0.32, 0, smooth(0, 0.16, t)) + smooth(0.66, 1, t) * 0.62 : mix(0.85, -0.32, smooth(0, 0.85, t))
      const forward = z * w + (1 - w) * (s > 0 ? 0.045 : -0.03)
      return { forward, height: lift * w + (p.under?.(s, forward) ?? 0), pitch: pitch * w }
    })
    const drop = Math.min(0, feet[0].height, feet[1].height)
    hips.position.set(0.014 * w * Math.sin(turn) + (1 - w) * 0.012, HIP + bob + drop, 0)
    hips.rotation.set(0.02 * w, 0.14 * w * Math.cos(turn), 0.03 * w * Math.sin(turn) + (1 - w) * (0.018 + 0.006 * Math.sin(p.time * 0.8)))
    legs.forEach((leg, i) => {
      const f = feet[i], heel = Math.max(0, f.pitch) * 0.1
      // Two-bone reach from hip to ankle.
      const y = hips.position.y - 0.02 + hips.rotation.z * leg.s * HIP_X - (ANKLE + f.height + heel), z = f.forward - Math.max(0, f.pitch) * 0.04
      const d = Math.min(THIGH + SHIN - 0.002, Math.hypot(y, z)), aim = Math.atan2(z, y)
      const bend = Math.acos(clamp((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d), -1, 1)), knee = Math.PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - d * d) / (2 * THIGH * SHIN), -1, 1))
      leg.top.rotation.set(-(aim + bend) - hips.rotation.x, -hips.rotation.y + (1 - w) * leg.s * 0.1, -hips.rotation.z + leg.s * (1 - w) * 0.035)
      leg.low.rotation.x = knee
      leg.foot.rotation.set(aim + bend - knee + f.pitch, leg.s * 0.08, -leg.s * (1 - w) * 0.035)
    })
    const swing = Math.sin(turn + 1.35)
    chest.rotation.set((0.045 + 0.13 * run) * w + (1 - w) * 0.006 * breath, -0.24 * w * Math.cos(turn), -hips.rotation.z * 1.3)
    arms.forEach(({ s, upper, fore, hand, fing }) => {
      const raise = s > 0 ? 0 : p.wave, showing = clamp(p.show * s), rest = (1 - raise) * (1 - showing)
      const x = -s * swing * mix(0.5, 0.72, run) * w + (1 - w) * 0.03, z = s * (0.115 + 0.012 * breath * (1 - w)), bend = -(0.3 + 0.95 * run) * w - 0.14 - Math.max(0, s * swing) * 0.4 * w
      upper.rotation.set(mix(mix(x, -0.62, showing), -0.5, raise), mix(0, s * 0.35, showing), mix(mix(z, s * 0.82, showing), s * 0.74, raise))
      fore.rotation.set(mix(mix(bend, -0.75, showing), -0.4, raise), mix(0, s * 0.7, showing), mix(0, s * (2.05 + 0.26 * Math.sin(p.time * 6.5)), raise))
      hand.rotation.set(0, mix(mix(s * 0.25, s * 2.2, showing), s * 1.4, raise), mix(mix(0, s * -0.1, showing), s * 0.12 * Math.sin(p.time * 6.5 - 0.7), raise))
      fing.rotation.set(0, 0, -s * mix(0.05, 0.42, rest))
    })
    head2.rotation.set(p.look[1] - chest.rotation.x * 0.8 + (1 - w) * 0.012 * Math.sin(p.time * 0.9), p.look[0] - chest.rotation.y - hips.rotation.y, 0.06 * p.wave - chest.rotation.z - hips.rotation.z + 0.02 * Math.sin(p.time * 0.6) * (1 - w))
    mood.value = p.wave > 0.4 ? 1 : 0
    // a blink every few seconds, now and then a double one
    const t = p.time % 3.7, at = (t0: number) => (t > t0 && t < t0 + 0.17 ? (t > t0 + 0.04 && t < t0 + 0.12 ? 2 : 1) : 0)
    frame.value = p.time ? at(3.3) || (Math.floor(p.time / 3.7) % 3 === 1 ? at(3.52) : 0) : 0
  }
  return { root, pose, height: 2.5, follow: (s: { value: Texture | null }) => void (source = s) }
}
