// ── DOM References ──
const boxes = document.querySelectorAll('.box');
const statusText = document.getElementById('status');
const resetBtn = document.getElementById('reset');
const changeModeBtn = document.getElementById('change-mode');
const gameModeBadge = document.getElementById('game-mode-badge');
const modeScreen = document.getElementById('mode-screen');
const gameContainer = document.getElementById('game-container');

const btnPvp = document.getElementById('btn-pvp');
const btnAi = document.getElementById('btn-ai');
const matchConfigSection = document.getElementById('match-config-section');

const ruleBtns = document.querySelectorAll('.rule-btn');
const ruleDescription = document.getElementById('rule-description');
const difficultyGroup = document.getElementById('difficulty-group');
const diffBtns = document.querySelectorAll('.diff-btn');
const btnStartMatch = document.getElementById('btn-start-match');

// ── Win Conditions ──
const winConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

const RULE_HINTS = {
  classic: "Classic Tic-Tac-Toe: align 3 marks in a row to win.",
  disappearing: "Max 3 marks per player: placing your 4th mark removes your oldest mark!"
};

// ── Game State ──
let board = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let running = false;

let matchType = "pvp";           // "pvp" | "ai"
let ruleVariant = "classic";     // "classic" | "disappearing"
let aiDifficulty = "easy";       // "easy" | "hard"

let aiThinking = false;
let aiTimeout = null;

// Move queues for 3-Move Disappearing Mode
let xMoves = [];
let oMoves = [];

// ── Initialize ──
init();

function init() {
  // Opponent / Matchup selection
  btnPvp.addEventListener('click', () => selectMatchType('pvp'));
  btnAi.addEventListener('click', () => selectMatchType('ai'));

  // Game Rule Variant selection
  ruleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      ruleBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ruleVariant = btn.dataset.rule;
      ruleDescription.textContent = RULE_HINTS[ruleVariant] || "";
    });
  });

  // AI Difficulty selection
  diffBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      diffBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      aiDifficulty = btn.dataset.diff;
    });
  });

  // Start & Navigation buttons
  btnStartMatch.addEventListener('click', startGame);
  changeModeBtn.addEventListener('click', goBackToMenu);
  resetBtn.addEventListener('click', resetGame);

  // Board square clicks
  boxes.forEach(box => {
    box.addEventListener('click', handleBoxClick);
  });

  // Initial animation
  modeScreen.classList.add('fade-in');
}

// ── Mode Selection UI Logic ──

function selectMatchType(type) {
  matchType = type;

  if (type === 'pvp') {
    btnPvp.classList.add('selected');
    btnAi.classList.remove('selected');
    difficultyGroup.classList.add('hidden');
  } else {
    btnAi.classList.add('selected');
    btnPvp.classList.remove('selected');
    difficultyGroup.classList.remove('hidden');
  }

  // Show the configuration section smoothly
  matchConfigSection.classList.remove('hidden');
}

// ── Game Flow ──

function startGame() {
  // Format badge text
  const isDisappearing = ruleVariant === "disappearing";
  const ruleLabel = isDisappearing ? "3-Move Disappear" : "Classic";
  const icon = isDisappearing ? "⏳" : (matchType === "pvp" ? "👥" : "🤖");

  if (matchType === "pvp") {
    gameModeBadge.textContent = `${icon} PvP · ${ruleLabel}`;
  } else {
    const diffLabel = aiDifficulty === "easy" ? "Easy" : "Unbeatable";
    gameModeBadge.textContent = `${icon} vs AI (${diffLabel}) · ${ruleLabel}`;
  }

  // Switch screens
  modeScreen.classList.add('hidden');
  modeScreen.classList.remove('fade-in');
  gameContainer.classList.remove('hidden');
  gameContainer.classList.add('fade-in');

  resetGame();
}

function goBackToMenu() {
  if (aiTimeout) {
    clearTimeout(aiTimeout);
    aiTimeout = null;
  }

  running = false;
  aiThinking = false;

  // Switch screens back to menu
  gameContainer.classList.add('hidden');
  gameContainer.classList.remove('fade-in');
  modeScreen.classList.remove('hidden');
  modeScreen.classList.add('fade-in');
}

function resetGame() {
  if (aiTimeout) {
    clearTimeout(aiTimeout);
    aiTimeout = null;
  }

  currentPlayer = "X";
  board = ["", "", "", "", "", "", "", "", ""];
  xMoves = [];
  oMoves = [];
  aiThinking = false;
  running = true;

  boxes.forEach(box => {
    box.textContent = "";
    box.classList.remove('x', 'o', 'win-highlight', 'fading', 'vanish');
  });

  updateStatusText();
}

// ── Gameplay ──

function handleBoxClick() {
  const idx = Number(this.dataset.index);

  if (!Number.isInteger(idx) || idx < 0 || idx > 8) return;
  if (board[idx] !== "" || !running || aiThinking) return;

  makeMove(this, idx);
  const ended = checkForEnd();

  if (!ended && matchType === "ai") {
    triggerAiMove();
  }
}

function makeMove(boxEl, idx) {
  const isDisappearing = ruleVariant === "disappearing";
  const queue = currentPlayer === "X" ? xMoves : oMoves;

  // 3-Move Limit: Remove oldest mark if queue length reached 3
  if (isDisappearing && queue.length === 3) {
    const oldestIdx = queue.shift();
    board[oldestIdx] = "";
    const oldestBox = boxes[oldestIdx];

    oldestBox.classList.add('vanish');
    setTimeout(() => {
      oldestBox.textContent = "";
      oldestBox.classList.remove('x', 'o', 'fading', 'vanish');
    }, 180);
  }

  board[idx] = currentPlayer;
  boxEl.textContent = currentPlayer;
  boxEl.classList.add(currentPlayer === "X" ? 'x' : 'o');

  if (isDisappearing) {
    queue.push(idx);
    updateFadingIndicators();
  }
}

