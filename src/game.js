import { GameLoop } from 'kontra';

const byId = id => document.getElementById(id);
const canvas = byId('track');
const ctx = canvas.getContext('2d');
const messages = [
  'Happy 20th birthday, my love.',
  'I’d replay these days with you.',
  'That smile gets me every time.',
  'I love the little moments with you.',
  'I hope this year feels like you.',
  'Here’s to more photos we’ll look back on.',
  'One last thing before you go…',
];
const finishTime = 42;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const photosReady = fetch('memories.json')
  .then(response => response.ok ? response.json() : [])
  .catch(() => []);

let view = 'intro';
let width = 0;
let height = 0;
let scale = 1;
let floor = 0;
let elapsed = 0;
let distance = 0;
let nextSpawn = 0;
let jumpHeight = 0;
let velocity = 0;
let hearts = 0;
let objects = [];
let photos = [];
let photoIndex = 0;
let messageIndex = -1;
let flash = 0;
let spawnCount = 0;
const playerX = () => Math.max(52, width * .19);
const stars = Array.from({ length: 54 }, (_, i) => ({
  x: ((i * 137) % 563) / 563,
  y: ((i * 89) % 311) / 311,
  radius: i % 5 === 0 ? 1.5 : .7,
}));

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio, 2);
  scale = Math.max(.7, Math.min(1.7, bounds.height / 410));
  width = bounds.width / scale;
  height = bounds.height / scale;
  floor = height * .80;
  canvas.width = Math.round(bounds.width * dpr);
  canvas.height = Math.round(bounds.height * dpr);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  render();
}

function selectView(id) {
  view = id;
  for (const name of ['intro', 'play', 'paused', 'finish']) byId(name).hidden = name !== id;
  byId({ intro: 'start', play: 'jump', paused: 'resume', finish: 'replay' }[id]).focus({ preventScroll: true });
}

function backdrop(index) {
  const image = byId('backdrop');
  if (!photos.length) return;
  image.src = photos[index % photos.length];
  image.hidden = false;
  const glimpse = byId('glimpse');
  glimpse.src = image.getAttribute('src');
  glimpse.hidden = false;
}

function showPhoto() {
  const image = byId('photo');
  byId('album').hidden = photos.length === 0;
  if (!photos.length) return;
  image.src = photos[photoIndex];
  image.alt = `Memory ${photoIndex + 1} with Riyana`;
  image.hidden = false;
  byId('photo-number').textContent = `${photoIndex + 1} / ${photos.length}`;
}

function movePhoto(direction) {
  if (!photos.length) return;
  photoIndex = (photoIndex + direction + photos.length) % photos.length;
  showPhoto();
}

function start() {
  elapsed = distance = jumpHeight = velocity = hearts = flash = spawnCount = 0;
  messageIndex = -1;
  nextSpawn = 2;
  objects = [{ x: playerX() + 185, lift: 24, kind: 'heart' }];
  byId('hearts').textContent = '♡ 0';
  byId('progress').value = 0;
  byId('message').textContent = messages[0];
  backdrop(0);
  selectView('play');
}

function finish() {
  photoIndex = 0;
  showPhoto();
  selectView('finish');
}

function jump() {
  if (view !== 'play' || jumpHeight > 0) return;
  velocity = 400;
  jumpHeight = .1;
}

function update(dt) {
  if (view !== 'play') return;
  elapsed += dt;
  if (elapsed >= finishTime) {
    finish();
    return;
  }

  flash = Math.max(0, flash - dt);
  const speed = 172 + elapsed * 1.2;
  distance += speed * dt;
  if (elapsed >= nextSpawn) {
    const flower = spawnCount % 3 === 0;
    objects.push({ x: width + 30, lift: flower ? 0 : (spawnCount % 3 === 1 ? 91 : 24), kind: flower ? 'flower' : 'heart' });
    spawnCount += 1;
    nextSpawn += 1.25;
  }

  if (jumpHeight > 0) {
    velocity -= 900 * dt;
    jumpHeight = Math.max(0, jumpHeight + velocity * dt);
  }

  for (const object of objects) {
    object.x -= speed * dt;
    if (object.hit || Math.abs(object.x - playerX()) > 20) continue;
    if (object.kind === 'heart' && Math.abs(object.lift - jumpHeight - 23) < 27) {
      object.hit = true;
      hearts += 1;
      byId('hearts').textContent = `♡ ${hearts}`;
      backdrop(hearts);
    } else if (object.kind === 'flower' && jumpHeight < 28) {
      object.hit = true;
      flash = .35;
    }
  }
  objects = objects.filter(object => !object.hit && object.x > -35);

  const index = Math.min(messages.length - 1, Math.floor(elapsed / 6));
  if (index !== messageIndex) {
    messageIndex = index;
    byId('message').textContent = messages[index];
    if (!hearts) backdrop(index);
  }
  byId('progress').value = elapsed;
}

