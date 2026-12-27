// Ground, road, water, plants, sky and mountains, all in the drawn look.
import {
  BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshDepthMaterial, Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Kit } from './kit'
import { tint } from './palette'
import { altitude, clamp, END, groundY, LAKE, mix, noise, ROAD, roadX, smooth, STOPS_AT, type V3 } from './route'
import { cel, light, wind } from './toon'

/** The painted pictures. They arrive a moment after the scene is built. */
export const pictures: Record<'leaf' | 'clouds' | 'face', { value: Texture | null }> = { leaf: { value: null }, clouds: { value: null }, face: { value: null } }

/** The paint for things built from bricks. */
export const paint = cel()

export function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const speckle = /* glsl */ `
  float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }`

/* ---------- ground and road ---------- */
const ACROSS = [-84, -66, -52, -42, -34, -28, -23, -19, -15.6, -12.8, -10.4, -8.4, -6.7, -5.2, -4, -3, -2.2, -1.5, -0.75, 0, 0.75, 1.5, 2.2, 3, 4, 5.2, 6.7, 8.4, 10.4, 12.8, 15.6, 19, 23, 28, 34, 42, 52, 66, 84]
export function makeGround() {
  const group = new Group(), gap = 1.3, first = 42, last = -226, rows = Math.round((first - last) / gap), n = ACROSS.length
  const a = new Color(), b = new Color(), CHUNK = 24
  const mat = cel({
    cut: 0.3, soft: 0.05, glow: 0.05, key: 'ground',
    uniforms: Object.fromEntries((['dirt', 'dirt2', 'dirt3', 'rock', 'sand', 'snow'] as const).map((k, i) => [`c_${k}`, { value: new Color(['#dcae74', '#c4925a', '#ecc48c', '#a59f9a', '#f0dca6', '#fbfdff'][i]) }])),
    vertexHead: 'attribute vec3 grassB; attribute vec4 lay; varying vec3 vB, vG; varying vec4 vLay;',
    vertex: 'vB = grassB; vLay = lay; vG = position;',
    colourHead: `varying vec3 vB, vG; varying vec4 vLay; uniform vec3 c_dirt, c_dirt2, c_dirt3, c_rock, c_sand, c_snow; ${speckle}`,
    colour: /* glsl */ `
      vec2 g = vG.xz; float close = 1. - smoothstep(12., 42., length(vViewPosition));
      float strokes = vn(vec2(g.x * 2.6 + g.y * .7, g.y * 1. - g.x * .35));
      float v = vn(g * .15) * .62 + vn(g * .43 + 3.) * .38 + (strokes - .5) * .26 * (.35 + .65 * close);
      vec3 c = mix(vB, vColor.rgb, smoothstep(.42, .455, v));
      c = mix(c, vColor.rgb * vec3(1.14, 1.1, .9), smoothstep(.62, .655, v));
      float straw = vn(vec2(g.x * 13. + g.y * 2., g.y * 3.4));
      c *= 1. + close * (.1 * smoothstep(.74, .78, straw) - .1 * smoothstep(.26, .22, straw));
      c = mix(c, c_rock * (.86 + .22 * step(.5, strokes)), smoothstep(.46, .52, vLay.y + (strokes - .5) * .5));
      c = mix(c, c_sand, smoothstep(.46, .5, vLay.z + (vn(g * 1.1) - .5) * .35));
      c = mix(c, c_snow, smoothstep(.48, .52, vLay.w + (vn(g * .7) - .5) * .7));
      float du = abs(vLay.x) + (vn(g * 1.5) - .5) * .46 + (vn(g * 5.) - .5) * .2 * close;
      vec3 d = mix(c_dirt, c_dirt2, .75 * smoothstep(.56, .59, vn(g * vec2(.8, .42) + 7.) + (vn(g * 3.) - .5) * .25));
      d = mix(d, c_dirt3, .8 * (1. - smoothstep(.15, .18, abs(abs(vLay.x) - .56) + (vn(g * 1.9) - .5) * .2)));
      d = mix(d, c_dirt2 * .92, close * smoothstep(.83, .85, vn(g * 7.)));
      d = mix(d, c_dirt3 * 1.05, close * smoothstep(.86, .88, vn(g * 8.3 + 11.)));
      c = mix(c, mix(vB, c_dirt2, .35) * .86, 1. - smoothstep(1.5, 1.54, du));
      c = mix(c, d, 1. - smoothstep(1.3, 1.33, du));
      diffuseColor.rgb = c;`,
  })
  for (let r0 = 0; r0 < rows; r0 += CHUNK) {
    const pos: number[] = [], nor: number[] = [], ca: number[] = [], cb: number[] = [], lay: number[] = [], ix: number[] = [], here = Math.min(rows, r0 + CHUNK) - r0
    for (let r = 0; r <= here; r++) {
      const z = first - (r0 + r) * gap
      tint('grass', z, a)
      tint('grass2', z, b)
      for (let i = 0; i < n; i++) {
        const u = ACROSS[i], x = roadX(z) + u, y = groundY(x, z), e = 0.35, dx = (groundY(x + e, z) - groundY(x - e, z)) / (2 * e), dz = (groundY(x, z + e) - groundY(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz)
        pos.push(x, y, z)
        nor.push(-dx / l, 1 / l, -dz / l)
        ca.push(a.r, a.g, a.b)
        cb.push(b.r, b.g, b.b)
        const up = altitude(z), far = Math.abs(u) > 2.4 ? 1 : 0
        lay.push(z < END - 5 ? 9 : u, far * smooth(0.84, 0.7, 1 / l) * smooth(0.4, 0.7, up + 0.1) * 1.1, smooth(0.42, -0.05, y - LAKE.y) * smooth(LAKE.r + 5, LAKE.r + 1, Math.hypot(x - LAKE.x, z - LAKE.z)) * 1.1, 0)
        if (r < here && i < n - 1) { const p = r * n + i; ix.push(p, p + 1, p + n, p + 1, p + n + 1, p + n) }
      }
    }
    const g = new BufferGeometry()
    ;(['position', 'normal', 'color', 'grassB'] as const).forEach((k, i) => g.setAttribute(k, new Float32BufferAttribute([pos, nor, ca, cb][i], 3)))
    g.setAttribute('lay', new Float32BufferAttribute(lay, 4))
    g.setIndex(ix)
    const m = new Mesh(g, mat)
    m.receiveShadow = true
    group.add(m)
  }
  group.add(lake())
  return group
}
function lake() {
  const g = new PlaneGeometry(2 * LAKE.r + 10, 2 * LAKE.r + 10, 28, 28).rotateX(-Math.PI / 2), p = g.getAttribute('position'), deep = new Float32Array(p.count), white = new Float32Array(p.count * 3).fill(1)
  for (let i = 0; i < p.count; i++) deep[i] = LAKE.y - groundY(p.getX(i) + LAKE.x, p.getZ(i) + LAKE.z)
  g.setAttribute('deep', new BufferAttribute(deep, 1))
  g.setAttribute('color', new BufferAttribute(white, 3))
  const m = new Mesh(g, cel({
    cut: -1.2, glow: 0, key: 'lake', uniforms: { w1: { value: new Color('#3f9fdf') }, w2: { value: new Color('#6fc8f0') }, w3: { value: new Color('#2a7fc8') } },
    vertexHead: 'attribute float deep; varying float vDeep; varying vec3 vG;', vertex: 'vDeep = deep; vG = position;',
    colourHead: `varying float vDeep; varying vec3 vG; uniform vec3 w1, w2, w3; ${speckle}`,
    colour: /* glsl */ `
      vec2 g = vG.xz; float a = vn(vec2(g.x * .35 + uTime * .05, g.y * 1.1)) * .6 + vn(vec2(g.x * .9 - uTime * .08, g.y * 2.6)) * .4;
      vec3 c = mix(w3, w1, smoothstep(.36, .4, a)); c = mix(c, w2, smoothstep(.56, .6, a));
      c = mix(c, w2, smoothstep(.5, .1, vDeep));
      c = mix(c, vec3(1.), smoothstep(.79, .81, vn(vec2(g.x * 1.3 + uTime * .25, g.y * 6.)) * .75 + a * .3));
      float shore = vDeep + (vn(g * 1.4 + uTime * .15) - .5) * .22;
      c = mix(c, vec3(1.), smoothstep(.02, .0, abs(shore - .13) - .035) * .9);
      diffuseColor.rgb = c;`,
  }))
  m.position.set(LAKE.x, LAKE.y, LAKE.z)
  m.receiveShadow = true
  return m
}

/* ---------- plants and stones ---------- */
const leafy = {
  head: 'attribute vec2 corner, leafUv; varying vec2 vLeaf;',
  sway: 'vLeaf = leafUv; { vec3 o = vec3(0.); vec2 w = windAt(o); }',
}
/** Leaves always face the visitor, so a tree is round and fluffy from every side. Trunks share the paint, and stay put. */
const leafVertex = (s: string) => s
  .replace('#include <project_vertex>', /* glsl */ `
    float big = 1.;
    #ifdef USE_INSTANCING
      vec3 root = instanceMatrix[3].xyz; big = length(instanceMatrix[1].xyz);
      vec2 blow = windAt(root + transformed * .6) * .035 * max(0., transformed.y - .4); transformed.xz += blow;
    #endif
    #include <project_vertex>
    mvPosition.xy += corner * big;
    gl_Position = projectionMatrix * mvPosition;`)
let leafPaint: ReturnType<typeof cel> | null = null, leafDepth: MeshDepthMaterial | null = null
function leaves() {
  if (leafPaint) return leafPaint
  leafPaint = cel({
    cut: 0.12, soft: 0.05, glow: 0.12, key: 'leaf', uniforms: { uLeaf: pictures.leaf }, side: DoubleSide,
    vertexHead: leafy.head, vertex: 'vLeaf = leafUv;', colourHead: 'varying vec2 vLeaf; uniform sampler2D uLeaf;',
    colour: 'if (vLeaf.x >= 0.) { vec4 lf = texture2D(uLeaf, vLeaf); if (lf.a < .42) discard; diffuseColor.rgb *= mix(.62, 1.16, smoothstep(.66, 1., lf.r)); }',
  })
  const was = leafPaint.onBeforeCompile
  leafPaint.onBeforeCompile = (s, r) => {
    was(s, r)
    s.vertexShader = leafVertex(s.vertexShader)
    // The leaf's own direction counts, not the side of the card that shows.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
  }
  leafDepth = new MeshDepthMaterial({ side: DoubleSide })
  leafDepth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLeaf: pictures.leaf, uTime: light.time })
    s.vertexShader = leafVertex(s.vertexShader.replace('#include <common>', `#include <common>\n${wind}\n${leafy.head}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leafUv;'))
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeaf; uniform sampler2D uLeaf;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vLeaf.x >= 0. && texture2D(uLeaf, vLeaf).a < .42) discard;')
  }
  return leafPaint
}
/** Gives plain shapes the two extra marks that leaves carry. */
const solid = (g: BufferGeometry) => {
  const n = g.getAttribute('position').count
  g.deleteAttribute('lean')
  g.setAttribute('corner', new BufferAttribute(new Float32Array(n * 2), 2))
  g.setAttribute('leafUv', new BufferAttribute(new Float32Array(n * 2).fill(-1), 2))
  return g
}
type Clump = [x: number, y: number, z: number, r: number]
type Tones = [dark: string, mid: string, bright: string]
function foliage(clumps: Clump[], tones: Tones, each: number, seed: number, size = 1) {
  const rnd = seeded(seed), pos: number[] = [], nor: number[] = [], colr: number[] = [], cor: number[] = [], uv: number[] = []
  const lowest = Math.min(...clumps.map((c) => c[1] - c[3])), highest = Math.max(...clumps.map((c) => c[1] + c[3])), mid = clumps.reduce((a, c) => [a[0] + c[0] / clumps.length, a[1] + c[1] / clumps.length, a[2] + c[2] / clumps.length], [0, 0, 0])
  const [d, m, b] = tones.map((t) => new Color(t)), c = new Color(), dir = new Vector3(), all = new Vector3()
  for (const [x, y, z, r] of clumps) {
    const count = Math.round(each * (r > 0.8 ? 1.2 : 1))
    for (let i = 0; i < count; i++) {
      const h = 1 - ((i + 0.5) / count) * 1.72, a = i * 2.39996 + rnd() * 0.5, f = Math.sqrt(1 - h * h)
      dir.set(Math.cos(a) * f, h, Math.sin(a) * f)
      const p = [x + dir.x * r * 0.74, y + dir.y * r * 0.7, z + dir.z * r * 0.74]
      all.set(p[0] - mid[0], (p[1] - mid[1]) * 0.9, p[2] - mid[2]).normalize()
      const q = dir.clone().multiplyScalar(0.62).add(all.multiplyScalar(0.5)).normalize(), t = clamp((p[1] - lowest) / (highest - lowest) + (rnd() - 0.5) * 0.34)
      if (t < 0.5) c.copy(d).lerp(m, t * 2)
      else c.copy(m).lerp(b, t * 2 - 1)
      const s = r * mix(0.62, 0.86, rnd()) * size, turn = rnd() * 6.283, cs = Math.cos(turn) * s, sn = Math.sin(turn) * s
      for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        pos.push(p[0], p[1], p[2])
        nor.push(q.x, q.y, q.z)
        colr.push(c.r, c.g, c.b)
        cor.push(cx * cs - cy * sn, cx * sn + cy * cs)
        uv.push((cx + 1) / 2, (cy + 1) / 2)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new Float32BufferAttribute(colr, 3))
  g.setAttribute('corner', new Float32BufferAttribute(cor, 2))
  g.setAttribute('leafUv', new Float32BufferAttribute(uv, 2))
  return g
}
const wood = (make: (k: Kit) => void) => { const k = new Kit(false); make(k); return solid(k.done()) }
const roundTree = (tones: Tones, seed: number, trunk = '#8a6244') => () => {
  const r = seeded(seed + 5), j = () => (r() - 0.5) * 0.3
  return mergeGeometries([
    wood((k) => k.tube(0.1, 0.21, 1.9, trunk, [0.02, 0.85, 0], [0, 0, 0.05], 7).tube(0.05, 0.09, 1.0, trunk, [0.32, 1.75, 0.05], [0.1, 0, -0.75], 5).tube(0.045, 0.08, 0.9, trunk, [-0.28, 1.65, 0], [0, 0, 0.7], 5)),
    foliage([[j(), 2.75 + j(), 0, 1.02], [0.82, 2.25 + j(), 0.2, 0.74], [-0.8, 2.3 + j(), -0.05, 0.78], [0.12, 2.2, 0.74, 0.66], [0.1, 2.35, -0.72, 0.66], [0.35 + j(), 3.4, -0.05, 0.62], [-0.42, 3.15 + j(), 0.2, 0.58]], tones, 13, seed),
  ])!
}
const tallTree = (tones: Tones, seed: number) => () => mergeGeometries([
  wood((k) => {
    k.tube(0.07, 0.13, 3.0, '#f1ede4', [0, 1.4, 0], [0, 0, 0.03], 7)
    for (const [y, a] of [[0.5, 0], [0.9, 1.9], [1.35, 0.6], [1.7, 2.6], [2.1, 1.2]]) k.box(0.1, 0.045, 0.06, '#4b4541', [Math.sin(a) * 0.09, y, Math.abs(Math.cos(a)) * 0.09])
  }),
  foliage([[0, 2.6, 0, 0.62], [0.35, 3.1, 0.1, 0.52], [-0.32, 3.2, 0, 0.52], [0.02, 3.8, 0, 0.56], [0, 4.35, 0, 0.36], [0.05, 3.3, 0.4, 0.42]], tones, 11, seed),
])!
const bush = (tones: Tones, seed: number) => () => foliage([[0, 0.34, 0, 0.46], [0.42, 0.24, 0.1, 0.34], [-0.4, 0.26, 0, 0.36]], tones, 9, seed)
/** Layered skirts of needles with a ragged hem. */
const pine = (tones: Tones) => () => {
  const pos: number[] = [], nor: number[] = [], colr: number[] = [], [d, m, b] = tones.map((t) => new Color(t)), N = 13
  ;[[0.7, 1.25, 1.5], [1.35, 1.06, 1.45], [1.98, 0.86, 1.35], [2.6, 0.64, 1.25], [3.2, 0.42, 1.1]].forEach(([y, r, h], k) => {
    const pt = (i: number): V3 => { const a = (i / (N * 2)) * Math.PI * 2 + k * 0.7, q = i % 2 ? 0.76 : 1; return [Math.sin(a) * r * q, y + (i % 2 ? 0.2 : -0.06) * r, Math.cos(a) * r * q] }, tip: V3 = [0, y + h, 0]
    for (let i = 0; i < N * 2; i++) {
      const p = pt(i), q = pt(i + 1)
      for (const [v, c] of [[p, i % 2 ? m : b], [q, i % 2 ? b : m], [tip, d]] as [V3, Color][]) { pos.push(...v); const l = Math.hypot(v[0], v[2]) || 1, f = v === tip ? 0 : 1; nor.push((v[0] / l) * 0.86 * f, f ? 0.5 : 1, (v[2] / l) * 0.86 * f); colr.push(c.r, c.g, c.b) }
      // the dark underside
      pos.push(...q, ...p, 0, y + 0.3, 0)
      for (let j = 0; j < 3; j++) { nor.push(0, -1, 0); colr.push(d.r * 0.7, d.g * 0.7, d.b * 0.8) }
    }
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setAttribute('color', new Float32BufferAttribute(colr, 3))
  return mergeGeometries([wood((k) => k.tube(0.12, 0.17, 0.9, '#77543a', [0, 0.35, 0], undefined, 6)), solid(g)])!
}
const stone = () => solid(new Kit().ball(0.5, '#b9b0a0', [0, 0.18, 0], [1.15, 0.72, 0.9], 1).ball(0.26, '#cbc3b3', [0.45, 0.08, 0.2], [1, 0.8, 1], 1).done())
const sheetOf = (make: (tri: (a: V3, b: V3, c: V3, ca: Color, cc: Color) => void) => void) => {
  const pos: number[] = [], colr: number[] = []
  make((a, b, c, ca, cc) => { pos.push(...a, ...b, ...c); colr.push(ca.r, ca.g, ca.b, ca.r, ca.g, ca.b, cc.r, cc.g, cc.b) })
  const g = new BufferGeometry(), n = pos.length / 3
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute([...Array(n)].flatMap(() => [0, 1, 0]), 3))
  g.setAttribute('color', new Float32BufferAttribute(colr, 3))
  return solid(g)
}
const blade = (tri: (a: V3, b: V3, c: V3, ca: Color, cc: Color) => void, x: number, z: number, a: number, h: number, w: number, lean: number, low: Color, high: Color) => {
  const cx = Math.cos(a) * w, cz = Math.sin(a) * w, dx = Math.sin(a) * lean, dz = -Math.cos(a) * lean, m = low.clone().lerp(high, 0.55)
  const p: V3 = [x - cx, 0, z - cz], q: V3 = [x + cx, 0, z + cz], r: V3 = [x - cx * 0.7 + dx * 0.35, h * 0.55, z - cz * 0.7 + dz * 0.35], s: V3 = [x + cx * 0.7 + dx * 0.35, h * 0.55, z + cz * 0.7 + dz * 0.35], t: V3 = [x + dx, h, z + dz]
  tri(p, q, r, low, m)
  tri(r, q, s, m, m)
  tri(r, s, t, m, high)
}
/** Grass takes its colour from the ground it stands on. */
const grass = (tall: number, seed: number) => () => sheetOf((tri) => {
  const r = seeded(seed), low = new Color(0.72, 0.74, 0.8), high = new Color(1.22, 1.2, 1.0)
  for (let i = 0; i < 8; i++) blade(tri, (r() - 0.5) * 0.34, (r() - 0.5) * 0.24, r() * 6.3, tall * mix(0.6, 1.15, r()), 0.022, (r() - 0.5) * 0.3, low, high)
})
const flower = (petal: string, heart = '#ffd23f', kind = 5) => () => sheetOf((tri) => {
  const green = new Color('#4d9a3d'), P = new Color(petal), D = P.clone().multiplyScalar(0.86), Q = new Color(heart)
  ;[[0, 0, 0.36, 1], [0.24, 0.1, 0.27, 0.85], [-0.2, 0.17, 0.31, 0.9], [0.06, -0.22, 0.24, 0.8]].forEach(([x, z, h, s], n) => {
    blade(tri, x, z, n * 1.3, h + 0.02, 0.012, 0.02, green, green)
    blade(tri, x, z, n * 2.1 + 1, h * 0.6, 0.02, 0.14, green, green)
    const tip = 0.07 * s, up = (d: number, a: number): V3 => [x + 0.02 + Math.sin(a) * d, h + 0.01 + d * 0.28 + Math.cos(a) * d * -0.42, z + Math.cos(a) * d]
    for (let i = 0; i < kind; i++) { const a = (i / kind) * 6.283, w = 2.2 / kind; tri(up(0.008, a), up(tip * 1.05, a - w * 0.5), up(tip * 1.05, a + w * 0.5), i % 2 ? P : D, P); tri(up(tip * 1.05, a + w * 0.5), up(tip * 1.05, a - w * 0.5), up(tip * 1.42, a), P, P) }
    for (let i = 0; i < 5; i++) { const lift = (v: V3): V3 => [v[0], v[1] + 0.012, v[2] + 0.004]; tri(lift(up(0, 0)), lift(up(0.026 * s, i * 1.257)), lift(up(0.026 * s, (i + 1) * 1.257)), Q, Q) }
  })
})
const wheat = () => sheetOf((tri) => {
  const r = seeded(4), low = new Color('#c99a3c'), high = new Color('#ffdd72')
  for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 0.5, z = (r() - 0.5) * 0.4, a = r() * 6.3, h = mix(0.7, 0.95, r()); blade(tri, x, z, a, h, 0.014, 0.08, low, high); for (let j = 0; j < 3; j++) blade(tri, x + Math.sin(a) * 0.06, z, a + j * 1.05, h + 0.12, 0.04, 0.1, high, high) }
})

type Plant = { make: () => BufferGeometry; size: [number, number]; near: number; far: number; from: number; to: number; count: number; tree?: boolean; low?: boolean; meadow?: boolean; hem?: number }
const GREEN: Tones = ['#3f8f3f', '#63b545', '#a6da58'], DEEP: Tones = ['#2f7a44', '#479c48', '#84c556'], LIME: Tones = ['#6aa53a', '#9ccb48', '#d3e96c'], PINK: Tones = ['#e58cb0', '#f7b4cc', '#ffe0ea'], ORANGE: Tones = ['#c9601f', '#ee9034', '#ffc65a'], RED: Tones = ['#a83a2b', '#dc5f36', '#f79a54'], GOLD: Tones = ['#c98f24', '#efc13d', '#ffe778']
const PLANTS: Plant[] = [
  { make: roundTree(GREEN, 11), size: [0.95, 1.55], near: 6, far: 46, from: 30, to: -72, count: 78, tree: true },
  { make: roundTree(DEEP, 23), size: [1, 1.8], near: 7.5, far: 54, from: 24, to: -92, count: 62, tree: true },
  { make: roundTree(PINK, 31, '#6b4a44'), size: [0.8, 1.2], near: 5, far: 20, from: 24, to: -36, count: 20, tree: true },
  { make: tallTree(LIME, 47), size: [0.9, 1.35], near: 5.4, far: 32, from: 20, to: -62, count: 34, tree: true },
  { make: roundTree(ORANGE, 53), size: [0.9, 1.5], near: 5.6, far: 44, from: -66, to: -108, count: 38, tree: true },
  { make: roundTree(RED, 61), size: [0.85, 1.4], near: 6, far: 42, from: -72, to: -110, count: 26, tree: true },
  { make: tallTree(GOLD, 71), size: [0.85, 1.35], near: 5.8, far: 42, from: -62, to: -108, count: 32, tree: true },
  { make: pine(['#1f5f4e', '#2f7f5a', '#58a866']), size: [0.95, 1.8], near: 6, far: 52, from: -88, to: -150, count: 90, tree: true },
  { make: pine(['#2a6b52', '#3f9160', '#74bd6b']), size: [0.75, 1.45], near: 10, far: 64, from: 10, to: -150, count: 60, tree: true },
  { make: bush(GREEN, 5), size: [0.8, 1.6], near: 3.2, far: 26, from: 24, to: -110, count: 80 },
  { make: bush(ORANGE, 9), size: [0.7, 1.3], near: 3.2, far: 22, from: -70, to: -116, count: 30 },
  { make: stone, size: [0.35, 1.4], near: 2.4, far: 34, from: 28, to: -186, count: 130 },
  { make: flower('#ffffff', '#ffd23f', 7), size: [0.9, 1.6], near: 1.9, far: 14, from: 26, to: -170, count: 190, low: true },
  { make: flower('#ff6f61', '#ffe08a'), size: [0.9, 1.5], near: 1.9, far: 12, from: 24, to: -60, count: 100, low: true },
  { make: flower('#8f7cf0', '#fff0a8'), size: [0.9, 1.5], near: 1.9, far: 13, from: 20, to: -46, count: 90, low: true },
  { make: flower('#ffd93b', '#f08a2c'), size: [0.9, 1.5], near: 1.9, far: 13, from: 26, to: -174, count: 130, low: true },
  { make: grass(0.34, 3), size: [0.8, 1.5], near: 1.55, far: 11, from: 28, to: -174, count: 5200, low: true, meadow: true, hem: 0.5 },
  { make: grass(0.52, 8), size: [0.9, 1.6], near: 2.4, far: 24, from: 28, to: -174, count: 2200, low: true, meadow: true },
  { make: wheat, size: [0.95, 1.3], near: 3.6, far: 14, from: -57, to: -84, count: 420, low: true },
]

/** Ground that has to stay clear for a landmark, or is under water. */
export function taken(x: number, z: number, room: number) {
  if (groundY(x, z) < LAKE.y + 0.16 && Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 6) return true
  const u = x - roadX(z)
  return STOPS_AT.some((s, i) => (i < 8 ? u > 0 && u < 11 + room && z < s.z + 4.5 + room * 2.5 && z > s.z - 9.5 : Math.hypot(u, z - s.z) < 9 + room))
}

const BAND = 44
export function makePlants(share = 1) {
  const bands = new Map<number, Group>(), o = new Object3D(), all = new Group(), shade = new Color(), g1 = new Color(), g2 = new Color(), mat = leaves()
  PLANTS.forEach((p, n) => {
    const rnd = seeded(101 + n * 977), spots = new Map<number, { m: Matrix4; c: Color }[]>(), count = p.low ? p.count * share : p.count
    for (let i = 0, tries = 0; i < count && tries < count * 12; tries++) {
      const z = mix(p.from, p.to, rnd()), side = rnd() < 0.5 ? -1 : 1, out = p.near + (p.far - p.near) * rnd() ** 1.7, x = roadX(z) + side * out
      if (p.low && Math.hypot(x - roadX(END) - 0.9, z - END + 2.6) < 5.6) continue
      if (p.meadow ? taken(x, z, -20) || (side > 0 && out < 9.5 && STOPS_AT.some((s, k) => k > 0 && k < 8 && z < s.z + 1.5 && z > s.z - 8.5 && out > 2.4)) : taken(x, z, p.tree ? 2 : 0)) continue
      // Nothing tall between the camera and the first view.
      if (p.tree && z > 2 && out < 9) continue
      // Clumps look planted by nature rather than sprinkled.
      const lot = noise(x * 0.12 + n * 5, z * 0.12)
      if (lot < (p.meadow ? 0.3 : p.low ? 0.42 : 0.34)) continue
      const s = mix(p.size[0], p.size[1], rnd()) * (p.hem ? 1 - 0.35 * smooth(p.near + 0.8, p.near, out) : 1)
      o.position.set(x, groundY(x, z) - 0.05 * s, z)
      o.rotation.set((rnd() - 0.5) * 0.08, rnd() * 6.3, (rnd() - 0.5) * 0.08)
      o.scale.setScalar(s)
      o.updateMatrix()
      if (p.meadow) shade.copy(tint('grass2', z, g2)).lerp(tint('grass', z, g1), smooth(0.35, 0.6, lot + (rnd() - 0.5) * 0.3))
      else { const k = 0.93 + 0.14 * rnd(); shade.setRGB(k, k, k * (0.95 + 0.1 * rnd())) }
      const band = Math.floor(-z / BAND)
      if (!spots.has(band)) spots.set(band, [])
      spots.get(band)!.push({ m: o.matrix.clone(), c: shade.clone() })
      i++
    }
    const g = p.make()
    spots.forEach((list, band) => {
      const m = new InstancedMesh(g, mat, list.length)
      list.forEach((t, i) => { m.setMatrixAt(i, t.m); m.setColorAt(i, t.c) })
      m.userData.tree = !!p.tree
      m.receiveShadow = !p.tree || true
      if (p.tree) m.customDepthMaterial = leafDepth!
      m.computeBoundingSphere()
      m.boundingSphere!.radius += 3
      if (!bands.has(band)) bands.set(band, new Group())
      bands.get(band)!.add(m)
    })
  })
  bands.forEach((g, band) => {
    g.userData.z = [-band * BAND, -(band + 1) * BAND]
    all.add(g)
  })
  let reach = 62
  return {
    group: all,
    /** Grass and flowers only close by, for devices that fall behind. */
    thin: () => void (reach = 34),
    /** Only what is near enough to be seen is drawn, and only what is near the guide casts shade. */
    update(eyeZ: number, guideZ: number) {
      for (const b of all.children) {
        const [a, z] = b.userData.z
        b.visible = z < eyeZ + 3 && a > eyeZ - 150
        for (const m of b.children) {
          if (!m.userData.tree) m.visible = a > eyeZ - reach
          m.castShadow = m.userData.tree && z < guideZ + 22 && a > guideZ - 26
        }
      }
    },
  }
}

/* ---------- sky ---------- */
export function makeSky() {
  const u = {
    top: { value: new Color() }, mid: { value: new Color() }, low: { value: new Color() }, haze: { value: new Color() }, eye: { value: new Vector3() }, high: { value: 0 }, uTime: light.time, uClouds: pictures.clouds,
    sun: { value: new Vector3(-0.5, 0.62, -1).normalize() },
  }
  const dome = new Mesh(new SphereGeometry(10, 48, 32), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: /* glsl */ `varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top, mid, low, haze, eye, sun; uniform float high, uTime; uniform sampler2D uClouds; varying vec3 d;
      ${speckle}
      float ln(float x, float k) { float i = floor(x), f = fract(x); return mix(h1(vec2(i, k)), h1(vec2(i + 1., k)), f); }
      float ridge(float x) { return ln(x, 1.7) * .64 + ln(x * 2.7 + 5., 4.2) * .24 + ln(x * 7.3, 9.) * .12; }
      // one range of mountains: how tall, how wide, and its colours in the light and in the shade
      void range(inout vec3 c, float a, float y, float shift, float often, float foot, float tall, vec3 lit, vec3 dark, float snow, float mist) {
        float x = a * often + shift, h = foot + tall * ridge(x);
        if (y > h) return;
        float down = (h - y) / tall, w = x + (ln(down * 9. + x * 1.3, 3.) - .5) * (.1 + .75 * down);
        float slope = ridge(w + .02) - ridge(w - .02), side = smoothstep(-.002, .002, slope);
        vec3 k = mix(dark, lit, side);
        float cap = snow - down * 1.1 - .34 * ln(x * 15., 2.) + .1;
        k = mix(k, mix(vec3(.66, .76, .95), vec3(1.), side), smoothstep(-.01, .015, cap));
        c = mix(k, haze, clamp(mist + .75 * smoothstep(foot + tall * .5, foot - .02, y), 0., 1.));
      }
      void cloud(inout vec3 c, float a, float y, float at, float foot, float wide, float cell, float go, float fade) {
        float x = (a - at - uTime * go) / wide, v = (y - foot) / (wide * .583);
        if (abs(x) > .5 || v < 0. || v > 1.) return;
        vec4 t = texture2D(uClouds, vec2((x + .5 + mod(cell, 2.)) * .5, (v + 1. - floor(cell / 2.)) * .5));
        c = mix(c, mix(t.rgb, haze, fade), t.a);
      }
      void main() {
        vec3 n = normalize(d); float y = n.y / max(.15, length(n.xz)), a = atan(n.x, -n.z), h = n.y;
        vec3 c = mix(low, mid, smoothstep(-.03, .2, h)); c = mix(c, top, smoothstep(.12, .66, h));
        float s = max(dot(n, sun), 0.);
        c += vec3(1., .96, .82) * (.30 * pow(s, 18.) + .12 * pow(s, 4.));
        // Big summer clouds stand behind the mountains; smaller ones drift higher up.
        float b = y + high * .06;
        cloud(c, a, b, -.78, .05, .74, 0., .0006, .12);
        cloud(c, a, b, .3, .05, .84, 1., .0004, .08);
        cloud(c, a, b, 1.15, .03, .8, 0., .0006, .12);
        cloud(c, a, b, -.2, .06, .5, 0., .0008, .2);
        cloud(c, a, y, -.44, .5, .5, 2., .0024, .0);
        cloud(c, a, y, .16, .62, .4, 3., .003, .0);
        cloud(c, a, y, .74, .5, .52, 2., .002, .0);
        cloud(c, a, y, -1.1, .4, .42, 3., .002, .1);
        if (b < .34) {
          float m = b + .012;
          range(c, a, m, eye.x * .002 + 3.3, 3.1, -.02, .25, vec3(.42, .6, .86), vec3(.27, .43, .74), .36, .12);
          range(c, a, m, eye.x * .004 + 9.4, 4.3, -.03, .15, vec3(.3, .58, .6), vec3(.17, .4, .52), 0., .08);
          range(c, a, m, eye.x * .007 + 21.7, 6.0, -.035, .085, vec3(.33, .62, .34), vec3(.16, .42, .32), 0., .04);
        }
        c = mix(c, haze, smoothstep(.0, -.05, b + high * .02));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  dome.renderOrder = 10
  dome.frustumCulled = false
  return {
    group: dome,
    update(eye: Vector3, z: number) {
      tint('top', z, u.top.value)
      tint('mid', z, u.mid.value)
      tint('low', z, u.low.value)
      tint('fog', z, u.haze.value)
      u.eye.value.copy(eye)
      u.high.value = altitude(z)
    },
  }
}

/** Clouds in the world itself: a white sea that lies below the visitor near the top. */
export function makeClouds() {
  const rnd = seeded(77), spots: { p: V3; s: number; cell: number }[] = []
  for (let i = 0; i < 44; i++) { const a = rnd() * 6.283, d = mix(34, 165, Math.sqrt(rnd())); spots.push({ p: [Math.cos(a) * d + roadX(-165), mix(6, 13, rnd()) - d * 0.05, -178 + Math.sin(a) * d * 0.8], s: mix(18, 40, rnd()), cell: Math.floor(rnd() * 2.4) }) }
  spots.sort((a, b) => a.p[2] - b.p[2])
  const g = new InstancedBufferGeometry(), quad = new PlaneGeometry(1, 1)
  g.index = quad.index
  g.setAttribute('position', quad.getAttribute('position'))
  g.setAttribute('uv', quad.getAttribute('uv'))
  g.setAttribute('at', new InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.p)), 3))
  g.setAttribute('look', new InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => [s.s, s.cell])), 2))
  g.instanceCount = spots.length
  const u = { uClouds: pictures.clouds, uTime: light.time, haze: { value: new Color() }, show: { value: 0 } }
  const mesh = new Mesh(g, new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: /* glsl */ `attribute vec3 at; attribute vec2 look; varying vec2 t; varying float far; uniform float uTime;
      void main() { t = vec2((uv.x + mod(look.y, 2.)) * .5, (uv.y + 1. - floor(look.y / 2.)) * .5); vec4 p = viewMatrix * vec4(at + vec3(sin(uTime * .05 + at.x) * 2., 0., 0.), 1.); far = -p.z; p.xy += position.xy * look.x * vec2(1., .583) + vec2(0., look.x * .1); gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */ `uniform sampler2D uClouds; uniform vec3 haze; uniform float show; varying vec2 t; varying float far;
      void main() { vec4 c = texture2D(uClouds, t); gl_FragColor = vec4(mix(c.rgb, haze, smoothstep(50., 260., far) * .55), c.a * show * smoothstep(12., 26., far));
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  return {
    mesh,
    update(z: number) {
      // The sea of clouds only rolls in once the valley is far behind.
      u.show.value = smooth(-112, -140, z)
      mesh.visible = u.show.value > 0.01
      tint('fog', z, u.haze.value)
    },
  }
}

/** A few petals or leaves drift by, always near the camera. */
export function makePetals(count = 46) {
  const rnd = seeded(9), g = new InstancedBufferGeometry(), shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute([0, -0.5, 0, 0.32, 0, 0.06, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -0.32, 0, 0.06], 3))
  g.setAttribute('position', shape.getAttribute('position'))
  g.setAttribute('seed', new InstancedBufferAttribute(new Float32Array([...Array(count * 4)].map(() => rnd())), 4))
  g.instanceCount = count
  const u = { uTime: light.time, eye: { value: new Vector3() }, hue: { value: new Color() } }
  const mesh = new Mesh(g, new ShaderMaterial({
    side: DoubleSide, uniforms: u, fog: false,
    vertexShader: /* glsl */ `attribute vec4 seed; uniform float uTime; uniform vec3 eye; varying float f;
      void main() {
        vec3 box = vec3(22., 9., 24.), go = vec3(.75 + seed.w * .5, -.42 - seed.w * .25, .35) * uTime, p = seed.xyz * box + go;
        p.x += sin(uTime * (.9 + seed.w) + seed.x * 40.) * .5; p = mod(p - eye, box) - box * vec3(.5, .55, 1.); p.z -= 1.5;
        float a = uTime * (1.4 + seed.w * 2.) + seed.y * 30., b = a * .7 + seed.x * 9., s = .075 + seed.w * .05;
        vec3 q = position * s; q = vec3(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a), q.z); q = vec3(q.x, q.y * cos(b) - q.z * sin(b), q.y * sin(b) + q.z * cos(b));
        f = .82 + .3 * abs(cos(b)); gl_Position = projectionMatrix * viewMatrix * vec4(eye + p + q, 1.);
      }`,
    fragmentShader: /* glsl */ `uniform vec3 hue; varying float f; void main() { gl_FragColor = vec4(min(hue * f, 1.), 1.);
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  return { mesh, update(eye: Vector3, z: number) { u.eye.value.copy(eye); tint('petal', z, u.hue.value) } }
}
export { clamp, ROAD }
