import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { createPondScene } from './pond-scene';
import './koi-pond.css';

export default function KoiPond() {
  const pond = useRef(null), scene = useRef(null), pauseState = useRef(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let disposed = false;
    const image = new Image();
    image.src = '/pond/claude-koi.png';
    void image.decode().then(() => {
      if (!disposed) {
        scene.current = createPondScene(pond.current, image);
        scene.current.setPaused(pauseState.current);
      }
    }).catch(() => { /* Leave the notebook's original dots if the image fails. */ });
    return () => { disposed = true; scene.current?.destroy(); scene.current = null; };
  }, []);

  function togglePond() {
    pauseState.current = !pauseState.current;
    scene.current?.setPaused(pauseState.current);
    setPaused(pauseState.current);
  }

  return <>
    <div ref={pond} className="portfolio-pond" aria-hidden="true">
      <canvas className="pond-water" />
      {[0, 1, 2].map(n => <span key={n} className="pond-swimmer"><canvas className="pond-fish" /></span>)}
    </div>
    <button className="pond-toggle" type="button" onClick={togglePond}
      aria-label={paused ? 'Resume pond animation' : 'Pause pond animation'}
      title={paused ? 'Resume pond' : 'Pause pond'}>
      {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
    </button>
  </>;
}