function updateFadingIndicators() {
  boxes.forEach(b => b.classList.remove('fading'));

  if (ruleVariant === "disappearing") {
    if (xMoves.length === 3) {
      boxes[xMoves[0]].classList.add('fading');
    }
    if (oMoves.length === 3) {
      boxes[oMoves[0]].classList.add('fading');
    }
  }
}

function triggerAiMove() {
  aiThinking = true;
  statusText.textContent = "🤖 AI is thinking…";

  aiTimeout = setTimeout(() => {
    aiTimeout = null;
    if (!running) return;

    let moveIdx;
    if (aiDifficulty === "easy") {
      moveIdx = getRandomMove();
    } else {
      moveIdx = ruleVariant === "disappearing" ? getBestDisappearingMove() : getBestMove();
    }

    if (moveIdx === -1) return;

    makeMove(boxes[moveIdx], moveIdx);
    aiThinking = false;
    checkForEnd();
  }, 220);
}

function updateStatusText() {
  if (matchType === "ai") {
    statusText.textContent = currentPlayer === "X" ? "Your Move · X" : "AI's Move · O";
  } else {
    statusText.textContent = `Player ${currentPlayer}'s Turn`;
  }
}

function switchPlayer() {
  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateStatusText();
}

// ── Win / Draw Detection ──

function checkForEnd() {
  for (const [a, b, c] of winConditions) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      running = false;
      aiThinking = false;

      if (matchType === "ai") {
        statusText.textContent = currentPlayer === "X" ? "🎉 Victory! You Win!" : "🤖 AI Prevails!";
      } else {
        statusText.textContent = `🎉 Player ${currentPlayer} Wins!`;
      }

      boxes[a].classList.add('win-highlight');
      boxes[b].classList.add('win-highlight');
      boxes[c].classList.add('win-highlight');
      return true;
    }
  }

  // Draw check for classic mode (Disappearing mode never fills up without removals)
  if (ruleVariant === "classic" && !board.includes("")) {
    running = false;
    aiThinking = false;
    statusText.textContent = "🤝 It's a Tie!";
    return true;
  }

  switchPlayer();
  return false;
}

// ══════════════════════════════════════
//  AI — Easy (Random)
// ══════════════════════════════════════

function getRandomMove() {
  const empty = [];
  board.forEach((v, i) => { if (v === "") empty.push(i); });
  if (empty.length === 0) return -1;
  return empty[Math.floor(Math.random() * empty.length)];
}

// ══════════════════════════════════════
//  AI — Unbeatable (Classic Minimax)
// ══════════════════════════════════════

function evaluateBoard(b) {
  for (const [a, c1, c2] of winConditions) {
    if (b[a] && b[a] === b[c1] && b[c1] === b[c2]) {
      return b[a] === "O" ? 10 : -10;
    }
  }
  return 0;
}

function minimax(depth, isMax) {
  const score = evaluateBoard(board);
  if (score === 10)  return score - depth;
  if (score === -10) return score + depth;
  if (!board.includes("")) return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "O";
        best = Math.max(best, minimax(depth + 1, false));
        board[i] = "";
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "X";
        best = Math.min(best, minimax(depth + 1, true));
        board[i] = "";
      }
    }
    return best;
  }
}

function getBestMove() {
  let bestVal = -Infinity;
  let bestIdx = -1;

  for (let i = 0; i < 9; i++) {
    if (board[i] === "") {
      board[i] = "O";
      const val = minimax(0, false);
      board[i] = "";
      if (val > bestVal) {
        bestVal = val;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

// ══════════════════════════════════════
//  AI — Unbeatable for 3-Move Disappearing Mode
// ══════════════════════════════════════

function minimaxDisappearing(depth, isMax, simBoard, simXMoves, simOMoves) {
  const score = evaluateBoard(simBoard);
  if (score === 10)  return score - depth;
  if (score === -10) return score + depth;
  if (depth >= 6)    return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (simBoard[i] === "") {
        const nextBoard = [...simBoard];
        const nextXMoves = [...simXMoves];
        const nextOMoves = [...simOMoves];

        if (nextOMoves.length === 3) {
          const rem = nextOMoves.shift();
          nextBoard[rem] = "";
        }
        nextBoard[i] = "O";
        nextOMoves.push(i);

        best = Math.max(best, minimaxDisappearing(depth + 1, false, nextBoard, nextXMoves, nextOMoves));
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (simBoard[i] === "") {
        const nextBoard = [...simBoard];
        const nextXMoves = [...simXMoves];
        const nextOMoves = [...simOMoves];

        if (nextXMoves.length === 3) {
          const rem = nextXMoves.shift();
          nextBoard[rem] = "";
        }
        nextBoard[i] = "X";
        nextXMoves.push(i);

        best = Math.min(best, minimaxDisappearing(depth + 1, true, nextBoard, nextXMoves, nextOMoves));
      }
    }
    return best;
  }
}

function getBestDisappearingMove() {
  let bestVal = -Infinity;
  let bestIdx = -1;

  for (let i = 0; i < 9; i++) {
    if (board[i] === "") {
      const simBoard = [...board];
      const simXMoves = [...xMoves];
      const simOMoves = [...oMoves];

      if (simOMoves.length === 3) {
        const rem = simOMoves.shift();
        simBoard[rem] = "";
      }
      simBoard[i] = "O";
      simOMoves.push(i);

      const val = minimaxDisappearing(0, false, simBoard, simXMoves, simOMoves);
      if (val > bestVal) {
        bestVal = val;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}