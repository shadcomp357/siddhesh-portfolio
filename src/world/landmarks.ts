// The places along the road. Each is built around its own origin, on level ground, facing the visitor (+z).
import { Group, Mesh, MeshBasicMaterial, TubeGeometry, CatmullRomCurve3, Vector3, type BufferGeometry } from 'three'
import { credentials, skills, work } from '../content'
import { icons } from '../icons'
import { Kit } from './kit'
import { seeded } from './land'
import { bookRow, CONCRETE, DARKWOOD, gable, glow, house, METAL, put, robot, solid, STEEL, WOOD, WOOD2 } from './props'
import { clamp, mix, smooth, type V3 } from './route'
import { symbol, word } from './symbols'

export type Landmark = {
  group: Group
  /** near: 0 far away, 1 when the guide has arrived. time: seconds. */
  update(near: number, time: number): void
}

/** Skills: a building site. Robots and a crane stack blocks that carry the technology symbols. */
export function workshop(): Landmark {
  const group = new Group(), k = new Kit()
  // floor boards and edge
  for (let i = 0; i < 9; i++) k.box(0.76, 0.14, 4.6, i % 2 ? WOOD : '#c59260', [-3.05 + i * 0.77, 0.07, 0])
  k.box(7.2, 0.2, 0.16, DARKWOOD, [0.03, 0.08, 2.34])
  // timber frame with a striped canvas roof behind
  for (const x of [-3.0, 0.1, 3.1]) k.box(0.2, 5.1, 0.2, WOOD2, [x, 2.55, -1.95]).box(0.2, 4.2, 0.2, WOOD2, [x, 2.1, -3.4])
  k.box(6.5, 0.2, 0.2, WOOD2, [0.05, 5.05, -1.95]).box(6.5, 0.18, 0.18, WOOD2, [0.05, 4.2, -3.4])
  for (let i = 0; i < 10; i++) k.box(0.68, 0.07, 2.5, i % 2 ? '#fff6e6' : '#e9573f', [-3.0 + i * 0.68, 4.86, -2.5], [0.53, 0, 0])
  for (let i = 0; i < 6; i++) k.box(6.3, 0.5, 0.08, i % 2 ? '#d9b183' : '#cfa371', [0.05, 0.45 + i * 0.52, -3.45])
  // tool board and shelf
  k.box(2.2, 1.2, 0.06, '#8fb7a0', [1.7, 2.6, -3.36]).box(0.08, 0.7, 0.05, DARKWOOD, [1.1, 2.6, -3.3]).box(0.36, 0.16, 0.08, METAL, [1.1, 2.98, -3.28]).ring(0.18, 0.04, '#e9573f', [1.75, 2.75, -3.3]).box(0.1, 0.8, 0.05, STEEL, [2.35, 2.6, -3.3], [0, 0, 0.3])
  // bits of the trade
  k.box(1.1, 0.1, 0.6, WOOD, [-3.0, 0.95, 1.5]).box(0.08, 0.95, 0.08, DARKWOOD, [-3.45, 0.55, 1.28], [0.12, 0, 0.1]).box(0.08, 0.95, 0.08, DARKWOOD, [-3.45, 0.55, 1.72], [-0.12, 0, 0.1]).box(0.08, 0.95, 0.08, DARKWOOD, [-2.55, 0.55, 1.28], [0.12, 0, -0.1]).box(0.08, 0.95, 0.08, DARKWOOD, [-2.55, 0.55, 1.72], [-0.12, 0, -0.1])
  k.block(0.5, 0.26, 0.3, '#d8443a', [-3.15, 1.14, 1.5], undefined, 0.05).box(0.26, 0.04, 0.06, '#3a3a3a', [-3.15, 1.31, 1.5]).tube(0.1, 0.1, 0.22, '#4aa3df', [-2.65, 1.11, 1.45], undefined, 10)
  k.cone(0.24, 0.62, '#f08a30', [2.95, 0.45, 1.95], undefined, 10).box(0.52, 0.06, 0.52, '#f08a30', [2.95, 0.17, 1.95]).tube(0.135, 0.17, 0.12, '#ffffff', [2.95, 0.47, 1.95], undefined, 10)
  k.block(1.0, 0.36, 0.5, '#d9b183', [-3.1, 0.32, -0.6], [0, 0.2, 0], 0.03).block(0.8, 0.36, 0.5, '#cfa371', [-3.05, 0.68, -0.62], [0, -0.1, 0], 0.03)
  // crane mast
  const cx = 3.35, cz = -0.5
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) k.box(0.08, 7.0, 0.08, '#f2b632', [cx + x, 3.5, cz + z])
  for (let i = 0; i < 13; i++) k.box(0.04, 0.68, 0.04, '#e0a01f', [cx, 0.45 + i * 0.53, cz + 0.2], [0, 0, i % 2 ? 0.78 : -0.78]).box(0.04, 0.68, 0.04, '#e0a01f', [cx - 0.2, 0.45 + i * 0.53, cz], [i % 2 ? 0.78 : -0.78, 0, 0])
  k.block(0.62, 0.62, 0.62, '#f2b632', [cx, 6.95, cz], undefined, 0.06).box(0.4, 0.3, 0.02, '#bfe6f7', [cx, 7.0, cz + 0.32]).box(1.2, 0.5, 0.5, CONCRETE, [cx, 0.3, cz])
  group.add(solid(k.done()))
  // jib, trolley, rope
  const jib = put(new Group(), [cx, 7.35, cz], group)
  const j = new Kit()
  j.box(5.2, 0.09, 0.09, '#f2b632', [-1.7, 0, 0.16]).box(5.2, 0.09, 0.09, '#f2b632', [-1.7, 0, -0.16]).box(5.0, 0.07, 0.07, '#f2b632', [-1.6, 0.36, 0]).tube(0.05, 0.05, 1.0, '#e0a01f', [0, 0.45, 0]).block(0.55, 0.5, 0.5, '#6f7b86', [1.05, -0.05, 0], undefined, 0.05)
  for (let i = 0; i < 11; i++) j.box(0.035, 0.52, 0.035, '#e0a01f', [-4.1 + i * 0.46, 0.18, 0.08], [0.2, 0, i % 2 ? 0.72 : -0.72])
  j.wire([[0, 0.92, 0], [-2.2, 0.62, 0], [-4.1, 0.36, 0]], 0.02, '#4a4a4a', 6)
  jib.add(solid(j.done()))
  const rope = put(solid(new Kit().box(0.035, 1, 0.035, '#4a4a4a', [0, -0.5, 0]).done(), false), [0, 0, 0], jib)
  const hook = put(solid(new Kit().block(0.24, 0.16, 0.16, '#d8443a', [0, 0, 0], undefined, 0.04).ring(0.09, 0.025, '#4a4a4a', [0, -0.15, 0]).done()), [0, 0, 0], jib)

  // the ten blocks, in rows of four, three, two and one
  const S = 1.02, colours: Record<string, [string, string]> = {
    servicenow: ['#0b3d4f', '#ffffff'], javascript: ['#f7df1e', '#2b2b2b'], html: ['#e8562f', '#ffffff'], css: ['#7247b5', '#ffffff'], react: ['#20303d', '#61dafb'],
    next: ['#f4f4f0', '#111111'], python: ['#3a7ab5', '#ffd94a'], git: ['#f05032', '#ffffff'], claudecode: ['#f3e4d3', '#d2693f'], mcp: ['#2f9e76', '#ffffff'],
  }
  const order = [...skills.items].reverse(), rows = [4, 3, 2, 1]
  const blocks: { m: Mesh; home: V3; i: number }[] = []
  let n = 0
  rows.forEach((count, row) => {
    for (let c = 0; c < count; c++) {
      const s = order[n], [face, mark] = colours[s.icon], b = new Kit()
      b.block(S, S, S, face, [0, 0, 0], undefined, 0.09)
      const wide = s.icon === 'servicenow'
      b.add(symbol(icons[s.icon], wide ? 0.98 : 0.62, 0.035), mark, { at: [0, 0, S / 2 - 0.005], bare: true }, true)
      const home: V3 = [(c - (count - 1) / 2) * (S + 0.05) - 0.45, 0.14 + S / 2 + row * (S + 0.015), 0.35]
      blocks.push({ m: put(solid(b.done()), home, group), home, i: n++ })
    }
  })
  // two robots at work
  const a = robot('#4aa3df', '#ffd34d'), b = robot('#f08a4b', '#ffffff')
  put(a.g, [-3.25, 0.14, 0.55], group).rotation.y = 0.9
  put(b.g, [2.35, 0.14, 1.45], group).rotation.y = -0.75
  const plank = put(solid(new Kit().block(0.42, 0.42, 0.42, '#ffd34d', [0, 0, 0], undefined, 0.05).done()), [0, 0.72, 0.5], a.g)

  return {
    group,
    update(near, time) {
      const t = near * 11.5
      blocks.forEach(({ m, home, i }) => {
        const last = i === 9, k = last ? smooth(8.6, 11.2, t) : clamp(t - i * 0.92)
        const drop = last ? (1 - k) * 1.9 : (1 - k) ** 2 * 2.6
        m.visible = last || k > 0.01
        m.position.set(home[0], home[1] + drop, home[2])
        m.scale.setScalar(last ? 1 : Math.min(1, 0.4 + k * 1.2))
        m.rotation.y = last ? (1 - k) * 0.5 * Math.sin(time * 0.9 + 1) : (1 - k) * 0.5
        if (last) {
          const up = 7.35, top = m.position.y + S / 2 + 0.32
          jib.rotation.y = 0.0
          hook.position.set(home[0] - cx, top - up, home[2] - cz)
          rope.position.set(home[0] - cx, 0, home[2] - cz)
          rope.scale.y = up - top
        }
      })
      a.arms.forEach((m) => (m.rotation.x = -1.35 + 0.08 * Math.sin(time * 2.2)))
      plank.position.y = 0.74 + 0.03 * Math.sin(time * 2.2)
      a.g.position.x = -3.25 + 0.12 * Math.sin(time * 0.7)
      b.arms[0].rotation.x = -1.2 + 0.7 * Math.max(0, Math.sin(time * 5))
      b.arms[1].rotation.x = -0.5
      a.g.children[0].rotation.z = 0.02 * Math.sin(time * 2.2)
    },
  }
}

