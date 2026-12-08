import { useEffect, useRef } from 'react'
import { FrameEngine, type Zone } from './FrameEngine'
import { FRAMES } from './frames'
import './hero.css'

/** Desktop = a mouse is present (at any width or zoom); touch screens get the centre experience only. */
const desktopQuery = '(hover: hover) and (pointer: fine)'
/** The cursor must rest in the centre briefly, so merely passing through does not trigger the long greeting. */
const CENTER_DWELL_MS = 450

export interface InteractiveHeroProps {
  hello?: string
  name: string
  role: string
  hintDesktop?: string
  hintTouch?: string
  cueText?: string
  cueHref?: string
  /** Accessible description of the animation. */
  label?: string
}

export default function InteractiveHero({
  hello = "Hi, I'm",
  name,
  role,
  hintDesktop = 'Move your cursor to get my attention',
  hintTouch = 'Tap me to say hello',
  cueText = 'See my work',
  cueHref = '#work',
  label,
}: InteractiveHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const msgRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const section = sectionRef.current!
    const canvas = canvasRef.current!
    const msg = msgRef.current!
    let hideTimer = 0

    const engine = new FrameEngine(canvas, FRAMES, {
      onMessage(text, side) {
        window.clearTimeout(hideTimer)
        if (!text) {
          msg.classList.remove('is-on')
          return
        }
        // swap the text with a short fade, without a React re-render
        msg.classList.remove('is-on')
        hideTimer = window.setTimeout(() => {
          msg.textContent = text
          msg.dataset.side = side
          msg.classList.add('is-on')
        }, msg.textContent ? 160 : 0)
      },
    })

    const ro = new ResizeObserver(() => engine.resize())
    ro.observe(canvas)
    engine.resize()

    const mq = window.matchMedia(desktopQuery)
    let desktop = mq.matches
    const onMq = () => {
      desktop = mq.matches
      engine.setZone(null)
    }
    mq.addEventListener('change', onMq)

    // zones: left / centre / right third of the hero width
    let dwell = 0
    let want: Zone = null
    const onMove = (e: PointerEvent) => {
      if (!desktop || e.pointerType !== 'mouse') return
      const r = section.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const z: Zone = x < 1 / 3 ? 'left' : x > 2 / 3 ? 'right' : 'center'
      if (z === want) return
      want = z
      window.clearTimeout(dwell)
      if (z === 'center') dwell = window.setTimeout(() => engine.setZone('center'), CENTER_DWELL_MS)
      else engine.setZone(z)
    }
    const onLeave = () => {
      if (!desktop) return
      window.clearTimeout(dwell)
      want = null
      engine.setZone(null)
    }
    section.addEventListener('pointermove', onMove, { passive: true })
    section.addEventListener('pointerleave', onLeave)

    // touch: greet once when the hero comes into view; tap the character to replay
    let greetedOnce = false
    const onTap = () => !desktop && engine.greet()
    canvas.addEventListener('click', onTap)

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          engine.start()
          if (!desktop && !greetedOnce) {
            greetedOnce = true
            window.setTimeout(() => engine.greet(), 1400)
          }
        } else engine.stop()
      },
      { threshold: 0.15 },
    )
    io.observe(section)

    const onVis = () => (document.hidden ? engine.stop() : engine.start())
    document.addEventListener('visibilitychange', onVis)

    return () => {
      window.clearTimeout(hideTimer)
      window.clearTimeout(dwell)
      io.disconnect()
      ro.disconnect()
      mq.removeEventListener('change', onMq)
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('click', onTap)
      document.removeEventListener('visibilitychange', onVis)
      engine.destroy()
    }
  }, [])

  return (
    <section className="hero" ref={sectionRef} aria-label="Introduction">
      <div className="hero__glow" aria-hidden="true" />

      <div className="hero__intro">
        <p className="hero__hello">{hello}</p>
        <h1 className="hero__name">{name}</h1>
        <p className="hero__role">{role}</p>
        <p className="hero__hint">
          <span className="hero__cursor" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M5 3l14 7.5-6.2 1.6L10 18.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="hint-desktop">{hintDesktop}</span>
          <span className="hint-touch">{hintTouch}</span>
        </p>
      </div>

      <div className="hero__stage">
        <canvas
          ref={canvasRef}
          className="hero__canvas"
          role="img"
          aria-label={label ?? `${name} working on a laptop and greeting visitors`}
        />
        <p className="hero__msg" ref={msgRef} aria-live="polite" />
      </div>

      <a className="hero__cue" href={cueHref}>
        <span>{cueText}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M12 4v15m0 0l-6-6m6 6l6-6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      </a>
    </section>
  )
}
