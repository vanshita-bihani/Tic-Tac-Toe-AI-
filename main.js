document.addEventListener('DOMContentLoaded', function () {
  let selectedGameType = null;
  let selectedAlgorithm = null;
  let gameInProgress = false;
  let depth = Infinity;

  let playerScore = 0;
  let tieScore = 0;
  let computerScore = 0;

  const gameTypeButtons = document.getElementById('gameTypeButtons');
  const algorithmButtons = document.getElementById('algorithmButtons');
  const firstMoveButtons = document.getElementById('firstMoveButtons');
  const gameForm = document.getElementById('gameForm');
  const depthInput = document.getElementById('depth_input');
  const clearBtn = document.getElementById('clear');

  const cells = Array.from(document.querySelectorAll('.tic-cell'));
  const winnerDisplay = document.getElementById('winner');
  const winnerText = document.getElementById('winner_text');

  const playerScoreEl = document.getElementById('player_score');
  const tieScoreEl = document.getElementById('tie_score');
  const computerScoreEl = document.getElementById('computer_score');

  const winningCombinations = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  let currentPlayer = 'X';
  let board = Array(9).fill(null);

  function toggleActive(buttonGroup, button) {
    if (!gameInProgress) {
      buttonGroup.querySelectorAll('button').forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      return button.getAttribute('data-value');
    }
    return null;
  }

  // Attach control listeners (safe checks)
  if (gameTypeButtons) {
    gameTypeButtons.addEventListener('click', function (e) {
      if (e.target.tagName === 'BUTTON') {
        selectedGameType = toggleActive(this, e.target);
      }
    });
  }

  if (algorithmButtons) {
    algorithmButtons.addEventListener('click', function (e) {
      if (e.target.tagName === 'BUTTON') {
        selectedAlgorithm = toggleActive(this, e.target);
      }
    });
  }

  if (firstMoveButtons) {
    firstMoveButtons.addEventListener('click', function (e) {
      if (e.target.tagName === 'BUTTON') {
        toggleActive(this, e.target);
      }
    });
  }

  if (gameForm) {
    gameForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (gameInProgress) return;

      const depthInputValue = depthInput.value;
      depth = (!depthInputValue || isNaN(depthInputValue)) ? Infinity : parseInt(depthInputValue, 10);

      if (!selectedGameType) {
        alert('Please choose a game type (Single / Multi).');
        return;
      }
      if (selectedGameType === 'single' && !selectedAlgorithm) {
        alert('Please choose an AI algorithm (Minimax / Alpha-Beta).');
        return;
      }

      gameInProgress = true;
      // disable option buttons while game is ongoing
      document.querySelectorAll('.buttons button').forEach(el => el.disabled = true);
      depthInput.disabled = true;

      startGame(selectedGameType, selectedAlgorithm, depth);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      // Reset selections but keep scoreboard
      selectedGameType = null;
      selectedAlgorithm = null;
      gameInProgress = false;

      document.querySelectorAll('.buttons button').forEach(btn => {
        btn.classList.remove('active');
        btn.disabled = false;
      });
      depthInput.disabled = false;
      depthInput.value = '';

      resetBoard();
      endGame();
    });
  }

  // Start the game
  function startGame(gameType, algorithm, depthLimit) {
    resetBoard();

    // ensure we don't double-bind listeners
    cells.forEach(cell => {
      cell.removeEventListener('click', handleCellClick);
      cell.addEventListener('click', handleCellClick);
    });

    // Determine who starts
    const humanFirst = document.getElementById('humanFirst');
    if (humanFirst && humanFirst.classList.contains('active')) {
      currentPlayer = 'X'; // human starts
    } else {
      currentPlayer = 'O'; // AI starts
      // If single-player and AI should start, make the AI move immediately
      if (gameType === 'single') {
        if (algorithm === 'minimax') {
          aiMoveMinimax(depthLimit);
        } else if (algorithm === 'alpha_beta') {
          aiMoveAlphaBeta(depthLimit);
        }
      }
    }
  }

  // Handle human clicks on cells
  function handleCellClick(event) {
    const cell = event.currentTarget;
    const cellIndex = parseInt(String(cell.id).replace(/\D/g, ''), 10);

    if (isNaN(cellIndex)) return;
    if (board[cellIndex]) return; // already filled

    board[cellIndex] = currentPlayer;
    cell.textContent = currentPlayer;
    cell.classList.add('active');

    const winner = checkWinner(board);
    if (winner) {
      showWinner(winner);
      return;
    }

    // switch player
    currentPlayer = (currentPlayer === 'X') ? 'O' : 'X';

    // If single-player and it's AI's turn, trigger AI
    if (selectedGameType === 'single' && currentPlayer === 'O') {
      if (selectedAlgorithm === 'minimax') {
        aiMoveMinimax(depth);
      } else if (selectedAlgorithm === 'alpha_beta') {
        aiMoveAlphaBeta(depth);
      }
    }
  }

  // SHOW winner UI and update scoreboard
  function showWinner(winner) {
    if (winner === 'tie') {
      winnerText.textContent = "It's a draw!";
      tieScore++;
    } else {
      winnerText.textContent = `Player ${winner} wins!`;
      if (winner === 'X') playerScore++; else computerScore++;
    }
    updateScores();
    winnerDisplay.style.display = 'block';
    endGame();
  }

  function updateScores() {
    playerScoreEl.textContent = playerScore;
    tieScoreEl.textContent = tieScore;
    computerScoreEl.textContent = computerScore;
  }

  // End the game (cleanup)
  function endGame() {
    gameInProgress = false;
    document.querySelectorAll('.buttons button').forEach(el => el.disabled = false);
    depthInput.disabled = false;

    cells.forEach(cell => {
      cell.removeEventListener('click', handleCellClick);
    });
  }

  // Reset the board for a fresh game
  function resetBoard() {
    board = Array(9).fill(null);
    cells.forEach(cell => {
      cell.textContent = '';
      cell.classList.remove('active');
    });
    winnerDisplay.style.display = 'none';
    currentPlayer = 'X';
  }

  // AI: Minimax
  function aiMoveMinimax(depthLimit) {
    let bestMove;
    let bestValue = -Infinity;

    for (let i = 0; i < board.length; i++) {
      if (!board[i]) {
        board[i] = 'O';
        let moveValue = minimax(board, (depthLimit === Infinity ? 1000 : depthLimit) - 1, false);
        board[i] = null;
        if (moveValue > bestValue) {
          bestValue = moveValue;
          bestMove = i;
        }
      }
    }

    if (bestMove !== undefined) {
      board[bestMove] = 'O';
      const cell = document.getElementById('cell' + bestMove);
      if (cell) {
        cell.textContent = 'O';
        cell.classList.add('active');
      }
      const winner = checkWinner(board);
      if (winner) {
        showWinner(winner);
      } else {
        currentPlayer = 'X';
      }
    }
  }

  // Minimax uses board parameter now and a depth limit
  function minimax(b, depthLeft, isMaximizing) {
    const winner = checkWinner(b);
    if (winner !== null) {
      return winner === 'tie' ? 0 : (winner === 'O' ? 10 : -10);
    }
    if (depthLeft === 0) {
      return evaluateBoard(b);
    }

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < b.length; i++) {
        if (!b[i]) {
          b[i] = 'O';
          let val = minimax(b, depthLeft - 1, false);
          b[i] = null;
          best = Math.max(best, val);
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < b.length; i++) {
        if (!b[i]) {
          b[i] = 'X';
          let val = minimax(b, depthLeft - 1, true);
          b[i] = null;
          best = Math.min(best, val);
        }
      }
      return best;
    }
  }

  // AI: Alpha-Beta
  function aiMoveAlphaBeta(depthLimit) {
    let bestMove;
    let bestValue = -Infinity;

    for (let i = 0; i < board.length; i++) {
      if (!board[i]) {
        board[i] = 'O';
        let moveValue = alphaBetaPruning(board, (depthLimit === Infinity ? 1000 : depthLimit) - 1, -Infinity, Infinity, false);
        board[i] = null;
        if (moveValue > bestValue) {
          bestValue = moveValue;
          bestMove = i;
        }
      }
    }

    if (bestMove !== undefined) {
      board[bestMove] = 'O';
      const cell = document.getElementById('cell' + bestMove);
      if (cell) {
        cell.textContent = 'O';
        cell.classList.add('active');
      }
      const winner = checkWinner(board);
      if (winner) {
        showWinner(winner);
      } else {
        currentPlayer = 'X';
      }
    }
  }

  function alphaBetaPruning(b, depthLeft, alpha, beta, isMaximizing) {
    const winner = checkWinner(b);
    if (winner !== null) {
      return winner === 'tie' ? 0 : (winner === 'O' ? 10 : -10);
    }
    if (depthLeft === 0) {
      return evaluateBoard(b);
    }

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < b.length; i++) {
        if (!b[i]) {
          b[i] = 'O';
          let val = alphaBetaPruning(b, depthLeft - 1, alpha, beta, false);
          b[i] = null;
          best = Math.max(best, val);
          alpha = Math.max(alpha, best);
          if (alpha >= beta) break;
        }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < b.length; i++) {
        if (!b[i]) {
          b[i] = 'X';
          let val = alphaBetaPruning(b, depthLeft - 1, alpha, beta, true);
          b[i] = null;
          best = Math.min(best, val);
          beta = Math.min(beta, best);
          if (alpha >= beta) break;
        }
      }
      return best;
    }
  }

  // Evaluate board heuristic for limited-depth
  function evaluateBoard(b) {
    let score = 0;
    for (const [a,bIdx,c] of winningCombinations) {
      const line = [b[a], b[bIdx], b[c]];
      if (line.every(cell => cell === 'O')) score += 10;
      else if (line.every(cell => cell === 'X')) score -= 10;
      else if (line.filter(cell => cell === 'O').length === 2 && line.includes(null)) score += 1;
      else if (line.filter(cell => cell === 'X').length === 2 && line.includes(null)) score -= 1;
    }
    return score;
  }

  // winner check that accepts a board parameter
  function checkWinner(bParam) {
    const b = bParam || board;
    for (const [a,bb,c] of winningCombinations) {
      if (b[a] && b[a] === b[bb] && b[a] === b[c]) return b[a];
    }
    return b.every(cell => cell !== null) ? 'tie' : null;
  }

  // initial reset to ensure UI in clean state
  resetBoard();
  updateScores();
});
