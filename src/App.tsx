import InteractiveHero from './hero/InteractiveHero'

export default function App() {
  return (
    <>
      <InteractiveHero name="Alex Morgan" role="Designer, speaker & coach" cueHref="#work" />

      <main id="work" className="section">
        <h2>Your content goes here</h2>
        <p>
          Everything above is the hero. Swap the demo character for frames from your own video (see{' '}
          <code>docs/VIDEO_GUIDE.md</code>) and edit the frame map in <code>src/hero/frames.ts</code>.
        </p>
      </main>
    </>
  )
}
