const TAU = Math.PI * 2;
const length = 78;
const joint = 6;

// Distances down the back, starting at the mouth. Each patch crosses
// the spine at a different angle and wraps around the flank.
const coats = [
  {
    light: ['#f9eed8', '#d44013', '#25262a', '#bd8867'],
    dark: ['#f9f1dd', '#ea501d', '#202431', '#edc39d'],
    patches: [
      [1, 3,-4, 8,-9, 16,-8, 13,-5, 20,-3, 17,1, 13,2, 10,6, 6,4, 6,1],
      [1, 22,4, 20,-3, 23,-9, 29,-8, 30,-4, 38,-6, 36,1, 39,4, 32,10, 25,12, 26,7],
      [2, 16,7, 21,4, 25,6, 24,11, 17,12],
      [2, 25,-13, 29,-5, 35,-3, 31,-1, 36,1, 40,-3, 38,-9],
      [1, 40,-7, 47,-10, 48,-4, 54,-1, 52,3, 46,6, 42,3, 43,0],
      [2, 49,5, 55,1, 60,3, 58,8],
      [1, 58,-3, 62,-6, 68,-2, 65,1, 66,4, 60,3],
      [2, 67,-5, 71,-6, 73,0, 69,-1],
    ],
  },
  {
    light: ['#ffcf60', '#e68b12', '#b15408', '#d88b20'],
    dark: ['#ffdc78', '#ffa424', '#cb6714', '#ffca61'],
    patches: [
      [1, 2,0, 8,-9, 14,-7, 19,-2, 15,3, 11,1, 8,4],
      [1, 14,12, 26,4, 36,6, 40,3, 53,6, 53,10],
      [1, 22,-9, 26,-3, 39,-5, 46,-1, 56,-3, 66,3, 77,0, 77,-8],
      [2, 34,13, 42,8, 47,8, 52,5, 63,6],
    ],
  },
  {
    light: ['#cae1e5', '#487da1', '#1d3956', '#548292'],
    dark: ['#d1ebf5', '#5997c3', '#213b5c', '#a9cbd8'],
    patches: [
      [1, 2,-5, 10,-7, 19,-3, 20,5, 12,8, 4,4],
      [1, 16,-2, 20,-9, 38,-9, 47,-6, 53,-8, 64,-3, 75,0, 58,4, 40,4, 29,8, 22,5],
      [2, 12,-8, 17,-2, 22,-3, 23,-9],
      [2, 23,5, 28,0, 32,1, 36,5, 31,8, 29,12, 23,10],
      [2, 34,-10, 39,-2, 48,1, 51,-3, 47,-8],
      [1, 46,7, 50,2, 62,0, 70,4],
      [2, 54,4, 57,-1, 61,0, 62,4, 66,6],
    ],
  },
];

// Cross sections of a carp. The shoulders sit just behind the gill covers.
const profile = [0, 5.7, 7.5, 8.6, 9.5, 10.3, 10.6, 10.5, 10, 9.3, 8.4, 7.4, 6.3, 5.3, 4.3, 3.4, 2.7, 2.2, 1.9, 2.1, 2.7];

function halfWidth(i) {
  const n = Math.floor(i / 4);
  return i < 4 ? 5.7 * Math.sqrt(i / 4) : profile[n] + (profile[n + 1] - profile[n]) * (i / 4 - n);
}

export function createSpine(angle) {
  const headings = new Float64Array(length / joint + 1).fill(angle);
  const points = Array.from({ length: length + 1 }, (_, i) => ({
    x: 0, y: 0, cos: 1, sin: 0, yaw: 0,
    width: halfWidth(i),
  }));
  return { headings, points };
}

// Pass turns down the body by distance travelled, independently of frame rate.
export function followSpine({ spine: { headings }, angle }, distance) {
  const steps = Math.max(1, Math.ceil(distance / joint));
  const weight = distance / (steps * joint);
  for (let step = 0; step < steps; step++) {
    for (let i = headings.length - 1; i > 0; i--) {
      headings[i] += (headings[i - 1] - headings[i]) * weight;
    }
    headings[0] = angle;
  }
}

