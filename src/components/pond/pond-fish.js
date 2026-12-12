// Keep the original sumi markings and fins. Tint the scales once per swimmer.
export function makeFishSprite(image, variety) {
  const sprite = document.createElement('canvas');
  sprite.width = image.naturalWidth;
  sprite.height = image.naturalHeight;
  const ctx = sprite.getContext('2d');
  ctx.drawImage(image, 0, 0);
  if (variety === 'calm') return sprite;

  const pixels = ctx.getImageData(0, 0, sprite.width, sprite.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const red = data[i], green = data[i + 1], blue = data[i + 2];
    const patch = Math.max(0, Math.min(1, (red - green - 18) / 52));
    if (variety === 'curious') {
      // Honey gold with a darker saddle.
      data[i] = red * 1.05 + 23 * patch;
      data[i + 1] = green + 49 * patch;
      data[i + 2] = blue * .88 - 14 * patch;
    } else {
      // Pearl white with blue-grey scales.
      data[i] = green * .98;
      data[i + 1] = green * 1.06 + 14 * patch;
      data[i + 2] = green * 1.12 + 34 * patch;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return sprite;
}

const segment = 6;
const shoulder = 78;

// Each joint follows the one ahead as the koi travels. At rest a change of
// heading can't swing the whole tail sideways like a rigid paddle.
export function followSpine(fish, distance) {
  const { spine, angle } = fish;
  const follow = 1 - Math.exp(-distance / segment);
  for (let i = spine.length - 1; i > 0; i--) {
    spine[i] += (spine[i - 1] - spine[i]) * follow;
  }
  spine[0] = angle;
}

export function paintFish(ctx, fish, amplitude) {
  const { sprite, phase, spine, angle } = fish;
  const sourceScale = sprite.width / 112;
  if (!amplitude) {
    ctx.drawImage(sprite, -shoulder, -23, 112, 46);
    return;
  }
  const head = 112 - shoulder;
  ctx.drawImage(sprite, shoulder * sourceScale, 0, head * sourceScale, sprite.height, 0, -23, head, 46);
  let spineX = 0, spineY = 0;
  for (let x = shoulder - 2; x >= 0; x -= 2) {
    const distance = shoulder - x - 1;
    const tail = distance / shoulder;
    const joint = Math.floor(distance / segment);
    const tangent = spine[joint] + (spine[joint + 1] - spine[joint]) * (distance / segment - joint);
    const wave = Math.sin(phase - tail * 5.6) * amplitude * tail ** 1.6;
    const yaw = tangent - angle + wave;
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
