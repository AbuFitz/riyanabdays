import { panelDepth } from './course.js';

const offsets = [-145, 116, -95, 140, -110, 85];
const faces = [
  { x: 0, y: 350, angle: 'rotateX(90deg)', horizontal: true },
  { x: 600, y: 0, angle: 'rotateY(-90deg)', horizontal: false },
  { x: 0, y: -350, angle: 'rotateX(-90deg)', horizontal: true },
  { x: -600, y: 0, angle: 'rotateY(90deg)', horizontal: false },
];

const world = document.getElementById('world');
const depthRows = 15;
let photos = [];
const rows = Array.from({ length: depthRows }, () => {
  const element = document.createElement('div');
  element.className = 'depth-row';
  const panels = faces.map(face => {
    const tile = document.createElement('div');
    const image = document.createElement('img');
    const base = `translate3d(${face.x}px,${face.y}px,0)`;
    tile.className = `tile ${face.horizontal ? 'wide' : 'side'}`;
    tile.style.transform = `${base} ${face.angle}`;
    image.className = 'tunnel-photo';
    image.alt = '';
    image.decoding = 'async';
    element.append(tile, image);
    return { image, face, base };
  });
  world.append(element);
  return { element, panels, key: '' };
});

export function loadImages(urls) {
  photos = urls;
  for (const row of rows) row.key = '';
}

export function renderTunnel({ travel, scale, perspective, swayX, swayY }) {
  world.style.transform = `rotateX(${swayY}deg) rotateY(${swayX}deg) scale3d(${scale},${scale},${scale})`;
  const recycleDepth = Math.min(950, perspective * .79 / scale);
  const first = Math.max(0, Math.floor((travel - recycleDepth) / panelDepth));
  for (let row = first; row < first + depthRows; row++) {
    // A physical row stays attached to its photos until it leaves the camera.
    const slot = rows[row % depthRows];
    const z = travel - (row + .5) * panelDepth;
    slot.element.style.transform = `translate3d(0,0,${z}px)`;
    if (slot.key === row) continue;
    slot.key = row;
    slot.panels.forEach(({ image, face, base }, wall) => {
      image.hidden = !photos.length;
      if (image.hidden) return;
      const url = photos[(row * 3 + wall * 2) % photos.length];
      if (image.getAttribute('src') !== url) image.src = url;
      const offset = offsets[(row + wall) % offsets.length];
      const position = face.horizontal
        ? `translate3d(${offset}px,${face.y > 0 ? -2 : 2}px,0)`
        : `translate3d(${face.x > 0 ? -2 : 2}px,${offset * .68}px,0)`;
      image.style.transform = `${base} ${position} ${face.angle}`;
      image.style.width = `${face.horizontal ? 350 + ((row + wall) % 3) * 42 : 315}px`;
      image.style.height = `${face.horizontal ? 305 : 305 + ((row + wall) % 3) * 50}px`;
    });
  }
}
