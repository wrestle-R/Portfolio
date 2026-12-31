import { useEffect, useRef } from 'react';
import { schedulePondStart } from './pond-start';
import { createPondScene } from './pond-scene';
import './koi-pond.css';

export default function KoiPond() {
  const pond = useRef(null);

  useEffect(() => {
    const root = pond.current;
    let scene;
    const cancelStart = schedulePondStart(root, () => {
      scene = createPondScene(root);
    });
    return () => { cancelStart(); scene?.destroy(); };
  }, []);

  return <div ref={pond} className="portfolio-pond" aria-hidden="true">
    <canvas className="pond-water" />
    {[0, 1, 2].map(n => <span key={n} className="pond-swimmer"><canvas className="pond-fish" /></span>)}
  </div>;
}
