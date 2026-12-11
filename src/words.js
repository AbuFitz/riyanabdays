import { celebrate } from './celebration.js';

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
const clueMeta = byId('clue-meta');
const input = byId('guess');
const status = byId('word-status');
const cells = new Map();
const solved = new Set();
let current = 0;
let activeKey;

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

const keyAt = (entry, index) => coordinates(entry, index).join(',');

entries.forEach((entry, index) => {
  entry.keys = Array.from(entry.answer, (_, i) => keyAt(entry, i));
  entry.keys.forEach((key, i) => {
    if (!cells.has(key)) {
      const [row, column] = coordinates(entry, i);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.style.gridArea = `${row + 1} / ${column + 1}`;
      cell.innerHTML = '<small aria-hidden="true"></small><span aria-hidden="true"></span>';
      const square = { cell, row, column, clues: [], letter: '', unused: false };
      cells.set(key, square);
      grid.append(cell);
      cell.addEventListener('click', () => {
        const { clues } = square;
        const indexInCell = clues.indexOf(current);
        const next = activeKey === key || indexInCell < 0
          ? clues[(indexInCell + 1) % clues.length]
          : current;
        select(next, key, true);
      });
    }
    const square = cells.get(key);
    square.clues.push(index);
    if (i === 0) square.cell.firstChild.textContent = entry.number;
  });
});

function paintGrid() {
  const entry = entries[current];
  const preview = entry.solved ? '' : normalize(input.value).toUpperCase();
  for (const [key, { cell, row, column, letter, unused }] of cells) {
    const position = entry.keys.indexOf(key);
    const draft = position >= 0 ? preview[position] : undefined;
    cell.classList.toggle('selected', position >= 0);
    cell.classList.toggle('is-active', activeKey === key);
    cell.classList.toggle('preview', Boolean(draft && !letter));
    cell.classList.toggle('unused', unused);
    cell.lastChild.textContent = letter || (unused ? '–' : draft ?? '');
    cell.setAttribute('aria-label', `Row ${row + 1}, column ${column + 1}${letter ? `, ${letter}` : unused ? ', unused' : ''}`);
  }
}

function select(index, key, focusAnswer = false) {
  current = index;
  const entry = entries[index];
  activeKey = key ?? entry.keys.find(key => !cells.get(key).letter) ?? entry.keys[0];
  clueMeta.textContent = `${entry.number} ${entry.direction} · ${solved.size}/${entries.length} solved`;
  byId('clue').textContent = entry.clue;
  input.value = entry.solved ?? entry.draft ?? '';
  input.readOnly = Boolean(entry.solved);
  byId('guess-form').querySelector('button').disabled = Boolean(entry.solved);
  paintGrid();
  if (focusAnswer && !entry.solved) input.focus({ preventScroll: true });
}

byId('prev-clue').onclick = () => select((current + entries.length - 1) % entries.length);
byId('next-clue').onclick = () => select((current + 1) % entries.length);
input.addEventListener('input', () => {
  entries[current].draft = input.value;
  paintGrid();
});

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
  entry.keys.forEach((key, i) => {
    const square = cells.get(key);
    square.letter = answer[i] ?? square.letter;
    square.unused = i >= answer.length;
  });
  solved.add(current);
  status.textContent = '';
  if (solved.size === entries.length) {
    select(current);
    status.textContent = '5/5 correct.';
    byId('hint-button').hidden = true;
    navigator.vibrate?.([65, 45, 65, 45, 140]);
    byId('puzzle-done').hidden = false;
    byId('puzzle-done').focus();
    celebrate('Crossword complete');
  } else {
    select(entries.findIndex((_, i) => !solved.has(i)), undefined, true);
  }
});

byId('hint-button').onclick = () => { status.textContent = entries[current].hint; };
select(0);
