import { makeFishSprite, paintFish } from './pond-fish';
import { paintPondWater } from './pond-water';

const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const random = (low, high) => low + Math.random() * (high - low);
const ease = value => value * value * (3 - 2 * value);
const angleDelta = value => Math.atan2(Math.sin(value), Math.cos(value));
const approach = (value, target, rate, dt) => value + (target - value) * (1 - Math.exp(-rate * dt));
const controls = 'a,button,input,textarea,select,[contenteditable=true],[role=dialog]';
const opaque = '.nb-banner,.nb-project,.nb-win-grid,.nb-contact,.nb-object,.nb-avatar,.nb-post,.nb-stack > div';
const temperaments = [
  { name: 'calm', cruise: 24, turn: .86, curiosity: .6, comfort: 90, startle: .55, moods: [.35, .40, .92] },
  { name: 'curious', cruise: 29, turn: 1.08, curiosity: 1.25, comfort: 56, startle: .65, moods: [.30, .48, .63] },
  { name: 'steady', cruise: 25, turn: .92, curiosity: .9, comfort: 72, startle: .6, moods: [.35, .46, .85] },
];

// Fish live in document coordinates. Scrolling changes the camera, never their path.
export function createPondScene(root, image) {
  const notebook = root.closest('.notebook');
  const content = notebook.querySelector('.nb-refresh-content');
  const water = root.querySelector('.pond-water');
  const ctx = water.getContext('2d');
  const viewport = window.visualViewport;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sprite = makeFishSprite(image);
  const pointers = new Map();
  const protectedText = new Set();
  let width = notebook.clientWidth, height = notebook.offsetHeight;
  let dpr = Math.min(devicePixelRatio || 1, 2);
  let frame = 0, previous = null, time = 0, textClock = 0, waterClock = 0;
  let dirty = true, layoutDirty = true, destroyed = false;
  let fragments = [], ripples = [], gridInk = '', dark = false;
  const fish = [...root.querySelectorAll('.pond-swimmer')].map((node, index) => {
    const canvas = node.firstElementChild;
    const temperament = temperaments[index];
    const entryAt = index * .55;
    node.dataset.personality = temperament.name;
    return { node, canvas, context: canvas.getContext('2d'), sprite, temperament,
      x: width * [.22, .78, .75][index], y: null, band: index, top: 0, bottom: height,
      entryAt, visibility: motion.matches ? 1 : 0,
      angle: [.18, Math.PI + .13, Math.PI - .24][index], turnRate: 0,
      cruise: temperament.cruise, speed: [20, 24, 21][index],
      size: [1, .88, .94][index], phase: random(0, TAU), seed: random(0, 100),
      goalX: width * [.7, .32, .35][index], goalY: 0,
      decideAt: entryAt + random(3, 7), pace: 1, alert: 0, rippleAt: entryAt + .25,
      mood: 'explore', moodAt: entryAt, moodUntil: entryAt + random(2, 4),
      effort: [.35, .6, .45][index],
      wander: 0, wanderTarget: random(-.5, .5), wanderAt: random(1, 3),
      bend: 0, friend: null,
    };
  });

  function clearText() {
    protectedText.forEach(node => node.classList.remove('pond-text-clear'));
    protectedText.clear();
  }

  function resizeFishCanvases() {
    // Keep the koi sharp when browser zoom or pinch zoom enlarges the canvas.
    const scale = Math.min((devicePixelRatio || 1) * (viewport?.scale || 1), 5);
    const canvasWidth = Math.round(160 * scale), canvasHeight = Math.round(100 * scale);
    for (const f of fish) {
      if (f.canvas.width === canvasWidth && f.canvas.height === canvasHeight) continue;
      f.canvas.width = canvasWidth;
      f.canvas.height = canvasHeight;
      f.context.imageSmoothingQuality = 'high';
      dirty = true;
    }
  }

  function measure() {
    const oldWidth = width;
    width = notebook.clientWidth; height = notebook.offsetHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const origin = notebook.getBoundingClientRect();
    const projects = notebook.querySelector('#projects').getBoundingClientRect();
    const projectsTop = projects.top - origin.top;
    const projectsBottom = projects.bottom - origin.top;
    const bannerBottom = content.querySelector('.nb-banner').getBoundingClientRect().bottom - origin.top;
    for (const f of fish) {
      // Keep the entire fish clear of Projects, including the tail during a turn.
      const aboveProjects = f.band < 2;
      f.top = aboveProjects ? Math.min(bannerBottom + 55, projectsTop - 86) : projectsBottom + 86;
      f.bottom = aboveProjects ? projectsTop - 86 : height - 86;
      if (f.y === null) {
        const span = f.bottom - f.top;
        f.y = f.top + (aboveProjects ? span * [.27, .76][f.band] : Math.min(145, span * .28));
        f.goalY = f.y + (f.band === 1 ? -25 : 28);
      }
      f.goalY = clamp(f.goalY, f.top, f.bottom);
      f.x = clamp(f.x * width / oldWidth, 48, width - 48);
      f.goalX = clamp(f.goalX * width / oldWidth, 55, width - 55);
      f.y = clamp(f.y, f.top, f.bottom);
    }
    resizeFishCanvases();
    water.width = Math.ceil(innerWidth * dpr); water.height = Math.ceil(innerHeight * dpr);
    gridInk = getComputedStyle(notebook).getPropertyValue('--nb-grid').trim();
    dark = document.documentElement.dataset.theme === 'dark';
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    const boxes = [];
    let text;
    while ((text = walker.nextNode())) {
      const parent = text.parentElement;
      if (!text.textContent.trim() || parent.closest(`button,input,textarea,svg,script,style,[aria-hidden=true],.sr-only,${opaque}`)) continue;
      const range = document.createRange(); range.selectNodeContents(text);
      for (const rect of range.getClientRects()) {
        if (rect.width > 3 && rect.height > 3) boxes.push({ node: parent, x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height });
      }
    }
    fragments = boxes;
    clearText();
    layoutDirty = false; dirty = true;
  }

  function addRipple(x, y, touch, strength = 1, angle = 0) {
    ripples.push({ x, y, born: time, touch, strength, angle, life: touch ? 1.35 : 1.55 });
    if (ripples.length > 40) ripples.shift();
    dirty = true;
  }

  function updateFish(f, dt) {
    if (time < f.entryAt) return;
    f.visibility = Math.max(f.visibility, ease(clamp((time - f.entryAt) / 1.45, 0, 1)));
    const personality = f.temperament;
    if (time > f.moodUntil) {
      const choice = Math.random();
      const [explore, scoot, coast] = personality.moods;
      f.mood = choice < explore ? 'explore' : choice < scoot ? 'scoot' : choice < coast ? 'coast' : 'follow';
      f.friend = fish.filter(other => other !== f && other.visibility > 0 && Math.hypot(other.x - f.x, other.y - f.y) < 520)
        .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
      if (f.mood === 'follow' && !f.friend) f.mood = 'explore';
      f.moodAt = time;
      f.moodUntil = time + (f.mood === 'scoot' ? random(1.3, 2.1) : random(3, 5.5));
    }
    if (time > f.wanderAt) {
      f.wanderTarget = random(-.65, .65);
      f.wanderAt = time + random(1.3, 3.2);
    }
    f.wander = approach(f.wander, f.wanderTarget, 1.1, dt);
    // A reached goal gets a new destination once, rather than changing every frame.
    if (time > f.decideAt) {
      const bearing = f.angle + random(-1.35, 1.35);
      const distance = random(200, 500);
      f.goalX = clamp(f.x + Math.cos(bearing) * distance, 65, width - 65);
      f.goalY = clamp(f.y + Math.sin(bearing) * distance, f.top, f.bottom);
      f.pace = random(.85, 1.15);
      f.decideAt = time + random(3, 6);
    }
    const toGoal = Math.atan2(f.goalY - f.y, f.goalX - f.x);
    const meander = f.wander + Math.sin(time * .83 + f.seed) * .14;
    let dx = Math.cos(toGoal + meander), dy = Math.sin(toGoal + meander);
    if (f.mood === 'follow' && f.friend) {
      // Follow beside another fish for a moment, then peel away on its own clock.
      const side = Math.sin(f.seed) > 0 ? 1 : -1;
      const tx = f.friend.x - Math.cos(f.friend.angle) * 90 - Math.sin(f.friend.angle) * side * 65;
      const ty = f.friend.y - Math.sin(f.friend.angle) * 90 + Math.cos(f.friend.angle) * side * 65;
      const heading = Math.atan2(ty - f.y, tx - f.x) + meander * .3;
      dx = Math.cos(heading); dy = Math.sin(heading);
    }
    for (const other of fish) {
      if (other === f || !other.visibility) continue;
      const vx = f.x - other.x, vy = f.y - other.y, distance = Math.hypot(vx, vy);
      if (distance > 0 && distance < 125) { const force = (125 - distance) / 125; dx += vx / distance * force; dy += vy / distance * force; }
    }
    for (const pointer of pointers.values()) {
      const age = time - pointer.updated;
      if (age > (pointer.down ? 8 : 2)) continue;
      const vx = f.x - pointer.x, vy = f.y - pointer.y, distance = Math.hypot(vx, vy);
      if (distance < 1 || distance > 340) continue;
      const influence = (1 - distance / 340) * Math.max(0, 1 - age / (pointer.down ? 8 : 2));
      // Follow at a comfortable distance; a finger directly over a fish startles it.
      const direction = clamp((personality.comfort - distance) / 75, -.65, 1);
      dx += (vx / distance * direction - vy / distance * .18) * influence * 2.6 * personality.curiosity;
      dy += (vy / distance * direction + vx / distance * .18) * influence * 2.6 * personality.curiosity;
      if (pointer.down && distance < 130) f.alert = Math.max(f.alert, (1 - distance / 180) * personality.startle);
    }
    for (const ripple of ripples) {
      if (!ripple.touch) continue;
      const age = time - ripple.born;
      const vx = f.x - ripple.x, vy = f.y - ripple.y, distance = Math.hypot(vx, vy);
      if (distance < 1 || distance > 260 || age > 1.5) continue;
      const wave = Math.exp(-(((distance - age * 48) / 65) ** 2)) * ripple.strength * (1 - age / 1.5);
      dx += vx / distance * wave * 1.8; dy += vy / distance * wave * 1.8;
      f.alert = Math.max(f.alert, wave * .6 * personality.startle);
    }
    // Look ahead into the margins so fish turn before hitting a hard boundary.
    const margin = width < 600 ? 62 : 100;
    const lookAhead = 65 + f.speed * .65;
    const aheadX = f.x + Math.cos(f.angle) * lookAhead, aheadY = f.y + Math.sin(f.angle) * lookAhead;
    if (aheadX < margin) dx += (margin - aheadX) / 38;
    if (aheadX > width - margin) dx -= (aheadX - width + margin) / 38;
    if (aheadY < f.top + 55) dy += (f.top + 55 - aheadY) / 45;
    if (aheadY > f.bottom - 55) dy -= (aheadY - f.bottom + 55) / 45;
    const error = angleDelta(Math.atan2(dy, dx) - f.angle);
    const turnLimit = personality.turn + f.alert * .35;
    // Ease the angular acceleration as well as the angle. No constant-rate pivots.
    const desiredTurn = turnLimit * Math.tanh(error * 1.5);
    f.turnRate = approach(f.turnRate, desiredTurn, 3.8, dt);
    f.angle += f.turnRate * dt;
    // Start curling into the next heading while carrying the current turn through the tail.
    f.bend = approach(f.bend, desiredTurn * .6 + f.turnRate * .4, 6, dt);
    const age = time - f.moodAt;
    const drive = f.mood === 'scoot' ? .85 + Math.exp(-age * 1.8) * 1.15
      : f.mood === 'coast' ? .38 : f.mood === 'follow' ? 1.22 : .83;
    const effort = f.mood === 'coast' ? .12 : f.mood === 'scoot' ? .6 + Math.exp(-age * 2) : .55;
    f.effort = approach(f.effort, effort + f.alert * .7, 3, dt);
    const stroke = Math.max(0, Math.sin(f.phase)) ** 4;
    const targetSpeed = f.cruise * (width < 600 ? .82 : 1) * f.pace * drive * (1 + stroke * .22) * (1 + f.alert * .9) / (1 + Math.abs(f.turnRate) * .18);
    f.speed = approach(f.speed, targetSpeed, targetSpeed > f.speed ? 3.2 : 1.2, dt);
    f.x = clamp(f.x + Math.cos(f.angle) * f.speed * dt, 35, width - 35);
    f.y = clamp(f.y + Math.sin(f.angle) * f.speed * dt, f.top, f.bottom);
    f.phase += dt * TAU * (.35 + f.effort * 1.15);
    f.alert = Math.max(0, f.alert - dt * .65);
    if (time > f.rippleAt) {
      const tailDistance = 48 * f.size * (width < 600 ? .85 : 1);
      addRipple(f.x - Math.cos(f.angle) * tailDistance, f.y - Math.sin(f.angle) * tailDistance, false, .72 + f.visibility * .28, f.angle);
      f.rippleAt = time + random(.67, .88);
    }
  }

  function drawFish(f) {
    f.node.style.opacity = f.visibility.toFixed(3);
    const size = f.size * (width < 600 ? .85 : 1);
    f.node.style.transform = `translate(${f.x.toFixed(3)}px,${f.y.toFixed(3)}px) rotate(${f.angle.toFixed(5)}rad) scale(${size})`;
    if (!f.visibility) return;
    const context = f.context;
    context.setTransform(f.canvas.width / 160, 0, 0, f.canvas.height / 100, 0, 0);
    context.clearRect(0, 0, 160, 100);
    context.translate(94, 50);
    paintFish(context, f, motion.matches ? 0 : .16 + f.effort * .34 + f.alert * .16);
  }

  function updateText() {
    const active = new Set();
    for (const rect of fragments) {
      if (fish.some(f => f.visibility > .1 && Math.abs(f.x - rect.x - rect.width / 2) < rect.width / 2 + 85 * f.size && Math.abs(f.y - rect.y - rect.height / 2) < rect.height / 2 + 60 * f.size)) active.add(rect.node);
    }
    protectedText.forEach(node => { if (!active.has(node)) { node.classList.remove('pond-text-clear'); protectedText.delete(node); } });
    active.forEach(node => { if (!protectedText.has(node)) { node.classList.add('pond-text-clear'); protectedText.add(node); } });
  }

  function draw() {
    // Water has its own clock; expensive dot drawing never caps the fish's frame rate.
    if (dirty || waterClock >= 1 / 30) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
      paintPondWater(ctx, { width, height: innerHeight, origin: notebook.getBoundingClientRect(), time, fish, ripples, gridInk, dark, reduced: motion.matches });
      waterClock %= 1 / 30;
    }
    fish.forEach(drawFish);
    if (dirty || textClock > .06) { updateText(); textClock = 0; }
    dirty = false;
  }

  function tick(now) {
    if (destroyed) return;
    frame = requestAnimationFrame(tick);
    const dt = previous === null ? 1 / 60 : clamp((now - previous) / 1000, 0, .05);
    previous = now;
    if (document.hidden) return;
    if (layoutDirty) measure();
    const running = !motion.matches;
    if (running) {
      time += dt; textClock += dt; waterClock += dt;
      ripples = ripples.filter(r => time - r.born < r.life);
      pointers.forEach((p, id) => { if (time - p.updated > (p.down ? 8 : 2)) pointers.delete(id); });
      fish.forEach(f => updateFish(f, dt));
    }
    // No frame cap: poses and positions update on every display frame.
    if (running || dirty) draw();
  }

  function inputAllowed(event) {
    return !motion.matches && !document.querySelector('dialog[open]') && !content.inert && event.target instanceof Element && !event.target.closest(controls);
  }
  function point(event) {
    const origin = notebook.getBoundingClientRect();
    return { x: event.clientX - origin.left, y: event.clientY - origin.top };
  }
  function onDown(event) {
    if (!inputAllowed(event) || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const p = point(event);
    if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) return;
    pointers.set(event.pointerId, { ...p, down: true, updated: time, trailAt: time, trailX: p.x, trailY: p.y });
    addRipple(p.x, p.y, true);
  }
  function onMove(event) {
    if (!inputAllowed(event)) return;
    const existing = pointers.get(event.pointerId);
    if (!existing && event.pointerType !== 'mouse') return;
    const p = point(event);
    const pointer = existing || { down: false, trailAt: time, trailX: p.x, trailY: p.y };
    if (pointer.down && time - pointer.trailAt > .16 && Math.hypot(p.x - pointer.trailX, p.y - pointer.trailY) > 28) {
      addRipple(p.x, p.y, true, .35);
      pointer.trailAt = time; pointer.trailX = p.x; pointer.trailY = p.y;
    }
    Object.assign(pointer, p, { updated: time });
    pointers.set(event.pointerId, pointer);
  }
  function onUp(event) {
    const pointer = pointers.get(event.pointerId);
    if (pointer) { pointer.down = false; pointer.updated = time; }
  }
  function clearPointers() { pointers.clear(); }
  function markDirty() { dirty = true; }
  function invalidate() { layoutDirty = true; dirty = true; }
  function onVisibility() { previous = null; clearPointers(); markDirty(); }
  function onMotion() {
    if (motion.matches) fish.forEach(f => { f.visibility = 1; });
    ripples = []; clearPointers(); markDirty();
  }
  const resize = new ResizeObserver(invalidate); resize.observe(content);
  const appearance = new MutationObserver(invalidate);
  appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', invalidate);
  viewport?.addEventListener('resize', resizeFishCanvases);
  window.addEventListener('scroll', markDirty, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  window.addEventListener('blur', clearPointers);
  document.addEventListener('visibilitychange', onVisibility);
  motion.addEventListener('change', onMotion);
  void document.fonts.ready.then(() => { if (!destroyed) invalidate(); });
  notebook.classList.add('pond-active');
  measure(); draw(); root.dataset.ready = 'true';
  frame = requestAnimationFrame(tick);
  return {
    destroy() {
      destroyed = true; cancelAnimationFrame(frame); resize.disconnect(); appearance.disconnect(); clearText();
      window.removeEventListener('resize', invalidate); window.removeEventListener('scroll', markDirty);
      viewport?.removeEventListener('resize', resizeFishCanvases);
      window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', clearPointers); document.removeEventListener('visibilitychange', onVisibility);
      motion.removeEventListener('change', onMotion); notebook.classList.remove('pond-active'); delete root.dataset.ready;
    },
  };
}
