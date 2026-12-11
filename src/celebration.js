import confetti from 'canvas-confetti';

const dialog = document.getElementById('win-screen');
const canvas = document.getElementById('win-confetti');
const button = document.getElementById('win-continue');
const kicker = document.getElementById('win-kicker');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#ff518e', '#ffca3a', '#a78bfa', '#5eead4', '#60a5fa', '#ff754e', '#ffeee0'];
let fire;
let rainTimer;

button.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  clearInterval(rainTimer);
  fire?.reset();
});

export function celebrate(label) {
  if (dialog.open) return;
  kicker.textContent = label;
  dialog.showModal();
  if (reducedMotion.matches) return;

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
