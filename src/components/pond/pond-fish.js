// Keep the installed Claude fish at its original resolution. Only its pose changes.
export function makeFishSprite(image) {
  const sprite = document.createElement('canvas');
  sprite.width = image.naturalWidth;
  sprite.height = image.naturalHeight;
  sprite.getContext('2d').drawImage(image, 0, 0);
  return sprite;
}

export function paintFish(ctx, fish, amplitude) {
  const { sprite, phase, bend } = fish;
  const sourceScale = sprite.width / 112;
  const shoulder = 78;
  if (!amplitude) {
    ctx.drawImage(sprite, -shoulder, -23, 112, 46);
    return;
  }
  const head = 112 - shoulder;
  ctx.drawImage(sprite, shoulder * sourceScale, 0, head * sourceScale, sprite.height, 0, -23, head, 46);
  let spineX = 0, spineY = 0;
  // Work back from the head. Each strip turns with the spine and keeps its length.
  for (let x = shoulder - 2; x >= 0; x -= 2) {
    const tail = (shoulder - x - 1) / shoulder;
    const wave = Math.sin(phase - tail * 5.6) * amplitude * tail ** 1.6;
    const yaw = -bend * .74 * tail ** 1.25 + wave;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    spineX -= cos * 2;
    spineY -= sin * 2;
    ctx.save();
    ctx.transform(cos, sin, -sin, cos, spineX, spineY);
    // A small overlap keeps curved strips joined even across the wider fins.
    const slice = 2.6;
    ctx.drawImage(sprite, x * sourceScale, 0, slice * sourceScale, sprite.height, 0, -23, slice, 46);
    ctx.restore();
  }
}
