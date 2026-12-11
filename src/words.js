const entries = [
  {
    number: 1, answer: 'BLUE', row: 0, column: 1, direction: 'Down',
    clue: 'What’s your favourite colour?', hint: 'Think of the sky on a clear day.',
    aliases: ['light blue', 'dark blue', 'baby blue', 'navy blue'],
  },
  {
    number: 3, answer: 'SEALIFE', row: 3, column: 0, direction: 'Across',
    clue: 'Where was our first proper date?', hint: 'The aquarium on the South Bank in central London.',
    aliases: ['sea life london', 'london sea life', 'sea life london aquarium', 'london sea life aquarium', 'london aquarium', 'sea life aquarium', 'the aquarium', 'aquarium'],
  },
  {
    number: 1, answer: 'BABA', row: 0, column: 1, direction: 'Across',
    clue: 'What’s our nickname?', hint: 'Starts with B. Four letters.',
  },
  {
    number: 4, answer: 'ABUBAKR', row: 3, column: 2, direction: 'Down',
    clue: 'Who said “I love you” first?', hint: 'Who made this?',
    aliases: ['abukar', 'abu bakar', 'abubakar', 'abubaker', 'abu', 'you', 'him', 'baba', 'you did', 'he did', 'my boyfriend', 'abukar sharif'],
  },
  {
    number: 2, answer: 'WINGSTOP', alternate: 'BIMS', row: 2, column: 4, direction: 'Down',
    clue: 'What’s one of our favourite food spots?', hint: 'Wings or burgers. I’ll take either.',
    aliases: ['wing stop uk', 'bims burgers', 'bim'],
  },
];

const byId = id => document.getElementById(id);
const grid = byId('crossword');
const buttons = byId('clue-buttons');
const input = byId('guess');
const status = byId('word-status');
const cells = new Map();
const solved = new Set();
let current = 0;

const coordinates = (entry, index) => [
  entry.row + (entry.direction === 'Down' ? index : 0),
  entry.column + (entry.direction === 'Across' ? index : 0),
];

function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
}

function checkAnswer(entry, value) {
  const exact = normalize(value);
  if (entry.alternate && [entry.alternate, 'bims burgers', 'bim'].some(answer => normalize(answer) === exact)) {
    return entry.alternate;
  }
  if ([entry.answer, ...(entry.aliases ?? [])].some(answer => normalize(answer) === exact)) return entry.answer;
  if (entry.answer === 'ABUBAKR' && /\b(abu\s*(?:bak[ae]?r|kar)|baba|you|him)\b/i.test(value)) return entry.answer;
  if (entry.answer === 'SEALIFE' && /\bsea\s*life\b/i.test(value)) return entry.answer;
  return null;
}

entries.forEach((entry, index) => {
  entry.answer.split('').forEach((_, i) => {
    const [row, column] = coordinates(entry, i);
    const key = `${row},${column}`;
    if (!cells.has(key)) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.style.gridArea = `${row + 1} / ${column + 1}`;
      cell.innerHTML = '<small></small><span></span>';
      grid.append(cell);
      cells.set(key, cell);
    }
    if (!i) cells.get(key).firstChild.textContent = entry.number;
  });
  const button = document.createElement('button');
  button.className = 'clue-button';
  button.textContent = `${entry.number} ${entry.direction}`;
  button.addEventListener('click', () => select(index, true));
  buttons.append(button);
});

function select(index, focus = false) {
  current = index;
  const entry = entries[index];
  for (const cell of cells.values()) cell.classList.remove('selected');
  entry.answer.split('').forEach((_, i) => cells.get(coordinates(entry, i).join(',')).classList.add('selected'));
  for (const [i, button] of [...buttons.children].entries()) button.setAttribute('aria-pressed', String(i === index));
  byId('clue').textContent = entry.clue;
  input.value = entry.solved ?? '';
  input.readOnly = Boolean(entry.solved);
  byId('guess-form').querySelector('button').disabled = Boolean(entry.solved);
  if (focus) input.focus();
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#9ac9ff', '#527cff', '#fff5dc', '#ff8fbc', '#ffe16f', '#86eac1'];
  const burst = document.createElement('div');
  burst.className = 'confetti';
  burst.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 128; i++) {
    const piece = document.createElement('i');
    const drift = Math.random() * 240 - 120;
    const width = 4 + Math.random() * 7;
    piece.style.width = `${width}px`;
    piece.style.height = `${width * (1 + Math.random() * .85)}px`;
    piece.style.borderRadius = i % 3 === 0 ? '50%' : '1px';
    piece.style.left = `${3 + Math.random() * 94}%`;
    piece.style.background = colors[i % colors.length];
    burst.append(piece);
    piece.animate([
      { transform: 'translate3d(0,-20px,0) rotate3d(1,1,0,0deg)', opacity: 1 },
      { transform: `translate3d(${drift}px,108dvh,0) rotate3d(1,1,.4,${drift * 8}deg)`, opacity: .8 },
    ], { duration: 1700 + Math.random() * 2100, delay: (i / 128) * 1800, easing: 'linear', fill: 'both' });
  }
  document.body.append(burst);
  setTimeout(() => burst.remove(), 5800);
}

byId('guess-form').addEventListener('submit', event => {
  event.preventDefault();
  const entry = entries[current];
  if (entry.solved) return;
  const reply = normalize(input.value);
  const claimedIt = /^(?:itwasme|itisme|me(?:first)?|myself|i(?:did|saidi(?:love|loved)you|saidit|confessed)(?:first)?|riyana(?:aden)?(?:did)?)$/.test(reply);
  if (entry.answer === 'ABUBAKR' && claimedIt) {
    const cross = document.createElement('span');
    cross.textContent = '✕';
    cross.setAttribute('aria-hidden', 'true');
    cross.style.cssText = 'display:inline-block;color:#ff5252;font-size:2.4rem;font-weight:800;line-height:1;vertical-align:middle;margin-right:.45rem';
    status.replaceChildren(cross, 'why you lying egg');
    input.select();
    return;
  }
  const answer = checkAnswer(entry, input.value);
  if (!answer) {
    status.textContent = 'Try again, or use the hint.';
    return;
  }
  entry.solved = answer;
  entry.answer.split('').forEach((_, i) => {
    const cell = cells.get(coordinates(entry, i).join(','));
    cell.lastChild.textContent = answer[i] ?? '';
    cell.hidden = i >= answer.length;
  });
  solved.add(current);
  buttons.children[current].classList.add('solved');
  status.textContent = `${solved.size}/${entries.length} correct.`;
  if (solved.size === entries.length) {
    select(current);
    status.textContent = 'ayy… you win… a lifetime of Abubakr and his annoying ass';
    byId('hint-button').hidden = true;
    navigator.vibrate?.([65, 45, 65, 45, 140]);
    byId('puzzle-done').hidden = false;
    byId('puzzle-done').focus();
    confetti();
  } else {
    select(entries.findIndex((_, i) => !solved.has(i)));
    input.focus();
  }
});

byId('hint-button').onclick = () => { status.textContent = entries[current].hint; };
select(0);
