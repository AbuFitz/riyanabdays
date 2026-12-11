import { GameLoop } from 'kontra';
import { course, courseRows, maxSparks, panelDepth, runnerDepth, runSpeed, sectorLength, sectorNames, wallIndex } from './course.js';
import { feedback, toggleSound, unlockSound } from './feedback.js';
import './words.js';
import { celebrate } from './celebration.js';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const galleryCanvas = byId('gallery-canvas');
const galleryImage = byId('gallery-fallback');
const runnerCanvas = byId('runner-canvas');
const previewSlot = byId('preview-slot');
const rotatePrompt = byId('rotate-prompt');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)');
const portrait = matchMedia('(orientation: portrait)');
const messages = [
  ['Happy, 20th Baba', 4.5],
  ['the moments we shared', 3.4],
  ['the growth we had', 3.4],
  ['the upset and cheerful days', 4],
  ['all cherished in our hearts', 4],
  ['we’ve grown. maybe not as much as we hoped this past year, but plenty enough.', 7],
  ['i appreciate you', 3.6],
  ['i cherish you, as a friend and as a partner in life', 5.5],
  ['idk where this is heading', 4],
  ['but wherever it goes, i pray it’s a blessing for you', 6.5],
];
const messageCycle = messages.reduce((total, [, seconds]) => total + seconds, 0);
const screens = ['home', 'gallery', 'ready', 'play', 'result', 'puzzle', 'note'];
const jumpDuration = .92;
const collected = new Set();

let runner;
let runnerPromise;
let character = 'riyana';
let view = 'home';
let resultMode = '';
let rotateAction;
let portraitAllowed = false;
let galleryTravel = 0;
let galleryTime = 0;
let galleryPaused = reducedMotion.matches;
let travel = 0;
let wall = 0;
let angle = 0;
let jumpTime = 0;
let fall = 0;
let lives = 3;
let checkpoint = 0;
let elapsed = 0;
let countdown = 0;
let hoverX = 0;
let hoverY = 0;
let galleryRenderer;
let galleryUrls = [];
let galleryMode = 'idle';
let galleryPromise;
let galleryIndex = -1;
let notice = 0;
let gesture;
let requestedRunner = false;
let previewYaw;
let previewDrag;

function open(id) {
  view = id;
  for (const screen of screens) byId(screen).hidden = id !== screen;
  stage.hidden = id !== 'gallery';
  if (id === 'ready') {
    previewSlot.append(runnerCanvas);
    prepareRunner().then(() => runner.chooseCharacter(character)).catch(() => {});
  } else {
    stage.before(runnerCanvas);
    previewDrag = undefined;
  }
  runnerCanvas.hidden = id !== 'play' && id !== 'ready';
  if (id === 'gallery') {
    updateGalleryButton();
    prepareGallery();
  }
  const section = byId(id);
  section.scrollTop = 0;
  if (id === 'play') section.focus({ preventScroll: true });
  else section.querySelector('button')?.focus({ preventScroll: true });
}

function gateLandscape(action) {
  if (!touch.matches || !portrait.matches || portraitAllowed) {
    action();
    return;
  }
  rotateAction = action;
  if (!rotatePrompt.open) rotatePrompt.showModal();
}

function closeRotate(continueRun) {
  const action = rotateAction;
  rotateAction = undefined;
  if (rotatePrompt.open) rotatePrompt.close();
  if (continueRun) action?.();
}

function restartSector() {
  travel = checkpoint * sectorLength * panelDepth;
  wall = angle = jumpTime = fall = 0;
  countdown = 1.75;
}

const photosReady = fetch('memories.json').then(response => response.json()).then(photos => {
  byId('note-photo').src = photos[1];
  document.querySelector('.memories').style.setProperty('--cover', `url(${photos[0]})`);
  return photos;
}).catch(() => []);

function galleryReady(mode) {
  galleryMode = mode;
  galleryCanvas.hidden = mode !== '3d';
  galleryImage.hidden = mode !== 'static';
  const available = mode === '3d' || mode === 'static';
  byId('gallery-loading').hidden = available;
  byId('gallery-message').hidden = !available;
  byId('gallery-pause').hidden = !available;
  byId('gallery').classList.toggle('gallery-static', mode === 'static');
  if (mode === 'static') galleryImage.src = galleryUrls[Math.max(0, galleryIndex) % galleryUrls.length];
  if (mode === 'empty') byId('gallery-loading').textContent = 'Photos didn’t load. Go back and try again.';
}

