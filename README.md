# Interactive Character Hero

A website hero where a character **reacts to the visitor's cursor**. Point to the left and they look left, point to
the right and they look right, rest in the middle and they look up, smile, wave and point you down to the content.

![Demo: the character looks left, looks right, then greets the visitor](docs/demo.gif)

**[Live demo →](https://zullabs-id.github.io/interactive-character-hero/)** (the character here is a drawn
placeholder; swap in frames from your own video)

## How it works

- The character is a **frame sequence** (WebP images from a short video), drawn on a `<canvas>` with
  `requestAnimationFrame`. There is no `<video>` element and no animation library, so playback can jump, reverse and be
  interrupted instantly.
- The hero is split into **three zones**. The cursor only picks a zone, and each zone plays a scene:

  | Zone | Scene | Speech bubble |
  |---|---|---|
  | Left third | Turns to the left, holds, goes back to work | "Someone over on the left?" |
  | Right third | Turns to the right, holds, goes back to work | "Anyone on the right?" |
  | Centre (after a short dwell) | Looks at you, smiles, waves, points down | timed cues |
  | Nothing | Keeps working (calm loop) | – |

- **Touch screens** get the greeting once when the hero scrolls into view, and again on tap.
- Respects `prefers-reduced-motion`, pauses when the hero is off-screen or the tab is hidden, and loads the idle
  frames first so something appears quickly.

## Quick start

```bash
npm install
npm run dev
```

Use it in your page:

```tsx
import InteractiveHero from './hero/InteractiveHero'

<InteractiveHero name="Alex Morgan" role="Designer, speaker & coach" cueHref="#work" />
```

Props: `name`, `role`, and optional `hello`, `hintDesktop`, `hintTouch`, `cueText`, `cueHref`, `label`.
Speech bubbles and timing live in [`src/hero/frames.ts`](src/hero/frames.ts); colours in
[`src/hero/hero.css`](src/hero/hero.css).

## Using your own character

1. Make two 8-second clips of the same person or character with a locked camera on a plain white background: one
   working and looking left, then right; one greeting the viewer. Prompts and shot list:
   **[docs/VIDEO_GUIDE.md](docs/VIDEO_GUIDE.md)**.
2. `bash scripts/video_to_frames.sh clip1.mp4 clip2.mp4` (needs ffmpeg) to write `public/frames/f_###.webp`.
3. `python scripts/contact_sheet.py` to get a numbered contact sheet, and copy the frame numbers into
   `src/hero/frames.ts`.

The placeholder character is drawn by `scripts/make_demo_frames.py`.

## Files

```
src/hero/FrameEngine.ts      frame player: zones, scenes, crossfades, loading
src/hero/InteractiveHero.tsx React component: pointer zones, touch, visibility
src/hero/frames.ts           frame map + speech bubbles (the only file to edit for a new video)
src/hero/hero.css            layout, blend into the page, speech bubble
scripts/                     video → frames, contact sheet, demo frame generator
docs/VIDEO_GUIDE.md          shot list, prompts, lessons learned
```

## License

MIT © [Zul Labs](https://zullabs.co.id). Want one built for your site? Get in touch at zullabs.co.id.