function pose({ spine: { headings, points }, phase, angle }, amplitude) {
  for (let i = 1; i <= length; i++) {
    const j = Math.floor((i - 1) / joint);
    const bearing = headings[j] + (headings[j + 1] - headings[j]) * (i / joint - j);
    const t = i / length;
    const p = points[i], prev = points[i - 1];
    p.yaw = bearing - angle + amplitude * t * t * Math.sin(phase - 5.6 * t);
    p.cos = Math.cos(p.yaw);
    p.sin = Math.sin(p.yaw);
    p.x = prev.x - (p.cos + prev.cos) / 2;
    p.y = prev.y - (p.sin + prev.sin) / 2;
  }
  return points;
}

// Each fin has a soft membrane, a thicker leading ray and a fine trailing edge.
function fin(ctx, p, side, offset, sweep, size, tint) {
  ctx.save();
  ctx.translate(p.x - side * offset * p.sin, p.y + side * offset * p.cos);
  ctx.rotate(p.yaw - side * sweep);
  ctx.scale(size, side * size);
  ctx.beginPath();
  ctx.moveTo(0, -1.8);
  ctx.bezierCurveTo(-6, -3, -12, -5, -17, .5);
  ctx.bezierCurveTo(-17, 5, -9, 8, -4, 5);
  ctx.quadraticCurveTo(-1, 4, 0, 1);
  ctx.closePath();
  const fan = ctx.createLinearGradient(0, 0, -19, 3);
  fan.addColorStop(0, tint + 'da');
  fan.addColorStop(.34, tint + 'ae');
  fan.addColorStop(.82, tint + '69');
  fan.addColorStop(1, tint + '95');
  ctx.fillStyle = fan;
  ctx.fill();
  ctx.clip();
  for (let i = -4; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * .22);
    ctx.bezierCurveTo(-7, i * .5, -12, i * 1.12 - 1, -22, i * .69 + 3);
    ctx.lineWidth = i === 4 ? .78 : .35;
    ctx.strokeStyle = i % 2 ? '#fff8ea68' : '#51443848';
    ctx.stroke();
  }
  ctx.restore();
}

// One continuous forked tail. The web trails the last vertebra through
// the stroke, with the longest rays flexing at the outer tips.
function tail(ctx, p, bend, tint) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.yaw);
  const web = ctx.createLinearGradient(0, 0, -30, 0);
  web.addColorStop(0, tint);
  web.addColorStop(.43, tint + '9c');
  web.addColorStop(1, tint + '55');
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.bezierCurveTo(-12, 2, -14, 14 + bend, -31, 12 + bend);
  ctx.bezierCurveTo(-25, 10 + bend, -18, 3 + bend * .5, -18, bend * .4);
  ctx.bezierCurveTo(-18, -3 + bend * .5, -25, -10 + bend, -30, -12 + bend);
  ctx.bezierCurveTo(-16, -14 + bend, -12, -2, 0, -2);
  ctx.fillStyle = web;
  ctx.fill();
  ctx.clip();
  for (let j = -10; j <= 10; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * .15);
    ctx.bezierCurveTo(-13, j * .18, -18, j * 1.35 + bend, -31, j * 1.22 + bend);
    ctx.lineWidth = j % 2 === 0 ? .66 : .44;
    ctx.strokeStyle = j % 2 === 0 ? '#52453d3a' : '#fffae865';
    ctx.stroke();
  }
  ctx.restore();
}

// Put a point on the curved surface, in coordinates relative to the head.
function surface(path, spine, i, offset) {
  const p = spine[i];
  path.lineTo(p.x - offset * p.sin, p.y + offset * p.cos);
}

