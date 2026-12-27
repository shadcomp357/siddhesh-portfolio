// Runs the journey: reads the scroll, walks the guide along the road, and shows each card where he stops.
import { holds, LAST, progressAt, scrollFor, settleFrom, stops, total } from './journey'
import type { Free } from './world/world'

const root = () => document.documentElement
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** How fast he may go, in stops per second, when the visitor scrolls ahead. */
const TOP_SPEED = 0.52
/** Milliseconds for one stretch of road when he walks on by himself. */
const STRETCH = 4300

export type Moment = { progress: number; dt: number; time: number; calm: boolean; lean: { x: number; y: number }; free: (stop: number) => Free; still: boolean }
export type Draw = (m: Moment) => void

let running = false, H = 1, current = 0
type Walk = { from: number; to: number; start: number; length: number; last: number }
let walk: Walk | null = null
let calm = false

const ease = (t: number) => { const e = 0.22; return (t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - (1 - t) ** 2 / (2 * e) : t - e / 2) / (1 - e) }
function walkTo(i: number, share = 1) {
  const from = window.scrollY, to = scrollFor(i) * H
  if (Math.abs(to - from) < 2) return
  walk = { from, to, start: performance.now(), length: Math.max(700, STRETCH * share), last: from }
}
/** Goes to a stop: on foot to the next one, through the mist to one further away. False on the plain page. */
export function travelTo(i: number) {
  if (!running) return false
  walk = null
  if (calm || Math.abs(i - current) > 1) window.scrollTo(0, scrollFor(i) * H)
  else walkTo(i)
  return true
}

