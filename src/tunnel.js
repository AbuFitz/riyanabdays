export const panelDepth = 260;
const walls = [
  [[-1, 1], [1, 1]],
  [[1, 1], [1, -1]],
  [[1, -1], [-1, -1]],
  [[-1, -1], [-1, 1]],
];
const mix = (a, b, t) => a + (b - a) * t;

export function gapWall(row) {
  if (row < 3 || row % 3 !== 0) return -1;
  return Math.floor(row / 3 - 1) % 4;
}

function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function imageTriangle(ctx, image, a, b, c, u, v, w) {
  const du = v[0] - u[0], dv = v[1] - u[1];
  const eu = w[0] - u[0], ev = w[1] - u[1];
  const det = du * ev - eu * dv;
  const xx = ((b[0] - a[0]) * ev - (c[0] - a[0]) * dv) / det;
  const xy = ((b[1] - a[1]) * ev - (c[1] - a[1]) * dv) / det;
  const yx = ((c[0] - a[0]) * du - (b[0] - a[0]) * eu) / det;
  const yy = ((c[1] - a[1]) * du - (b[1] - a[1]) * eu) / det;
  ctx.save();
  polygon(ctx, [a, b, c]);
  ctx.clip();
  ctx.transform(xx, xy, yx, yy, a[0] - xx * u[0] - yx * u[1], a[1] - xy * u[0] - yy * u[1]);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

function photoPanel(ctx, image, project, left, right, front, back, wall) {
  const orientation = [
    (across, depth) => [across, depth],
    (across, depth) => [depth, 1 - across],
    (across, depth) => [1 - across, 1 - depth],
    (across, depth) => [1 - depth, across],
  ][wall];
  const source = (across, depth) => {
    const [u, v] = orientation(across, depth);
    return [u * image.naturalWidth, v * image.naturalHeight];
  };
  const strips = front < 360 ? 9 : front < 850 ? 4 : 2;
  for (let i = 0; i < strips; i++) {
    const t0 = i / strips, t1 = (i + 1) / strips;
    const z0 = mix(back, front, t0), z1 = mix(back, front, t1);
    const a = project(left, z0), b = project(right, z0);
    const c = project(right, z1), d = project(left, z1);
    const u = source(0, t0), v = source(1, t0);
    const w = source(1, t1), q = source(0, t1);
    imageTriangle(ctx, image, a, b, c, u, v, w);
    imageTriangle(ctx, image, a, c, d, u, w, q);
  }
}

export function drawTunnel(ctx, width, height, { travel, angle, images, playing, falling }) {
  const cx = width / 2;
  const cy = height / 2 + falling * height * .14;
  const radius = Math.min(width, height) * .91;
  const rotCos = Math.cos(angle), rotSin = Math.sin(angle);
  const firstRow = Math.floor(travel / panelDepth);
  ctx.fillStyle = '#090912';
  ctx.fillRect(0, 0, width, height);
  for (let row = firstRow + 13; row >= firstRow; row--) {
    const near = Math.max(12, row * panelDepth - travel);
    const far = (row + 1) * panelDepth - travel;
    if (far <= near) continue;
    const glow = Math.max(.08, 1 - (near / 3500));
    walls.forEach(([a, b], wall) => {
      function project(t, z) {
        const perspective = radius * 280 / (z + 115);
        const x = mix(a[0], b[0], t);
        const y = mix(a[1], b[1], t);
        return [cx + (x * rotCos - y * rotSin) * perspective, cy + (x * rotSin + y * rotCos) * perspective];
      }

      const gap = playing && gapWall(row) === wall;
      const front = gap ? Math.max(near, row * panelDepth - travel + 48) : near;
      if (!gap || front >= far) {
        polygon(ctx, [project(0, near), project(1, near), project(1, far), project(0, far)]);
        ctx.fillStyle = wall % 2 ? '#151220' : '#191423';
        ctx.fill();
        ctx.strokeStyle = `rgba(241,174,210,${glow * .34})`;
        ctx.lineWidth = .8;
        ctx.stroke();
        for (const lane of [1 / 3, 2 / 3]) {
          ctx.beginPath();
          ctx.moveTo(...project(lane, near));
          ctx.lineTo(...project(lane, far));
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = `rgba(255,145,177,${glow * .85})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(...project(0, near));
        ctx.lineTo(...project(1, near));
        ctx.moveTo(...project(0, far));
        ctx.lineTo(...project(1, far));
        ctx.stroke();
      }
      if (gap || !images.length || row > firstRow + 10) return;
      const image = images[(row * 4 + wall) % images.length];
      const cardNear = row * panelDepth - travel + 22;
      const cardFar = far - 22;
      if (!image?.naturalWidth || cardNear < 12) return;
      const spread = wall % 2 ? .37 : image.naturalWidth > image.naturalHeight ? .37 : .26;
      ctx.globalAlpha = glow * .94;
      photoPanel(ctx, image, project, .5 - spread, .5 + spread, cardNear, cardFar, wall);
      ctx.globalAlpha = 1;
    });
  }
  const veil = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * .55);
  veil.addColorStop(0, '#090912a8');
  veil.addColorStop(.32, '#09091222');
  veil.addColorStop(1, '#09091228');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);
}
