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
    return { tile, image, face, base };
  });
  world.append(element);
  return { element, panels, key: '' };
});

export function loadImages(urls) {
  photos = urls;
  for (const row of rows) row.key = '';
}

export function renderTunnel({ travel, angle, scale, swayX, swayY }) {
  world.style.transform = `rotateX(${swayY}deg) rotateY(${swayX}deg) rotateZ(${angle}rad) scale3d(${scale},${scale},${scale})`;
  const first = Math.max(0, Math.floor((travel - 760) / panelDepth));
  rows.forEach(({ element, panels, key }, slot) => {
    const row = first + slot;
    const z = travel - (row + .5) * panelDepth;
    element.style.transform = `translateZ(${z}px)`;
    element.hidden = z * scale > 850;
    const nextKey = row;
    if (key === nextKey) return;
    rows[slot].key = nextKey;
    panels.forEach(({ tile, image, face, base }, wall) => {
      image.hidden = !photos.length;
      if (image.hidden) return;
      image.src = photos[(row * 3 + wall * 2) % photos.length];
      const offset = offsets[(row + wall) % offsets.length];
      const position = face.horizontal
        ? `translate3d(${offset}px,${face.y > 0 ? -2 : 2}px,0)`
        : `translate3d(${face.x > 0 ? -2 : 2}px,${offset * .68}px,0)`;
      image.style.transform = `${base} ${position} ${face.angle}`;
      image.style.width = `${face.horizontal ? 350 + ((row + wall) % 3) * 42 : 315}px`;
      image.style.height = `${face.horizontal ? 305 : 305 + ((row + wall) % 3) * 50}px`;
    });
  });
}
