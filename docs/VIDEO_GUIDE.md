# Making the character video

The hero needs two short clips of the same character, filmed (or generated) with a **locked camera** on a **plain
white/cream background**. Frames from those clips are played on a canvas; the page never plays a `<video>`.

## What to shoot

**Clip 1 – work & look around (8 s)**

| Time | Action | Used as |
|---|---|---|
| 0–2 s | Working on the laptop, calm | `idle` loop |
| 2–3.5 s | Turns head to *their* left (viewer's left), holds | `left.start → left.peak` |
| 3.5–4 s | Back to work | `left.end` |
| 4–5.5 s | Turns head to the other side, holds | `right.start → right.peak` |
| 5.5–8 s | Back to work | `right.end` |

Always return to the working pose between the two looks: each zone must start from the same pose as the idle loop,
or the cut will jump.

**Clip 2 – greeting (8 s, start frame = last frame of clip 1)**

Looks up into the camera and recognises the viewer → (optional: takes headphones off) → waves → points down toward the
page with a smile. The point-down invites the visitor to scroll.

Rules for both clips: no camera move, no zoom, no cuts; the whole laptop in frame; ~20% empty space above the head;
16:9; even, soft light. The plain light background matters: the canvas uses `mix-blend-mode: multiply`, so white turns
invisible and the character melts into the page.

## Generating with an image-to-video model

Start from **one real photo** of the person at a desk (or a stylised character image made from it). Use it as the
start frame and keep the identity in the first frame real.

Prompt for clip 1:

> Locked-off static camera, 16:9 medium-wide shot. [Describe the person: age, hair, glasses, clothing], sits at a desk
> typing on an open silver laptop, fully visible. Plain warm white seamless studio background, soft even daylight,
> generous empty space above the head. They work calmly, then turn their head to their left as if they heard someone,
> hold, return to typing, then turn their head to their right, hold, and return to typing. No camera movement, no
> cuts, no zoom, same framing throughout.

Prompt for clip 2 (start frame = last frame of clip 1):

> Same locked-off shot and lighting. They look up straight into the camera and smile as if they recognise the viewer,
> wave hello warmly at the camera, then point down toward the bottom of the frame with a friendly smile. No camera
> movement, no cuts, same framing.

For a stylised look add: *"stylized 3D animated character, soft cinematic lighting, high-end animation studio look"*.

Models rarely follow timing exactly. That is fine: you pick the frame numbers afterwards.

## From clips to the frame map

```bash
bash scripts/video_to_frames.sh clip1.mp4 clip2.mp4   # -> public/frames/f_000.webp ...
python scripts/contact_sheet.py                       # -> contact_sheet.png with frame numbers
```

Open `contact_sheet.png` and read off the numbers for `src/hero/frames.ts`:

- `idle.start / idle.end` – a stretch of plain working (it plays back and forth, so any calm stretch loops cleanly);
- `left.start / peak / end` – working pose → fully turned → working pose again;
- `right.start / peak / end` – the same for the other side;
- `greet.start / end` – the whole of clip 2; `cues` – the frame where each speech bubble should appear.

Set `count` to the total number of frames. Then `npm run dev` and move the cursor left, centre and right.

## Lessons from real projects

- **A story beats tracking.** A version where the head simply followed the cursor was technically smooth but felt like
  an effect; the version that *does something* (startles, turns, waves, points to the content) was the one people liked.
- **Zones, not coordinates.** Thirds of the hero width (left / centre / right) are easy to understand and need far
  fewer frames than continuous tracking.
- **Left/right must interrupt.** If the greeting is playing and the cursor moves to a side, cut to that side's look at
  once; otherwise the hero feels like a video that ignores you.
- **Decide "desktop" by input, not width.** Use `(hover: hover) and (pointer: fine)`; a zoomed-in laptop has a narrow
  viewport but still has a mouse.
- **A short dwell in the centre** (~450 ms) stops a cursor that is just passing through from triggering the long greeting.
- **15 fps WebP at 1280 px** looks smooth for this kind of motion; 240 frames come to roughly 4 MB, loaded idle-first.
