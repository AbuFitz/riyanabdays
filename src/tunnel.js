import * as THREE from 'three';

const panelDepth = 390;
const depthRows = 13;
const offsets = [-145, 116, -95, 140, -110, 85];
const faces = [
  { x: 0, y: -350, rx: -Math.PI / 2, ry: 0, horizontal: true },
  { x: 600, y: 0, rx: 0, ry: -Math.PI / 2, horizontal: false },
  { x: 0, y: 350, rx: Math.PI / 2, ry: 0, horizontal: true },
  { x: -600, y: 0, rx: 0, ry: Math.PI / 2, horizontal: false },
];

function loadImage(url) {
  return new Promise(resolve => {
    const image = new Image();
    image.decoding = 'async';
    const timer = setTimeout(() => resolve(null), 5500);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    image.src = url;
  });
}

export async function preloadGallery(urls) {
  return (await Promise.all(urls.map(loadImage))).filter(Boolean);
}

function makeGrid(width, height, horizontal) {
  const points = [];
  const x = width / 2;
  const y = height / 2;
  const line = (x1, y1, x2, y2) => points.push(x1, y1, 0, x2, y2, 0);
  line(-x, -y, -x, y);
  line(-x, -y, x, -y);
  line(x, -y, x, y);
  line(-x, y, x, y);
  if (horizontal) {
    line(-x / 3, -y, -x / 3, y);
    line(x / 3, -y, x / 3, y);
  } else {
    line(-x, -y / 3, x, -y / 3);
    line(-x, y / 3, x, y / 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

export function createGallery(canvas, images) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 1900, 6100);
  const camera = new THREE.PerspectiveCamera(60, 1, 40, 9600);
  const world = new THREE.Group();
  scene.add(world);
  const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const textures = images.map(image => {
    const ratio = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    let pixels = image;
    if (ratio < 1) {
      const surface = document.createElement('canvas');
      surface.width = Math.round(image.naturalWidth * ratio);
      surface.height = Math.round(image.naturalHeight * ratio);
      const context = surface.getContext('2d');
      if (context) {
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, surface.width, surface.height);
        pixels = surface;
      }
    }
    const texture = new THREE.Texture(pixels);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    return texture;
  });
  const grid = new THREE.LineBasicMaterial({ color: 0x39353c });
  const unit = new THREE.PlaneGeometry(1, 1);
  const rows = Array.from({ length: depthRows }, () => {
    const group = new THREE.Group();
    world.add(group);
    const cards = faces.map(face => {
      const tile = new THREE.Group();
      tile.position.set(face.x, face.y, 0);
      tile.rotation.set(face.rx, face.ry, 0);
      group.add(tile);
      tile.add(new THREE.LineSegments(makeGrid(face.horizontal ? 1200 : panelDepth,
        face.horizontal ? panelDepth : 700, face.horizontal), grid));
      const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: textures[0] });
      const image = new THREE.Mesh(unit, material);
      tile.add(image);
      return image;
    });
    return { group, cards, row: -1 };
  });

  let width = 0;
  let height = 0;
  let perspective = 0;
  let scale = 1;
  function render({ travel, swayX, swayY }) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return false;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      perspective = Math.max(720, Math.min(1500, width * 1.16));
      const fit = width < height ? Math.max(width / 650, height / 960) : Math.max(width / 1200, height / 700);
      scale = Math.max(.33, fit * 1.06);
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * perspective)));
      camera.position.z = perspective;
      camera.updateProjectionMatrix();
    }

    world.scale.setScalar(scale);
    world.rotation.set(THREE.MathUtils.degToRad(swayY), THREE.MathUtils.degToRad(swayX), 0);
    const first = Math.max(0, Math.floor((travel - perspective * .84 / scale) / panelDepth));
    for (let row = first; row < first + depthRows; row++) {
      const slot = rows[row % depthRows];
      slot.group.position.z = travel - (row + .5) * panelDepth;
      if (slot.row === row) continue;
      slot.row = row;
      slot.cards.forEach((image, wall) => {
        const face = faces[wall];
        const index = (row * 3 + wall * 2) % textures.length;
        const photo = images[index];
        const offset = offsets[(row + wall) % offsets.length];
        const boxWidth = face.horizontal ? 470 : 335;
        const boxHeight = face.horizontal ? 330 : 430;
        const ratio = Math.min(boxWidth / photo.naturalWidth, boxHeight / photo.naturalHeight);
        image.material.map = textures[index];
        image.position.set(face.horizontal ? offset : 0, face.horizontal ? 0 : offset * .69, 2);
        image.scale.set(photo.naturalWidth * ratio, photo.naturalHeight * ratio, 1);
      });
    }
    renderer.render(scene, camera);
    return true;
  }
  return { render };
}
