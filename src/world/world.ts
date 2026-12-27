// The whole scene: puts the land, the guide and the landmarks together, and moves the camera along.
import { DirectionalLight, Fog, Group, PerspectiveCamera, Scene, Vector3 } from 'three'
import { makeGuide } from './guide'
import { makeClouds, makeGround, makePetals, makePlants, makeSky, pictures } from './land'
import { camp, fiber, honours, library, network, study, summit, workshop, type Landmark } from './landmarks'
import { tint } from './palette'
import { clamp, groundY, mix, onRoad, roadX, roadY, smooth, STOPS_AT, zAtLength, type V3 } from './route'
import { light, line } from './toon'

type Shot = {
  /** The middle of what should be seen, from the guide: right, up, ahead. */
  aim: V3
  /** How much of the world has to fit: width and height, in units. */
  fit: [number, number]
  /** Where the camera stands, seen from that middle: turned to the visitor's left, and lifted, in degrees. */
  from: [number, number]
  /** Which way the guide faces: 0 is straight at the visitor, positive turns to his left, the visitor's right. */
  face: number
  wave?: boolean
  /** Points with an open hand: 1 is his left, the visitor's right. */
  show?: number
}
const place = (more: Partial<Shot> = {}): Shot => ({ aim: [3.9, 2.15, 1.6], fit: [10.2, 5.6], from: [9, 6.5], face: 0.42, show: 1, ...more })
const SHOTS: Shot[] = [
  { aim: [0.35, 1.5, 0.4], fit: [4.0, 3.45], from: [2, 4.5], face: 0.02, wave: true },
  place({ aim: [3.8, 2.35, 1.6] }),
  place({ aim: [4.4, 2.15, 1.6], fit: [11, 5.6] }),
  place(),
  place(),
  place(),
  place(),
  place({ aim: [3.9, 2.9, 1.6], fit: [10.2, 6.8] }),
  { aim: [1.45, 1.95, 1], fit: [6.4, 4.6], from: [4, 4], face: 0.05, wave: true },
]
/** The part of the screen that the words leave free, in pixels. */
export type Free = { x: number; y: number; w: number; h: number }

/** What stands beside each stop after the first, from the guide: right, up, ahead, and its turn towards the road. */
const beside = (make: () => Landmark, x = 5.35) => ({ make, at: [x, 0, 3.9] as V3, turn: -0.2 })
const LANDMARKS: { make: () => Landmark; at: V3; turn: number }[] = [
  beside(workshop), beside(network, 6.3), beside(fiber), beside(library), beside(study), beside(camp, 5.7), beside(honours),
  { make: summit, at: [0.9, 0.02, 2.2], turn: -0.12 },
]

export type View = { width: number; height: number; upright: boolean }