/** Telecom Network Inventory: a small data center where three pieces of equipment slide into one shelf together. */
export function network(): Landmark {
  const group = new Group(), k = new Kit(), D = '#33415f', D2 = '#46587c'
  k.box(7.4, 0.24, 4.9, '#d6d1c6', [0, 0.12, 0]).box(7.0, 0.06, 4.5, '#bfc6cf', [0, 0.26, 0])
  for (let i = 0; i < 4; i++) k.box(0.03, 0.02, 4.4, '#a5aebb', [-2.1 + i * 1.4, 0.295, 0])
  // shell and roof
  k.box(6.8, 4.1, 0.22, D, [0, 2.3, -2.1]).box(0.22, 4.1, 3.2, D, [-3.3, 2.3, -0.6]).box(0.22, 4.1, 3.2, D, [3.3, 2.3, -0.6])
  k.box(7.6, 0.3, 4.1, '#f4f1ea', [0, 4.5, -0.35]).box(7.62, 0.12, 4.12, '#ee7b3c', [0, 4.32, -0.35])
  k.box(5.9, 0.72, 0.14, '#1f2b44', [0, 4.98, 1.55]).add(word('NETWORK INVENTORY', 0.4, 0.05), '#ffffff', { at: [0, 4.98, 1.61], bare: true }, true)
  for (const x of [-2.4, 2.4]) k.box(0.1, 0.5, 0.1, METAL, [x, 4.8, 1.45])
  k.box(1.1, 0.5, 0.9, '#dfe5ea', [-2.1, 4.9, -1.1]).tube(0.32, 0.32, 0.06, '#9aa7b3', [-2.1, 5.18, -1.1], undefined, 14)
  // side racks
  const lamps = [new Kit(), new Kit(), new Kit()], rnd = seeded(21)
  const rack = (x: number, w: number) => {
    k.block(w, 3.3, 1.05, '#202a3e', [x, 1.94, -1.35], undefined, 0.05)
    for (let r = 0; r < 9; r++) {
      const y = 0.62 + r * 0.335
      k.box(w - 0.18, 0.27, 0.06, r % 3 === 1 ? '#5f7396' : D2, [x, y, -0.82])
      for (let c = 0; c < 5; c++) lamps[Math.floor(rnd() * 3)].box(0.05, 0.05, 0.02, ['#64f0a8', '#64f0a8', '#ffd25e', '#6fd2ff'][Math.floor(rnd() * 4)], [x - w / 2 + 0.22 + c * 0.11, y, -0.78])
      k.box(w * 0.3, 0.04, 0.02, '#1b2436', [x + w * 0.2, y, -0.785])
    }
  }
  rack(-2.4, 1.25)
  rack(2.4, 1.25)
  // the open rack in the middle
  const S = 2.5, y0 = 1.62
  for (const x of [-S / 2, S / 2]) k.box(0.16, 3.5, 0.16, '#e9edf1', [x, 2.04, -0.3]).box(0.16, 3.5, 0.16, '#cfd6dd', [x, 2.04, -1.7])
  for (const y of [0.42, 1.52, 2.62, 3.72]) k.box(S + 0.1, 0.09, 1.56, '#e9edf1', [0, y, -1.0])
  for (const [y, tones] of [[0.98, ['#5f7396', '#46587c', '#5f7396', '#46587c']], [3.18, ['#46587c', '#5f7396', '#46587c', '#5f7396']]] as [number, string[]][])
    tones.forEach((c, i) => { k.block(0.54, 0.9, 1.3, c, [-0.87 + i * 0.58, y, -1.0], undefined, 0.03); for (let j = 0; j < 4; j++) lamps[(i + j) % 3].box(0.05, 0.05, 0.02, '#64f0a8', [-1.03 + i * 0.58 + j * 0.1, y + 0.32, -0.34]); k.box(0.36, 0.05, 0.02, '#263247', [-0.87 + i * 0.58, y - 0.1, -0.34]).box(0.36, 0.05, 0.02, '#263247', [-0.87 + i * 0.58, y - 0.24, -0.34]) })
  // cables on a tray
  k.box(6.4, 0.08, 0.5, METAL, [0, 3.98, -0.9])
  ;[['#ff7a59', -2.4, -0.9], ['#4cc3ff', -2.2, -0.3], ['#ffd25e', 2.3, 0.4], ['#7be08c', 2.5, 0.9]].forEach(([c, a, b], i) => k.wire([[a as number, 3.62, -0.82], [a as number, 3.95, -0.6], [mix(a as number, b as number, 0.5), 4.08, -0.55], [b as number, 3.95, -0.5], [b as number, 3.74, -0.3]], 0.035, c as string, 18 + i))
  // a telephone mast behind
  const mx = 3.3, mz = -3.6
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 6; i++) { const a = 0.62 - i * 0.085, b = 0.62 - (i + 1) * 0.085, m = (a + b) / 2; k.box(0.08, 1.52, 0.08, i % 2 ? '#ffffff' : '#e4513f', [mx + x * m, 0.75 + i * 1.5, mz + z * m], [z * 0.055, 0, -x * -0.055]) }
  for (let i = 0; i < 6; i++) { const a = 0.62 - i * 0.085; for (const z of [-1, 1]) k.box(a * 2.5, 0.05, 0.05, i % 2 ? '#ffffff' : '#e4513f', [mx, 0.75 + i * 1.5, mz + z * a], [0, 0, 0.75]) }
  for (const [x, y] of [[-0.42, 8.2], [0.42, 8.2], [0, 8.55]]) k.block(0.2, 0.9, 0.16, '#f4f7fa', [mx + x, y, mz + 0.24], undefined, 0.04)
  k.tube(0.42, 0.42, 0.14, '#ffffff', [mx - 0.35, 6.6, mz + 0.5], [Math.PI / 2, 0, 0.3], 18).tube(0.03, 0.03, 1.1, METAL, [mx, 9.3, mz])
  group.add(solid(k.done()))
  const beacon = put(glow(new Kit(false).ball(0.13, '#ff5a4e', [0, 0, 0]).done()), [mx, 9.9, mz], group)
  const blink = lamps.map((l) => { const m = glow(l.done()); group.add(m); return m })
  // three pieces, one change
  const units = [['#f28a3c', -0.79], ['#2fa7a0', 0], ['#e9bd3c', 0.79]].map(([c, x]) => {
    const u = new Kit().block(0.72, 0.84, 1.24, c as string, [0, 0, 0], undefined, 0.05).box(0.5, 0.3, 0.04, '#24324c', [0, 0.14, 0.62]).box(0.5, 0.05, 0.03, '#ffffff', [0, -0.16, 0.625]).box(0.5, 0.05, 0.03, '#ffffff', [0, -0.28, 0.625]).box(0.08, 0.3, 0.1, STEEL, [-0.29, -0.2, 0.66])
    return { m: put(solid(u.done()), [x as number, y0 + 0.47, 0], group), x: x as number }
  })
  const ok = put(glow(new Kit().box(S - 0.1, 0.07, 0.03, '#64f0a8', [0, 0, 0]).done()), [0, 1.52, -0.2], group)
  const a = robot('#4aa3df', '#ffd34d'), tablet = solid(new Kit().block(0.42, 0.3, 0.04, '#f4f7fa', [0, 0, 0], undefined, 0.03).box(0.34, 0.22, 0.02, '#4cc3ff', [0, 0, 0.025]).done())
  put(a.g, [-2.55, 0.29, 1.15], group).rotation.y = 0.75
  put(tablet, [0, 0.86, 0.5], a.g).rotation.x = -0.9
  return {
    group,
    update(near, time) {
      const t = smooth(0.18, 0.95, near)
      units.forEach(({ m, x }, i) => {
        const u = smooth(0.04 * i, 0.92 + 0.04 * i, t)
        m.position.set(mix(x * 1.5, x, smooth(0, 0.6, u)), y0 + 0.47 + (1 - u) * 0.5 + (u < 1 ? 0.03 * Math.sin(time * 3 + i) * (1 - u) : 0), mix(2.5, -1.0, smooth(0.35, 1, u)))
      })
      ok.visible = t > 0.97
      blink.forEach((m, i) => (m.visible = Math.sin(time * (2.1 + i * 1.3) + i * 2) > -0.72))
      beacon.visible = Math.sin(time * 3) > -0.2
      a.arms[0].rotation.x = -1.25
      a.arms[1].rotation.x = -1.2 + 0.16 * Math.max(0, Math.sin(time * 4))
    },
  }
}

