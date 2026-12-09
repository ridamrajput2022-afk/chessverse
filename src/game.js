
import { Chess } from 'chess.js';
import { create3DBoard } from './threeBoard.js';

const chess = new Chess();

let selectedSquare = null;
let legalMoves = [];

export function mountChessGame(container) {
  chess.reset();
  selectedSquare = null;
  legalMoves = [];

  container.innerHTML = `
    <div class="game-layout">

      <div class="game-heading">
        <p class="eyebrow">CHESSVERSE / CLASSIC MODE</p>
        <h2>THE BATTLE BEGINS.</h2>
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

  function renderBoard() {
    threeBoard.updateBoard(
      chess.board(),
      selectedSquare,
      legalMoves
    );
  }

  function updateStatus() {
    if (chess.isCheckmate()) {
      statusElement.textContent =
        `CHECKMATE! ${chess.turn() === 'w' ? 'Black' : 'White'} wins!`;
    } else if (chess.isStalemate()) {
      statusElement.textContent = 'STALEMATE! Draw game.';
    } else if (chess.isDraw()) {
      statusElement.textContent = 'DRAW GAME!';
    } else {
      const currentPlayer =
        chess.turn() === 'w' ? 'White' : 'Black';

      statusElement.textContent = chess.isCheck()
        ? `${currentPlayer} IS IN CHECK!`
        : `${currentPlayer}'s turn`;
    }

    const history = chess.history();

    historyElement.innerHTML = history.length
      ? history.map((move, index) => {
          const moveNumber = Math.floor(index / 2) + 1;
          const prefix = index % 2 === 0
            ? `${moveNumber}. `
            : '';

          return `<span class="history-move">${prefix}${move}</span>`;
        }).join(' ')
      : 'No moves yet';
  }

  function handleSquareClick(square) {
    if (chess.isGameOver()) return;

    const piece = chess.get(square);

    if (
      selectedSquare &&
      legalMoves.some(move => move.to === square)
    ) {
      chess.move({
        from: selectedSquare,
        to: square,
        promotion: 'q'
      });

      selectedSquare = null;
      legalMoves = [];
    } else if (piece && piece.color === chess.turn()) {
      selectedSquare = square;

      legalMoves = chess.moves({
        square,
        verbose: true
      });
    } else {
      selectedSquare = null;
      legalMoves = [];
    }

    renderBoard();
    updateStatus();
  }

  const threeBoard = create3DBoard(
    threeContainer,
    handleSquareClick
  );

  container.querySelector('#undo-btn').addEventListener('click', () => {
    if (chess.history().length === 0) return;

    chess.undo();

    selectedSquare = null;
    legalMoves = [];

    renderBoard();
    updateStatus();
  });

  container.querySelector('#restart-btn').addEventListener('click', () => {
    chess.reset();

    selectedSquare = null;
    legalMoves = [];

    renderBoard();
    updateStatus();
  });

  renderBoard();
  updateStatus();
}
