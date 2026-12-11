import { GameLoop } from 'kontra';
import { courseRows, gapWalls, loadImages, panelDepth, renderTunnel, runnerDepth, sectorLength } from './tunnel.js';
import './words.js';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const messages = [
  'Happy 20th birthday, Riyana.',
  'I keep coming back to that day by the sea.',
  'That smile gets me every time.',
  'I love the little moments with you.',
  'Here’s to more days like these.',
];
const avatar = document.createElement('div');
avatar.id = 'avatar';
avatar.innerHTML = '<img class="body" src="runner.webp" alt=""><img class="scarf" src="runner.webp" alt="">';
stage.after(avatar);

const screens = ['home', 'gallery', 'ready', 'play', 'result', 'puzzle', 'note'];
let view = 'home';
let resultMode = '';
let galleryTravel = 0;
let galleryPaused = reducedMotion.matches;
let travel = 0;
let wall = 0;
let angle = 0;
let jumpTime = 0;
let fall = 0;
let lives = 3;
let checkpoint = 0;
let hoverX = 0;
let hoverY = 0;
let scale = 1;
let perspective = 1100;
let height = 0;
let galleryIndex = -1;
let notice = 0;
const jumpDuration = 1.04;

function resize() {
  const { width, height: screenHeight } = document.querySelector('main').getBoundingClientRect();
  height = screenHeight;
  scale = Math.max(.33, Math.max(width / 1200, height / 700) * 1.07);
  perspective = Math.max(840, Math.min(1580, width * 1.2));
  stage.style.perspective = `${perspective}px`;
}

function open(id) {
  view = id;
  for (const screen of screens) byId(screen).hidden = id !== screen;
  const hasStage = id === 'gallery' || id === 'play';
  stage.hidden = !hasStage;
  avatar.hidden = id !== 'play';
  if (id === 'gallery') updateGalleryButton();
  const section = byId(id);
  section.scrollTop = 0;
  section.querySelector('button')?.focus({ preventScroll: true });
}

function restartSector() {
  travel = checkpoint * sectorLength * panelDepth;
  wall = angle = jumpTime = fall = 0;
}

function start() {
  checkpoint = 0;
  lives = 3;
  restartSector();
  byId('run-notice').textContent = 'Sector 1';
  notice = 1.1;
  updateHud();
  open('play');
}

function updateHud() {
  byId('sector').textContent = `Sector ${checkpoint + 1} / 3`;
  byId('progress').value = Math.min(1, (travel + runnerDepth) / (courseRows * panelDepth));
  byId('lives').textContent = `${lives} ${lives === 1 ? 'life' : 'lives'}`;
}

function showResult(mode) {
  resultMode = mode;
  const copy = {
    pause: ['Taking a breather?', 'Your place is saved while the game is paused.', 'Keep going →'],
    retry: ['One more run?', 'You used all three lives. Start again from the first sector.', 'Try again →'],
    win: ['You made it, Riyana.', 'All three sectors cleared. There’s a little note waiting for you.', 'Read your note ♡'],
  };
  const [title, body, action] = copy[mode];
  byId('result-title').textContent = title;
  byId('result-copy').textContent = body;
  byId('result-action').textContent = action;
  byId('replay').hidden = mode !== 'win';
  open('result');
}

function turn(direction) {
  if (view === 'play' && !fall) wall += direction;
}

function jump() {
  if (view === 'play' && !jumpTime && !fall) jumpTime = jumpDuration;
}

function updateGalleryButton() {
  const button = byId('gallery-pause');
  button.textContent = galleryPaused ? 'Play' : 'Pause';
  button.setAttribute('aria-pressed', String(galleryPaused));
}