/** Fiber orders: lines run from a street cabinet to small houses, and the windows light up. */
export function fiber(): Landmark {
  const group = new Group(), k = new Kit()
  const homes: [V3, number, string, string, V3][] = [[[-1.15, 0, -2.9], 0.22, '#fff3dc', '#e2574c', [2.1, 1.55, 2.1]], [[1.75, 0, -1.6], -0.06, '#fdf7ec', '#3f7fc4', [2.2, 1.5, 2.1]], [[4.3, 0, -3.9], -0.3, '#ffeccb', '#ee8b3a', [2.1, 1.7, 2.0]]]
  const lit = homes.map(([at, turn, wall, roof, size]) => { const w = house(k, at, turn, wall, roof, size), g = new Kit(); w(g); const m = glow(g.done()); group.add(m); return m })
  // the cabinet
  const hub: V3 = [-3.0, 0, 1.2]
  k.box(1.5, 0.16, 1.0, CONCRETE, [hub[0], 0.08, hub[2]]).block(1.15, 1.5, 0.62, '#4c9a8f', [hub[0], 0.92, hub[2]], undefined, 0.05).box(1.24, 0.1, 0.74, '#3b7d74', [hub[0], 1.7, hub[2]]).box(0.98, 1.24, 0.05, '#1f2f3a', [hub[0], 0.92, hub[2] + 0.3])
  k.block(0.07, 1.3, 0.56, '#5fb0a4', [hub[0] - 0.62, 0.92, hub[2] + 0.56], [0, -0.35, 0], 0.03)
  const ports = new Kit()
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) ports.box(0.07, 0.07, 0.03, ['#4cc3ff', '#64f0a8', '#ffb35e'][(r + c) % 3], [hub[0] - 0.36 + c * 0.145, 0.5 + r * 0.21, hub[2] + 0.34])
  group.add(glow(ports.done()))
  // cable drum, fence, letter boxes, a lamp
  const drum = new Kit()
  for (const z of [-0.36, 0.36]) drum.tube(0.66, 0.66, 0.09, WOOD, [0, 0, z], [Math.PI / 2, 0, 0], 20).tube(0.2, 0.2, 0.1, DARKWOOD, [0, 0, z * 1.04], [Math.PI / 2, 0, 0], 12)
  drum.tube(0.44, 0.44, 0.64, '#4cc3ff', [0, 0, 0], [Math.PI / 2, 0, 0], 20)
  for (let i = 0; i < 4; i++) drum.box(0.1, 1.1, 0.04, WOOD2, [0, 0, 0.42], [0, 0, (i * Math.PI) / 4])
  const reel = put(solid(drum.done()), [0.15, 0.66, 1.55], group)
  for (let i = 0; i < 9; i++) if (i !== 4) k.box(0.1, 0.56, 0.05, '#ffffff', [0.55 + i * 0.3, 0.28, 0.35]).cone(0.075, 0.1, '#ffffff', [0.55 + i * 0.3, 0.6, 0.35], undefined, 4)
  for (const x of [1.0, 2.5]) k.box(1.15, 0.06, 0.04, '#f0ece2', [x, 0.4, 0.32])
  k.box(0.07, 0.8, 0.07, DARKWOOD, [3.4, 0.4, 0.5]).block(0.24, 0.24, 0.42, '#e2574c', [3.4, 0.9, 0.5], undefined, 0.07)
  k.tube(0.05, 0.07, 2.9, '#3c4a5c', [-0.05, 1.45, -0.2], undefined, 8).block(0.3, 0.34, 0.3, '#fff3b8', [-0.05, 3.05, -0.2], undefined, 0.05).cone(0.28, 0.2, '#3c4a5c', [-0.05, 3.32, -0.2], undefined, 8)
  group.add(solid(k.done()))
  // the lines
  const flat = new MeshBasicMaterial({ vertexColors: true }), STEPS = 60, SIDES = 5
  const lines = homes.map(([[hx, , hz], turn, , , [w, , d]], i) => {
    const door: V3 = [hx + Math.sin(turn) * (d / 2 + 0.1) - Math.cos(turn) * w * 0.02, 0.16, hz + Math.cos(turn) * (d / 2 + 0.1)], c = ['#ff8a4a', '#35b8ff', '#ffd23f'][i]
    const via: V3[] = [[[-2.3, 0.1, 0.1], [-1.5, 0.08, -0.9]], [[-1.4, 0.1, 0.85], [0.2, 0.08, 0.72]], [[-1.2, 0.1, 1.5], [1.6, 0.08, 1.15], [3.7, 0.08, 0.1], [4.3, 0.08, -1.6]]][i] as V3[]
    const curve = new CatmullRomCurve3([[hub[0] + 0.5, 0.5, hub[2] + 0.1], [hub[0] + 0.78, 0.14, hub[2] + 0.05], ...via, door].map((p) => new Vector3(...(p as V3))))
    const tube = new Kit(false).add(new TubeGeometry(curve, STEPS, 0.055, SIDES), c, {}, false).done(), m = put(new Mesh(tube, flat), [0, 0, 0], group)
    const pulse = put(new Mesh(new Kit(false).ball(0.12, '#ffffff', [0, 0, 0]).done(), flat), [0, 0, 0], group)
    return { m, curve, pulse }
  })
  const r = robot('#f08a4b', '#4cc3ff')
  put(r.g, [1.05, 0, 1.75], group).rotation.y = -1.45
  return {
    group,
    update(near, time) {
      lines.forEach(({ m, curve, pulse }, i) => {
        const t = smooth(0.12 + i * 0.2, 0.52 + i * 0.22, near)
        m.geometry.setDrawRange(0, Math.floor(t * STEPS) * SIDES * 6)
        pulse.visible = t > 0.02
        curve.getPoint(t < 1 ? t : (time * 0.35 + i * 0.33) % 1, pulse.position)
        lit[i].visible = t > 0.985
      })
      const turn = smooth(0.1, 0.96, near)
      reel.rotation.z = -turn * 5
      reel.position.x = 0.15 + (1 - turn) * 1.0
      r.g.position.x = 1.15 + (1 - turn) * 1.0
      r.arms.forEach((m, i) => (m.rotation.x = -1.35 + 0.1 * Math.sin(time * 3 + i * 3) * (1 - turn)))
    },
  }
}