function skin(ctx, spine, palette, patches, dark) {
  const body = new Path2D();
  for (const side of [1, -1]) {
    for (let i = 0; i <= length; i++) {
      const j = side === 1 ? i : length - i;
      surface(body, spine, j, side * spine[j].width);
    }
  }
  body.closePath();
  ctx.save();
  const scale = ctx.getTransform().a;
  ctx.shadowColor = dark ? '#00000070' : '#303c454d';
  ctx.shadowBlur = 4 * scale;
  ctx.shadowOffsetY = 2 * scale;
  ctx.fillStyle = palette[0];
  ctx.fill(body);
  ctx.shadowColor = 'transparent';
  ctx.clip(body);
  for (const coords of patches) {
    const patch = new Path2D();
    let px, py;
    for (let i = 1; i < coords.length + 4; i += 2) {
      const j = 1 + (i - 1) % (coords.length - 1);
      const p = spine[coords[j]], offset = coords[j + 1];
      const x = p.x - p.sin * offset, y = p.y + p.cos * offset;
      if (i === 3) patch.moveTo((px + x) / 2, (py + y) / 2);
      if (i > 3) patch.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x; py = y;
    }
    patch.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = palette[coords[0]];
    ctx.lineWidth = .9;
    ctx.fill(patch);
    ctx.stroke(patch);
    // Uneven flecks at the edges of the pigment, fixed to the same scales.
    ctx.beginPath();
    for (let i = 1; i < coords.length; i += 2) {
      const p = spine[coords[i]];
      const offset = coords[i + 1] * .9;
      const x = p.x - offset * p.sin, y = p.y + offset * p.cos;
      const radius = .52 + .39 * Math.sin(i * 9);
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, TAU);
    }
    ctx.globalAlpha = .72;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Small specks of reflected light on the scales. Break up the rows on the flanks.
  for (let i = 19; i < 69; i += 3) {
    ctx.beginPath();
    for (let j = -3; j <= 3; j++) {
      const p = spine[i + Math.abs(j % 2)];
      const offset = j * 2.7 + .35 * Math.cos(i * 8 + j);
      const x = p.x - offset * p.sin, y = p.y + offset * p.cos;
      const a = p.yaw + Math.PI + .28 * Math.sin(i * 7 + j * 9);
      ctx.moveTo(x + 1.7 * Math.cos(a - .76), y + 1.7 * Math.sin(a - .76));
      ctx.arc(x, y, 1.7, a - .76, a + .76);
    }
    ctx.lineWidth = .78;
    ctx.strokeStyle = i % 2 ? '#fff8d837' : '#fff5d41c';
    ctx.stroke();
  }
  // Build up soft flank shading along the curved body, including in a turn.
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 9; layer++) {
      ctx.beginPath();
      for (let i = 0; i <= length; i += 2) {
        surface(ctx, spine, i, side * spine[i].width * (1 - layer * .085));
      }
      for (let i = length; i >= 0; i -= 2) {
        surface(ctx, spine, i, side * (spine[i].width + 1));
      }
      ctx.fillStyle = side > 0 ? '#1b242c0d' : '#34323508';
      ctx.fill();
    }
  }
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 13; i <= 19; i++) surface(ctx, spine, i, side * (10 - .15 * (i - 13) ** 2));
    ctx.strokeStyle = '#33272452';
    ctx.lineWidth = .65;
    ctx.stroke();
  }
  for (const width of [6, 3, 1]) {
    ctx.beginPath();
    for (let i = 7; i < 65; i++) surface(ctx, spine, i, -spine[i].width * .31);
    ctx.lineWidth = width;
    ctx.strokeStyle = '#fffef412';
    ctx.stroke();
  }
  ctx.restore();
}

export function paintFish(ctx, fish, amplitude, dark) {
  const spine = pose(fish, amplitude);
  const coat = coats[fish.band];
  const palette = dark ? coat.dark : coat.light;
  const stroke = Math.sin(fish.phase + .8);
  tail(ctx, spine[75], amplitude * stroke * 11, palette[3]);
  for (const side of [-1, 1]) {
    fin(ctx, spine[50], side, 4, .47, .54, palette[3]);
    fin(ctx, spine[21], side, 7, .69 + .22 * stroke, .94, palette[3]);
  }
  skin(ctx, spine, palette, coat.patches, dark);
  ctx.save();
  ctx.beginPath();
  for (let i = 29; i < 56; i++) surface(ctx, spine, i, Math.sin((i - 29) / 9) * 1.6);
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = '#38333330';
  ctx.stroke();
  ctx.lineWidth = .8;
  ctx.strokeStyle = '#ffeaca73';
  ctx.stroke();
  for (const side of [-1, 1]) {
    const eye = spine[9];
    ctx.beginPath();
    ctx.ellipse(eye.x, eye.y + side * 7.1, 1.24, .96, -.32 * side, 0, TAU);
    ctx.fillStyle = '#161b20';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, side * 3);
    ctx.quadraticCurveTo(-1, side * 6, -5, side * 8);
    ctx.lineWidth = .54;
    ctx.strokeStyle = palette[3];
    ctx.stroke();
  }
  ctx.restore();
}
