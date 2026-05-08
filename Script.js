const boxes = document.querySelectorAll('.box');
const statusText = document.getElementById('status');
const resetBtn = document.getElementById('reset');

// Define winning combinations
const winConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

let options = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let running = false;

initializeGame();

function initializeGame() {
  boxes.forEach((box, index) => {
    box.setAttribute('data-index', index);
    box.addEventListener('click', boxClicked);
  });
  resetBtn.addEventListener('click', restartGame);
  statusText.textContent = `Turn: ${currentPlayer}`;
  running = true;
}

function boxClicked() {
  const cellIndex = this.getAttribute('data-index');

  // Do nothing if the box is not empty or if the game isn't running
  if (options[cellIndex] !== "" || !running) {
    return;
  }

  updateBox(this, cellIndex);
  checkWinner();
}

function updateBox(box, index) {
  options[index] = currentPlayer;
  box.textContent = currentPlayer;
  // Apply a class based on whether it is X or O to trigger the specific CSS text coloring we set up
  box.classList.add(currentPlayer.toLowerCase()); 
}

function changePlayer() {
  currentPlayer = (currentPlayer === "X") ? "O" : "X";
  statusText.textContent = `Turn: ${currentPlayer}`;
}

function checkWinner() {
  let roundWon = false;
  let winningCondition = [];

  // Check each win condition
  for (let i = 0; i < winConditions.length; i++) {
    const condition = winConditions[i];
    const cellA = options[condition[0]];
    const cellB = options[condition[1]];
    const cellC = options[condition[2]];

    if (cellA === "" || cellB === "" || cellC === "") {
      continue;
    }
    if (cellA === cellB && cellB === cellC) {
      roundWon = true;
      winningCondition = condition;
      break;
    }
  }

  if (roundWon) {
    statusText.textContent = `${currentPlayer} Wins!`;
    running = false;
    // Highlight the winning boxes
    winningCondition.forEach(index => {
      boxes[index].classList.add('win-highlight');
    });
  } else if (!options.includes("")) {
    // If there are no empty strings and no one won, it's a draw
    statusText.textContent = `Draw!`;
    running = false;
  } else {
    changePlayer();
  }
}

function restartGame() {
  currentPlayer = "X";
  options = ["", "", "", "", "", "", "", "", ""];
  statusText.textContent = `Turn: ${currentPlayer}`;
  boxes.forEach(box => {
    box.textContent = "";
    box.classList.remove('x', 'o', 'win-highlight'); // Clear the styling classes
  });
  running = true;
}