/** Knowledge Migration: loose pages go under an arch and come out as finished articles on a shelf. */
export function library(): Landmark {
  const group = new Group(), k = new Kit(), rnd = seeded(33), STONE = '#f1e6d0', STONE2 = '#d9c8a8'
  k.box(7.4, 0.2, 4.6, STONE2, [0, 0.1, -0.1]).box(6.9, 0.2, 3.4, STONE, [0, 0.3, -0.6])
  k.box(6.3, 3.6, 0.2, '#8a5f3f', [0, 2.2, -2.15])
  for (const x of [-3.0, -1.0, 1.0, 3.0]) k.tube(0.2, 0.24, 3.2, STONE, [x, 2.05, -0.95], undefined, 14).box(0.62, 0.18, 0.62, STONE2, [x, 0.5, -0.95]).box(0.6, 0.2, 0.6, STONE2, [x, 3.75, -0.95])
  k.box(6.9, 0.56, 1.7, STONE, [0, 4.12, -1.35]).add(word('KNOWLEDGE', 0.4, 0.05), '#a4562f', { at: [0, 4.12, -0.48], bare: true }, true)
  k.add(gable(7.1, 0.12, 1.15, 1.7), '#d9674a', { at: [0, 4.4, -1.35] }).add(gable(5.6, 0.1, 0.84, 0.1), STONE, { at: [0, 4.5, -0.5] }).ring(0.24, 0.05, '#f2b63c', [0, 4.86, -0.42])
  // shelves
  for (const x of [-2, 0, 2]) for (let r = 0; r < 4; r++) { k.box(1.7, 0.08, 0.5, WOOD, [x, 0.62 + r * 0.78, -1.85]); if (!(x === 2 && r < 2)) bookRow(k, x - 0.82, x + 0.82, 0.66 + r * 0.78, -1.85, 0.62, rnd) }
  // the belt with its arch
  k.box(6.1, 0.14, 0.86, '#3c4a5c', [0, 0.86, 0.85]).box(6.2, 0.18, 0.08, '#f2b63c', [0, 0.84, 1.3]).box(6.2, 0.18, 0.08, '#f2b63c', [0, 0.84, 0.4])
  for (const x of [-2.7, -0.9, 0.9, 2.7]) k.box(0.12, 0.8, 0.7, METAL, [x, 0.4, 0.85])
  k.block(0.9, 1.6, 0.3, '#2fa7a0', [0, 1.3, 0.22], undefined, 0.06).block(0.9, 1.6, 0.3, '#2fa7a0', [0, 1.3, 1.48], undefined, 0.06).block(0.98, 0.42, 1.6, '#37bdb4', [0, 2.2, 0.85], undefined, 0.08).box(0.5, 0.16, 0.04, '#ffffff', [0, 2.2, 1.66])
  // crates the pages come from
  k.box(0.9, 0.7, 0.8, WOOD, [-3.45, 0.55, 1.95], [0, 0.2, 0]).box(0.95, 0.1, 0.85, WOOD2, [-3.45, 0.86, 1.95], [0, 0.2, 0])
  for (let i = 0; i < 5; i++) k.box(0.5, 0.5, 0.02, i % 2 ? '#ffffff' : '#fdf3dd', [-3.6 + i * 0.08, 1.05 + (i % 3) * 0.06, 1.8 + i * 0.07], [-0.3 + i * 0.1, 0.3, (i - 2) * 0.12])
  group.add(solid(k.done()))
  const lamp = put(glow(new Kit().box(0.06, 0.7, 0.06, '#7ef0d2', [-0.47, 0, 0]).box(0.06, 0.7, 0.06, '#7ef0d2', [0.47, 0, 0]).done()), [0, 1.45, 1.6], group)
  const page = (i: number) => {
    const p = new Kit().box(0.5, 0.02, 0.62, '#ffffff', [0, 0, 0])
    if (i % 2) p.box(0.38, 0.02, 0.24, '#8fd0f0', [0, 0.012, -0.12]).box(0.1, 0.022, 0.1, '#f2b63c', [0.08, 0.016, -0.14]).box(0.36, 0.02, 0.03, '#a9b4c0', [0, 0.012, 0.1]).box(0.28, 0.02, 0.03, '#a9b4c0', [-0.04, 0.012, 0.19])
    else for (let r = 0; r < 5; r++) p.box(r === 4 ? 0.22 : 0.36, 0.02, 0.03, r ? '#a9b4c0' : '#e2574c', [r === 4 ? -0.07 : 0, 0.012, -0.2 + r * 0.095])
    return solid(p.done())
  }
  const tones = ['#e2574c', '#3f8fd0', '#f2b63c', '#4aa36c', '#8a63c2']
  const bookOf = (i: number) => solid(new Kit().block(0.5, 0.15, 0.62, tones[i % 5], [0, 0.075, 0], undefined, 0.025).box(0.46, 0.09, 0.6, '#fffdf4', [0.03, 0.075, 0.012]).box(0.24, 0.02, 0.16, '#ffffff', [0, 0.152, -0.05]).done())
  const N = 6, pages = [...Array(N)].map((_, i) => put(page(i), [0, 0, 0], group)), books = [...Array(N)].map((_, i) => put(bookOf(i), [0, 0, 0], group))
  // the finished pile grows on the empty shelf space beside the belt
  const pile = [...Array(9)].map((_, i) => { const m = put(bookOf(i + 2), [3.42 + 0.03 * Math.sin(i * 5), 0.2 + i * 0.155, 1.75], group); m.rotation.y = 0.12 * Math.sin(i * 7) + 0.3; return m })
  const a = robot('#f2b63c', '#e2574c'), b = robot('#4aa3df', '#ffd34d')
  put(a.g, [-3.0, 0.2, 2.35], group).rotation.y = 2.5
  put(b.g, [2.55, 0.2, 1.95], group).rotation.y = -2.7
  return {
    group,
    update(near, time) {
      const run = time * 0.32 + near * 3
      for (let i = 0; i < N; i++) {
        const u = (((run + i) / N) % 1 + 1) % 1, x = mix(-2.9, 2.9, u)
        pages[i].visible = x < 0
        books[i].visible = x >= 0
        for (const m of [pages[i], books[i]]) m.position.set(x, 0.95, 0.85), (m.rotation.y = 0.12 * Math.sin(i * 4))
      }
      pile.forEach((m, i) => { const t = clamp(near * 10 - 1 - i); m.visible = t > 0; m.position.y = 0.2 + i * 0.155 + (1 - t) * 0.5 })
      lamp.visible = Math.sin(time * 5) > -0.6
      a.arms.forEach((m, i) => (m.rotation.x = -1.1 + 0.4 * Math.sin(time * 2 + i)))
      b.arms.forEach((m) => (m.rotation.x = -1.2 + 0.3 * Math.sin(time * 1.8)))
    },
  }
}

