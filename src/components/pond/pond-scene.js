import { createSpine, followSpine, paintFish } from './pond-fish';
import { paintPondWater } from './pond-water';

const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const random = (low, high) => low + Math.random() * (high - low);
const ease = value => value * value * (3 - 2 * value);
const angleDelta = value => Math.atan2(Math.sin(value), Math.cos(value));
const approach = (value, target, rate, dt) => value + (target - value) * (1 - Math.exp(-rate * dt));
const controls = 'a,button,input,textarea,select,label,[role=button],[contenteditable=true],[role=dialog]';
const opaque = '.nb-banner,.nb-project,.nb-win-grid,.nb-contact,.nb-object,.nb-avatar,.nb-post,.nb-stack > div';
const growthPerBite = .08;
const maxBites = 5;
const biteRadius = 10;
const temperaments = [
  { name: 'calm', size: 1.06, cruise: 24, turn: .86, curiosity: .6, comfort: 90, startle: .55, moods: [.35, .40, .92] },
  { name: 'curious', size: .68, cruise: 29, turn: 1.08, curiosity: 1.25, comfort: 56, startle: .65, moods: [.30, .48, .63] },
  { name: 'steady', size: .87, cruise: 25, turn: .92, curiosity: .9, comfort: 72, startle: .6, moods: [.35, .46, .85] },
];

