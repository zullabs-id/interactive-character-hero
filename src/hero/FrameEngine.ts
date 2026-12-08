import { SIDE_MESSAGES, type FrameConfig } from './frames'

export type Zone = 'left' | 'center' | 'right' | null
type Mode = 'idle' | 'react' | 'greet' | 'greetHold' | 'release'
type Side = 'left' | 'right'

interface Segment {
  to: number
  rate: number // fps multiplier; direction is inferred
  done?: () => void
}

export interface EngineCallbacks {
  onMessage: (text: string | null, side: 'left' | 'right' | 'center') => void
}

const FADE_MS = 220

/**
 * Canvas + requestAnimationFrame frame player.
 * The cursor only picks a zone (left / centre / right); each zone plays a short scene.
 */
export class FrameEngine {
  private cfg: FrameConfig
  private cb: EngineCallbacks
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private imgs: HTMLImageElement[] = []
  private ready: boolean[] = []

  private pos = 0
  private seg: Segment | null = null
  private mode: Mode = 'idle'
  private side: Side | null = null
  private holdUntil = 0
  private releaseAt = 0

  private zone: Zone = null
  private pending: Zone = null

  private fadeFrom: number | null = null
  private fadeStart = 0

  private raf = 0
  private last = 0
  private running = false
  private lastDrawn = -1
  private lastCue = ''
  private reduced: boolean