/** Essay grader: a study desk under the trees. A robot marks the essay, and the report fills in. */
export function study(): Landmark {
  const group = new Group(), k = new Kit(), rnd = seeded(8)
  k.box(7.0, 0.14, 4.6, '#c98d5a', [0, 0.07, -0.2])
  for (let i = 0; i < 6; i++) k.box(7.0, 0.02, 0.03, '#a8703f', [0, 0.145, -2.1 + i * 0.76])
  k.tube(2.0, 2.0, 0.04, '#e9d8b4', [1.35, 0.16, 0.1], undefined, 28).tube(1.75, 1.75, 0.045, '#c9584b', [1.35, 0.17, 0.1], undefined, 28).tube(1.25, 1.25, 0.05, '#e9d8b4', [1.35, 0.175, 0.1], undefined, 28)
  // desk
  k.block(3.5, 0.16, 1.6, '#a9683f', [1.35, 1.42, 0], undefined, 0.05)
  for (const x of [-0.25, 2.95]) for (const z of [-0.62, 0.62]) k.box(0.15, 1.3, 0.15, '#8a5230', [x, 0.72, z])
  k.block(0.95, 0.9, 1.3, '#8a5230', [2.45, 0.95, 0], undefined, 0.03).box(0.76, 0.24, 0.05, '#b97a4c', [2.45, 1.18, 0.66]).box(0.76, 0.24, 0.05, '#b97a4c', [2.45, 0.86, 0.66]).ball(0.04, '#f2c14e', [2.45, 1.18, 0.72], undefined, 1).ball(0.04, '#f2c14e', [2.45, 0.86, 0.72], undefined, 1)
  // screen with the report
  k.block(1.9, 1.24, 0.1, '#2b3550', [1.2, 2.36, -0.35], [-0.08, 0, 0], 0.05).box(0.16, 0.4, 0.1, METAL, [1.2, 1.66, -0.4]).block(0.7, 0.06, 0.4, METAL, [1.2, 1.53, -0.36], undefined, 0.02)
  k.block(1.1, 0.05, 0.36, '#e6e9ee', [1.15, 1.53, 0.28], undefined, 0.02).block(0.16, 0.06, 0.24, '#e6e9ee', [1.98, 1.53, 0.3], undefined, 0.03)
  // lamp, pencils, books, cup
  k.tube(0.22, 0.26, 0.08, '#e2574c', [2.75, 1.54, -0.3], undefined, 16).tube(0.03, 0.03, 0.9, METAL, [2.85, 1.95, -0.3], [0, 0, -0.22], 8).tube(0.03, 0.03, 0.7, METAL, [2.68, 2.55, -0.3], [0, 0, 0.75], 8).cone(0.28, 0.36, '#e2574c', [2.38, 2.72, -0.3], [0, 0, -0.45], 16)
  k.tube(0.13, 0.12, 0.3, '#3f8fd0', [0.0, 1.65, 0.25], undefined, 12)
  ;['#f2b63c', '#e2574c', '#4aa36c'].forEach((c, i) => k.tube(0.025, 0.025, 0.46, c, [-0.03 + i * 0.04, 1.92, 0.25], [0.12 * (i - 1), 0, 0.16 * (i - 1)], 6))
  for (let i = 0; i < 4; i++) k.block(0.75 - i * 0.05, 0.14, 0.52, ['#3f8fd0', '#f2b63c', '#8a63c2', '#4aa36c'][i], [2.6, 1.57 + i * 0.145, 0.32], [0, 0.2 * (rnd() - 0.5), 0], 0.02)
  // the essay on its easel
  const ex = -1.95
  k.box(0.12, 4.2, 0.12, WOOD, [ex - 0.8, 2.0, -0.55], [0.1, 0, 0.09]).box(0.12, 4.2, 0.12, WOOD, [ex + 0.8, 2.0, -0.55], [0.1, 0, -0.09]).box(0.12, 4.1, 0.12, WOOD2, [ex, 1.95, -1.1], [-0.16, 0, 0]).box(2.3, 0.14, 0.34, WOOD, [ex, 1.0, -0.32])
  group.add(solid(k.done()))
  const sheet = put(new Group(), [ex, 2.55, -0.36], group), e = new Kit()
  sheet.rotation.x = -0.1
  e.block(2.2, 2.9, 0.06, '#fffdf6', [0, 0, 0], undefined, 0.02).box(1.0, 0.1, 0.02, '#3a4660', [-0.4, 1.2, 0.035])
  const len = [1.7, 1.5, 1.74, 1.2, 1.7, 1.6, 1.74, 0.9]
  len.forEach((l, i) => e.box(l, 0.055, 0.02, '#b3bac6', [-0.9 + l / 2, 0.86 - i * 0.24, 0.035]))
  sheet.add(solid(e.done()))
  const mark = (make: (m: Kit) => void) => { const m = new Kit(); make(m); return put(glow(m.done()), [0, 0, 0.055], sheet) }
  const tick = (x: number, y: number) => mark((m) => m.box(0.07, 0.17, 0.02, '#2f9e5a', [x - 0.07, y - 0.02, 0], [0, 0, 0.7]).box(0.07, 0.36, 0.02, '#2f9e5a', [x + 0.07, y + 0.05, 0], [0, 0, -0.55]))
  const marks = [mark((m) => m.box(1.2, 0.05, 0.02, '#e2574c', [-0.3, 0.56, 0], [0, 0, 0.01])), tick(0.86, 0.62), mark((m) => m.ring(0.17, 0.03, '#e2574c', [0.2, 0.14, 0])), tick(0.86, 0.02), mark((m) => m.box(0.8, 0.05, 0.02, '#e2574c', [-0.5, -0.4, 0], [0, 0, -0.01])), tick(0.86, -0.55), mark((m) => m.ring(0.36, 0.045, '#e2574c', [0.62, -1.06, 0]).add(word('A', 0.5, 0.02), '#e2574c', { at: [0.62, -1.06, 0], bare: true }, true))]
  // report bars
  const screen = put(new Group(), [1.2, 2.36, -0.29], group)
  screen.rotation.x = -0.08
  screen.add(glow(new Kit().box(1.72, 1.06, 0.01, '#f5f8ff', [0, 0, 0]).box(0.8, 0.08, 0.02, '#3a4660', [-0.38, 0.4, 0]).box(1.5, 0.03, 0.02, '#c6cedd', [0, -0.4, 0]).done()))
  const bars = [['#3f8fd0', 0.42], ['#4aa36c', 0.58], ['#f2b63c', 0.5], ['#e2574c', 0.66], ['#8a63c2', 0.72]].map(([c, h], i) => ({ h: h as number, m: put(glow(new Kit().box(0.2, 1, 0.02, c as string, [0, 0.5, 0]).done()), [-0.6 + i * 0.3, -0.38, 0.012], screen) }))
  // the marker
  const r = robot('#8a63c2', '#ffd34d')
  put(r.g, [ex + 1.42, 0.14, 0.55], group).rotation.y = -2.3
  k.box(0.7, 0.5, 0.6, WOOD, [ex + 1.42, 0.4, 0.55])
  const step = put(solid(new Kit().box(0.75, 0.46, 0.66, WOOD2, [0, 0.23, 0]).done()), [ex + 1.42, 0.14, 0.55], group)
  r.g.position.y = 0.6
  step.rotation.y = -0.2
  const pencil = put(solid(new Kit().tube(0.06, 0.06, 0.72, '#e2574c', [0, 0, 0], undefined, 6).cone(0.06, 0.16, '#f3d9ae', [0, 0.43, 0], undefined, 6).tube(0.062, 0.062, 0.1, '#ffffff', [0, -0.4, 0], undefined, 6).done()), [0, -0.62, 0.1], r.arms[1])
  pencil.rotation.x = 1.9
  return {
    group,
    update(near, time) {
      marks.forEach((m, i) => { const t = clamp(near * 9.5 - 1.2 - i); m.visible = t > 0; m.scale.setScalar(1 + (1 - t) * 0.12) })
      bars.forEach(({ m, h }, i) => (m.scale.y = Math.max(0.02, h * smooth(0.15 + i * 0.13, 0.42 + i * 0.13, near))))
      const busy = near > 0.05 && near < 0.95 ? 1 : 0.35
      r.arms[1].rotation.x = -1.75 + 0.35 * Math.sin(time * 5) * busy
      r.arms[1].rotation.z = 0.2 * Math.cos(time * 5) * busy
      r.arms[0].rotation.x = -0.3
      r.g.children[0].rotation.y = 0.05 * Math.sin(time * 1.2)
    },
  }
}

