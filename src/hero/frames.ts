// Frame map. Numbers are 0-based frame indices in public/frames/f_###.webp.
// When you swap in your own video, ONLY this file changes (see docs/VIDEO_GUIDE.md).

export interface Reaction {
  start: number // working pose, before turning
  peak: number // fully turned
  end: number // back to the working pose
}

export interface Cue {
  at: number // show from this frame on
  text: string
}

export interface FrameConfig {
  count: number
  fps: number
  width: number
  height: number
  src: (i: number) => string
  idle: { start: number; end: number } // played back and forth
  left: Reaction
  right: Reaction
  greet: { start: number; end: number; cues: Cue[] }
  holdMs: number // how long a left/right look is held
  greetReleaseMs: number // pause before going back to work once the cursor leaves the centre
}

/** Demo map for the generated placeholder character (scripts/make_demo_frames.py). */
export const FRAMES: FrameConfig = {
  count: 150,
  fps: 15,
  width: 1280,
  height: 720,
  src: (i) => `${import.meta.env.BASE_URL}frames/f_${String(i).padStart(3, '0')}.webp`,
  idle: { start: 0, end: 29 },
  left: { start: 30, peak: 40, end: 55 },
  right: { start: 56, peak: 66, end: 81 },
  greet: {
    start: 82,
    end: 149,
    cues: [
      { at: 86, text: 'Oh, hi there!' },
      { at: 100, text: 'Nice to meet you!' },
      { at: 130, text: 'Have a look at my work' },
    ],
  },
  holdMs: 2500,
  greetReleaseMs: 2500,
}

export const SIDE_MESSAGES = {
  left: 'Someone over on the left?',
  right: 'Anyone on the right?',
} as const
