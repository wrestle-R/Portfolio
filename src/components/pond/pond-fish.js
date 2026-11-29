// Keep the installed Claude fish at its original resolution. Only its pose changes.
export function makeFishSprite(image) {
  const sprite = document.createElement('canvas');
  sprite.width = image.naturalWidth;
  sprite.height = image.naturalHeight;
  sprite.getContext('2d').drawImage(image, 0, 0);
  return sprite;
}

export function paintFish(ctx, fish, amplitude) {
  const { sprite, phase, finPhase, bend, effort } = fish;
  const sourceScale = sprite.width / 112;
  for (let x = 0; x < 112; x += 2) {
    const tail = 1 - x / 112;
    const wave = Math.sin(phase - tail * 5.2) * amplitude * tail ** 2;
    // The tail trails the turn while the head leads; the body forms a soft C curve.
    const curve = bend * tail ** 1.6 * 11;
    const fin = amplitude && x > 48 && x < 78 ? Math.sin(finPhase + tail * 2) * (.04 + effort * .04) : 0;
    ctx.drawImage(sprite, x * sourceScale, 0, 2 * sourceScale, sprite.height,
      x - 56, -23 * (1 + fin) + wave + curve, 2.15, 46 * (1 + fin));
  }
}
