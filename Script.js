// ── DOM References ──
const boxes = document.querySelectorAll('.box');
const statusText = document.getElementById('status');
const resetBtn = document.getElementById('reset');
const modeScreen = document.getElementById('mode-screen');
const gameContainer = document.getElementById('game-container');
const btnFriend = document.getElementById('btn-friend');
const btnAi = document.getElementById('btn-ai');
const difficultySection = document.getElementById('difficulty-section');
const diffBtns = document.querySelectorAll('.diff-btn');
const btnStartGame = document.getElementById('btn-start-game');
const changeModeBtn = document.getElementById('change-mode');
const gameModeBadge = document.getElementById('game-mode-badge');

// ── Win Conditions ──
const winConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// ── Game State ──
let board = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let running = false;
let gameMode = "friend";   // "friend" | "ai"
let aiDifficulty = "easy"; // "easy"  | "hard"
let aiThinking = false;
let aiTimeout = null;

// ── Initialize ──
init();

function init() {
  // Mode selection buttons
  btnFriend.addEventListener('click', selectFriendMode);
  btnAi.addEventListener('click', selectAiMode);

  // Difficulty toggle
  diffBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      diffBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      aiDifficulty = btn.dataset.diff;
    });
  });

  // Action buttons
  btnStartGame.addEventListener('click', () => startGame());
  changeModeBtn.addEventListener('click', goBackToMenu);
  resetBtn.addEventListener('click', resetGame);

  // Board clicks
  boxes.forEach(box => {
    box.addEventListener('click', handleBoxClick);
  });

  // Show mode screen with fade
  modeScreen.classList.add('fade-in');
}

// ── Mode Selection ──

function selectFriendMode() {
  gameMode = "friend";
  btnFriend.classList.add('selected');
  btnAi.classList.remove('selected');
  difficultySection.classList.add('hidden');
  startGame();
}

function selectAiMode() {
  gameMode = "ai";
  btnAi.classList.add('selected');
  btnFriend.classList.remove('selected');
  difficultySection.classList.remove('hidden');
}

// ── Game Flow ──

function startGame() {
  // Update badge text
  if (gameMode === "friend") {
    gameModeBadge.textContent = "👥 Player vs Player";
  } else {
    const label = aiDifficulty === "easy" ? "Easy" : "Unbeatable";
    gameModeBadge.textContent = `🤖 Player vs AI · ${label}`;
  }

  // Switch screens
  modeScreen.classList.add('hidden');
  modeScreen.classList.remove('fade-in');
  gameContainer.classList.remove('hidden');
  gameContainer.classList.add('fade-in');

  resetGame();
}

function goBackToMenu() {
  // Cancel any pending AI move
  if (aiTimeout) {
    clearTimeout(aiTimeout);
    aiTimeout = null;
  }

  running = false;
  aiThinking = false;

  // Reset selection UI
  btnFriend.classList.remove('selected');
  btnAi.classList.remove('selected');
  difficultySection.classList.add('hidden');

  // Switch screens
  gameContainer.classList.add('hidden');
  gameContainer.classList.remove('fade-in');
  modeScreen.classList.remove('hidden');
  modeScreen.classList.add('fade-in');
}

function resetGame() {
  // Cancel pending AI timeout
  if (aiTimeout) {
    clearTimeout(aiTimeout);
    aiTimeout = null;
  }

  currentPlayer = "X";
  board = ["", "", "", "", "", "", "", "", ""];
  aiThinking = false;
  running = true;

  boxes.forEach(box => {
    box.textContent = "";
    box.classList.remove('x', 'o', 'win-highlight');
  });

  updateStatusText();
}

// ── Gameplay ──

function handleBoxClick() {
  const idx = Number(this.dataset.index);

  // Strict validation of the user input/dataset index to block object property lookup bypasses
  if (!Number.isInteger(idx) || idx < 0 || idx > 8) return;

  if (board[idx] !== "" || !running || aiThinking) return;

  makeMove(this, idx);
  const ended = checkForEnd();

  if (!ended && gameMode === "ai") {
    triggerAiMove();
  }
}

function makeMove(boxEl, idx) {
  board[idx] = currentPlayer;
  boxEl.textContent = currentPlayer;
  boxEl.classList.add(currentPlayer === "X" ? 'x' : 'o');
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
      moveIdx = getBestMove();
    }

    if (moveIdx === -1) return; // No move available (shouldn't happen)

    makeMove(boxes[moveIdx], moveIdx);
    aiThinking = false;
    checkForEnd();
  }, 200);
}

function updateStatusText() {
  if (gameMode === "ai") {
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
      // We have a winner
      running = false;
      aiThinking = false;

      if (gameMode === "ai") {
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

  if (!board.includes("")) {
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
//  AI — Unbeatable (Minimax)
// ══════════════════════════════════════

function evaluate() {
  for (const [a, b, c] of winConditions) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      return board[a] === "O" ? 10 : -10;
    }
  }
  return 0;
}

function minimax(depth, isMax) {
  const score = evaluate();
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