/* =============================================
   2048 — Логіка гри
   ============================================= */

const N = 4; // розмір поля (4×4)

let grid;        // двовимірний масив значень клітинок
let score;       // поточний рахунок
let best;        // рекорд (зберігається у localStorage)
let moves;       // кількість ходів
let won;         // чи досягнуто 2048
let keepPlaying; // чи продовжує гравець після перемоги

/* ─── Ініціалізація нової гри ─────────────────── */

function initGame() {
  grid        = Array.from({ length: N }, () => Array(N).fill(0));
  score       = 0;
  moves       = 0;
  won         = false;
  keepPlaying = false;
  best        = +localStorage.getItem('2048best') || 0;

  buildBoard();
  addTile();
  addTile();
  updateUI();
  hideOverlays();
}

/* ─── Будуємо порожню сітку клітинок у DOM ────── */

function buildBoard() {
  const board = document.getElementById('board');
  board.innerHTML = '';
  for (let i = 0; i < N * N; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    board.appendChild(cell);
  }
}

/* ─── Додаємо нову плитку (2 або 4) ──────────── */

function addTile() {
  const empty = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      if (!grid[r][c]) empty.push([r, c]);

  if (!empty.length) return null;

  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  return [r, c];
}

/* ─── Зрушення одного рядка вліво + злиття ─────── */

function slide(row) {
  // Прибираємо нулі
  let a = row.filter(v => v);
  let merged = [];
  let gained = 0;

  for (let i = 0; i < a.length; i++) {
    // Якщо два сусідніх елементи однакові — зливаємо
    if (i + 1 < a.length && a[i] === a[i + 1]) {
      const v = a[i] * 2;
      merged.push(v);
      gained += v;
      i++; // пропускаємо наступний елемент
    } else {
      merged.push(a[i]);
    }
  }

  // Доповнюємо нулями до довжини N
  while (merged.length < N) merged.push(0);

  return { row: merged, gained };
}

/* ─── Хід у напрямку dir ─────────────────────────
   dir: 0 = вліво, 1 = вправо, 2 = вгору, 3 = вниз  */

function move(dir) {
  let changed     = false;
  let totalGained = 0;
  const newGrid   = Array.from({ length: N }, () => Array(N).fill(0));
  const mergedCells = [];

  // Отримуємо значення клітинки залежно від напрямку
  const getVal = (r, c) => {
    if (dir === 0) return grid[r][c];
    if (dir === 1) return grid[r][N - 1 - c];
    if (dir === 2) return grid[c][r];
               return grid[N - 1 - c][r];
  };

  // Записуємо значення у нову сітку (з урахуванням повороту)
  const setVal = (r, c, v) => {
    if (dir === 0) newGrid[r][c]         = v;
    else if (dir === 1) newGrid[r][N-1-c]    = v;
    else if (dir === 2) newGrid[c][r]         = v;
    else                newGrid[N-1-c][r]     = v;
  };

  // Повертає реальні [row, col] у сітці після трансформації
  const realPos = (r, c) => {
    if (dir === 0) return [r, c];
    if (dir === 1) return [r, N - 1 - c];
    if (dir === 2) return [c, r];
               return [N - 1 - c, r];
  };

  for (let r = 0; r < N; r++) {
    // Збираємо рядок у «нормальному» вигляді (зліва направо)
    const row = [];
    for (let c = 0; c < N; c++) row.push(getVal(r, c));

    const { row: slid, gained } = slide(row);
    totalGained += gained;

    for (let c = 0; c < N; c++) {
      if (slid[c] !== row[c]) changed = true;
      setVal(r, c, slid[c]);

      // Відзначаємо клітинку як злиту, якщо значення зросло
      if (slid[c] && slid[c] > (row[c] || 0)) {
        mergedCells.push(realPos(r, c));
      }
    }
  }

  if (!changed) return; // хід не змінив поле — нічого не робимо

  grid   = newGrid;
  score += totalGained;
  moves++;

  // Оновлюємо рекорд
  if (score > best) {
    best = score;
    localStorage.setItem('2048best', best);
  }

  // Додаємо нову плитку та перемальовуємо
  const newPos = addTile();
  updateUI(newPos, mergedCells);

  // Перевірка перемоги
  if (!won && !keepPlaying && grid.some(row => row.some(v => v === 2048))) {
    won = true;
    setTimeout(() => document.getElementById('overlay-win').classList.add('show'), 400);
    return;
  }

  // Перевірка програшу
  if (!canMove()) {
    document.getElementById('final-score-label').textContent = 'Рахунок: ' + score;
    setTimeout(() => document.getElementById('overlay-lose').classList.add('show'), 400);
  }
}