/** More on GitHub: a signpost with one arm per project, beside a camp. */
export function camp(): Landmark {
  const group = new Group(), k = new Kit(), names = (work.find((w) => w.projects)?.projects ?? []).map((c) => c.name)
  const px = -0.6
  k.tube(0.13, 0.17, 5.4, WOOD2, [px, 2.7, 0], undefined, 8).cone(0.24, 0.3, '#e2574c', [px, 5.5, 0], undefined, 8)
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.ball(0.26, i % 2 ? '#a39c92' : '#bab2a6', [px + Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36], [1, 0.75, 1], 1) }
  names.slice(0, 5).forEach((n, i) => {
    const s = i % 2 ? -1 : 1, y = 4.72 - i * 0.92, tone = ['#f2b63c', '#4aa3df', '#5fae5b', '#f08a4b', '#8a63c2'][i], g = word(n, 0.36, 0.04, true)
    g.computeBoundingBox()
    const w = g.boundingBox!.max.x - g.boundingBox!.min.x + 0.7
    k.group([px + s * 0.55, y, 0.2], [0, s * -0.1, s * (i % 3 ? 0.02 : -0.02)], () => {
      k.box(w, 0.62, 0.12, tone, [0, 0, 0]).add(gable(0.62, 0.001, 0.36, 0.12), tone, { at: [s * (w / 2), 0, 0], turn: [0, 0, -s * (Math.PI / 2)] })
      k.box(0.05, 0.05, 0.03, '#5a4030', [-s * 0.4, 0.22, 0.07]).box(0.05, 0.05, 0.03, '#5a4030', [-s * 0.4, -0.22, 0.07])
      k.add(g, '#ffffff', { at: [s * 0.04, 0, 0.055], bare: true }, true)
    })
  })
  // tent
  const tx = 3.0, tz = -1.6
  k.group([tx, 0, tz], [0, -0.35, 0], () => {
    for (const s of [-1, 1]) k.box(2.55, 0.06, 2.9, s > 0 ? '#ee7b3c' : '#f28c4c', [s * 0.82, 1.0, 0], [0, 0, -s * 0.9])
    k.add(gable(3.1, 0.001, 1.94, 0.05), '#d9612c', { at: [0, 0.02, -1.35] }).add(gable(1.0, 0.001, 1.5, 0.05), '#5a3426', { at: [0, 0.03, 1.36] })
    k.add(gable(3.1, 0.001, 1.94, 0.04), '#ffb27a', { at: [0, 0.02, 1.32] })
    k.tube(0.04, 0.04, 2.3, DARKWOOD, [0, 1.1, 1.46], undefined, 6)
    for (const s of [-1, 1]) k.wire([[s * 1.55, 0.6, 1.3], [s * 2.1, 0.02, 1.8]], 0.015, '#f4efe2', 2)
  })
  // fire ring, logs to sit on, a laptop
  const fx = 1.5, fz = 1.35
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.ball(0.17, i % 2 ? '#8f8a86' : '#a8a29c', [fx + Math.cos(a) * 0.5, 0.08, fz + Math.sin(a) * 0.5], [1, 0.8, 1], 1) }
  for (let i = 0; i < 4; i++) k.tube(0.07, 0.07, 0.8, DARKWOOD, [fx, 0.2, fz], [1.15, i * 0.8, 0], 6)
  k.tube(0.24, 0.24, 1.7, '#8f623f', [3.15, 0.24, 1.75], [0, 0.35, Math.PI / 2], 10).tube(0.18, 0.18, 1.72, '#d8ab74', [3.15, 0.24, 1.75], [0, 0.35, Math.PI / 2], 10)
  k.group([3.05, 0.5, 1.75], [0, -0.45, 0], () => k.box(0.74, 0.04, 0.5, '#c6d0d8', [0, 0, 0]).box(0.74, 0.5, 0.04, '#2b3550', [0, 0.26, -0.27], [-0.2, 0, 0]))
  group.add(solid(k.done()))
  const code = new Kit()
  ;[['#ff8a7a', 0.2, 0], ['#7ef0d2', 0.32, 0.06], ['#ffd25e', 0.26, 0.06], ['#8fd0ff', 0.36, 0.12], ['#7ef0d2', 0.18, 0]].forEach(([c, w, x], i) => code.box(w as number, 0.035, 0.01, c as string, [-0.28 + (x as number) + (w as number) / 2, 0.16 - i * 0.075, 0]))
  const lit = put(glow(code.done()), [3.05 + Math.sin(-0.45) * -0.23, 0.78, 1.75 + Math.cos(-0.45) * -0.23], group)
  lit.rotation.set(-0.2, -0.45, 0, 'YXZ')
  const flames = [['#ff7a2f', 0.34, 0.85], ['#ffb02e', 0.24, 0.62], ['#ffe27a', 0.14, 0.4]].map(([c, r, h]) => put(glow(new Kit(false).cone(r as number, h as number, c as string, [0, (h as number) / 2, 0], undefined, 9).done()), [fx, 0.16, fz], group))
  return {
    group,
    update(_near, time) {
      flames.forEach((m, i) => { m.scale.set(1 + 0.1 * Math.sin(time * 9 + i), 1 + 0.22 * Math.sin(time * 11 + i * 2) + 0.1 * Math.sin(time * 17), 1 + 0.1 * Math.cos(time * 8 + i)); m.rotation.y = time * (1 + i) })
    },
  }
}