function dot(x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function heart(x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, .48);
  ctx.bezierCurveTo(-1.2, -.24, -.53, -.89, 0, -.39);
  ctx.bezierCurveTo(.53, -.89, 1.2, -.24, 0, .48);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, width, height);
  for (const star of stars) {
    const x = (star.x * width - (reduceMotion.matches ? 0 : distance * .022) % width + width) % width;
    dot(x, star.y * floor, star.radius, '#ffe6d099');
  }
  if (view !== 'play' && view !== 'paused') return;

  ctx.fillStyle = '#1f132c';
  ctx.fillRect(0, floor, width, height - floor);
  ctx.fillStyle = '#ef9ab1';
  ctx.fillRect(0, floor, width, 2);
  ctx.fillStyle = '#71445e';
  for (let x = -(distance % 92); x < width; x += 92) ctx.fillRect(x, floor + 12, 33, 1);

  for (const object of objects) {
    if (object.kind === 'heart') {
      heart(object.x, floor - object.lift, 17, '#ffc1ce');
      continue;
    }
    ctx.fillStyle = '#88ac91';
    ctx.fillRect(object.x - 1, floor - 28, 3, 28);
    dot(object.x - 6, floor - 12, 4, '#88ac91');
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      dot(object.x + 7 * Math.cos(angle), floor - 29 + 7 * Math.sin(angle), 5, '#df7da8');
    }
    dot(object.x, floor - 29, 4, '#ffe0a9');
  }

  const x = playerX();
  const y = floor - jumpHeight;
  const stride = jumpHeight || reduceMotion.matches ? 3 : Math.sin(distance / 15) * 9;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fff1e5';
  ctx.beginPath();
  ctx.moveTo(x - 3, y - 16);
  ctx.lineTo(x - 6 - stride, y - 3);
  ctx.moveTo(x + 3, y - 16);
  ctx.lineTo(x + 6 + stride, y - 3);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y - 36);
  ctx.rotate(.12);
  ctx.fillStyle = flash ? '#fff1e5' : '#ff93b5';
  ctx.fillRect(-9, 0, 18, 23);
  ctx.restore();
  dot(x + 4, y - 42, 8, '#fff1e5');
  dot(x + 8, y - 43, 1.2, '#4b2745');
  heart(x - 17, y - 37, 7, '#ffbed0');
}

byId('start').onclick = start;
byId('gift').onclick = finish;
byId('skip').onclick = finish;
byId('replay').onclick = start;
byId('pause').onclick = () => selectView('paused');
byId('resume').onclick = () => selectView('play');
byId('prev').onclick = () => movePhoto(-1);
byId('next').onclick = () => movePhoto(1);
byId('jump').onclick = jump;
byId('play').addEventListener('pointerdown', event => {
  if (!event.target.closest('button')) jump();
});
window.addEventListener('keydown', event => {
  if (view === 'finish' && ['ArrowLeft', 'ArrowRight'].includes(event.code)) {
    movePhoto(event.code === 'ArrowRight' ? 1 : -1);
  }
  if (view !== 'play') return;
  if (event.code === 'Escape') selectView('paused');
  if ((event.code === 'Space' && !event.target.closest('button')) || event.code === 'ArrowUp') {
    event.preventDefault();
    jump();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && view === 'play') selectView('paused');
});

photosReady.then(result => {
  photos = result;
  backdrop(0);
  if (view === 'finish') showPhoto();
});
window.addEventListener('resize', resize);
resize();
GameLoop({ update, render, context: ctx, clearCanvas: false }).start();
