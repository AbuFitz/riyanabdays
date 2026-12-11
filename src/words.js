const entries = [
  { answer: 'RIYANA', row: 6, column: 1, direction: 'Across', clue: 'Who this whole birthday is for' },
  { answer: 'SMILE', row: 4, column: 2, direction: 'Down', clue: 'The look I’m always trying to catch in photos' },
  { answer: 'BIRTHDAY', row: 0, column: 4, direction: 'Down', clue: 'What we celebrate on December 11' },
  { answer: 'COAST', row: 4, column: 6, direction: 'Down', clue: 'Where we sat together looking out at the sea' },
  { answer: 'TWENTY', row: 3, column: 4, direction: 'Across', clue: 'Your new age, spelled out' },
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

entries.forEach((entry, number) => {
  entry.answer.split('').forEach((_, index) => {
    const [row, column] = coordinates(entry, index);
    const key = `${row},${column}`;
    if (!cells.has(key)) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.style.gridArea = `${row + 1} / ${column + 1}`;
      cell.innerHTML = '<small></small><span></span>';
      grid.append(cell);
      cells.set(key, cell);
    }
    if (!index) cells.get(key).firstChild.textContent = number + 1;
  });
  const button = document.createElement('button');
  button.className = 'clue-button';
  button.textContent = `${number + 1} ${entry.direction}`;
  button.addEventListener('click', () => select(number, true));
  buttons.append(button);
});

function select(index, focus = false) {
  current = index;
  const entry = entries[index];
  for (const cell of cells.values()) cell.classList.remove('selected');
  entry.answer.split('').forEach((_, i) => cells.get(coordinates(entry, i).join(',')).classList.add('selected'));
  for (const [i, button] of [...buttons.children].entries()) button.setAttribute('aria-pressed', String(i === index));
  byId('clue').textContent = `${entry.clue} (${entry.answer.length})`;
  input.value = solved.has(index) ? entry.answer : '';
  input.maxLength = entry.answer.length;
  if (focus) input.focus();
}

byId('guess-form').addEventListener('submit', event => {
  event.preventDefault();
  const entry = entries[current];
  if (input.value.trim().toUpperCase() !== entry.answer) {
    status.textContent = 'Try again. There’s a hint if you need one.';
    return;
  }
  entry.answer.split('').forEach((letter, i) => {
    cells.get(coordinates(entry, i).join(',')).lastChild.textContent = letter;
  });
  solved.add(current);
  buttons.children[current].classList.add('solved');
  status.textContent = solved.size === entries.length ? 'You solved all five ♡' : `${solved.size} of ${entries.length} solved.`;
  if (solved.size === entries.length) {
    byId('puzzle-done').hidden = false;
    byId('puzzle-done').focus();
  } else {
    select(entries.findIndex((_, i) => !solved.has(i)));
    input.focus();
  }
});

byId('hint-button').onclick = () => {
  const entry = entries[current];
  status.textContent = `It starts with ${entry.answer[0]}.`;
};
select(0);
