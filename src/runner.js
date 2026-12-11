import * as THREE from 'three';
import { makeCharacter } from './character.js';
import { courseRows, gapWalls, panelDepth, runnerDepth } from './tunnel.js';

const wallRadius = 3.65;
const tileDepth = panelDepth / 100;
const playerZ = runnerDepth / 100;
const surface = new THREE.PlaneGeometry(wallRadius * 2, tileDepth);
const frameGeometry = new THREE.EdgesGeometry(surface);
const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: .76, side: THREE.DoubleSide });
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x1e2023, roughness: .73, side: THREE.DoubleSide });
const finishMaterial = new THREE.MeshStandardMaterial({ color: 0x322331, emissive: 0x483244, emissiveIntensity: .37, side: THREE.DoubleSide });
const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x43464c });
const gapMaterial = new THREE.LineBasicMaterial({ color: 0xe6a785 });
const stripGeometry = new THREE.PlaneGeometry(.037, tileDepth - .035);
const stripMaterial = new THREE.MeshBasicMaterial({ color: 0xaaaaaf, side: THREE.DoubleSide });
const notchGeometry = new THREE.PlaneGeometry(wallRadius * 2 - .13, .13);
const darkSurface = new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide });
const photoGeometry = new THREE.PlaneGeometry(2.1, 1.53);

function buildWall(side) {
  const group = new THREE.Group();
  const corners = [[0, -wallRadius], [wallRadius, 0], [0, wallRadius], [-wallRadius, 0]];
  group.position.set(...corners[side], 0);
  group.rotation.z = side * Math.PI / 2;
  group.rotation.order = 'ZXY';
  group.rotation.x = -Math.PI / 2;
  const floor = new THREE.Mesh(surface, side === 0 ? floorMaterial : wallMaterial);
  const edges = new THREE.LineSegments(frameGeometry, edgeMaterial);
  edges.position.z = .005;
  const accents = [-3.49, 3.49].map(x => {
    const strip = new THREE.Mesh(stripGeometry, stripMaterial);
    strip.position.set(x, 0, .012);
    return strip;
  });
  const seam = new THREE.Mesh(notchGeometry, darkSurface);
  seam.position.set(0, -tileDepth / 2 + .15, .018);
  const photo = new THREE.Mesh(photoGeometry);
  photo.position.set(0, 0, .022);
  photo.rotation.z = side === 1 ? Math.PI / 2 : -Math.PI / 2;
  photo.visible = false;
  const lip = new THREE.Mesh(notchGeometry, new THREE.MeshBasicMaterial({ color: 0xe1a786, side: THREE.DoubleSide }));
  lip.position.set(0, -tileDepth / 2 + .08, .012);
  lip.visible = false;
  group.add(floor, edges, ...accents, seam, photo, lip);
  return { group, floor, edges, accents, seam, photo, lip };
}

export function createRunner(canvas, photos) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x030304);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x030304, .038);
  const camera = new THREE.PerspectiveCamera(60, 1, .09, 95);
  const world = new THREE.Group();
  scene.add(world);

  const textures = photos.map(url => {
    const texture = new THREE.TextureLoader().load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, color: 0xb2b2b2 });
  });
  const rows = Array.from({ length: courseRows }, (_, index) => {
    const row = new THREE.Group();
    const gaps = gapWalls(index);
    for (let side = 0; side < 4; side++) {
      const { group, floor, edges, accents, seam, photo, lip } = buildWall(side);
      const gap = gaps.includes(side);
      floor.visible = seam.visible = !gap;
      if (index === courseRows - 1) floor.material = finishMaterial;
      accents.forEach(accent => { accent.visible = !gap; });
      if (gap) {
        edges.material = gapMaterial;
        lip.visible = true;
      }
      if (!gap && textures.length && (side === 1 || side === 3) && index % 3 === 1) {
        photo.material = textures[(index + side * 2) % textures.length];
        photo.visible = true;
      }
      row.add(group);
    }
    world.add(row);
    return row;
  });

  scene.add(new THREE.HemisphereLight(0xe4e7f3, 0x787074, 1.65));
  const key = new THREE.DirectionalLight(0xffe5d8, 2.5);
  key.position.set(-3, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd8def2, 2.6);
  rim.position.set(4, 4, -4);
  scene.add(rim);
  const { root, pose } = makeCharacter();
  scene.add(root);

  const contact = document.createElement('canvas');
  contact.width = contact.height = 64;
  const con = contact.getContext('2d');
  const shade = con.createRadialGradient(32, 32, 2, 32, 32, 31);
  shade.addColorStop(0, '#000d');
  shade.addColorStop(1, '#0000');
  con.fillStyle = shade;
  con.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.75), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(contact), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -wallRadius + .035;
  scene.add(shadow);

  let width = 0;
  let height = 0;
  function render({ travel, angle, jump, drop, reduced }) {
    const size = canvas.getBoundingClientRect();
    if (!size.width || !size.height) return;
    if (size.width !== width || size.height !== height) {
      width = size.width;
      height = size.height;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = camera.aspect < 1 ? 75 : 57;
      camera.updateProjectionMatrix();
    }

    const distance = travel / 100;
    const drift = reduced ? 0 : Math.sin(distance * 1.2) * .056;
    const rollPhase = Math.abs(Math.sin(angle * 2));
    const playerRow = Math.floor((travel + runnerDepth) / panelDepth);
    const offEdge = gapWalls(playerRow).includes(((Math.round(angle / (Math.PI / 2)) % 4) + 4) % 4);
    const wallScale = wallRadius / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
    root.position.set(.12 + drift, -wallScale + jump * 1.57 - drop * 6.6, 0);
    root.rotation.z = -rollPhase * .21;
    pose(distance / 4.8, jump, drop, rollPhase);
    shadow.visible = !offEdge && rollPhase < .21 && !drop;
    shadow.material.opacity = 1 - jump * .68;
    shadow.position.x = root.position.x;

    world.rotation.z = -angle;
    rows.forEach((row, index) => {
      row.position.z = distance + playerZ - (index + .5) * tileDepth;
      row.visible = row.position.z < 9 && row.position.z > -70;
    });
    camera.position.set(-.47 + drift * .45, -1.29 + jump * .21, camera.aspect < 1 ? 6.6 : 5.25);
    camera.lookAt(0, -1.12 + jump * .12, -21);
    renderer.render(scene, camera);
  }

  return { render };
}