type Options = { shadows?: boolean; /** Size of the shadow picture. */ shade?: number; /** How much of the grass and flowers to plant. */ share?: number; /** Lets the page draw between two pieces of work. */ breathe?: () => Promise<void> }
export async function makeWorld({ shadows = true, shade = 2048, share = 1, breathe = async () => {} }: Options = {}) {
  const scene = new Scene(), camera = new PerspectiveCamera(42, 1, 0.3, 900)
  const fog = (scene.fog = new Fog('#ffffff', 34, 190))
  const sky = makeSky(), clouds = makeClouds(), petals = makePetals(), ground = makeGround()
  await breathe()
  const plants = makePlants(share)
  await breathe()
  const guide = makeGuide(null, shadows)
  guide.follow(pictures.face)
  scene.add(sky.group, clouds.mesh, ground, plants.group, petals.mesh, guide.root)
  const sun = new DirectionalLight('#ffffff', 1)
  sun.castShadow = shadows
  sun.shadow.mapSize.set(shade, shade)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)

  const places: (Landmark & { stop: number; left: number; z: number })[] = [], LAST = STOPS_AT.length - 1
  for (const [i, l] of LANDMARKS.entries()) {
    await breathe()
    const s = STOPS_AT[i + 1], made = l.make(), holder = new Group()
    holder.position.set(roadX(s.z) + l.at[0], s.y + l.at[1], s.z - l.at[2])
    holder.rotation.y = l.turn
    holder.add(made.group)
    scene.add(holder)
    places.push({ ...made, stop: i + 1, left: holder.position.x - 3.7, z: holder.position.z })
  }

  const view: View = { width: 1, height: 1, upright: false }
  const eye = new Vector3(), aim = new Vector3(), e2 = new Vector3(), a2 = new Vector3()
  let stride = 0, lastS = onRoad(0).s, walk = 0, run = 0, rested = 0, turn = 0, direction = 1, wave = 0, show = 0, lookX = 0, lookY = 0, still = 0

  /** The view that belongs to a stop, around wherever the guide is just now. */
  function shotFor(i: number, at: { x: number; y: number; z: number }, area: Free, eyeOut: Vector3, aimOut: Vector3) {
    const { aim: m, fit, from: [side, up] } = SHOTS[i], lens = Math.tan((camera.fov * Math.PI) / 360) / view.height
    // On a narrow screen the edges of a landmark may run off, so the guide does not get too small.
    const away = Math.max((fit[0] * (view.upright ? 0.9 : 1)) / (2 * lens * area.w), fit[1] / (2 * lens * area.h)), a = (side * Math.PI) / 180, b = (up * Math.PI) / 180
    aimOut.set(at.x + m[0] - (view.upright && fit[0] > 9 ? 0.4 : 0), at.y + m[1], at.z - m[2])
    eyeOut.set(aimOut.x - Math.sin(a) * Math.cos(b) * away, aimOut.y + Math.sin(b) * away, aimOut.z + Math.cos(a) * Math.cos(b) * away)
    eyeOut.y = Math.max(eyeOut.y, groundY(eyeOut.x, eyeOut.z) + 1.4)
    return SHOTS[i]
  }

  return {
    scene, camera, guide,
    resize(width: number, height: number) {
      Object.assign(view, { width, height, upright: height > width })
      camera.aspect = width / height
      camera.fov = view.upright ? 50 : 38
      line.px.value = ((2 * Math.tan((camera.fov * Math.PI) / 360)) / height) * 1.25
    },
    /** For devices that fall behind: fewer details, no moving shade. */
    lighten() {
      plants.thin()
      petals.mesh.visible = false
    },
    /** progress: place on the journey. dt: seconds since the last frame. calm: no movement of its own. */
    update({ progress, dt, time, calm = false, lean = { x: 0, y: 0 }, free }: { progress: number; dt: number; time: number; calm?: boolean; lean?: { x: number; y: number }; free: (stop: number) => Free }) {
      const here = onRoad(progress), near = Math.round(progress), off = Math.abs(progress - near)
      const settled = smooth(0.3, 0.03, off), t = calm ? 0 : time

      /* the guide */
      const ds = here.s - lastS, speed = dt > 0 ? Math.abs(ds) / dt : 0
      lastS = here.s
      const jump = Math.abs(ds) > 6
      const pace = clamp(speed / 1.4)
      walk = jump || calm ? 0 : mix(walk, pace, 1 - Math.exp(-dt * (pace > walk ? 14 : 7)))
      run = jump || calm ? 0 : mix(run, smooth(3.4, 6.5, speed), 1 - Math.exp(-dt * 6))
      const length = mix(1.25, 2.3, clamp(speed / 4)) + 1.5 * run
      if (!jump) stride += Math.abs(ds) / length
      if (Math.abs(ds) > 1e-4) direction = Math.sign(ds)
      still = walk > 0.08 ? 0 : still + dt
      const shot = SHOTS[near], area = free(near)
      const along = Math.atan2((roadX(here.z - 0.6) - roadX(here.z + 0.6)) * direction, -1.2 * direction)
      const wanted = walk > 0.12 || off > 0.16 ? along : shot.face
      let away = wanted - turn
      away = Math.atan2(Math.sin(away), Math.cos(away))
      turn += jump || calm ? away : away * (1 - Math.exp(-dt * 6.5))
      const root = guide.root
      root.position.set(here.x, here.y, here.z)
      root.rotation.y = turn
      const resting = settled > 0.9 && walk < 0.3 ? 1 : 0
      rested = resting ? rested + dt : 0
      wave = mix(wave, resting && shot.wave && (rested < 4.2 || rested % 15 < 3.4) ? 1 : 0, calm ? 1 : 1 - Math.exp(-dt * 5))
      show = mix(show, resting ? (shot.show ?? 0) : 0, calm ? 1 : 1 - Math.exp(-dt * 5))

      /* the camera: behind the guide on the road, and at its own spot for each stop */
      const back = view.upright ? 9.6 : 8.4, bz = zAtLength(here.s - back), az = zAtLength(here.s + 5)
      eye.set(mix(roadX(bz), here.x, 0.35), Math.max(here.y + 3.3, roadY(bz) + 3.2), here.z + back * 0.98)
      aim.set(mix(here.x, roadX(az), 0.45), mix(here.y, roadY(az), 0.4) + 1.45, mix(here.z, az, 0.4))
      shotFor(near, here, area, e2, a2)
      // Keeps clear of the buildings it passes, and forgets those that have left the picture.
      const ahead = Math.hypot(aim.x - eye.x, aim.z - eye.z), fx = (aim.x - eye.x) / ahead, fz = (aim.z - eye.z) / ahead, half = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect
      places.forEach((p) => {
        const d = progress - p.stop
        if (p.stop === LAST || d <= 0 || d >= 1) return void (p.group.visible = d <= 0 && d > -2.2)
        const rx = p.left - eye.x, rz = p.z - 2.3 - eye.z, depth = rx * fx + rz * fz, side = -rx * fz + rz * fx
        p.group.visible = d < 0.3 || (depth > 0.5 && side / depth < half * 1.06)
        eye.x = mix(eye.x, Math.min(eye.x, p.left - 1.3), smooth(p.z + 9, p.z + 3, eye.z) * smooth(p.z - 6, p.z - 2.5, eye.z))
      })
      const hold = smooth(0.36, 0.05, off)
      eye.lerp(e2, hold)
      // Pulling back for the next stop must not lead through the last building.
      places.forEach((p) => { if (progress - p.stop > 0.5 && progress < p.stop + 1 && hold > 0.12 && eye.z > p.z - 2.8) p.group.visible = false })
      aim.lerp(a2, hold)
      if (!calm) {
        eye.x += lean.x * 0.35
        eye.y += -lean.y * 0.18 + Math.sin(time * 0.5) * 0.02
      }
      camera.position.copy(eye)
      camera.lookAt(aim)
      // Leave room for the words: the middle of the picture moves to the middle of the free part.
      const { width: w, height: h } = view
      camera.setViewOffset(w, h, -(area.x + area.w / 2 - w / 2) * hold, -(area.y + area.h / 2 - h / 2) * hold + (view.upright ? 0.06 * h * (1 - hold) : 0), w, h)
      camera.updateMatrixWorld()

      /* he looks at the visitor when he stands, and up the road when he walks */
      const toEye = Math.atan2(eye.x - here.x, eye.z - here.z) - turn
      const faceEye = Math.atan2(Math.sin(toEye), Math.cos(toEye)), dist = Math.hypot(eye.x - here.x, eye.z - here.z)
      const see = resting ? 1 : 0
      lookX = mix(lookX, see * clamp(faceEye, -0.9, 0.9) * 0.85, calm ? 1 : 1 - Math.exp(-dt * 6))
      lookY = mix(lookY, see * -Math.atan2(eye.y - here.y - 1.95, dist) * 0.8, calm ? 1 : 1 - Math.exp(-dt * 6))
      const cos = Math.cos(turn), sin = Math.sin(turn)
      guide.pose({
        stride, length, walk, run, time: t, wave, show, look: [lookX, lookY],
        under: (side, forward) => groundY(here.x + cos * side * 0.125 + sin * forward, here.z - sin * side * 0.125 + cos * forward) - here.y,
      })

      /* landmarks, light and weather */
      places.forEach((p) => {
        if (p.group.visible) p.update(smooth(-0.55, 0.0, progress - p.stop), t)
      })
      plants.update(eye.z, here.z)
      sky.update(eye, here.z)
      clouds.update(here.z)
      petals.update(eye, here.z)
      light.time.value = t
      tint('fog', here.z, fog.color)
      tint('sun', here.z, light.sun.value).multiplyScalar(1.06)
      tint('shade', here.z, light.shade.value)
      sun.target.position.set(here.x + 2.5, here.y, here.z - 3)
      sun.position.set(here.x - 13, here.y + 24, here.z + 15)
      sun.target.updateMatrixWorld()
    },
  }
}
