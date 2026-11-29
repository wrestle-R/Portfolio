// Keep content readable when an image is slow or unavailable.
export function installImageStates(root = document) {
  const selector = 'main img, .nb-project img, .nb-win-grid img, .nb-image-viewer img';
  const fallback = '/image-unavailable.svg';
  function update(image) {
    if (!image.matches(selector)) return;
    if (image.dataset.mediaState === 'error' && image.getAttribute('src') === fallback) return;
    image.classList.add('progressive-image');
    image.dataset.mediaState = !image.complete ? 'loading' : image.naturalWidth ? 'ready' : 'error';
    if (image.dataset.mediaState === 'error') {
      // Remove responsive candidates as well, or the browser can keep using the broken URL.
      image.removeAttribute('srcset');
      image.closest('picture')?.querySelectorAll('source').forEach(source => source.removeAttribute('srcset'));
      image.src = fallback;
    }
  }
  const scan = node => {
    if (node instanceof HTMLImageElement) update(node);
    node.querySelectorAll?.(selector).forEach(update);
  };
  const settled = event => { if (event.target instanceof HTMLImageElement) update(event.target); };
  root.addEventListener('load', settled, true);
  root.addEventListener('error', settled, true);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') update(record.target);
      else record.addedNodes.forEach(scan);
    }
  });
  observer.observe(root, {subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'srcset']});
  scan(root);
  return () => {
    observer.disconnect();
    root.removeEventListener('load', settled, true);
    root.removeEventListener('error', settled, true);
  };
}
