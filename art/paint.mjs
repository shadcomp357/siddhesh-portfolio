// Paints the small pictures the world uses: a clump of leaves, and four summer clouds. node art/paint.mjs
import sharp from 'sharp'
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const mix = (a, b, t) => a + (b - a) * t

/* a clump of leaves: bright leaves over darker ones, with a leafy edge */
{
  const leaf = (x, y, a, s, tone) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 34 Q-19 6 0 -36 Q19 6 0 34Z" fill="rgb(${tone},${tone},${tone})"/>`
  let out = '<circle cx="128" cy="128" r="66" fill="rgb(196,196,196)"/>'
  for (const [n, r0, r1, t0, t1, s0, s1] of [[26, 66, 92, 176, 206, 0.8, 1.05], [20, 40, 74, 206, 232, 0.8, 1.05], [13, 6, 48, 236, 255, 0.75, 1]])
    for (let i = 0; i < n; i++) { const a = ((i + rnd() * 0.7) / n) * 360, r = mix(r0, r1, rnd()), q = (a * Math.PI) / 180; out += leaf(128 + Math.sin(q) * r, 128 - Math.cos(q) * r, a + mix(-38, 38, rnd()), mix(s0, s1, rnd()), Math.round(mix(t0, t1, rnd()))) }
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">${out}</svg>`)).png({ palette: true, colours: 48 }).toFile('public/media/leaf.png')
}

/* clouds: heaps of round puffs, lit from the upper left */
{
  const W = 1536, H = 896, cells = []
  const shapes = [
    { base: 0.86, tops: [[0.14, 0.09], [0.27, 0.16], [0.42, 0.235], [0.58, 0.2], [0.73, 0.15], [0.86, 0.09]], tall: 1.0 },
    { base: 0.86, tops: [[0.2, 0.1], [0.36, 0.17], [0.5, 0.19], [0.5, 0.17, 0.34], [0.44, 0.13, 0.55], [0.66, 0.15], [0.8, 0.09]], tall: 1.25 },
    { base: 0.74, tops: [[0.1, 0.055], [0.22, 0.085], [0.38, 0.12], [0.55, 0.1], [0.7, 0.115], [0.84, 0.07], [0.93, 0.045]], tall: 0.8 },
    { base: 0.7, tops: [[0.22, 0.05], [0.36, 0.085], [0.52, 0.11], [0.66, 0.08], [0.78, 0.045]], tall: 0.8 },
  ]
  for (const shape of shapes) {
    const puffs = [], low = shape.base * H
    // Big bodies first, then many middle-sized puffs over their faces, then small ones along the top edges.
    for (const [x, r, up = 0] of shape.tops) {
      const cx = x * W, cy = low - up * H - r * W * 0.34, R = r * W * 0.6
      puffs.push([cx, cy, 0, R])
      for (let i = 0; i < 46; i++) {
        const a = mix(-0.72, 0.72, rnd()) * Math.PI, d = Math.sqrt(rnd()) * R * 1.0, k = mix(0.3, 0.52, rnd()) * (1.12 - 0.5 * (d / R)), px = cx + Math.sin(a) * d, py = cy - Math.cos(a) * d * shape.tall
        const z = Math.sqrt(Math.max(0, R * R - d * d)) * 0.55, q = R * k
        puffs.push([px, py, z, q])
        for (let j = 0; j < 4; j++) { const b2 = mix(-0.5, 0.5, rnd()) * Math.PI, m = q * mix(0.34, 0.55, rnd()); puffs.push([px + Math.sin(b2) * q * 0.82, py - Math.cos(b2) * q * 0.82, z + q * 0.35, m]) }
      }
    }
    const best = new Float32Array(W * H).fill(-1e9), lightMap = new Float32Array(W * H), solid = new Float32Array(W * H)
    for (const [cx, cy, cz, r] of puffs)
      for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, cy + r); y++)
        for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(W, cx + r); x++) {
          const dx = (x - cx) / r, dy = (y - cy) / r, d2 = dx * dx + dy * dy
          if (d2 >= 1) continue
          const nz = Math.sqrt(1 - d2), z = cz + nz * r, i = y * W + x
          if (z > best[i]) { best[i] = z; solid[i] = 1; lightMap[i] = -dx * 0.42 - dy * 0.72 + nz * 0.3 }
        }
    // Soften the light, then cut it into a few steps, like gouache.
    const blur = async (m, s, k = 90, o = 110) => { const { data, info } = await sharp(Buffer.from(Uint8Array.from(m, (v) => Math.max(0, Math.min(255, v * k + o)))), { raw: { width: W, height: H, channels: 1 } }).blur(s).raw().toBuffer({ resolveWithObject: true }); return Float32Array.from({ length: W * H }, (_, i) => (data[i * info.channels] - o) / k) }
    const big = await blur(lightMap, 30), fine = await blur(lightMap, 6), full = await blur(solid, 34, 255, 0), px = Buffer.alloc(W * H * 4)
    const tones = [[150, 184, 228], [188, 212, 241], [222, 236, 250], [250, 253, 255]]
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, down = Math.max(0, 1 - (low - y) / (H * 0.42)), v = fine[i] * 0.55 + big[i] * 0.45 - down * down * 0.62 + (1 - full[i]) * 0.35 + 0.03 * Math.sin(x * 0.02 + y * 0.03)
      let c = tones[0].slice()
      ;[-0.34, -0.08, 0.2].forEach((e, k) => { const t = Math.max(0, Math.min(1, (v - e) / 0.075 + 0.5)); c = c.map((q, j) => mix(q, tones[k + 1][j], t * t * (3 - 2 * t))) })
      // The foot of the cloud melts into the haze.
      const wave = Math.sin(x * 0.013) * 10 + Math.sin(x * 0.031 + 1) * 6, foot = Math.max(0, Math.min(1, (low + wave - y) / 46))
      px.set([...c.map(Math.round), Math.round(solid[i] * foot * 255)], i * 4)
    }
    cells.push(await sharp(px, { raw: { width: W, height: H, channels: 4 } }).resize(768, 448).png().toBuffer())
  }
  await sharp({ create: { width: 1536, height: 896, channels: 4, background: { r: 225, g: 238, b: 250, alpha: 0 } } }).composite(cells.map((input, i) => ({ input, left: (i % 2) * 768, top: Math.floor(i / 2) * 448 }))).webp({ quality: 80, alphaQuality: 90 }).toFile('public/media/clouds.webp')
}
