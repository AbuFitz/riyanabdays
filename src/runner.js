import * as THREE from 'three';
import { makeCharacter } from './character.js';
import { course, courseRows, panelDepth, runnerDepth, sectorLength, wallIndex } from './course.js';

const radius = 3.65;
const depth = panelDepth / 100;
const playerZ = runnerDepth / 100;
const colors = [0xc0d8ef, 0x98cdbf, 0xefaa80];
const surfaces = [0x171c22, 0x14201f, 0x231a18].map(color => new THREE.MeshStandardMaterial({
  color, roughness: .84, metalness: .18, side: THREE.DoubleSide,
}));
const tileGeometry = new THREE.PlaneGeometry(radius * 2, depth);
const borderGeometry = new THREE.EdgesGeometry(tileGeometry);
const grid = new THREE.LineBasicMaterial({ color: 0x3d434b, transparent: true, opacity: .48 });
const pitLine = new THREE.LineBasicMaterial({ color: 0xee8e67 });
const laneGeometry = new THREE.PlaneGeometry(.025, depth * .86);
const girderGeometry = new THREE.BoxGeometry(radius * 2 + .08, .17, .18);
const crossbar = new THREE.BoxGeometry(radius * 2 - .24, .47, .26);
const post = new THREE.BoxGeometry(.16, .28, .54);
const edgeLip = new THREE.BoxGeometry(radius * 2 - .1, .13, .13);
const barrierMat = new THREE.MeshStandardMaterial({ color: 0xc94513, emissive: 0x9a2c09, emissiveIntensity: .45, roughness: .63, metalness: .16 });
const markerMat = new THREE.MeshBasicMaterial({ color: 0xffdc93 });
const marker = new THREE.BoxGeometry(.38, .21, .035);
const hazardLamp = new THREE.MeshBasicMaterial({ color: 0xff8c4b });
const photoFrame = new THREE.PlaneGeometry(3.55, 4.52);
const dark = new THREE.MeshBasicMaterial({ color: 0x0a0b0c, side: THREE.DoubleSide });
const sparkGeometry = new THREE.OctahedronGeometry(.32);
const diamondRing = new THREE.TorusGeometry(.45, .024, 6, 32);
const diamondAccent = new THREE.MeshBasicMaterial({ color: 0x8ff5ff });
const sparkMat = new THREE.MeshStandardMaterial({
  color: 0x65e1ff, emissive: 0x24a8ee, emissiveIntensity: 1.75, roughness: .28, metalness: .26,
});

