// Wait for the opening content to settle, then give it a quiet second before entry.
export function schedulePondStart(root, start) {
  let timer = 0, stopped = false;
  const page = root.closest('.notebook, .journal-site');
  const ready = () => document.readyState !== 'loading' && !document.hidden &&
    !document.documentElement.hasAttribute('data-intro-pending') &&
    !document.documentElement.hasAttribute('data-journal-intro-pending') &&
    (!page.dataset.refresh || page.dataset.refresh === 'done');
  const cleanup = () => {
    stopped = true;
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener('DOMContentLoaded', check);
    document.removeEventListener('visibilitychange', check);
  };
  const check = () => {
    if (stopped) return;
    if (!ready()) { clearTimeout(timer); timer = 0; return; }
    if (!timer) timer = setTimeout(() => {
      if (ready() && root.isConnected) { cleanup(); start(); }
      else { timer = 0; check(); }
    }, 1000);
  };
  const observer = new MutationObserver(check);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-intro-pending', 'data-journal-intro-pending'] });
  observer.observe(page, { attributes: true, attributeFilter: ['data-refresh'] });
  document.addEventListener('DOMContentLoaded', check);
  document.addEventListener('visibilitychange', check);
  check();
  return cleanup;
}
