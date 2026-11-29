const TAU = Math.PI * 2;

export function paintPondWater(ctx, { width, height, origin, time, fish, ripples, gridInk, dark, reduced }) {
  const top = -origin.top;
  const nearby = fish.filter(f => f.y > top - 150 && f.y < top + height + 150);
  ctx.save();
  ctx.translate(origin.left, origin.top);
  ctx.fillStyle = gridInk;
  ctx.beginPath();
  for (let y = Math.floor(top / 24) * 24 + 12; y < top + height + 24; y += 24) {
    for (let x = 12; x < width; x += 24) {
      let dx = 0, dy = 0;
      if (!reduced) {
        for (const f of nearby) {
          const vx = x - f.x, vy = y - f.y, squared = vx * vx + vy * vy;
          if (squared < 1 || squared > 19600) continue;
          const distance = Math.sqrt(squared);
          const flutter = Math.sin(distance * .085 - f.phase) * Math.exp(-squared / 6200) * 1.8;
          dx += vx / distance * flutter; dy += vy / distance * flutter;
        }
        for (const ripple of ripples) {
          const age = time - ripple.born;
          const vx = x - ripple.x, vy = y - ripple.y;
          const radius = age * (ripple.touch ? 34 : 36);
          const squared = vx * vx + vy * vy;
          if (squared < 1 || squared > (radius + 35) ** 2 || squared < Math.max(0, radius - 35) ** 2) continue;
          const distance = Math.sqrt(squared);
          const wave = Math.exp(-(((distance - radius) / 16) ** 2)) * (1 - age / ripple.life) * 1.4 * ripple.strength;
          dx += vx / distance * wave; dy += vy / distance * wave;
        }
      }
      ctx.moveTo(x + dx + .8, y + dy); ctx.arc(x + dx, y + dy, .8, 0, TAU);
    }
  }
  ctx.fill();

  for (const ripple of ripples) {
    const age = time - ripple.born, fade = Math.max(0, 1 - age / ripple.life);
    if (!fade || ripple.y < top - 300 || ripple.y > top + height + 300) continue;
    ctx.save(); ctx.translate(ripple.x, ripple.y);
    ctx.strokeStyle = dark ? '#c5bdac' : '#83897d';
    if (ripple.touch) {
      const radius = 6 + age * 34;
      ctx.globalAlpha = fade ** 1.6 * ripple.strength * .13;
      ctx.lineWidth = .8;
      ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .86, 0, 0, TAU); ctx.stroke();
    } else {
      ctx.rotate(ripple.angle);
      const radius = 9 + age * 26;
      ctx.globalAlpha = fade ** 1.5 * .10;
      ctx.lineWidth = .85;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(0, side * 4, radius, radius * .53, side * .17, Math.PI * .58, Math.PI * 1.42); ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