/** Certifications and awards: banners on tall poles, and trophies on stone blocks. */
export function honours(): Landmark {
  const group = new Group(), k = new Kit(), GOLD = '#f5c23c', GOLD2 = '#d99a22'
  k.box(7.4, 0.22, 3.6, '#d3cabb', [0, 0.11, -0.4]).box(6.8, 0.22, 2.9, '#e6dfd2', [0, 0.33, -0.6])
  for (const x of [-3.0, 3.0]) k.tube(0.07, 0.09, 6.6, '#8a5f3f', [x, 3.6, -1.5], undefined, 8).ball(0.17, GOLD, [x, 7.0, -1.5], undefined, 1).box(1.72, 0.09, 0.09, '#8a5f3f', [x + (x < 0 ? 0.72 : -0.72), 6.45, -1.5])
  const stand = (x: number, z: number, w: number, h: number) => k.block(w, h, w, '#f4efe6', [x, 0.44 + h / 2, z], undefined, 0.05).box(w + 0.16, 0.14, w + 0.16, '#d3cabb', [x, 0.5, z]).box(w + 0.12, 0.1, w + 0.12, '#d3cabb', [x, 0.44 + h, z])
  stand(0, -0.75, 1.15, 1.9)
  stand(-1.55, -0.2, 0.95, 1.25)
  stand(1.55, -0.2, 0.95, 1.0)
  // the cup in the middle
  k.group([0, 2.39, -0.75], [0, 0, 0], () => {
    k.tube(0.3, 0.36, 0.16, '#5a4030', [0, 0.08, 0], undefined, 16).tube(0.07, 0.16, 0.34, GOLD2, [0, 0.33, 0], undefined, 12).add(cup(), GOLD, { at: [0, 0.48, 0] }, false)
    for (const s of [-1, 1]) k.ring(0.2, 0.045, GOLD, [s * 0.42, 0.88, 0], [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2], Math.PI)
    k.add(symbol(STAR, 0.44, 0.05), '#fff3c4', { at: [0, 0.88, 0.36], bare: true }, true)
  })
  // a star on the left, the graduation cap on the right
  k.group([-1.55, 1.74, -0.2], [0, 0.15, 0], () => k.tube(0.24, 0.3, 0.14, '#5a4030', [0, 0.07, 0], undefined, 16).tube(0.05, 0.05, 0.3, GOLD2, [0, 0.26, 0], undefined, 8).add(symbol(STAR, 0.98, 0.16), GOLD, { at: [0, 0.84, -0.08], bare: true }, true))
  k.group([1.55, 1.49, -0.2], [0, -0.3, 0], () => {
    k.tube(0.34, 0.36, 0.3, '#22304f', [0, 0.18, 0], undefined, 16).box(1.0, 0.07, 1.0, '#2c3c63', [0, 0.38, 0], [0, 0.6, 0]).ball(0.05, GOLD, [0, 0.44, 0], undefined, 1).wire([[0, 0.44, 0], [0.3, 0.44, 0.3], [0.48, 0.3, 0.42], [0.48, 0.05, 0.42]], 0.018, GOLD, 10).tube(0.045, 0.02, 0.16, GOLD, [0.48, 0, 0.42], [Math.PI, 0, 0], 8)
    k.tube(0.1, 0.1, 0.9, '#fffdf4', [-0.1, 0.1, 0.56], [0, 0.2, Math.PI / 2], 12).tube(0.108, 0.108, 0.12, '#e2574c', [-0.1, 0.1, 0.56], [0, 0.2, Math.PI / 2], 12)
  })
  // laurel hedges at the front corners
  for (const x of [-2.9, 2.9]) k.block(0.8, 0.5, 0.8, '#b98552', [x, 0.5, 0.75], undefined, 0.06).ball(0.5, '#5fae49', [x, 1.05, 0.75], [1, 0.95, 1], 2).ball(0.2, '#ff8fa8', [x - 0.25, 1.35, 1.0], undefined, 1).ball(0.17, '#ffd23f', [x + 0.25, 1.2, 1.12], undefined, 1)
  group.add(solid(k.done()))
  // banners: a row of strips that sway
  const banners = ([[-3.0, 'CSA', '#1f8a78', '#176b5d'], [3.0, 'CAD', '#d9553f', '#b2412e']] as const).map(([x, text, tone, dark]) => {
    const g = put(new Group(), [x + (x < 0 ? 0.74 : -0.74), 6.4, -1.5], group), b = new Kit()
    b.box(1.45, 2.9, 0.05, tone, [0, -1.45, 0]).add(gable(1.45, 0.001, 0.5, 0.05), tone, { at: [0, -2.9, 0], turn: [0, 0, Math.PI] }).box(1.45, 0.12, 0.06, GOLD, [0, -0.1, 0]).box(0.07, 2.9, 0.06, dark, [-0.66, -1.45, 0]).box(0.07, 2.9, 0.06, dark, [0.66, -1.45, 0])
    b.add(word(text, 0.56, 0.03), '#ffffff', { at: [0, -1.95, 0.02], bare: true }, true).add(symbol(STAR, 0.8, 0.03), GOLD, { at: [0, -0.95, 0.02], bare: true }, true)
    g.add(solid(b.done()))
    return g
  })
  // bunting between the poles
  const flags = new Kit(), tones = ['#f2b63c', '#4aa3df', '#e2574c', '#5fae5b', '#f08a4b']
  const string = (t: number): V3 => [mix(-3.0, 3.0, t), 6.85 - Math.sin(t * Math.PI) * 0.95, -1.46]
  flags.wire([0, 0.25, 0.5, 0.75, 1].map(string), 0.018, '#f4efe2', 20)
  for (let i = 1; i < 14; i++) { const p = string(i / 14); flags.add(gable(0.3, 0.001, 0.36, 0.02), tones[i % 5], { at: [p[0], p[1], p[2]], turn: [0, 0, Math.PI] }) }
  group.add(solid(flags.done(), false))
  const shine = put(glow(new Kit().box(0.05, 0.5, 0.01, '#ffffff', [0, 0, 0]).box(0.5, 0.05, 0.01, '#ffffff', [0, 0, 0]).done()), [0.3, 3.62, -0.3], group)
  void credentials
  return {
    group,
    update(near, time) {
      banners.forEach((g, i) => { g.rotation.x = 0.05 * Math.sin(time * 1.3 + i) + 0.03; g.rotation.z = 0.02 * Math.sin(time * 1.7 + i * 2); g.scale.y = smooth(0.1 + i * 0.15, 0.7 + i * 0.15, near) * 0.94 + 0.06 })
      const s = Math.max(0, Math.sin(time * 2.2)) ** 3
      shine.scale.setScalar(Math.max(0.01, s))
      shine.rotation.z = time * 0.6
    },
  }
}
const STAR = 'M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7l-6.4 3.5L7 14.1 1.7 9.1l7.2-.9z'
function cup(): BufferGeometry {
  return new Kit(false).tube(0.4, 0.14, 0.62, '#ffffff', [0, 0.4, 0], undefined, 18).tube(0.45, 0.42, 0.09, '#ffffff', [0, 0.74, 0], undefined, 18).done()
}

