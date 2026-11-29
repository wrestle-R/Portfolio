import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function PortfolioImageViewer({ image, onClose }) {
  const viewer = useRef(null);

  useEffect(() => {
    const dialog = viewer.current;
    const trigger = document.activeElement;
    const bodyOverflow = document.body.style.overflow;
    const rootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = rootOverflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={viewer} className="nb-image-viewer" aria-label={image.title}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <span className="nb-viewer-mark" aria-hidden="true">rdp<span>_</span></span>
    <button className="nb-viewer-close" type="button" onClick={onClose} aria-label="Close expanded image" title="Close image">
      <X size={20} aria-hidden="true" />
    </button>
    <figure className="nb-viewer-figure">
      <img src={image.src} alt={image.alt} />
      <figcaption>{image.title}</figcaption>
    </figure>
  </dialog>;
}
