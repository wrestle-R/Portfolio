import { useEffect, useRef } from 'react';
import { schedulePondStart } from './pond-start';
import { createPondScene } from './pond-scene';
import './koi-pond.css';

export default function KoiPond() {
  const pond = useRef(null), scene = useRef(null);

  useEffect(() => {
    let disposed = false;
    let cancelStart = () => {};
    const image = new Image();
    image.src = '/pond/claude-koi.png';
    void image.decode().then(() => {
      if (!disposed) {
        cancelStart = schedulePondStart(pond.current, () => {
          if (!disposed) scene.current = createPondScene(pond.current, image);
        });
      }
    }).catch(() => { /* Leave the notebook's original dots if the image fails. */ });
    return () => { disposed = true; cancelStart(); scene.current?.destroy(); scene.current = null; };
  }, []);

  return <div ref={pond} className="portfolio-pond" aria-hidden="true">
    <canvas className="pond-water" />
    {[0, 1, 2].map(n => <span key={n} className="pond-swimmer"><canvas className="pond-fish" /></span>)}
  </div>;
}