function prepareGallery() {
  if (galleryPromise) return;
  galleryReady('loading');
  byId('gallery-loading').textContent = 'Loading photos…';
  galleryPromise = photosReady.then(async cached => {
    const urls = cached.length ? cached : await fetch('memories.json').then(response => response.json());
    galleryUrls = urls;
    if (!urls.length) {
      galleryReady('empty');
      galleryPromise = undefined;
      return;
    }
    try {
      const { createGallery, preloadGallery } = await import('./tunnel.js');
      const images = await preloadGallery(urls);
      if (!images.length) throw new Error('Gallery photos unavailable');
      galleryUrls = images.map(image => image.src);
      galleryRenderer = createGallery(galleryCanvas, images);
      galleryReady('3d');
    } catch {
      galleryReady('static');
    }
  }).catch(() => {
    galleryReady('empty');
    galleryPromise = undefined;
  });
}

function prepareRunner() {
  runnerPromise ??= Promise.all([import('./runner.js'), photosReady]).then(([{ createRunner }, photos]) => {
    runner = createRunner(runnerCanvas, photos);
  }).catch(error => {
    runnerPromise = undefined;
    throw error;
  });
  return runnerPromise;
}

async function start() {
  if (!runner) {
    if (requestedRunner) return;
    const openingView = view;
    const button = byId('start');
    requestedRunner = button.disabled = true;
    try {
      await prepareRunner();
      if (view !== openingView) return;
    } catch {
      if (view === openingView) showResult('unavailable');
      return;
    } finally {
      requestedRunner = button.disabled = false;
    }
  }
  runner.chooseCharacter(character);
  checkpoint = elapsed = 0;
  lives = 3;
  collected.clear();
  restartSector();
  updateHud();
  open('play');
}

function requestStart() {
  unlockSound();
  gateLandscape(start);
}

function updateHud() {
  byId('sector').textContent = `${checkpoint + 1}/3 · ${sectorNames[checkpoint]}`;
  byId('progress').value = Math.min(1, (travel + runnerDepth) / (courseRows * panelDepth));
  byId('lives').textContent = `${lives} ${lives === 1 ? 'life' : 'lives'}`;
  const diamonds = byId('spark-count');
  diamonds.firstChild.textContent = `${collected.size} `;
  diamonds.setAttribute('aria-label', `${collected.size} of ${maxSparks} diamonds`);
}

function say(text, duration = 1.25) {
  byId('run-notice').textContent = text;
  notice = duration;
}

function showResult(mode) {
  resultMode = mode;
  const score = `${collected.size}/${maxSparks} diamonds`;
  const copy = {
    unavailable: ['3D unavailable', 'This browser couldn’t start the 3D renderer.', 'Back to menu'],
    pause: ['Paused', 'Keep going when you’re ready.', 'Resume'],
    retry: ['Out of lives', `${score}. Try a different wall on the next run.`, 'Try again →'],
    win: ['Run complete', `All three sectors · ${score}`, 'Read the note'],
  };
  const [title, body, action] = copy[mode];
  byId('result-title').textContent = title;
  byId('result-copy').textContent = body;
  byId('result-action').textContent = action;
  const awards = byId('run-awards');
  awards.hidden = mode !== 'win' && mode !== 'retry';
  if (!awards.hidden) {
    const goals = [
      ['Finish Line', 'Clear all 3 sectors', mode === 'win'],
      ['Diamond Hunter', 'Collect 8 diamonds', collected.size >= 8],
      ['Clean Run', 'Finish with all 3 lives', mode === 'win' && lives === 3],
    ];
    awards.replaceChildren(...goals.map(([name, requirement, earned]) => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const detail = document.createElement('span');
      item.classList.toggle('earned', earned);
      title.textContent = `${earned ? '✓ ' : ''}${name}`;
      detail.textContent = requirement;
      item.append(title, detail);
      return item;
    }));
  }
  byId('replay').hidden = mode !== 'win';
  byId('gift-clue').hidden = mode !== 'win';
  open('result');
}

function canAct() {
  return view === 'play' && !rotatePrompt.open && !fall && countdown <= 0;
}

function turn(direction) {
  if (!canAct() || Math.abs(wall * Math.PI / 2 - angle) > Math.PI / 3) return;
  wall += direction;
  feedback('turn');
}

function jump() {
  if (!canAct() || jumpTime) return;
  jumpTime = jumpDuration;
  feedback('jump');
}