  constructor(canvas: HTMLCanvasElement, cfg: FrameConfig, cb: EngineCallbacks) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })!
    this.cfg = cfg
    this.cb = cb
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.pos = cfg.idle.start
    this.preload()
  }

  // ---------- loading ----------
  private preload() {
    const { count, idle } = this.cfg
    // idle frames first (fast first paint), then the rest
    const order: number[] = []
    for (let i = idle.start; i <= idle.end; i++) order.push(i)
    for (let i = 0; i < count; i++) if (i < idle.start || i > idle.end) order.push(i)
    this.imgs = new Array(count)
    this.ready = new Array(count).fill(false)
    let k = 0
    const next = () => {
      if (k >= order.length) return
      const i = order[k++]
      const img = new Image()
      img.decoding = 'async'
      img.src = this.cfg.src(i)
      img
        .decode()
        .catch(() => undefined)
        .finally(() => {
          this.ready[i] = img.complete && img.naturalWidth > 0
          if (i === this.cfg.idle.start) this.lastDrawn = -1
          next()
        })
      this.imgs[i] = img
    }
    for (let p = 0; p < 6; p++) next() // 6 parallel downloads
  }

  /** Share of frames loaded (0..1). */
  progress() {
    return this.ready.filter(Boolean).length / this.cfg.count
  }

  // ---------- lifecycle ----------
  start() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    if (this.mode === 'idle' && !this.seg) this.loopIdle()
    const loop = (now: number) => {
      if (!this.running) return
      this.tick(now)
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  resize() {
    const r = this.canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(r.width * dpr)
    const h = Math.round(r.height * dpr)
    if (w && h && (this.canvas.width !== w || this.canvas.height !== h)) {
      this.canvas.width = w
      this.canvas.height = h
      this.lastDrawn = -1
    }
  }

  // ---------- input ----------
  setZone(z: Zone) {
    if (z === this.zone) return
    this.zone = z
    if (z) this.pending = z
    // left/right always respond at once, interrupting the greeting or the other side
    if ((z === 'left' || z === 'right') && this.mode !== 'idle' && this.side !== z) {
      this.pending = null
      this.releaseAt = 0
      this.holdUntil = 0
      this.startReact(z)
      return
    }
    if (this.mode === 'greetHold' || this.mode === 'release') {
      if (z === 'center') {
        this.mode = 'greetHold'
        this.releaseAt = 0
      } else {
        this.mode = 'release'
        this.releaseAt = performance.now() + this.cfg.greetReleaseMs
      }
      return
    }
    this.serve()
  }

  /** Touch screens: play the greeting (again if it already finished). */
  greet() {
    if (this.mode === 'greet') return
    this.startGreet()
  }

  destroy() {
    this.stop()
    this.imgs = []
  }

  // ---------- logic ----------
  private serve() {
    if (this.mode !== 'idle') return
    const z = this.pending
    this.pending = null
    if (z === 'center') this.startGreet()
    else if (z === 'left' || z === 'right') this.startReact(z)
  }

  private jump(to: number) {
    if (Math.abs(to - this.pos) > 1.5 && !this.reduced) {
      this.fadeFrom = Math.round(this.pos)
      this.fadeStart = performance.now()
    }
    this.pos = to
  }

  private play(to: number, rate: number, done?: () => void) {
    this.seg = { to, rate, done }
  }

  private loopIdle() {
    const { start, end } = this.cfg.idle
    if (this.reduced) {
      this.seg = null
      return
    }
    const goEnd = () => this.play(end, 0.85, goStart)
    const goStart = () => this.play(start, 0.85, goEnd)
    if (this.pos >= end - 0.5) goStart()
    else goEnd()
  }

  private toIdle() {
    this.mode = 'idle'
    this.side = null
    this.cb.onMessage(null, 'center')
    this.lastCue = ''
    this.loopIdle()
    this.serve()
  }

  private startReact(side: Side) {
    const r = this.cfg[side]
    this.mode = 'react'
    this.side = side
    this.jump(r.start)
    this.cb.onMessage(SIDE_MESSAGES[side], side)
    this.play(r.peak, 1.1, () => {
      this.holdUntil = performance.now() + this.cfg.holdMs
      this.seg = null
    })
  }

  private finishReact() {
    const r = this.cfg[this.side!]
    this.cb.onMessage(null, this.side!)
    this.play(r.end, 1.1, () => {
      // the working pose at the end of a segment matches the idle loop
      this.jump(this.cfg.idle.start)
      this.toIdle()
    })
  }

  private startGreet() {
    const g = this.cfg.greet
    this.mode = 'greet'
    this.side = null
    this.holdUntil = 0
    this.jump(g.start)
    this.lastCue = ''
    this.play(g.end, 1, () => {
      this.seg = null
      if (this.zone === 'center' || this.zone === null) {
        this.mode = 'greetHold'
      } else {
        this.mode = 'release'
        this.releaseAt = performance.now() + this.cfg.greetReleaseMs
      }
    })
  }

  private updateCue() {
    const cues = this.cfg.greet.cues
    let text = ''
    for (const c of cues) if (this.pos >= c.at) text = c.text
    if (text && text !== this.lastCue) {
      this.lastCue = text
      this.cb.onMessage(text, 'center')
    }
  }

  private tick(now: number) {
    const dt = Math.min(now - this.last, 100)
    this.last = now

    if (this.seg) {
      const step = (this.cfg.fps * this.seg.rate * dt) / 1000
      const d = this.seg.to - this.pos
      if (Math.abs(d) <= step) {
        this.pos = this.seg.to
        const done = this.seg.done
        this.seg = null
        done?.()
      } else {
        this.pos += Math.sign(d) * step
      }
    }

    if (this.mode === 'react' && !this.seg && this.holdUntil && now >= this.holdUntil) {
      this.holdUntil = 0
      this.finishReact()
    }
    if (this.mode === 'greet') this.updateCue()
    if (this.mode === 'release' && this.releaseAt && now >= this.releaseAt) {
      this.releaseAt = 0
      this.jump(this.cfg.idle.start)
      this.toIdle()
    }

    this.draw(now)
  }

  // ---------- drawing ----------
  private nearestReady(i: number) {
    for (let k = i; k >= 0; k--) if (this.ready[k]) return k
    for (let k = i + 1; k < this.cfg.count; k++) if (this.ready[k]) return k
    return -1
  }

  private draw(now: number) {
    const i = this.nearestReady(Math.round(this.pos))
    const fading = this.fadeFrom !== null && now - this.fadeStart < FADE_MS
    if (!fading) this.fadeFrom = null
    if (i < 0 || (i === this.lastDrawn && !fading)) return

    const { ctx, canvas } = this
    const W = canvas.width
    const H = canvas.height
    ctx.globalAlpha = 1
    if (fading) {
      const f = this.nearestReady(this.fadeFrom!)
      if (f >= 0) ctx.drawImage(this.imgs[f], 0, 0, W, H)
      ctx.globalAlpha = (now - this.fadeStart) / FADE_MS
    }
    ctx.drawImage(this.imgs[i], 0, 0, W, H)
    ctx.globalAlpha = 1
    this.lastDrawn = fading ? -1 : i
  }
}
