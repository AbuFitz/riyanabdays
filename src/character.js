import * as THREE from 'three';

const fabric = (color, roughness = .83) => new THREE.MeshStandardMaterial({ color, roughness });
const dressMat = fabric(0x25262d);
dressMat.side = THREE.DoubleSide;
const scarfMat = fabric(0x9b596c);
scarfMat.side = THREE.DoubleSide;
const seamMat = fabric(0xc58795);
const sleeveMat = fabric(0x3b3d45);
const skinMat = fabric(0x75503b);
const soleMat = fabric(0xe2ddd3);
const shoeMat = fabric(0x74767a);
const sphere = new THREE.SphereGeometry(1, 24, 18);
const capsule = new THREE.CapsuleGeometry(.5, 1, 8, 16);

function part(parent, geometry, material, position, size) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...size);
  parent.add(mesh);
  return mesh;
}

function joint(parent, x, y, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function drape(columns, rows, material, parent) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(columns * rows * 3);
  const indices = [];
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < columns - 1; x++) {
      const a = y * columns + x;
      indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  const attribute = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute('position', attribute);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return (sample) => {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        attribute.setXYZ(y * columns + x, ...sample(x / (columns - 1), y / (rows - 1)));
      }
    }
    attribute.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

const ink = fabric(0x16191d);
const ivory = fabric(0xede8dc);
const orange = fabric(0xe49a49);
const hair = fabric(0x181412);
const glasses = new THREE.MeshStandardMaterial({ color: 0xb4a695, metalness: .65, roughness: .43 });
const jacket = fabric(0x262d36);
const trousers = fabric(0x383941);
const maleSkin = fabric(0x62432f);

function makePenguin() {
  const root = new THREE.Group();
  const body = joint(root, 0, .67);
  part(body, sphere, ink, [0, .18, 0], [.59, .68, .44]);
  part(body, sphere, ivory, [0, .07, -.29], [.47, .52, .23]);
  part(body, sphere, ink, [0, .75, -.037], [.48, .45, .404]);
  part(body, sphere, ivory, [-.16, .73, -.32], [.24, .28, .15]);
  part(body, sphere, ivory, [.16, .73, -.32], [.24, .28, .15]);
  const beak = part(body, new THREE.ConeGeometry(.122, .29, 22), orange, [0, .67, -.478], [1, 1, .65]);
  beak.rotation.x = -Math.PI / 2;
  const scarf = new THREE.TorusGeometry(.36, .072, 12, 40);
  part(body, scarf, scarfMat, [0, .47, -.006], [1.17, 1, 1]).rotation.x = Math.PI / 2;
  const tail = drape(8, 12, scarfMat, body);
  const flippers = [];
  const feet = [];
  for (const side of [-1, 1]) {
    part(body, sphere, ink, [side * .16, .79, -.456], [.045, .049, .027]);
    part(body, sphere, ivory, [side * .16 + .013, .806, -.479], [.009, .011, .007]);
    const flipper = joint(body, side * .49, .34, .02);
    part(flipper, sphere, ink, [side * .045, -.175, 0], [.106, .295, .131]);
    flippers.push(flipper);
    const foot = joint(root, side * .23, .13);
    part(foot, sphere, orange, [0, -.037, -.1], [.17, .089, .219]);
    for (const offset of [-.062, .062]) {
      part(foot, sphere, orange, [offset, -.045, -.225], [.061, .052, .087]);
    }
    feet.push(foot);
  }
  function pose(time, jump, drop, lean) {
    const gait = Math.sin(time * 12);
    body.position.y = .66 + .072 * Math.abs(gait);
    body.rotation.z = gait * .17 + lean * .25;
    body.rotation.x = -.07 - .15 * jump + .23 * drop;
    flippers.forEach((flipper, i) => {
      flipper.rotation.x = (i ? -1 : 1) * gait * .46;
      flipper.rotation.z = (i ? 1 : -1) * (.28 + jump * .85);
      feet[i].rotation.x = gait * (i ? .66 : -.66);
      feet[i].position.y = .13 + Math.max(0, gait * (i ? .17 : -.17));
    });
    tail((u, v) => [-.29 + (u - .5) * .18, .43 - v * .22 + Math.sin(time * 10 - v * 8) * v * .10, .21 + v * .52]);
  }
  pose(0, 0, 0, 0);
  return { root, pose };
}

