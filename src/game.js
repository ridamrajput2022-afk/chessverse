
import { Chess } from 'chess.js';
import { create3DBoard } from './threeBoard.js';
import { getBestMove, stopEngine } from './engine.js';

const chess = new Chess();

let selectedSquare = null;
let legalMoves = [];
let gameMode = 'pvp';
let playerColor = 'w';
let aiThinking = false;
let aiRequestId = 0;

export function mountChessGame(container) {
  chess.reset();
  playerColor = 'w';
  selectedSquare = null;
  legalMoves = [];
  gameMode = 'pvp';
  aiThinking = false;
  aiRequestId++;

  container.innerHTML = `
    <div class="game-layout">
      <div class="game-heading">
        <p class="eyebrow">CHESSVERSE / CLASSIC MODE</p>
        <h2>THE BATTLE BEGINS.</h2>
      </div>

      <div class="game-options">
  <label for="game-mode">GAME MODE</label>
  <select id="game-mode">
    <option value="pvp">Local 2 Player</option>
    <option value="computer">Play vs Computer</option>
  </select>

  <label for="player-color">YOUR COLOR</label>
  <select id="player-color">
    <option value="w">White</option>
    <option value="b">Black</option>
  </select>

  <label for="ai-level">AI DIFFICULTY</label>
  <select id="ai-level">
    <option value="1">Level 1 - Beginner</option>
    <option value="2">Level 2 - Easy</option>
    <option value="3" selected>Level 3 - Medium</option>
    <option value="4">Level 4 - Hard</option>
    <option value="5">Level 5 - Grandmaster</option>
  </select>
</div>

      <div class="game-status" id="game-status">
        White's turn
      </div>

      <div class="three-board-container" id="three-board"></div>

      <div class="game-controls">
        <button id="undo-btn">↶ UNDO MOVE</button>
        <button id="restart-btn">⟳ RESTART GAME</button>
      </div>

      <div class="history-section">
        <h3>MOVE HISTORY</h3>
        <div id="move-history">No moves yet</div>
      </div>
    </div>
  `;

  const statusElement = container.querySelector('#game-status');
  const historyElement = container.querySelector('#move-history');
  const threeContainer = container.querySelector('#three-board');
  const modeSelect = container.querySelector('#game-mode');
  const levelSelect = container.querySelector('#ai-level');
  const colorSelect = container.querySelector('#player-color');
  const undoButton = container.querySelector('#undo-btn');

  const threeBoard = create3DBoard(
    threeContainer,
    handleSquareClick
  );

  function renderBoard(moveAnimations = []) {
    threeBoard.updateBoard(
      chess.board(),
      selectedSquare,
      legalMoves,
      moveAnimations
    );
  }

  function getAnimationMoves(move, reverse = false) {
    if (!move) return [];

    const animations = [{
      from: reverse ? move.to : move.from,
      to: reverse ? move.from : move.to
    }];

    if (move.flags.includes('k') || move.flags.includes('q')) {
      const rank = move.color === 'w' ? '1' : '8';

      const rookFrom = move.flags.includes('k')
        ? `h${rank}`
        : `a${rank}`;

      const rookTo = move.flags.includes('k')
        ? `f${rank}`
        : `d${rank}`;

      animations.push(
        reverse
          ? { from: rookTo, to: rookFrom }
          : { from: rookFrom, to: rookTo }
      );
    }

    return animations;
  }

  function updateStatus() {
    if (chess.isCheckmate()) {
      statusElement.textContent =
        `CHECKMATE! ${chess.turn() === 'w' ? 'Black' : 'White'} wins!`;
    } else if (chess.isStalemate()) {
      statusElement.textContent = 'STALEMATE! Draw game.';
    } else if (chess.isDraw()) {
      statusElement.textContent = 'DRAW GAME!';
    } else if (aiThinking) {
      statusElement.textContent = 'CHESSVERSE AI IS THINKING...';
    } else {
      const currentPlayer = chess.turn() === 'w' ? 'White' : 'Black';

      statusElement.textContent = chess.isCheck()
        ? `${currentPlayer} IS IN CHECK!`
        : `${currentPlayer}'s turn`;
    }

    const history = chess.history();

    historyElement.innerHTML = history.length
      ? history.map((move, index) => {
          const moveNumber = Math.floor(index / 2) + 1;
          const prefix = index % 2 === 0 ? `${moveNumber}. ` : '';

          return `<span class="history-move">${prefix}${move}</span>`;
        }).join(' ')
      : 'No moves yet';

    undoButton.disabled = history.length === 0 || aiThinking;
  }

  async function makeAIMove() {
    if (
  gameMode !== 'computer' ||
  chess.turn() === playerColor ||
  chess.isGameOver() ||
  aiThinking
) return;

    aiThinking = true;
    const requestId = ++aiRequestId;

    selectedSquare = null;
    legalMoves = [];

    renderBoard();
    updateStatus();

    try {
      const bestMove = await getBestMove(
        chess.fen(),
        Number(levelSelect.value)
      );

      if (requestId !== aiRequestId) return;

      if (
  gameMode !== 'computer' ||
  chess.turn() === playerColor ||
  chess.isGameOver()
) return;

      if (!bestMove || bestMove === '(none)' || bestMove === '0000') {
        return;
      }

      const move = chess.move({
        from: bestMove.substring(0, 2),
        to: bestMove.substring(2, 4),
        promotion: bestMove[4] || 'q'
      });

      if (move) {
        aiThinking = false;
        renderBoard(getAnimationMoves(move));
        updateStatus();
      }
    } catch (error) {
      console.error('Stockfish error:', error);

      if (requestId === aiRequestId) {
        statusElement.textContent = 'AI ERROR - CHECK ENGINE FILES';
      }
    } finally {
      if (requestId === aiRequestId) {
        aiThinking = false;
        updateStatus();
      }
    }
  }

  function handleSquareClick(square) {
    if (chess.isGameOver() || aiThinking) return;

    // In computer mode, the player controls White only.
    if (gameMode === 'computer' && chess.turn() !== playerColor) return;

    const piece = chess.get(square);
    let moveWasPlayed = false;

    if (
      selectedSquare &&
      legalMoves.some(move => move.to === square)
    ) {
      const move = chess.move({
        from: selectedSquare,
        to: square,
        promotion: 'q'
      });

      selectedSquare = null;
      legalMoves = [];
      moveWasPlayed = true;

      renderBoard(getAnimationMoves(move));
    } else if (piece && piece.color === chess.turn()) {
      selectedSquare = square;

      legalMoves = chess.moves({
        square,
        verbose: true
      });

      renderBoard();
    } else {
      selectedSquare = null;
      legalMoves = [];

      renderBoard();
    }

    updateStatus();

    if (moveWasPlayed && gameMode === 'computer') {
      makeAIMove();
    }
  }

 modeSelect.addEventListener('change', () => {
  aiRequestId++;
  stopEngine();

  gameMode = modeSelect.value;
  playerColor = colorSelect.value;
  aiThinking = false;

  chess.reset();
  selectedSquare = null;
  legalMoves = [];

  threeBoard.resetBoard(
    chess.board(),
    selectedSquare,
    legalMoves
  );

  updateStatus();

  if (gameMode === 'computer' && playerColor === 'b') {
    makeAIMove();
  }
});

colorSelect.addEventListener('change', () => {
  if (gameMode !== 'computer') return;

  aiRequestId++;
  stopEngine();

  playerColor = colorSelect.value;
  aiThinking = false;

  chess.reset();
  selectedSquare = null;
  legalMoves = [];

  threeBoard.resetBoard(
    chess.board(),
    selectedSquare,
    legalMoves
  );

  updateStatus();

  if (playerColor === 'b') {
    makeAIMove();
  }
});

  container.querySelector('#undo-btn').addEventListener('click', () => {
    if (chess.history().length === 0 || aiThinking) return;

    const undoneMoves = [];

    const firstUndo = chess.undo();
    if (firstUndo) undoneMoves.push(firstUndo);

    // In computer mode, undo the player's move too
    // if the computer has already replied.
    if (
      gameMode === 'computer' &&
      chess.turn() === 'b' &&
      chess.history().length > 0
    ) {
      const secondUndo = chess.undo();
      if (secondUndo) undoneMoves.push(secondUndo);
    }

    selectedSquare = null;
    legalMoves = [];

    const animations = undoneMoves.flatMap(move =>
      getAnimationMoves(move, true)
    );

    renderBoard(animations);
    updateStatus();
  });

  container.querySelector('#restart-btn').addEventListener('click', () => {
    aiRequestId++;
    stopEngine();

    chess.reset();
    selectedSquare = null;
    legalMoves = [];
    aiThinking = false;

    threeBoard.resetBoard(
      chess.board(),
      selectedSquare,
      legalMoves
    );

    updateStatus();
  });

  renderBoard();
  updateStatus();
}