/** The hilltop: a viewing deck with a telephone box, where the road ends. */
export function summit(): Landmark {
  const group = new Group(), k = new Kit(), RED = '#df4a3c', RED2 = '#b93629'
  // deck with a railing towards the view
  for (let i = 0; i < 13; i++) { const z = -3.4 + i * 0.46, half = Math.sqrt(Math.max(0.2, 1 - ((z + 0.6) / 3.6) ** 2)) * 4.4; k.box(half * 2, 0.16, 0.44, i % 2 ? WOOD : '#c59260', [0, 0.02, z]) }
  for (let i = 0; i <= 12; i++) { const a = mix(-1.45, 1.45, i / 12), x = Math.sin(a) * 4.3, z = -0.6 - Math.cos(a) * 3.0; k.box(0.13, 1.1, 0.13, WOOD2, [x, 0.6, z]); if (i < 12) { const b = mix(-1.45, 1.45, (i + 1) / 12), x2 = Math.sin(b) * 4.3, z2 = -0.6 - Math.cos(b) * 3.0, l = Math.hypot(x2 - x, z2 - z); for (const y of [0.62, 1.12]) k.box(l + 0.06, 0.09, 0.09, WOOD, [(x + x2) / 2, y, (z + z2) / 2], [0, -Math.atan2(z2 - z, x2 - x), 0]) } }
  // the telephone box
  const bx = 2.35, bz = -0.9
  k.group([bx, 0.1, bz], [0, -0.42, 0], () => {
    k.box(1.36, 0.16, 1.36, '#8f8a86', [0, 0.08, 0])
    for (const x of [-0.56, 0.56]) for (const z of [-0.56, 0.56]) k.box(0.14, 2.7, 0.14, RED, [x, 1.5, z])
    k.box(1.3, 0.42, 1.3, RED, [0, 2.86, 0]).box(1.1, 0.24, 0.05, '#fffaf0', [0, 2.86, 0.66]).add(word('CALL ME', 0.2, 0.02), RED2, { at: [0, 2.86, 0.685], bare: true }, true)
    k.box(1.16, 0.12, 1.16, RED2, [0, 3.12, 0]).box(0.86, 0.12, 0.86, RED, [0, 3.24, 0]).box(0.5, 0.1, 0.5, RED2, [0, 3.34, 0])
    k.box(1.0, 0.44, 0.06, RED, [0, 0.38, 0.56]).box(0.06, 0.44, 1.0, RED, [-0.56, 0.38, 0]).box(0.06, 0.44, 1.0, RED, [0.56, 0.38, 0]).box(1.0, 2.6, 0.06, '#f4d9c8', [0, 1.45, -0.56])
    for (const y of [1.05, 1.55, 2.05]) k.box(1.0, 0.05, 0.05, RED, [0, y, 0.56]).box(0.05, 0.05, 1.0, RED, [-0.56, y, 0]).box(0.05, 0.05, 1.0, RED, [0.56, y, 0])
    for (const x of [-0.2, 0.2]) k.box(0.05, 2.0, 0.05, RED, [x, 1.6, 0.56])
    k.block(0.56, 0.78, 0.2, '#2b3550', [0, 1.62, -0.42], undefined, 0.05).box(0.3, 0.26, 0.03, '#f2c14e', [0.06, 1.62, -0.31])
  })
  // telescope, bench and a flag
  k.group([-2.75, 0.1, -1.9], [0, 0.35, 0], () => {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; k.tube(0.035, 0.045, 1.35, DARKWOOD, [Math.sin(a) * 0.24, 0.62, Math.cos(a) * 0.24], [-Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], 6) }
    k.tube(0.14, 0.1, 1.1, '#f2c14e', [0, 1.45, -0.05], [-1.25, 0, 0], 14).tube(0.16, 0.16, 0.12, '#5a4030', [0, 1.62, -0.56], [-1.25, 0, 0], 14).tube(0.08, 0.08, 0.26, '#5a4030', [0, 1.26, 0.52], [-1.25, 0, 0], 12)
  })
  k.tube(0.06, 0.08, 4.9, '#fffaf0', [0.6, 2.45, -3.3], undefined, 8).ball(0.14, '#f5c23c', [0.6, 4.95, -3.3], undefined, 1)
  group.add(solid(k.done()))
  const bell = put(glow(new Kit(false).ball(0.12, '#fff0a8', [0, 0, 0]).done()), [bx, 3.6, bz], group)
  const rings = [0, 1, 2].map(() => put(new Mesh(new Kit(false).ring(1, 0.035, '#ffffff', [0, 0, 0]).done(), new MeshBasicMaterial({ color: '#fff6c8', transparent: true, depthWrite: false })), [bx, 3.6, bz], group))
  // a long pennant in links, so it can wave
  const links2 = [...Array(7)].map((_, i) => { const h = 1.05 - i * 0.13; return put(solid(new Kit().box(0.36, h, 0.03, i % 2 ? '#ee7b3c' : '#f5934f', [0.18, 0, 0]).done()), [0, 0, 0], group) })
  return {
    group,
    update(near, time) {
      let x = 0.65, z = -3.3
      links2.forEach((m, i) => { const a = Math.sin(time * 3 - i * 0.75) * (0.1 + i * 0.07); m.position.set(x, 4.3 - i * 0.015, z); m.rotation.y = a; x += Math.cos(a) * 0.35; z -= Math.sin(a) * 0.35 })
      const ring = smooth(0.6, 1, near)
      rings.forEach((m, i) => { const t = (time * 0.45 + i / 3) % 1; m.scale.setScalar(0.2 + t * 1.5); (m.material as MeshBasicMaterial).opacity = (1 - t) * 0.75 * ring; m.visible = ring > 0.02 })
      bell.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(time * 6)) * ring)
    },
  }
}