function update(dt) {
  if (view === 'gallery') {
    if (!galleryPaused) galleryTravel += dt * 135;
    const index = Math.floor(galleryTravel / 900) % messages.length;
    if (index !== galleryIndex) {
      galleryIndex = index;
      byId('gallery-message').textContent = messages[index];
    }
  }
  if (view !== 'play') return;
  const target = wall * Math.PI / 2;
  angle = reducedMotion.matches ? target : angle + (target - angle) * Math.min(1, dt * 11);
  if (fall) {
    fall += dt;
    if (fall >= .52) {
      lives -= 1;
      if (!lives) return showResult('retry');
      restartSector();
      byId('run-notice').textContent = 'Back at the checkpoint';
      notice = 1.4;
      updateHud();
    }
    return;
  }

  travel += dt * (460 + checkpoint * 32);
  jumpTime = Math.max(0, jumpTime - dt);
  const position = travel + runnerDepth;
  const row = Math.floor(position / panelDepth);
  if (row >= courseRows) return showResult('win');
  const nextSector = Math.floor(row / sectorLength);
  if (nextSector > checkpoint) {
    checkpoint = nextSector;
    byId('run-notice').textContent = `Checkpoint · Sector ${checkpoint + 1}`;
    notice = 1.25;
  }

  if (gapWalls(row).includes((wall % 4 + 4) % 4) && !jumpTime) fall = dt;
  if (notice > 0) {
    notice -= dt;
    if (notice <= 0) byId('run-notice').textContent = '';
  }
  updateHud();
}

function render() {
  if (view !== 'play' && view !== 'gallery') return;
  const playing = view === 'play';
  renderTunnel({
    travel: playing ? travel : galleryTravel, angle: playing ? angle : 0,
    scale: playing ? Math.min(scale, height / 780) : scale,
    swayX: playing || reducedMotion.matches ? 0 : hoverX,
    swayY: playing || reducedMotion.matches ? 0 : hoverY,
    playing,
  });
  if (playing) {
    const runnerScale = Math.min(scale, height / 780);
    const turnPhase = Math.abs(Math.sin(angle * 2));
    const baseline = height / 2 + 350 * runnerScale * perspective / (perspective + runnerDepth * runnerScale);
    const lift = Math.sin(Math.PI * jumpTime / jumpDuration) * height * .24;
    avatar.style.top = `${baseline - lift + fall * height * .8}px`;
    avatar.style.opacity = String(1 - fall);
    avatar.style.setProperty('--lean', `${turnPhase * -9}deg`);
    avatar.classList.toggle('airborne', jumpTime > 0 || fall > 0);
  }
}

for (const button of document.querySelectorAll('[data-open]')) button.onclick = () => open(button.dataset.open);
byId('start').onclick = start;
byId('replay').onclick = start;
byId('pause').onclick = () => showResult('pause');
byId('result-action').onclick = () => {
  if (resultMode === 'pause') open('play');
  else if (resultMode === 'retry') start();
  else open('note');
};
byId('gallery-pause').onclick = () => { galleryPaused = !galleryPaused; updateGalleryButton(); };
byId('left').onclick = () => turn(-1);
byId('right').onclick = () => turn(1);
byId('jump').onclick = jump;
byId('gallery').addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  hoverX = (event.clientX / innerWidth - .5) * 4;
  hoverY = (.5 - event.clientY / innerHeight) * 4;
});
window.addEventListener('keydown', event => {
  if (view !== 'play') return;
  if (event.code === 'Escape') showResult('pause');
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(event.code)) return;
  event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'ArrowLeft') turn(-1);
  if (event.code === 'ArrowRight') turn(1);
  if (event.code === 'ArrowUp' || event.code === 'Space') jump();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && view === 'play') showResult('pause');
});
fetch('memories.json').then(response => response.json()).then(photos => {
  loadImages(photos);
  byId('note-photo').src = photos[1];
  document.querySelector('.memories').style.setProperty('--cover', `url(${photos[0]})`);
}).catch(console.error);
window.addEventListener('resize', resize);
resize();
open('home');
GameLoop({ update, render, context: null, clearCanvas: false }).start();
