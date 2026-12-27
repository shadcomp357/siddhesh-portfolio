// Puts the world on the page: canvas, pictures, and how much detail the device can keep up with.
import { LinearFilter, PCFShadowMap, SRGBColorSpace, TextureLoader, WebGLRenderer, type Texture } from 'three'
import type { Draw } from './stage'
import { pictures } from './world/land'
import { makeWorld } from './world/world'

const breathe = () => new Promise<void>((r) => setTimeout(r, 0))

export async function mountWorld(room: HTMLElement, onLost: () => void) {
  const small = Math.min(screen.width, screen.height) < 700, memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
  const gl = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = PCFShadowMap
  gl.info.autoReset = true
  gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost() })

  const loader = new TextureLoader(), load = async (name: string, plain = false): Promise<Texture> => {
    const t = await loader.loadAsync(`./media/${name}`)
    t.colorSpace = SRGBColorSpace
    if (plain) { t.minFilter = LinearFilter; t.generateMipmaps = false }
    else t.anisotropy = 4
    return t
  }
  const art = Promise.all([load('leaf.png'), load('clouds.webp', true), load('face.png')])
  const world = await makeWorld({ shade: small || memory <= 4 ? 1024 : 2048, share: small || memory <= 4 ? 0.55 : 1, breathe })
  ;[pictures.leaf.value, pictures.clouds.value, pictures.face.value] = await art

  // Start sharp enough, then go down a step whenever the device falls behind.
  const sharpest = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2)
  const steps = [sharpest, Math.min(sharpest, 1.25), Math.min(sharpest, 1), 0.8].filter((v, i, a) => i === 0 || v < a[i - 1])
  let level = 0, W = 1, H = 1, slow = 0, count = 0, clock = 0, last = 0, skip = false
  const size = () => {
    gl.setPixelRatio(steps[level])
    gl.setSize(W, H, false)
    world.resize(W, H)
  }
  const resize = (w: number, h: number) => {
    if (w === W && h === H) return
    W = w
    H = h
    size()
  }
  resize(room.clientWidth, room.clientHeight)
  await gl.compileAsync(world.scene, world.camera)
  room.append(gl.domElement)

  const draw: Draw = (m) => {
    if (document.hidden) return
    // Standing still, half the frames are plenty.
    skip = m.still && !skip
    clock += m.dt
    if (skip) return
    world.update({ ...m, dt: clock })
    clock = 0
    gl.render(world.scene, world.camera)
    const now = performance.now(), took = now - last
    last = now
    if (m.still || took > 400) return
    count++
    slow += took
    if (count === 45) {
      if (slow / count > 27 && level < steps.length - 1) {
        level++
        if (level >= 2) world.lighten()
        size()
      }
      count = slow = 0
    }
  }
  return { draw, resize }
}
