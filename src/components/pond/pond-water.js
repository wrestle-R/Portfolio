const TAU = Math.PI * 2;

export function paintPondWater(ctx, { width, height, origin, time, fish, ripples, gridInk, dark, reduced }) {
  const top = -origin.top;
  const nearby = fish.filter(f => f.visibility > 0 && f.y > top - 150 && f.y < top + height + 150);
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
          const flutter = Math.sin(distance * .085 - f.phase) * Math.exp(-squared / 6200) * 2.6 * f.visibility;
          dx += vx / distance * flutter; dy += vy / distance * flutter;
        }
        for (const ripple of ripples) {
          const age = time - ripple.born;
          const vx = x - ripple.x, vy = y - ripple.y;
          const radius = ripple.touch ? 6 + age * 48 : 9 + age * 26;
          const squared = vx * vx + vy * vy;
          if (squared < 1 || squared > (radius + 35) ** 2 || squared < Math.max(0, radius - 35) ** 2) continue;
          const distance = Math.sqrt(squared);
          const wave = Math.exp(-(((distance - radius) / 16) ** 2)) * (1 - age / ripple.life) * 2.8 * ripple.strength;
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
    ctx.strokeStyle = dark ? '#c5d6d6' : '#586f73';
    if (ripple.touch) {
      const radius = 6 + age * 48;
      ctx.globalAlpha = fade ** 1.45 * ripple.strength * .5;
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * .88, 0, 0, TAU); ctx.stroke();
      const echo = radius - 12;
      if (echo > 0) {
        ctx.globalAlpha = fade * Math.min(1, echo / 12) * ripple.strength * .30;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, echo, echo * .88, 0, 0, TAU); ctx.stroke();
      }
    } else {
      ctx.rotate(ripple.angle);
      const radius = 9 + age * 26;
      ctx.globalAlpha = fade ** 1.2 * Math.min(1, age / .12) * ripple.strength * .39;
      ctx.lineWidth = 1.2;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(-age * 8, side * (5 + age * 4), radius, radius * .54, side * .27, Math.PI * .59, Math.PI * 1.41); ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