/* ─── Чи є ще можливі ходи? ─────────────────── */

function canMove() {
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!grid[r][c]) return true; // є порожня клітинка
      if (c < N - 1 && grid[r][c] === grid[r][c + 1]) return true; // сусід праворуч
      if (r < N - 1 && grid[r][c] === grid[r + 1][c]) return true; // сусід знизу
    }
  }
  return false;
}

/* ─── Приховуємо всі оверлеї ─────────────────── */

function hideOverlays() {
  document.querySelectorAll('.overlay').forEach(o => o.classList.remove('show'));
}

/* ─── Кольори плиток ─────────────────────────── */

function tileColor(v) {
  const map = {
    2:    '--c-2',   4:    '--c-4',   8:    '--c-8',
    16:   '--c-16',  32:   '--c-32',  64:   '--c-64',
    128:  '--c-128', 256:  '--c-256', 512:  '--c-512',
    1024: '--c-1024',2048: '--c-2048'
  };
  const varName = map[v] || '--c-sup';
  return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
}

function tileTextColor(v) {
  // Плитки 2 і 4 мають темний текст, решта — світлий
  if (v === 2 || v === 4) {
    return getComputedStyle(document.documentElement).getPropertyValue('--t-2').trim();
  }
  return getComputedStyle(document.documentElement).getPropertyValue('--t-8').trim();
}

/* ─── Розмір шрифту залежно від числа ────────── */

function fontSize(v) {
  if (v < 100)   return '42px';
  if (v < 1000)  return '36px';
  if (v < 10000) return '28px';
  return '22px';
}

/* ─── Отримуємо позицію клітинки в пікселях ──── */

function getCellRect(r, c) {
  const boardEl   = document.getElementById('board');
  const cells     = boardEl.querySelectorAll('.cell');
  const cell      = cells[r * N + c];
  const boardRect = boardEl.getBoundingClientRect();
  const cellRect  = cell.getBoundingClientRect();

  return {
    top:  cellRect.top  - boardRect.top,
    left: cellRect.left - boardRect.left,
    w:    cellRect.width,
    h:    cellRect.height,
  };
}

/* ─── Перемальовуємо весь інтерфейс ─────────── */

function updateUI(newPos = null, mergedCells = []) {
  // Оновлюємо рахунок із анімацією
  const scoreEl = document.getElementById('score');
  scoreEl.textContent = score;
  scoreEl.classList.remove('bump');
  void scoreEl.offsetWidth; // скидаємо анімацію
  if (score > 0) scoreEl.classList.add('bump');

  document.getElementById('best').textContent  = best;
  document.getElementById('moves').textContent = moves;

  // Перемальовуємо плитки
  const layer = document.getElementById('tile-layer');
  layer.innerHTML = '';

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = grid[r][c];
      if (!v) continue;

      const pos  = getCellRect(r, c);
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.style.cssText = `
        top:        ${pos.top}px;
        left:       ${pos.left}px;
        width:      ${pos.w}px;
        height:     ${pos.h}px;
        background: ${tileColor(v)};
        color:      ${tileTextColor(v)};
        font-size:  ${fontSize(v)};
      `;
      tile.textContent = v;

      // Анімації
      const isNew    = newPos && newPos[0] === r && newPos[1] === c;
      const isMerged = mergedCells.some(([mr, mc]) => mr === r && mc === c);
      if (isNew)    tile.classList.add('new');
      if (isMerged) tile.classList.add('merged');

      layer.appendChild(tile);
    }
  }
}

/* ─── Обробники кнопок ───────────────────────── */

document.getElementById('newGameBtn').onclick    = () => initGame();
document.getElementById('continueBtn').onclick   = () => { keepPlaying = true; hideOverlays(); };
document.getElementById('restartWinBtn').onclick  = () => initGame();
document.getElementById('restartLoseBtn').onclick = () => initGame();

/* ─── Керування з клавіатури ─────────────────── */

document.addEventListener('keydown', e => {
  const dirMap = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 };
  if (dirMap[e.key] !== undefined) {
    e.preventDefault(); // забороняємо скрол сторінки стрілками
    move(dirMap[e.key]);
  }
});

/* ─── Керування свайпом (мобільні пристрої) ──── */

let touchStartX = null;
let touchStartY = null;

document.getElementById('board').addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

document.getElementById('board').addEventListener('touchend', e => {
  if (touchStartX === null) return;

  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  touchStartX = touchStartY = null;

  // Ігноруємо надто короткі дотики
  if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    move(dx < 0 ? 0 : 1); // вліво / вправо
  } else {
    move(dy < 0 ? 2 : 3); // вгору / вниз
  }
}, { passive: true });

/* ─── Запуск гри ─────────────────────────────── */

initGame();