function add(group, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function face(side) {
  const group = new THREE.Group();
  const corners = [[0, -radius], [radius, 0], [0, radius], [-radius, 0]];
  group.position.set(...corners[side], 0);
  group.rotation.order = 'ZXY';
  group.rotation.z = side * Math.PI / 2;
  group.rotation.x = -Math.PI / 2;
  return group;
}

function mountPhoto(group, side, url, renderer) {
  const frame = new THREE.Group();
  frame.rotation.z = side === 1 ? -Math.PI / 2 : Math.PI / 2;
  frame.position.z = .055;
  group.add(frame);
  add(frame, photoFrame, dark);
  const texture = new THREE.TextureLoader().load(url, imageTexture => {
    const image = imageTexture.image;
    const scale = Math.min(3.39 / image.width, 4.36 / image.height);
    add(frame, new THREE.PlaneGeometry(image.width * scale, image.height * scale),
      new THREE.MeshBasicMaterial({ map: imageTexture, side: THREE.DoubleSide }), 0, 0, .008);
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
}

export function createRunner(canvas, photos) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x050609);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050609, .035);
  const camera = new THREE.PerspectiveCamera(62, 1, .09, 100);
  const world = new THREE.Group();
  scene.add(world);
  const glows = colors.map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  const band = new THREE.BoxGeometry(radius * 2 - .065, .03, .08);
  const rows = course.map(({ gap, hurdle, spark }, index) => {
    const sector = Math.floor(index / sectorLength);
    const row = new THREE.Group();
    const gate = index % sectorLength === 0 || index === courseRows - 1;
    let pickup;
    for (let side = 0; side < 4; side++) {
      const wall = face(side);
      row.add(wall);
      const empty = gap.includes(side);
      const edges = new THREE.LineSegments(borderGeometry, empty ? pitLine : grid);
      edges.position.z = .009;
      wall.add(edges);
      if (!empty) {
        add(wall, tileGeometry, surfaces[sector]);
        for (const x of [-3.48, 3.48]) add(wall, laneGeometry, glows[sector], x, 0, .021);
        if (index % 2 === 0) {
          add(wall, girderGeometry, surfaces[sector], 0, -depth / 2 + .13, .061);
        }
        if (gate) {
          add(wall, band, glows[sector], 0, -depth / 2 + .43, .10);
          add(wall, band, glows[sector], 0, depth / 2 - .43, .10);
        }
      }
      if (empty) {
        add(wall, edgeLip, hazardLamp, 0, -depth / 2 + .045, .02);
        add(wall, edgeLip, hazardLamp, 0, depth / 2 - .045, .02);
      }
      if (hurdle.includes(side)) {
        add(wall, crossbar, barrierMat, 0, 0, .29);
        for (const x of [-3.32, 3.32]) add(wall, post, markerMat, x, 0, .28);
        for (const x of [-2.7, -1.8, -.9, 0, .9, 1.8, 2.7]) {
          add(wall, marker, markerMat, x, .21, .28).rotation.y = -.53;
          add(wall, marker, markerMat, x, -.21, .28).rotation.y = .53;
        }
      }
      if (spark === side) {
        pickup = new THREE.Group();
        pickup.position.set(0, .7, hurdle.includes(side) ? .99 : .78);
        add(pickup, sparkGeometry, sparkMat);
        const ring = add(pickup, diamondRing, diamondAccent);
        ring.rotation.x = Math.PI / 2;
        wall.add(pickup);
      }
      const photoStart = sector * sectorLength + 1;
      const photoIndex = [0, 3, 5][sector] + Number(side === 3);
      if (index === photoStart && (side === 1 || side === 3) && photos[photoIndex]) {
        mountPhoto(wall, side, photos[photoIndex], renderer);
      }
    }
    world.add(row);
    return { row, pickup, pickupHeight: pickup?.position.z };
  });

  scene.add(new THREE.HemisphereLight(0xe0e9f7, 0x696270, 1.55));
  const key = new THREE.DirectionalLight(0xffe8d8, 2.4);
  key.position.set(-3, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb2d7fb, 2.8);
  rim.position.set(4, 4, -4);
  scene.add(rim);

  const characterModels = new Map();
  let character = 'riyana';
  function chooseCharacter(name) {
    const previous = characterModels.get(character);
    if (previous) previous.root.visible = false;
    if (!characterModels.has(name)) {
      const model = makeCharacter(name);
      scene.add(model.root);
      characterModels.set(name, model);
    }
    character = name;
    characterModels.get(name).root.visible = true;
  }
  chooseCharacter(character);

  const contact = document.createElement('canvas');
  contact.width = contact.height = 64;
  const con = contact.getContext('2d');
  const shade = con.createRadialGradient(20, 27, 2, 32, 32, 31);
  shade.addColorStop(0, '#000d');
  shade.addColorStop(1, '#0000');
  con.fillStyle = shade;
  con.fillRect(0, 0, 64, 64);
  const shadow = add(scene, new THREE.PlaneGeometry(1.7, 1.85), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(contact), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }), 0, -radius + .036);
  shadow.rotation.x = -Math.PI / 2;

  let width = 0;
  let height = 0;
  let lastFov = 0;
  function resize(fovForAspect) {
    const size = canvas.getBoundingClientRect();
    if (!size.width || !size.height) return;
    if (size.width !== width || size.height !== height) {
      width = size.width;
      height = size.height;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      lastFov = 0;
    }
    const fov = fovForAspect(camera.aspect);
    if (Math.abs(lastFov - fov) > .12) {
      lastFov = camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    return true;
  }

  function preview(time, reduced, yaw) {
    if (!resize(() => 34)) return;
    world.visible = false;
    const { root, pose } = characterModels.get(character);
    root.position.set(0, -.04, 0);
    root.rotation.set(0, yaw ?? (reduced ? -.27 : -.45 + Math.sin(time * 1.17) * .38), 0);
    pose(0, 0, 0, 0);
    shadow.visible = true;
    shadow.position.set(0, -.045, 0);
    shadow.material.opacity = .8;
    camera.position.set(.04, 1.34, -4.65);
    camera.lookAt(0, 1.06, 0);
    renderer.render(scene, camera);
  }

  function render({ travel, angle, jump, drop, reduced, speed, collected, elapsed }) {
    if (!resize(aspect => (aspect < 1 ? 74 : 57) + (reduced ? 0 : (speed - 430) / 75))) return;
    world.visible = true;
    const distance = travel / 100;
    const drift = reduced ? 0 : Math.sin(elapsed * 9.2) * .058;
    const rollPhase = Math.abs(Math.sin(angle * 2));
    const playerRow = Math.floor((travel + runnerDepth) / panelDepth);
    const offEdge = course[playerRow]?.gap.includes(wallIndex(Math.round(angle / (Math.PI / 2))));
    const wallScale = radius / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
    const { root, pose } = characterModels.get(character);
    root.position.set(.10 + drift, -wallScale + jump * 1.67 - drop * 6.6, 0);
    root.rotation.set(0, 0, -rollPhase * .18);
    pose(reduced ? 0 : elapsed, jump, drop, rollPhase);
    shadow.visible = !offEdge && rollPhase < .21 && !drop;
    shadow.material.opacity = 1 - jump * .68;
    shadow.position.set(root.position.x, -radius + .036, 0);

    world.rotation.z = -angle;
    rows.forEach(({ row, pickup, pickupHeight }, index) => {
      row.position.z = distance + playerZ - (index + .5) * depth;
      row.visible = row.position.z < 8 && row.position.z > -57;
      if (!pickup || !row.visible) return;
      pickup.visible = !collected.has(index);
      if (!reduced) {
        pickup.rotation.set(elapsed * 2.9, 0, elapsed * 1.1);
        pickup.position.z = pickupHeight + Math.sin(elapsed * 4 + index) * .09;
      }
    });
    camera.position.set(-.38 + drift * .7, -1.21 + jump * .25, camera.aspect < 1 ? 6.9 : 5.28);
    camera.lookAt(0, -1.04 + jump * .13, -20);
    renderer.render(scene, camera);
  }
  return { render, preview, chooseCharacter };
}
