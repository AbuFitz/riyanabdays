import confetti from 'canvas-confetti';
import { feedback, unlockSound } from './feedback.js';

const dialog = document.getElementById('win-screen');
const canvas = document.getElementById('win-confetti');
const button = document.getElementById('win-continue');
const kicker = document.getElementById('win-kicker');
const title = document.getElementById('win-title');
const line = document.getElementById('win-line');
const giftClues = [
  'I had to get one detail exactly right.',
  'You might bring it along the next time we go out.',
];
const crosswordPrize = line.textContent;
let giftStep = -1;
let giftUnlocked = false;
const timeouts = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#ff518e', '#ffca3a', '#a78bfa', '#5eead4', '#60a5fa', '#ff754e', '#ffeee0'];
let fire;
let rainTimer;

button.addEventListener('click', () => {
  if (!giftUnlocked || giftStep === giftClues.length) {
    dialog.close();
    return;
  }
  giftStep += 1;
  const last = giftStep === giftClues.length;
  feedback(last ? 'win' : 'spark');
  kicker.textContent = last ? 'Delivery' : `Clue ${giftStep + 1} / ${giftClues.length}`;
  title.textContent = last ? 'In person.' : 'Your next gift';
  line.textContent = last ? 'You’ll find out when I see you. That’s all you’re getting.' : giftClues[giftStep];
  button.textContent = last ? 'Done' : giftStep === 0 ? 'Next clue' : 'One last thing';
  if (!reducedMotion.matches) {
    line.animate([{ opacity: .1, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 320 });
  }
});
dialog.addEventListener('close', () => {
  clearInterval(rainTimer);
  for (const timer of timeouts.splice(0)) clearTimeout(timer);
  fire?.reset();
});

function after(delay, callback) {
  timeouts.push(setTimeout(callback, delay));
}

function revealPrize() {
  line.hidden = false;
  button.hidden = false;
  dialog.classList.add('win-prize');
  button.focus({ preventScroll: true });
}

export function celebrate(label, { gift = false, skipIntro = false } = {}) {
  if (dialog.open) return;
  unlockSound();
  giftUnlocked = gift;
  giftStep = -1;
  dialog.classList.toggle('gift-win', gift);
  line.textContent = gift ? 'A clue for your next gift just unlocked.' : crosswordPrize;
  button.textContent = gift ? 'Open the clue →' : 'Continue';
  kicker.textContent = label;
  title.textContent = 'Ayy..';
  line.hidden = true;
  button.hidden = true;
  dialog.classList.remove('win-title-out', 'win-title-in', 'win-prize');
  dialog.showModal();
  if (reducedMotion.matches || skipIntro) {
    title.textContent = 'YOU WIN…';
    revealPrize();
    if (!skipIntro) feedback('win');
    return;
  }

  for (const beat of [210, 400, 555, 685, 800, 895, 975, 1040]) {
    after(beat, () => feedback('drum'));
  }
  after(790, () => dialog.classList.add('win-title-out'));
  after(1120, () => {
    title.textContent = 'YOU WIN…';
    dialog.classList.remove('win-title-out');
    dialog.classList.add('win-title-in');
    feedback('win');
    launchConfetti();
  });
  after(1840, revealPrize);
}

function launchConfetti() {
  fire ??= confetti.create(canvas, { resize: true, useWorker: true, disableForReducedMotion: true });
  const launch = (x, angle) => fire({
    particleCount: 56, angle, spread: 76, startVelocity: 45, origin: { x, y: .65 }, colors,
    shapes: ['square', 'circle', 'star'], ticks: 175, scalar: 1.13,
  });
  launch(.08, 58);
  launch(.92, 122);

  let bursts = 0;
  rainTimer = setInterval(() => {
    fire({
      particleCount: 21, angle: 270, spread: 98, startVelocity: 12,
      origin: { x: .12 + Math.random() * .76, y: -.045 }, colors, gravity: .77,
      ticks: 205, scalar: .82 + Math.random() * .32, drift: (Math.random() - .5) * .6,
    });
    if (++bursts === 13) clearInterval(rainTimer);
  }, 205);
}