function updateGalleryButton() {
  const button = byId('gallery-pause');
  button.textContent = galleryPaused ? 'Play' : 'Pause';
  button.setAttribute('aria-pressed', String(galleryPaused));
}

function update(dt) {
  if (view === 'gallery' && (galleryMode === '3d' || galleryMode === 'static')) {
    if (!galleryPaused) {
      galleryTravel += dt * 135;
      galleryTime = (galleryTime + dt) % messageCycle;
    }
    let end = 0;
    const index = messages.findIndex(([, seconds]) => {
      end += seconds;
      return galleryTime < end;
    });
    if (index !== galleryIndex) {
      galleryIndex = index;
      const caption = byId('gallery-message');
      caption.textContent = messages[index][0];
      if (galleryMode === 'static') galleryImage.src = galleryUrls[index % galleryUrls.length];
      if (!reducedMotion.matches) caption.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
    }
  }
  if (view !== 'play' || rotatePrompt.open) return;
  if (countdown > 0) {
    countdown = Math.max(0, countdown - dt);
    say(countdown > 0 ? `${Math.ceil(countdown)}` : 'Go!', .5);
    return;
  }
  elapsed += dt;
  const target = wall * Math.PI / 2;
  angle = reducedMotion.matches ? target : angle + (target - angle) * Math.min(1, dt * 13);
  if (fall) {
    fall += dt;
    if (fall >= .52) {
      lives -= 1;
      if (!lives) return showResult('retry');
      restartSector();
      updateHud();
    }
    return;
  }

  travel += dt * runSpeed(travel);
  const wasJumping = jumpTime > 0;
  jumpTime = Math.max(0, jumpTime - dt);
  const lift = Math.sin(Math.PI * jumpTime / jumpDuration);
  const position = travel + runnerDepth;
  const row = Math.floor(position / panelDepth);
  if (row >= courseRows) {
    showResult('win');
    celebrate('Midnight Run complete', { gift: true });
    return;
  }
  const nextSector = Math.floor(row / sectorLength);
  if (nextSector > checkpoint) {
    checkpoint = nextSector;
    say(sectorNames[checkpoint]);
    feedback('checkpoint');
  }
  const tile = course[row];
  const side = wallIndex(Math.round(angle / (Math.PI / 2)));
  const offset = position % panelDepth;
  const gap = tile.gap.includes(side) && offset > 34 && offset < panelDepth - 30 && lift < .11;
  const hurdle = tile.hurdle.includes(side) && Math.abs(offset - panelDepth / 2) < 39 && lift < .38;
  if (gap || hurdle) {
    feedback('crash');
    fall = dt;
    say(hurdle ? 'Missed the jump' : 'Watch the gap');
  } else if (tile.spark === side && Math.abs(offset - panelDepth / 2 + 70) < 118 && !collected.has(row)) {
    collected.add(row);
    feedback('spark');
    if (collected.size === 8) say('Diamond Hunter unlocked', 1.5);
  } else if (wasJumping && !jumpTime) {
    feedback('land');
  }
  if (notice > 0) {
    notice -= dt;
    if (notice <= 0) byId('run-notice').textContent = '';
  }
  updateHud();
}

function render() {
  if (view === 'gallery' && galleryMode === '3d') {
    try {
      galleryRenderer.render({
        travel: galleryTravel,
        swayX: reducedMotion.matches ? 0 : hoverX,
        swayY: reducedMotion.matches ? 0 : hoverY,
      });
    } catch {
      galleryReady('static');
    }
  } else if (view === 'ready' && runner) {
    runner.preview(performance.now() / 1000, reducedMotion.matches, previewYaw);
  } else if (view === 'play') {
    runner.render({
      travel, angle, jump: Math.sin(Math.PI * jumpTime / jumpDuration), drop: fall / .52,
      reduced: reducedMotion.matches, speed: runSpeed(travel), collected, elapsed,
    });
  }
}

for (const button of document.querySelectorAll('[data-open]')) button.onclick = () => open(button.dataset.open);
for (const button of document.querySelectorAll('[data-character]')) {
  button.onclick = () => {
    character = button.dataset.character;
    previewYaw = undefined;
    runner?.chooseCharacter(character);
    for (const choice of document.querySelectorAll('[data-character]')) choice.setAttribute('aria-pressed', String(choice === button));
  };
}
function previewAngle() {
  return previewYaw ?? (reducedMotion.matches ? -.27 : -.45 + Math.sin(performance.now() / 1000 * 1.17) * .38);
}

