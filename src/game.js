import { GameLoop } from 'kontra';
import { drawTunnel, gapWall, panelDepth } from './tunnel.js';

const byId = id => document.getElementById(id);
const canvas = byId('track');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const messages = [
  'Happy 20th birthday, Riyana.',
  'I still think about that day by the sea.',
  'That smile gets me every time.',
  'I love the little moments with you.',
  'Here’s to more days worth taking pictures of.',
  'One last thing before you go…',
];
const finishTime = 42;
const playerPosition = .88;
const photosReady = fetch('memories.json')
  .then(response => response.ok ? response.json() : [])
  .catch(() => []);

let view = 'intro';
let width = 0;
let height = 0;
let elapsed = 0;
let travel = 0;
let wall = 0;
let angle = 0;
let jumpTime = 0;
let falling = 0;
let photos = [];
let images = [];
let photoIndex = 0;
let messageIndex = -1;

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  render();
}

function selectView(id) {
  view = id;
  for (const name of ['intro', 'play', 'paused', 'finish']) byId(name).hidden = name !== id;
  byId({ intro: 'start', play: 'jump', paused: 'resume', finish: 'replay' }[id]).focus({ preventScroll: true });
}

function showPhoto() {
  byId('album').hidden = photos.length === 0;
  if (!photos.length) return;
  const image = byId('photo');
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
  elapsed = travel = wall = angle = jumpTime = falling = 0;
  messageIndex = -1;
  byId('progress').value = 0;
  byId('message').textContent = messages[0];
  selectView('play');
}

function finish() {
  photoIndex = 0;
  showPhoto();
  selectView('finish');
}

function jump() {
  if (view === 'play' && !jumpTime && !falling) jumpTime = 1.1;
}

function turn(direction) {
  if (view === 'play' && !falling) wall += direction;
}

function update(dt) {
  if (view === 'intro') {
    if (!reducedMotion.matches) travel += dt * 98;
    return;
  }
  if (view !== 'play') return;
  elapsed += dt;
  if (elapsed >= finishTime) {
    finish();
    return;
  }

  travel += dt * (290 + elapsed * 1.5);
  const target = wall * Math.PI / 2;
  angle = reducedMotion.matches ? target : angle + (target - angle) * Math.min(1, dt * 8);
  jumpTime = Math.max(0, jumpTime - dt);
  const playerDepth = Math.min(width, height) * .91 * 280 / (height * (playerPosition - .5)) - 115;
  const row = Math.floor((travel + playerDepth) / panelDepth);
  const currentWall = ((wall % 4) + 4) % 4;
  const offset = (travel + playerDepth) % panelDepth;
  if (falling) {
    falling += dt * 2.6;
    if (falling >= 1) {
      wall += 1;
      falling = 0;
    }
  } else if (gapWall(row) === currentWall && offset > 27 && offset < panelDepth - 12 && !jumpTime) {
    falling = dt;
  }

  const index = Math.min(messages.length - 1, Math.floor(elapsed / 7));
  if (index !== messageIndex) {
    messageIndex = index;
    byId('message').textContent = messages[index];
  }
  byId('progress').value = elapsed;
}

function render() {
  if (!width || !height || view === 'finish') return;
  drawTunnel(ctx, width, height, {
    travel, angle, images, playing: view !== 'intro', falling: reducedMotion.matches ? 0 : falling,
  });
  if (view !== 'play' && view !== 'paused') return;

  const x = width / 2;
  const lift = Math.sin(Math.PI * jumpTime / 1.1) * height * .16;
  const y = height * playerPosition - lift + falling * height * .26;
  const stride = jumpTime || reducedMotion.matches ? 0 : Math.sin(travel / 19) * 4;
  ctx.strokeStyle = '#fff1e5';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 3, y - 11);
  ctx.lineTo(x - 6, y - 1 + stride);
  ctx.moveTo(x + 3, y - 11);
  ctx.lineTo(x + 6, y - 1 - stride);
  ctx.stroke();
  ctx.shadowColor = '#ff8eb5';
  ctx.shadowBlur = 13;
  ctx.fillStyle = '#ff9eba';
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 24, 16, 15, 5);
  ctx.fill();
  ctx.fillStyle = '#fff1e5';
  ctx.beginPath();
  ctx.arc(x, y - 27, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

byId('start').onclick = start;
byId('gift').onclick = finish;
byId('skip').onclick = finish;
byId('replay').onclick = start;
byId('pause').onclick = () => selectView('paused');
byId('resume').onclick = () => selectView('play');
byId('prev').onclick = () => movePhoto(-1);
byId('next').onclick = () => movePhoto(1);
byId('left').onclick = () => turn(-1);
byId('right').onclick = () => turn(1);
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
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(event.code)) return;
  event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'ArrowLeft') turn(-1);
  if (event.code === 'ArrowRight') turn(1);
  if (event.code === 'ArrowUp' || event.code === 'Space') jump();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && view === 'play') selectView('paused');
});
photosReady.then(result => {
  photos = result;
  images = photos.map(url => {
    const image = new Image();
    image.src = url;
    return image;
  });
  if (view === 'finish') showPhoto();
});
window.addEventListener('resize', resize);
resize();
GameLoop({ update, render, context: ctx, clearCanvas: false }).start();