export function makeCharacter(character) {
  if (character === 'penguin') return makePenguin();
  const isAbubakr = character === 'abubakr';
  const outer = isAbubakr ? jacket : dressMat;
  const armsMaterial = isAbubakr ? jacket : sleeveMat;
  const skin = isAbubakr ? maleSkin : skinMat;
  const root = new THREE.Group();
  const body = joint(root, 0, 0);
  const torso = joint(body, 0, 1.05);
  part(torso, sphere, outer, [0, .30, 0], isAbubakr ? [.37, .456, .221] : [.32, .47, .205]);
  const head = joint(torso, 0, .94, -.005);
  const headSize = isAbubakr ? [.194, .235, .193] : [.192, .244, .151];
  part(head, sphere, skin, [0, .015, -.072], headSize);
  if (isAbubakr) {
    part(body, sphere, trousers, [0, 1.02, .075], [.356, .243, .309]);
    for (const side of [-1, 1]) {
      part(body, sphere, trousers, [side * .136, .946, .177], [.203, .181, .235]);
    }
    part(head, sphere, hair, [0, .142, -.003], [.198, .143, .188]);
    part(torso, sphere, skin, [0, .765, 0], [.113, .145, .108]);
    part(torso, sphere, ink, [0, .685, .03], [.228, .138, .151]);
    part(head, sphere, maleSkin, [0, .012, -.244], [.049, .06, .05]);
    const lens = new THREE.TorusGeometry(.065, .0085, 8, 22);
    [-1, 1].forEach(side => {
      part(head, sphere, skin, [side * .191, .025, -.045], [.042, .083, .043]);
      part(head, lens, glasses, [side * .081, .047, -.24], [1.04, .77, 1]);
      part(head, sphere, ink, [side * .064, .05, -.247], [.027, .014, .012]);
      part(head, sphere, glasses, [side * .164, .055, -.131], [.013, .012, .099]);
    });
    part(head, sphere, glasses, [0, .051, -.243], [.033, .009, .01]);
  } else {
    part(head, sphere, scarfMat, [0, .06, .041], [.23, .271, .218]);
  }
  const wrap = isAbubakr ? null : drape(30, 12, scarfMat, torso);

  // Shallow curves catch light on the overlapping folds in the head wrap.
  for (let i = 0; !isAbubakr && i < 3; i++) {
    const fold = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.183 + i * .014, .19 - i * .035, .12),
      new THREE.Vector3(-.075, .157 - i * .038, .224),
      new THREE.Vector3(.077, .084 - i * .039, .244),
      new THREE.Vector3(.184, -.017 - i * .025, .161),
    ]);
    part(head, new THREE.TubeGeometry(fold, 14, .006 + i * .001, 6), seamMat, [0, 0, 0], [1, 1, 1]);
  }

  const skirt = isAbubakr ? null : drape(33, 9, dressMat, torso);
  const tail = isAbubakr ? null : drape(11, 18, scarfMat, torso);
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const shoulder = joint(torso, side * (isAbubakr ? .337 : .289), .534);
    const elbow = joint(shoulder, 0, -.293);
    shoulder.rotation.z = side * .12;
    part(shoulder, capsule, armsMaterial, [0, -.145, 0], [.149, .174, .154]);
    part(elbow, capsule, armsMaterial, [0, -.132, 0], [.134, .150, .136]);
    part(elbow, sphere, skin, [0, -.280, -.005], [.068, .092, .051]);
    arms.push({ shoulder, elbow });

    const hip = joint(body, side * .14, .975);
    const knee = joint(hip, 0, -.423);
    const ankle = joint(knee, 0, -.403);
    part(hip, capsule, isAbubakr ? trousers : dressMat, [0, -.214, 0], [.177, .224, .178]);
    part(knee, capsule, isAbubakr ? trousers : sleeveMat, [0, -.202, 0], [.138, .213, .147]);
    part(ankle, sphere, shoeMat, [0, -.045, -.055], [.105, .091, .201]);
    part(ankle, sphere, soleMat, [0, -.102, -.063], [.111, .037, .209]);
    part(ankle, sphere, soleMat, [0, .008, -.100], [.071, .021, .060]);
    legs.push({ hip, knee, ankle });
  }

  function pose(time, jump, falling, lean) {
    const phase = time * 11.6;
    const gait = Math.sin(phase);
    const tuck = Math.min(1, jump * 1.7);
    body.position.y = .042 * Math.abs(Math.cos(phase));
    body.rotation.z = gait * .047 + lean * .34;
    body.rotation.x = -.13 + .13 * tuck + .3 * falling;
    torso.rotation.y = gait * .12;
    head.rotation.y = -gait * .045;
    arms.forEach(({ shoulder, elbow }, index) => {
      const stride = (index ? gait : -gait);
      shoulder.rotation.x = stride * .59 + .29 * tuck;
      elbow.rotation.x = .85 + .24 * stride + .21 * tuck;
    });
    legs.forEach(({ hip, knee, ankle }, index) => {
      const stride = (index ? -gait : gait);
      hip.rotation.x = .08 + stride * .67 + tuck * (index ? .85 : .35);
      knee.rotation.x = -.19 - .87 * Math.max(0, -stride) - tuck * .72;
      ankle.rotation.x = .04 - .26 * stride;
    });
    skirt?.((u, v) => {
      const theta = u * Math.PI * 2;
      const hem = Math.sin(theta * 5 + phase * .64) * v * v;
      const lift = Math.max(0, -Math.sin(theta) * gait) * .17 * v * v;
      return [
        Math.cos(theta) * (.247 + .146 * v + hem * .029),
        .24 - 1.08 * v + lift,
        Math.sin(theta) * (.173 + .118 * v + hem * .028) + v * v * (.14 + .08 * tuck),
      ];
    });
    wrap?.((u, v) => {
      const theta = u * Math.PI * 2;
      const fold = Math.sin(theta * 6 - v * 3.1) * .026 * v;
      const radius = .163 + .177 * Math.sin(v * 1.9) + fold;
      return [
        Math.cos(theta) * radius,
        .85 - .43 * v + Math.cos(theta - .48) * .13 * v,
        Math.sin(theta) * (radius * .69) + .045 + .052 * v,
      ];
    });
    tail?.((u, v) => {
      const width = (.23 * Math.sin(v * 2.32) + .105) * (1 - .36 * v);
      const wave = Math.sin(phase * .85 - v * 7 + u * 2.3) * .115 * v;
      return [
        -.10 - .29 * v + (u - .5) * width + wave * .62,
        .72 - .41 * v + wave + (u - .5) * width * .44,
        .155 + .92 * v + Math.sin(u * 11 + v * 4) * .028 * v,
      ];
    });
  }

  pose(0, 0, 0, 0);
  return { root, pose };
}
