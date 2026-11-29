// A slow glide with a small, bounded spring as the section comes to rest.
export function scrollToSection(target) {
  const root = document.documentElement;
  const padding = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const maxY = Math.max(0, root.scrollHeight - window.innerHeight);
  const end = Math.max(0, Math.min(maxY, target.getBoundingClientRect().top + window.scrollY - padding));
  const start = window.scrollY;
  const distance = end - start;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(distance) < 2) {
    window.scrollTo({top: end, behavior: 'instant'});
    return () => {};
  }

  const duration = Math.min(1650, 1250 + Math.abs(distance) * 0.08);
  let frame = 0;
  let startedAt;
  function cancel() {
    cancelAnimationFrame(frame);
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('pointerdown', cancel);
    window.removeEventListener('keydown', interruptKey);
  }
  function interruptKey(event) {
    if (['Escape', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancel();
  }
  function tick(now) {
    startedAt ??= now;
    const time = Math.min(1, (now - startedAt) / duration);
    if (time === 1) {
      window.scrollTo({top: end, behavior: 'instant'});
      cancel();
      return;
    }
    const glide = time ** 3;
    const back = 1 + 1.8 * (glide - 1) ** 3 + 0.8 * (glide - 1) ** 2;
    // Long jumps get the same gentle settle instead of a large bounce.
    const progress = back > 1 ? 1 + 28 / Math.abs(distance) * Math.tanh((back - 1) * Math.abs(distance) / 28) : back;
    const top = Math.max(0, Math.min(maxY, start + distance * progress));
    window.scrollTo({top, behavior: 'instant'});
    frame = requestAnimationFrame(tick);
  }
  window.addEventListener('wheel', cancel, {passive: true});
  window.addEventListener('touchstart', cancel, {passive: true});
  window.addEventListener('pointerdown', cancel, {passive: true});
  window.addEventListener('keydown', interruptKey);
  frame = requestAnimationFrame(tick);
  return cancel;
}