// Fish live in document coordinates. Scrolling changes the camera, never their path.
export function createPondScene(root) {
  const notebook = root.closest('.notebook');
  const content = notebook.querySelector('.nb-refresh-content');
  const water = root.querySelector('.pond-water');
  const ctx = water.getContext('2d');
  const viewport = window.visualViewport;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map();
  let width = notebook.clientWidth, height = notebook.offsetHeight;
  let dpr = Math.min(devicePixelRatio || 1, 2);
  let frame = 0, previous = null, time = 0, waterClock = 0;
  let dirty = true, layoutDirty = true, destroyed = false;
  let fragments = [], viewTop = 0, ripples = [], gridInk = '', paper = '', dark = false;
  let food = null;
  const leadFromLeft = width > 960 && Math.random() < .5;
  const fish = [...root.querySelectorAll('.pond-swimmer')].map((node, index) => {
    const canvas = node.firstElementChild;
    const temperament = temperaments[index];
    const fromLeft = index % 2 === 0 ? leadFromLeft : !leadFromLeft;
    const angle = fromLeft ? 0 : Math.PI;
    const entryAt = index * .85;
    node.dataset.personality = temperament.name;
    return { node, canvas, context: canvas.getContext('2d'), temperament,
      fromLeft, x: fromLeft ? -38 : width + 38, y: null, band: index, top: 0, bottom: height,
      entryAt, entering: !motion.matches, visibility: motion.matches ? 1 : 0,
      angle, turnRate: 0, spine: createSpine(angle),
      cruise: temperament.cruise, speed: temperament.cruise,
      bites: 0, growth: 0, phase: random(0, TAU), seed: random(0, 100),
      goalX: width * (fromLeft ? .7 : .3), goalY: 0,
      decideAt: entryAt + random(3, 7), pace: 1, alert: 0, rippleAt: entryAt + .25,
      mood: 'explore', moodAt: entryAt, moodUntil: entryAt + random(2, 4),
      effort: [.35, .6, .45][index],
      wander: 0, wanderTarget: random(-.5, .5), wanderAt: random(1, 3),
      friend: null, returning: false,
    };
  });

  function scaleOf(f) {
    return f.temperament.size * (1 + f.growth) * (width < 600 ? .8 : 1);
  }

  // Test the whole approach, so the nose and tail both clear the nearest line.
  function placeFish(f) {
    const left = f.fromLeft;
    const span = f.bottom - f.top;
    const target = f.top + Math.min(span * (f.band === 1 ? .78 : .26), 260) + f.seed * .6 - 30;
    const edge = Math.min(width * .43, 154);
    const nearby = fragments.filter(r => left ? r.x < edge : r.x + r.width > width - edge);
    let best = -Infinity;
    for (let y = f.top; y <= Math.min(f.bottom, target + 180); y += 6) {
      let clearance = 46;
      for (const r of nearby) clearance = Math.min(clearance, Math.max(r.y - y, y - r.y - r.height));
      const score = clearance - Math.abs(y - target) * .07;
      if (score > best) { f.y = y; best = score; }
    }
    f.goalY = clamp(f.y + (left ? 28 : -25), f.top, f.bottom);
    if (!f.entering) f.x = left ? 122 : width - 122;
  }

  function resizeFishCanvases() {
    // Keep the koi sharp when browser zoom or pinch zoom enlarges the canvas.
    const scale = clamp((devicePixelRatio || 1) * (viewport?.scale || 1), 1.5, 4);
    const canvasWidth = Math.round(224 * scale), canvasHeight = Math.round(224 * scale);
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
    if (oldWidth !== width) food = null;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const origin = notebook.getBoundingClientRect();
    viewTop = -origin.top;
    const projects = notebook.querySelector('#projects').getBoundingClientRect();
    const projectsTop = projects.top - origin.top;
    const projectsBottom = projects.bottom - origin.top;
    const bannerBottom = content.querySelector('.nb-banner').getBoundingClientRect().bottom - origin.top;
    for (const f of fish) {
      // Keep the entire fish clear of Projects, including the tail during a turn.
      const aboveProjects = f.band < 2;
      f.top = aboveProjects ? Math.min(bannerBottom + 41, projectsTop - 86) : projectsBottom + 86;
      f.bottom = aboveProjects ? projectsTop - 86 : height - 86;
      if (f.y === null) continue;
      f.goalY = clamp(f.goalY, f.top, f.bottom);
      if (f.entering) {
        if (!f.fromLeft) f.x += width - oldWidth;
      } else {
        f.x = clamp(f.x * width / oldWidth, 35, width - 35);
      }
      f.goalX = clamp(f.goalX * width / oldWidth, 55, width - 55);
      if (!f.returning) f.y = clamp(f.y, f.top, f.bottom);
    }
    resizeFishCanvases();
    const w = Math.ceil(innerWidth * dpr), h = Math.ceil(innerHeight * dpr);
    if (water.width !== w || water.height !== h) { water.width = w; water.height = h; }
    gridInk = getComputedStyle(notebook).getPropertyValue('--nb-grid').trim();
    dark = document.documentElement.dataset.theme === 'dark';
    paper = getComputedStyle(notebook).getPropertyValue('--nb-bg').trim();
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    const boxes = [];
    let text;
    while ((text = walker.nextNode())) {
      const parent = text.parentElement;
      if (!text.textContent.trim() || parent.closest(`button,input,textarea,svg,script,style,[aria-hidden=true],.sr-only,${opaque}`)) continue;
      const range = document.createRange(); range.selectNodeContents(text);
      for (const rect of range.getClientRects()) {
        if (rect.width > 3 && rect.height > 3) boxes.push({ x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height });
      }
    }
    for (const node of content.querySelectorAll('.nb-avatar,.nb-stack > div,.nb-calendar')) {
      const rect = node.getBoundingClientRect();
      boxes.push({ x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height });
    }
    fragments = boxes;
    // Fonts and live content can move the gap before a swimmer arrives.
    for (const f of fish) if (f.y === null || f.entering || motion.matches) placeFish(f);
    layoutDirty = false; dirty = true;
  }

  function addRipple(x, y, touch, strength = 1, angle = 0) {
    ripples.push({ x, y, born: time, touch, strength, angle, life: touch ? 1.35 : 1.55 });
    if (ripples.length > 40) ripples.shift();
    dirty = true;
  }

  function feed(point) {
    const distance = f => Math.hypot(point.x - f.x, point.y - f.y);
    const racers = [...fish].sort((a, b) => distance(a) - distance(b)).slice(0, 2);
    for (const f of racers) {
      // On long pages an unseen rival may be several screens away. Let it
      // swim in from the edge, keeping every visible fish on its own path.
      if (!inView(f)) {
        f.y = f.y < viewTop ? viewTop - 12 : viewTop + innerHeight + 12;
        f.x = clamp(f.x, 32, width - 32);
        f.angle = Math.atan2(point.y - f.y, point.x - f.x);
        f.spine.headings.fill(f.angle);
        f.turnRate = 0;
      }
      f.entering = false;
      f.returning = true;
      // A longer run gives more room to sprint. Turns and individual
      // bursts decide the finish, even when one koi starts farther away.
      f.sprint = clamp(22 + distance(f) * random(.58, .76), 55, 650);
    }
    const gap = Math.min(...racers.map(distance));
    food = { ...point, born: time, life: Math.max(6, gap / 300 + 3), distance: gap, racers };
    markDirty();
  }

  function seekFood(f, dt) {
    const dx = food.x - f.x, dy = food.y - f.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= biteRadius) return 0;
    const size = scaleOf(f);
    // Slow for a reversal. Accelerate once the mouth faces the food.
    const error = angleDelta(Math.atan2(dy, dx) - f.angle);
    const alignment = Math.max(0, Math.cos(error));
    const speed = 18 + Math.min(f.sprint, 20 + distance * 3) * alignment ** 3;
    f.speed = approach(f.speed, speed, speed > f.speed ? 5 : 17, dt);
    f.turnRate = approach(f.turnRate, clamp(error * 6, -4.3, 4.3), 14, dt);
    const turn = f.turnRate * dt;
    const travel = Math.min(f.speed * dt, distance);
    const heading = f.angle + turn / 2;
    f.angle += turn;
    f.x += Math.cos(heading) * travel;
    f.y += Math.sin(heading) * travel;
    f.phase += dt * (6 + Math.min(9, f.speed / 20));
    f.effort = approach(f.effort, .84, 5, dt);
    followSpine(f, Math.max(travel / size, Math.abs(turn) * 27));

    const remaining = Math.hypot(food.x - f.x, food.y - f.y);
    food.distance = Math.min(food.distance, remaining);
    // Fraction of this frame at which the mouth reached the crumbs.
    return remaining <= biteRadius ? (distance - biteRadius) / (distance - remaining) : Infinity;
  }

  function race(dt) {
    const [a, b] = food.racers;
    food.distance = Infinity;
    const first = seekFood(a, dt), second = seekFood(b, dt);
    if (first === Infinity && second === Infinity) return;
    const winner = first <= second ? a : b;
    winner.bites = Math.min(maxBites, winner.bites + 1);
    for (const f of food.racers) {
      f.mood = 'coast';
      f.moodAt = time;
      f.moodUntil = time + 1.2;
      f.decideAt = time;
      f.speed = Math.min(f.speed, f.cruise * 1.8);
      f.turnRate = 0;
    }
    addRipple(food.x, food.y, true, .52);
    food = null;
  }

  function updateFish(f, dt) {
    const target = f.bites * growthPerBite;
    f.growth = target - f.growth < .0001 ? target : approach(f.growth, target, 5, dt);
    if (!f.entering && f.visibility < 1) f.visibility = Math.min(1, f.visibility + dt * 3);
    if (food?.racers.includes(f)) return;
    if (f.entering) {
      if (!inView(f)) { f.entryAt += dt; return; }
      // Cruise through the edge, easing out of the first strong tail strokes.
      const age = time - f.entryAt;
      if (age < 0) return;
      const burst = Math.max(0, 1 - age / 2.4);
      f.visibility = ease(Math.min(1, age / .55));
      f.speed = f.cruise + 113 * burst ** 2;
      f.x += Math.cos(f.angle) * f.speed * dt;
      f.phase += dt * TAU * (1 + burst * .55);
      if (age < 2.4) return;
      f.moodAt = time;
      f.moodUntil = time + random(2, 4);
      f.decideAt = time + random(2, 5);
      f.entering = false;
    }
    const personality = f.temperament;
    if (f.returning && f.y >= f.top && f.y <= f.bottom) f.returning = false;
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
    const lookAhead = 78 + f.speed * .65;
    const aheadX = f.x + Math.cos(f.angle) * lookAhead, aheadY = f.y + Math.sin(f.angle) * lookAhead;
    if (aheadX < margin) dx += (margin - aheadX) / 38;
    if (aheadX > width - margin) dx -= (aheadX - width + margin) / 38;
    if (aheadY < f.top + 55) dy += (f.top + 55 - aheadY) / 45;
    if (aheadY > f.bottom - 55) dy -= (aheadY - f.bottom + 55) / 45;
    const error = angleDelta(Math.atan2(dy, dx) - f.angle);
    // Keep a minimum turn radius even while coasting.
    const turnLimit = Math.min(personality.turn + f.alert * .35, f.speed / (58 * scaleOf(f)));
    // Ease the angular acceleration as well as the angle. No constant-rate pivots.
    const desiredTurn = turnLimit * Math.tanh(error * 1.5);
    f.turnRate = approach(f.turnRate, desiredTurn, 3.8, dt);
    f.angle += f.turnRate * dt;
    const age = time - f.moodAt;
    const drive = f.mood === 'scoot' ? .85 + Math.exp(-age * 1.8) * 1.15
      : f.mood === 'coast' ? .38 : f.mood === 'follow' ? 1.22 : .83;
    const effort = f.mood === 'coast' ? .12 : f.mood === 'scoot' ? .6 + Math.exp(-age * 2) : .55;
    f.effort = approach(f.effort, effort + f.alert * .7, 3, dt);
    const stroke = Math.max(0, Math.sin(f.phase)) ** 4;
    const cruiseSpeed = f.cruise * (width < 600 ? .82 : 1) * f.pace * drive * (1 + stroke * .22) * (1 + f.alert * .9) / (1 + Math.abs(f.turnRate) * .18);
    const targetSpeed = Math.max(cruiseSpeed, Math.min(1, Math.abs(error)) * 29 * scaleOf(f));
    f.speed = approach(f.speed, targetSpeed, targetSpeed > f.speed ? 3.2 : 1.2, dt);
    f.x = clamp(f.x + Math.cos(f.angle) * f.speed * dt, 14, width - 14);
    f.y += Math.sin(f.angle) * f.speed * dt;
    if (!f.returning) f.y = clamp(f.y, f.top, f.bottom);
    followSpine(f, f.speed * dt / scaleOf(f));
    f.phase += dt * TAU * (.35 + f.effort * 1.15);
    f.alert = Math.max(0, f.alert - dt * .65);
    if (time > f.rippleAt && inView(f)) {
      const trailing = f.spine.headings[5], tailDistance = 72 * scaleOf(f);
      addRipple(f.x - Math.cos(trailing) * tailDistance, f.y - Math.sin(trailing) * tailDistance, false, f.visibility, f.spine.headings[10]);
      f.rippleAt = time + random(.67, .88);
    }
  }

  function inView(f) {
    const reach = 110 * scaleOf(f);
    return f.y > viewTop - reach && f.y < viewTop + innerHeight + reach;
  }

  function drawFish(f) {
    const visible = inView(f);
    const size = scaleOf(f);
    if (visible || dirty) {
      f.node.style.transform = `translate(${f.x.toFixed(3)}px,${f.y.toFixed(3)}px) rotate(${f.angle.toFixed(5)}rad) scale(${size})`;
    }
    if (!visible || !f.visibility) {
      if (f.node.style.opacity !== '0') f.node.style.opacity = '0';
      return;
    }
    const context = f.context;
    context.setTransform(f.canvas.width / 224, 0, 0, f.canvas.height / 224, 0, 0);
    context.clearRect(0, 0, 224, 224);
    context.translate(112, 112);
    paintFish(context, f, motion.matches ? 0 : .24 + f.effort * .42 + f.alert * .16, dark);

    // Follow the actual curve through a feeding turn. A tail brushing a
    // line of type should barely dim the head in open water.
    const cos = Math.cos(f.angle) * size, sin = Math.sin(f.angle) * size;
    const reach = 100 * size + 15;
    let shade = 0;
    for (const r of fragments) {
      if (r.y > f.y + reach || r.y + r.height < f.y - reach ||
          r.x > f.x + reach || r.x + r.width < f.x - reach) continue;
      for (let i = 8; i < f.spine.points.length; i += 13) {
        const p = f.spine.points[i];
        const x = f.x + p.x * cos - p.y * sin;
        const y = f.y + p.x * sin + p.y * cos;
        const gap = Math.max(r.x - x, x - r.x - r.width, r.y - y, y - r.y - r.height);
        const overlap = ease(clamp((p.width * size + 9 - gap) / 15, 0, 1));
        shade = Math.max(shade, overlap * (i < 48 ? .87 : .57));
      }
    }
    // Keep both competitors in sight as they cross the reading column.
    if (food?.racers.includes(f)) shade = Math.min(shade, .53);
    f.node.style.opacity = (f.visibility * (1 - shade)).toFixed(3);
  }

  function draw() {
    if (dirty || (waterClock >= 1 / 30 && (food || ripples.length || fish.some(inView)))) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (!motion.matches) paintPondWater(ctx, { width, height: innerHeight, top: viewTop, time, fish, ripples, food, gridInk, paper, dark });
      waterClock %= 1 / 30;
    }
    fish.forEach(drawFish);
    dirty = false;
  }

  function tick(now) {
    frame = 0;
    if (destroyed || document.hidden) return;
    const dt = previous === null ? 1 / 60 : clamp((now - previous) / 1000, 0, .05);
    previous = now;
    if (layoutDirty) measure();
    else if (dirty) viewTop = -notebook.getBoundingClientRect().top;
    if (!motion.matches && (food || fish.some(inView) || ripples.length)) {
      time += dt; waterClock += dt;
      if (food && time - food.born >= food.life) { food = null; dirty = true; }
      const previousCount = ripples.length;
      ripples = ripples.filter(r => time - r.born < r.life);
      if (previousCount && !ripples.length) dirty = true;
      pointers.forEach((p, id) => { if (time - p.updated > (p.down ? 8 : 2)) pointers.delete(id); });
      fish.forEach(f => updateFish(f, dt));
      if (food) race(dt);
      frame = requestAnimationFrame(tick);
    } else {
      previous = null;
    }
    draw();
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
    pointers.set(event.pointerId, { ...p, tap: p, down: true, updated: time, trailAt: time, trailX: p.x, trailY: p.y });
    addRipple(p.x, p.y, true);
    markDirty();
  }
  function onMove(event) {
    if (!inputAllowed(event)) return;
    const existing = pointers.get(event.pointerId);
    if (!existing && event.pointerType !== 'mouse') return;
    const p = point(event);
    const pointer = existing || { down: false, trailAt: time, trailX: p.x, trailY: p.y };
    if (pointer.tap && Math.hypot(p.x - pointer.tap.x, p.y - pointer.tap.y) > 9) pointer.tap = null;
    if (pointer.down && time - pointer.trailAt > .16 && Math.hypot(p.x - pointer.trailX, p.y - pointer.trailY) > 28) {
      addRipple(p.x, p.y, true, .35);
      pointer.trailAt = time; pointer.trailX = p.x; pointer.trailY = p.y;
    }
    Object.assign(pointer, p, { updated: time });
    pointers.set(event.pointerId, pointer);
  }
  function onUp(event) {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const tap = pointer.tap;
    pointers.delete(event.pointerId);
    if (!tap || event.type !== 'pointerup' || !inputAllowed(event) || window.getSelection()?.isCollapsed === false) return;
    const p = point(event);
    if (Math.hypot(p.x - tap.x, p.y - tap.y) <= 9) feed(p);
  }
  function clearPointers() { pointers.clear(); }
  function markDirty() {
    dirty = true;
    if (!frame && !destroyed && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function invalidate() { layoutDirty = true; markDirty(); }
  function onZoom() { resizeFishCanvases(); markDirty(); }
  function onVisibility() { previous = null; clearPointers(); markDirty(); }
  function onMotion() {
    if (motion.matches) {
      fish.forEach(f => {
        f.visibility = 1;
        if (f.entering) { f.entering = false; placeFish(f); }
      });
      food = null;
      ripples = [];
      clearPointers();
    }
    markDirty();
  }
  const resize = new ResizeObserver(invalidate); resize.observe(content);
  const appearance = new MutationObserver(invalidate);
  appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', invalidate);
  viewport?.addEventListener('resize', onZoom);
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
  markDirty();
  return {
    destroy() {
      destroyed = true; cancelAnimationFrame(frame); resize.disconnect(); appearance.disconnect();
      window.removeEventListener('resize', invalidate); window.removeEventListener('scroll', markDirty);
      viewport?.removeEventListener('resize', onZoom);
      window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', clearPointers); document.removeEventListener('visibilitychange', onVisibility);
      motion.removeEventListener('change', onMotion); notebook.classList.remove('pond-active'); delete root.dataset.ready;
    },
  };
}
