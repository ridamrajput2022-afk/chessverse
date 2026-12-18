
import { Chess } from 'chess.js';
import { create3DBoard } from './threeBoard.js';
import { getBestMove, stopEngine } from './engine.js';

const chess = new Chess();

let soundEnabled = true;
let audioContext = null;

function playTone(frequency, duration = 0.12, type = 'sine', volume = 0.12) {
  if (!soundEnabled) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.warn('Sound playback unavailable:', error);
  }
}

function playMoveSound(move, chess) {
  if (!move || !soundEnabled) return;

  if (chess.isCheckmate()) {
    playTone(523, 0.2, 'triangle');
    setTimeout(() => playTone(659, 0.2, 'triangle'), 180);
    setTimeout(() => playTone(784, 0.4, 'triangle'), 360);
  } else if (chess.isCheck()) {
    playTone(880, 0.2, 'square', 0.08);
  } else if (move.flags.includes('k') || move.flags.includes('q')) {
    playTone(440, 0.12, 'triangle');
    setTimeout(() => playTone(660, 0.16, 'triangle'), 100);
  } else if (move.flags.includes('p')) {
    playTone(660, 0.18, 'triangle');
  } else if (move.captured) {
    playTone(180, 0.16, 'sawtooth', 0.09);
  } else {
    playTone(420, 0.09, 'sine');
  }
}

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

      <div class="board-settings">
        <label for="board-view">BOARD VIEW</label>
        <select id="board-view">
          <option value="3d">3D Board</option>
          <option value="2d">2D Board</option>
        </select>

        <label for="board-orientation">ORIENTATION</label>
        <select id="board-orientation">
          <option value="auto">Auto</option>
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>

        <label class="board-lock-label">
          <input type="checkbox" id="board-lock">
          Lock orientation
        </label>
      </div>

      <div class="game-status" id="game-status">
        White's turn
      </div>

      <div class="captured-display">
        <div class="captured-row">
          <span class="captured-label">BLACK LOST:</span>
          <span id="black-captured">—</span>
        </div>

        <div class="three-board-container" id="three-board"></div>

        <div class="captured-row">
          <span class="captured-label">WHITE LOST:</span>
          <span id="white-captured">—</span>
        </div>

        <div class="material-advantage" id="material-advantage">
          Material: Even
        </div>
      </div>

      <div class="game-controls">
        <button id="undo-btn">↶ UNDO MOVE</button>
        <button id="restart-btn">⟳ RESTART GAME</button>
        <button id="sound-btn">🔊 SOUND ON</button>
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
  const soundButton = container.querySelector('#sound-btn');

  const boardViewSelect = container.querySelector('#board-view');
  const orientationSelect = container.querySelector('#board-orientation');
  const orientationLock = container.querySelector('#board-lock');

  let orientationLocked = false;

  soundEnabled = true;
  soundButton.textContent = '🔊 SOUND ON';

  soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;

    soundButton.textContent = soundEnabled
      ? '🔊 SOUND ON'
      : '🔇 SOUND OFF';

    if (soundEnabled && audioContext?.state === 'suspended') {
      audioContext.resume();
    }
  });

  const pieceSymbols = {
    p: '♟',
    n: '♞',
    b: '♝',
    r: '♜',
    q: '♛'
  };

  const pieceValues = {
    p: 1,
    n: 3,
    b: 3,
    r: 5,
    q: 9
  };

  const threeBoard = create3DBoard(
    threeContainer,
    handleSquareClick
  );

  // BOARD VIEW AND ORIENTATION CONTROLS

  function applyBoardOrientation(manual = false) {
    const choice = orientationSelect.value;

    if (choice === 'auto') {
      if (orientationLocked && !manual) return;

      const automaticColor =
        gameMode === 'computer' ? playerColor : 'w';

      threeBoard.setOrientation(
        automaticColor === 'b' ? 'black' : 'white'
      );

      return;
    }

    threeBoard.setOrientation(
      choice === 'black' ? 'black' : 'white'
    );
  }

  boardViewSelect.addEventListener('change', () => {
    threeBoard.setViewMode(boardViewSelect.value);
    renderBoard();
  });

  orientationSelect.addEventListener('change', () => {
    applyBoardOrientation(true);
  });

  orientationLock.addEventListener('change', () => {
    orientationLocked = orientationLock.checked;

    threeBoard.setOrientationLock(orientationLocked);

    if (!orientationLocked) {
      applyBoardOrientation();
    }
  });

  function updateCapturedPieces() {
    const captured = { w: [], b: [] };

    chess.history({ verbose: true }).forEach(move => {
      if (move.captured) {
        captured[move.color === 'w' ? 'b' : 'w'].push(move.captured);
      }
    });

    container.querySelector('#black-captured').textContent =
      captured.b.map(piece => pieceSymbols[piece]).join(' ') || '—';

    container.querySelector('#white-captured').textContent =
      captured.w.map(piece => pieceSymbols[piece]).join(' ') || '—';

    const whiteScore = captured.b.reduce(
      (total, piece) => total + pieceValues[piece], 0
    );

    const blackScore = captured.w.reduce(
      (total, piece) => total + pieceValues[piece], 0
    );

    const advantage = whiteScore - blackScore;

    container.querySelector('#material-advantage').textContent =
      advantage === 0
        ? 'Material: Even'
        : advantage > 0
          ? `White +${advantage}`
          : `Black +${Math.abs(advantage)}`;
  }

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
    updateCapturedPieces();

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
        playMoveSound(move, chess);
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

      playMoveSound(move, chess);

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

    applyBoardOrientation();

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

    applyBoardOrientation();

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

  undoButton.addEventListener('click', () => {
    if (chess.history().length === 0 || aiThinking) return;

    const undoneMoves = [];

    const firstUndo = chess.undo();
    if (firstUndo) undoneMoves.push(firstUndo);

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

    if (gameMode === 'computer' && playerColor === 'b') {
      makeAIMove();
    }
  });

  // Initial board setup
  threeBoard.setViewMode('3d');
  applyBoardOrientation();
  renderBoard();
  updateStatus();
}