previewSlot.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || !runner) return;
  previewDrag = { id: event.pointerId, start: event.clientX, yaw: previewAngle() };
  previewSlot.setPointerCapture(event.pointerId);
});
previewSlot.addEventListener('pointermove', event => {
  if (previewDrag?.id !== event.pointerId) return;
  const distance = event.clientX - previewDrag.start;
  previewYaw = (previewDrag.yaw + distance * Math.PI * 2 / previewSlot.clientWidth) % (Math.PI * 2);
});
previewSlot.addEventListener('lostpointercapture', () => { previewDrag = undefined; });
previewSlot.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  previewYaw = previewAngle() + (event.key === 'ArrowRight' ? 1 : -1) * Math.PI / 8;
});

byId('start').onclick = requestStart;
byId('replay').onclick = requestStart;
byId('gift-clue').onclick = () => celebrate('Midnight Run complete', { gift: true, skipIntro: true });
byId('pause').onclick = () => showResult('pause');
byId('sound').onclick = event => {
  const enabled = toggleSound();
  event.currentTarget.setAttribute('aria-pressed', String(enabled));
  event.currentTarget.textContent = enabled ? 'Sound on' : 'Sound off';
};
byId('result-action').onclick = () => {
  unlockSound();
  if (resultMode === 'pause') gateLandscape(() => open('play'));
  else if (resultMode === 'retry') requestStart();
  else if (resultMode === 'unavailable') open('home');
  else open('note');
};
byId('portrait-continue').onclick = () => {
  portraitAllowed = true;
  unlockSound();
  closeRotate(true);
};
byId('rotate-cancel').onclick = () => {
  closeRotate(false);
  if (view === 'play') showResult('pause');
};
rotatePrompt.addEventListener('cancel', event => {
  event.preventDefault();
  byId('rotate-cancel').click();
});
portrait.addEventListener('change', () => {
  if (!portrait.matches) {
    portraitAllowed = false;
    if (rotatePrompt.open) closeRotate(true);
  } else if (view === 'play' && touch.matches && !portraitAllowed) {
    gesture = undefined;
    gateLandscape(() => {});
  }
});

byId('gallery-pause').onclick = () => { galleryPaused = !galleryPaused; updateGalleryButton(); };
byId('gallery').addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  hoverX = (event.clientX / innerWidth - .5) * 4;
  hoverY = (.5 - event.clientY / innerHeight) * 4;
});

const play = byId('play');
play.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.target.closest('button') || !canAct()) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, handled: false };
  play.setPointerCapture(event.pointerId);
  unlockSound();
});
play.addEventListener('pointermove', event => {
  if (!gesture || gesture.id !== event.pointerId || gesture.handled) return;
  const x = event.clientX - gesture.x;
  const y = event.clientY - gesture.y;
  if (Math.abs(x) >= 25 && Math.abs(x) > Math.abs(y) * 1.14) {
    gesture.handled = true;
    turn(x > 0 ? 1 : -1);
  } else if (y < -24 && Math.abs(y) > Math.abs(x)) {
    gesture.handled = true;
    jump();
  }
});
play.addEventListener('pointerup', event => {
  if (!gesture || gesture.id !== event.pointerId) return;
  const x = event.clientX - gesture.x;
  const y = event.clientY - gesture.y;
  if (!gesture.handled) {
    if (Math.abs(x) >= 25 && Math.abs(x) > Math.abs(y)) turn(x > 0 ? 1 : -1);
    else if (y < -24 || Math.hypot(x, y) < 24) jump();
  }
  gesture = undefined;
});
play.addEventListener('pointercancel', () => { gesture = undefined; });
window.addEventListener('keydown', event => {
  if (view !== 'play' || rotatePrompt.open) return;
  if (event.code === 'Escape') showResult('pause');
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(event.code)) return;
  if (event.code === 'Space' && event.target.closest?.('button')) return;
  event.preventDefault();
  if (event.repeat) return;
  unlockSound();
  if (event.code === 'ArrowLeft') turn(-1);
  if (event.code === 'ArrowRight') turn(1);
  if (event.code === 'ArrowUp' || event.code === 'Space') jump();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && view === 'play') {
    closeRotate(false);
    showResult('pause');
  }
});
galleryCanvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  if (galleryMode === '3d') galleryReady('static');
});
open('home');
GameLoop({ update, render, context: null, clearCanvas: false }).start();