export function startStage() {
  const html = root()
  if (!html.classList.contains('three')) return
  const sections = [...document.querySelectorAll<HTMLElement>('.stop')], cards = sections.map((s) => s.querySelector<HTMLElement>('[data-card]')!)
  const trail = document.querySelector<HTMLElement>('.trail')!, dots = [...trail.querySelectorAll<HTMLElement>('a')], mist = document.querySelector<HTMLElement>('.mist')!, room = document.querySelector<HTMLElement>('.room')!
  const off = new AbortController()
  const on = (t: EventTarget, e: string, f: (e: any) => void) => t.addEventListener(e, f, { passive: true, signal: off.signal })
  let raf = 0, shown = 0, time = 0, lastFrame = performance.now(), lastScroll = 0, lastY = 0, forward = true, touching = false, fog = 0, jumping = false
  let draw: Draw | null = null, resize: ((w: number, h: number) => void) | null = null, W = 1, full = 1
  const free: Free[] = [], aim = { x: 0, y: 0 }, lean = { x: 0, y: 0 }

  const stop = () => {
    running = false
    cancelAnimationFrame(raf)
    off.abort()
    sizes.disconnect()
  }
  /** Falls back to the plain page: every place as a picture beside its words. */
  const flatten = () => {
    stop()
    html.classList.remove('three', 'live', 'calm', 'moved')
    for (const el of [...sections, ...cards, mist]) el.removeAttribute('style')
    sections.forEach((s) => s.classList.remove('on'))
    cards.forEach((c) => c.classList.remove('dense'))
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const setCalm = () => {
    calm = motion.matches
    html.classList.toggle('calm', calm)
  }
  setCalm()
  on(motion, 'change', setCalm)

  const measure = () => {
    if (!running) return
    const before = H, at = window.scrollY / before
    W = html.clientWidth
    H = sections[0].offsetHeight
    full = Math.max(H, room.offsetHeight)
    // Words that would cover too much of the picture get a tighter setting.
    const upright = W < H || W < 760, most = upright ? 0.5 * H : H - 40
    cards.forEach((c) => c.classList.remove('dense'))
    cards.map((c) => c.scrollHeight > most).forEach((tight, i) => cards[i].classList.toggle('dense', tight))
    cards.forEach((c, i) => {
      const x = c.offsetLeft, y = c.offsetTop, w = c.offsetWidth
      free[i] = upright ? { x: 0, y: 52, w: W, h: Math.max(140, y - 52) } : { x: x + w + 12, y: 14, w: Math.max(200, W - x - w - 76), h: H - 28 }
    })
    resize?.(W, full)
    if (Math.abs(before - H) > 1 && before > 1) {
      walk = null
      window.scrollTo(0, at * H)
    }
  }
  const sizes = new ResizeObserver(measure)

  on(window, 'scroll', () => {
    const y = window.scrollY
    if (Math.abs(y - lastY) > 0.5) forward = y > lastY
    lastY = y
    lastScroll = performance.now()
    html.classList.toggle('moved', y > 0.1 * H)
  })
  for (const e of ['wheel', 'touchstart', 'keydown']) on(window, e, () => (walk = null))
  on(window, 'touchstart', () => (touching = true))
  for (const e of ['touchend', 'touchcancel']) on(window, e, () => ((touching = false), (lastScroll = performance.now())))
  on(window, 'pointermove', (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    aim.x = (e.clientX / innerWidth) * 2 - 1
    aim.y = (e.clientY / innerHeight) * 2 - 1
  })
  // Tabbing to something at another stop goes there.
  on(document, 'focusin', (e: FocusEvent) => {
    const el = e.target as HTMLElement, i = sections.findIndex((s) => s.contains(el))
    if (i >= 0 && i !== current && el.matches(':focus-visible')) {
      walk = null
      window.scrollTo(0, scrollFor(i) * H)
    }
  })
  const fromHash = () => {
    const i = stops.findIndex((s) => '#' + s.id === location.hash)
    if (i > 0) window.scrollTo(0, scrollFor(i) * H)
  }
  on(window, 'hashchange', fromHash)

  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - lastFrame) / 1000)
    lastFrame = now
    time += dt
    if (walk) {
      // The visitor's own scrolling always wins.
      if (Math.abs(window.scrollY - walk.last) > 3) walk = null
      else {
        const t = clamp((now - walk.start) / walk.length)
        window.scrollTo(0, walk.from + (walk.to - walk.from) * ease(t))
        walk.last = window.scrollY
        if (t === 1) walk = null
      }
    } else if (!touching && !calm && now - lastScroll > 260) {
      const y = window.scrollY / H, i = settleFrom(y, forward)
      if (i !== null) walkTo(i, Math.abs(scrollFor(i) - y) / (holds[1][0] - holds[0][1]))
    }

    const target = calm ? Math.round(progressAt(window.scrollY / H)) : progressAt(clamp(window.scrollY / H, 0, total)), gap = target - shown
    // Far away, or without movement: the picture dips into mist and clears at the new place.
    if (!jumping && Math.abs(gap) > (calm ? 0.01 : 1.12)) jumping = true
    if (jumping) {
      fog = Math.min(1, fog + dt * (calm ? 5 : 3.6))
      if (fog === 1) {
        shown = calm ? target : clamp(target, 0, LAST)
        jumping = false
      }
    } else {
      fog = Math.max(0, fog - dt * (calm ? 4 : 2.6))
      const move = gap * (1 - Math.exp(-dt * 5)), most = TOP_SPEED * dt
      shown += clamp(move, -most, most)
      if (Math.abs(target - shown) < 0.0006) shown = target
    }
    mist.style.opacity = fog.toFixed(3)
    lean.x += (aim.x - lean.x) * (1 - Math.exp(-dt * 3))
    lean.y += (aim.y - lean.y) * (1 - Math.exp(-dt * 3))

    const here = Math.round(shown)
    if (here !== current || !dots[here].hasAttribute('aria-current')) {
      dots[current].removeAttribute('aria-current')
      dots[here].setAttribute('aria-current', 'true')
      current = here
    }
    trail.style.setProperty('--at', (shown / LAST).toFixed(4))
    sections.forEach((s, i) => {
      const show = (1 - step(0.055, 0.15, Math.abs(shown - i))) * (1 - fog), seen = show > 0.01
      s.style.opacity = seen ? show.toFixed(3) : '0'
      cards[i].style.transform = seen && show < 1 ? `translateY(${((1 - show) * 18).toFixed(1)}px)` : 'none'
      s.classList.toggle('on', show > 0.5)
    })
    draw?.({ progress: shown, dt, time, calm, lean, free: (i) => free[i], still: !walk && Math.abs(gap) < 0.0006 && now - lastScroll > 1500 && fog === 0 })
  }
  const frame = (now: number) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    tick(now)
  }

  running = true
  html.style.setProperty('--track', String(total + 1))
  measure()
  sizes.observe(sections[0])
  cards.forEach((c) => sizes.observe(c))
  void document.fonts?.ready.then(measure)
  fromHash()
  shown = Math.round(progressAt(clamp(window.scrollY / H, 0, total)))
  raf = requestAnimationFrame(frame)

  // The words and a painted first view are there already; the living world joins when it has been built.
  const join = async () => {
    const { mountWorld } = await import('./mount')
    if (!running) return
    const world = await mountWorld(room, flatten)
    if (!running) return
    resize = world.resize
    resize(W, full)
    draw = world.draw
    requestAnimationFrame(() => requestAnimationFrame(() => running && html.classList.add('live')))
  }
  join().catch((e) => {
    console.error(e)
    flatten()
  })
  return stop
}
