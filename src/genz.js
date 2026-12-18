
import { Chess } from 'chess.js';
import { create3DBoard } from './threeBoard.js';
import { getBestMove, stopEngine } from './engine.js';

export function mountGenZGame(container) {
  const chess = new Chess();

  let playerColor = 'w';
  let aiLevel = 3;
  let selectedSquare = null;
  let legalMoves = [];
  let aiThinking = false;
  let finished = false;
  let requestId = 0;
  let board;

  const START_TIME = 8 * 60 * 1000;
  let whiteTime = START_TIME;
  let blackTime = START_TIME;
  let lastTick = Date.now();
  let clockInterval = null;

  let soundEnabled = true;
  let memeEnabled = true;
  let orientationLocked = false;

  const memeSounds = {
    start: new Audio('/sounds/game-start.mp3'),
    check: new Audio('/sounds/check.mp3'),
    lose: new Audio('/sounds/you-lost.mp3')
  };

  Object.values(memeSounds).forEach(audio => {
    audio.preload = 'auto';
    audio.volume = 0.75;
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

  container.innerHTML = `
    <div class="genz-game">
      <header class="genz-header">
        <div>
          <p class="eyebrow">CHESSVERSE / GEN-Z MODE</p>
          <h2>LOCK IN. MAKE YOUR MOVE.</h2>
          <p>Eight minutes each. Make every move count.</p>
        </div>
      </header>

      <div class="genz-settings">
        <label>
          YOUR COLOR
          <select id="gz-color">
            <option value="w">White</option>
            <option value="b">Black</option>
          </select>
        </label>

        <label>
          AI DIFFICULTY
          <select id="gz-level">
            <option value="1">Level 1 - Beginner</option>
            <option value="2">Level 2 - Easy</option>
            <option value="3" selected>Level 3 - Medium</option>
            <option value="4">Level 4 - Hard</option>
            <option value="5">Level 5 - Grandmaster</option>
          </select>
        </label>

        <label>
          BOARD VIEW
          <select id="gz-board-view">
            <option value="3d">3D Board</option>
            <option value="2d">2D Board</option>
          </select>
        </label>

        <label>
          ORIENTATION
          <select id="gz-board-orientation">
            <option value="auto">Auto</option>
            <option value="white">White</option>
            <option value="black">Black</option>
          </select>
        </label>

        <label class="gz-toggle">
          <input type="checkbox" id="gz-board-lock">
          Lock orientation
        </label>

        <label class="gz-toggle">
          <input type="checkbox" id="gz-sound" checked>
          Game sounds
        </label>

        <label class="gz-toggle">
          <input type="checkbox" id="gz-meme" checked>
          Meme sounds
        </label>
      </div>

      <div class="genz-arena">
        <div class="genz-player" id="gz-black-card">
          <div class="gz-player-name">
            <span>♟</span>
            <div>
              <strong>STOCKFISH</strong>
              <small>AI OPPONENT</small>
            </div>
          </div>
          <div class="gz-clock" id="gz-black-clock">08:00</div>
        </div>

        <div class="genz-board-area">
          <div id="gz-status" class="gz-status">
            Your move. Make it count.
          </div>

          <div class="captured-display genz-captured">
            <div class="captured-row">
              <span class="captured-label">BLACK LOST:</span>
              <span id="gz-black-captured">—</span>
            </div>

            <div id="gz-board" class="three-board-container"></div>

            <div class="captured-row">
              <span class="captured-label">WHITE LOST:</span>
              <span id="gz-white-captured">—</span>
            </div>

            <div class="material-advantage" id="gz-material-advantage">
              Material: Even
            </div>
          </div>

          <p class="gz-caption">CHESSVERSE · GEN-Z ARENA</p>
        </div>

        <div class="genz-player" id="gz-white-card">
          <div class="gz-player-name">
            <span>♙</span>
            <div>
              <strong>YOU</strong>
              <small>PLAYER</small>
            </div>
          </div>
          <div class="gz-clock" id="gz-white-clock">08:00</div>
        </div>

        <div class="genz-history-panel">
          <h3>MATCH HISTORY</h3>
          <div id="gz-history">No moves yet.</div>
          <button id="gz-restart" class="gz-button">
            ↻ RESTART MATCH
          </button>
        </div>
      </div>

      <div id="gz-result" class="gz-result" hidden>
        <div class="genz-result-card">
          <div id="gz-result-icon" class="genz-result-icon">🏆</div>
          <p class="eyebrow">MATCH COMPLETE</p>
          <h2 id="gz-result-title">YOU WIN!</h2>
          <p id="gz-result-message"></p>
          <button id="gz-again" class="gz-button">
            PLAY AGAIN
          </button>
        </div>
      </div>
    </div>
  `;

  const $ = selector => container.querySelector(selector);

  const status = $('#gz-status');
  const history = $('#gz-history');
  const result = $('#gz-result');

  const boardViewSelect = $('#gz-board-view');
  const orientationSelect = $('#gz-board-orientation');
  const orientationLock = $('#gz-board-lock');

  function formatTime(milliseconds) {
    const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }

  function updateClocks() {
    $('#gz-white-clock').textContent = formatTime(whiteTime);
    $('#gz-black-clock').textContent = formatTime(blackTime);

    $('#gz-white-card').classList.toggle(
      'gz-active',
      !finished && chess.turn() === 'w'
    );

    $('#gz-black-card').classList.toggle(
      'gz-active',
      !finished && chess.turn() === 'b'
    );
  }

  function playSound(frequency = 440) {
    if (!soundEnabled) return;

    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) return;

      const audioContext = new AudioContextClass();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.08, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.12
      );

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.12);

      oscillator.onended = () => audioContext.close();
    } catch (error) {
      console.warn('Sound unavailable:', error);
    }
  }

  function playMemeSound(type) {
    if (!memeEnabled) return;

    const original = memeSounds[type];
    if (!original) return;

    const audio = original.cloneNode();
    audio.volume = 0.75;

    audio.play().catch(error => {
      console.warn('Meme sound could not play:', error);
    });
  }

  function playMoveSound(move) {
    if (!move) return;

    if (chess.isCheckmate()) {
      playSound(760);
      return;
    }

    if (chess.isCheck()) {
      playSound(880);
      playMemeSound('check');
      return;
    }

    if (move.captured) {
      playSound(220);
    } else {
      playSound(460);
    }
  }

  function renderBoard(animations = []) {
    board.updateBoard(
      chess.board(),
      selectedSquare,
      legalMoves,
      animations
    );
  }

  function applyBoardOrientation(manual = false) {
    const choice = orientationSelect.value;

    if (choice === 'auto') {
      if (orientationLocked && !manual) return;

      board.setOrientation(
        playerColor === 'b' ? 'black' : 'white'
      );

      return;
    }

    board.setOrientation(
      choice === 'black' ? 'black' : 'white'
    );
  }

  function updateCapturedPieces() {
    const captured = { w: [], b: [] };

    chess.history({ verbose: true }).forEach(move => {
      if (move.captured) {
        captured[move.color === 'w' ? 'b' : 'w'].push(move.captured);
      }
    });

    $('#gz-black-captured').textContent =
      captured.b.map(piece => pieceSymbols[piece]).join(' ') || '—';

    $('#gz-white-captured').textContent =
      captured.w.map(piece => pieceSymbols[piece]).join(' ') || '—';

    const whiteScore = captured.b.reduce(
      (total, piece) => total + pieceValues[piece], 0
    );

    const blackScore = captured.w.reduce(
      (total, piece) => total + pieceValues[piece], 0
    );

    const advantage = whiteScore - blackScore;

    $('#gz-material-advantage').textContent =
      advantage === 0
        ? 'Material: Even'
        : advantage > 0
          ? `White +${advantage}`
          : `Black +${Math.abs(advantage)}`;
  }

  function renderHistory() {
    updateCapturedPieces();

    const moves = chess.history();

    history.innerHTML = moves.length
      ? moves.map((move, index) => {
          const number = Math.floor(index / 2) + 1;
          const prefix = index % 2 === 0 ? `${number}. ` : '';
          return `<span class="gz-move">${prefix}${move}</span>`;
        }).join(' ')
      : 'No moves yet.';
  }

  function getAnimations(move) {
    if (!move) return [];

    const animations = [{
      from: move.from,
      to: move.to
    }];

    if (move.flags.includes('k') || move.flags.includes('q')) {
      const rank = move.color === 'w' ? '1' : '8';

      animations.push(
        move.flags.includes('k')
          ? { from: `h${rank}`, to: `f${rank}` }
          : { from: `a${rank}`, to: `d${rank}` }
      );
    }

    return animations;
  }

  function finish(title, message, icon = '🏆') {
    if (finished) return;

    finished = true;
    aiThinking = false;
    requestId++;

    stopEngine();

    if (clockInterval) {
      clearInterval(clockInterval);
      clockInterval = null;
    }

    $('#gz-result-title').textContent = title;
    $('#gz-result-message').textContent = message;
    $('#gz-result-icon').textContent = icon;

    result.hidden = false;
    status.textContent = 'Match complete.';

    updateClocks();
  }

  function checkGameEnd() {
    if (chess.isCheckmate()) {
      const winner = chess.turn() === 'w' ? 'b' : 'w';
      const playerWon = winner === playerColor;

      if (!playerWon) {
        playMemeSound('lose');
      }

      finish(
        playerWon ? 'YOU WIN!' : 'AI WINS!',
        'Checkmate! GG.',
        playerWon ? '👑' : '🤖'
      );

      return true;
    }

    if (chess.isStalemate()) {
      finish('DRAW GAME', 'Stalemate. Nobody takes the W.', '🤝');
      return true;
    }

    if (chess.isDraw()) {
      finish('DRAW GAME', 'The game ended in a draw.', '🤝');
      return true;
    }

    return false;
  }

  function tickClock() {
    if (finished) return;

    const now = Date.now();
    const elapsed = now - lastTick;
    lastTick = now;

    if (chess.turn() === 'w') {
      whiteTime -= elapsed;
    } else {
      blackTime -= elapsed;
    }

    updateClocks();

    const remaining = chess.turn() === 'w' ? whiteTime : blackTime;

    if (remaining <= 0) {
      const opponent = chess.turn() === 'w' ? 'b' : 'w';

      if (chess.isInsufficientMaterial()) {
        finish(
          'DRAW GAME',
          'Time expired, but there was insufficient mating material.',
          '🤝'
        );
      } else {
        const playerWon = opponent === playerColor;

        finish(
          playerWon ? 'YOU WIN!' : 'AI WINS!',
          'Time is up!',
          playerWon ? '⏱️' : '🤖'
        );
      }
    }
  }

  function startClock() {
    if (clockInterval) clearInterval(clockInterval);

    lastTick = Date.now();
    clockInterval = setInterval(tickClock, 100);
  }

  async function makeAIMove() {
    if (
      finished ||
      aiThinking ||
      chess.isGameOver() ||
      chess.turn() === playerColor
    ) return;

    aiThinking = true;
    const currentRequest = ++requestId;

    selectedSquare = null;
    legalMoves = [];

    renderBoard();
    status.textContent = 'Stockfish is thinking...';

    try {
      const bestMove = await getBestMove(chess.fen(), aiLevel);

      if (currentRequest !== requestId || finished) return;

      if (!bestMove || bestMove === '(none)' || bestMove === '0000') {
        checkGameEnd();
        return;
      }

      const move = chess.move({
        from: bestMove.slice(0, 2),
        to: bestMove.slice(2, 4),
        promotion: bestMove[4] || 'q'
      });

      if (!move) {
        finish(
          'ENGINE ERROR',
          'Stockfish returned an invalid move. Restart the match.',
          '⚠️'
        );
        return;
      }

      lastTick = Date.now();

      playMoveSound(move);
      renderBoard(getAnimations(move));
      renderHistory();

      if (!checkGameEnd()) {
        status.textContent = chess.isCheck()
          ? 'You are in check. Stay sharp.'
          : 'Your turn. Make your move.';
      }
    } catch (error) {
      console.error('Stockfish error:', error);

      if (currentRequest === requestId && !finished) {
        finish(
          'ENGINE ERROR',
          'Stockfish could not respond. Check your engine files.',
          '⚠️'
        );
      }
    } finally {
      if (currentRequest === requestId) {
        aiThinking = false;
      }
    }
  }

  function handleSquareClick(square) {
    if (
      finished ||
      aiThinking ||
      chess.turn() !== playerColor
    ) return;

    const piece = chess.get(square);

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
      lastTick = Date.now();

      playMoveSound(move);
      renderBoard(getAnimations(move));
      renderHistory();

      if (checkGameEnd()) return;

      status.textContent = 'Stockfish is thinking...';
      makeAIMove();
      return;
    }

    if (piece && piece.color === playerColor) {
      selectedSquare = square;

      legalMoves = chess.moves({
        square,
        verbose: true
      });

      renderBoard();
      return;
    }

    selectedSquare = null;
    legalMoves = [];
    renderBoard();
  }

  function resetMatch() {
    requestId++;
    stopEngine();

    chess.reset();

    selectedSquare = null;
    legalMoves = [];
    aiThinking = false;
    finished = false;

    whiteTime = START_TIME;
    blackTime = START_TIME;

    result.hidden = true;

    board.resetBoard(chess.board(), null, []);

    applyBoardOrientation();

    renderHistory();
    updateClocks();

    status.textContent = playerColor === 'w'
      ? 'Your move. Make it count.'
      : 'Stockfish moves first. Get ready.';

    startClock();
    playMemeSound('start');

    if (playerColor === 'b') {
      makeAIMove();
    }
  }

  // BOARD CONTROLS

  boardViewSelect.addEventListener('change', () => {
    board.setViewMode(boardViewSelect.value);
    renderBoard();
  });

  orientationSelect.addEventListener('change', () => {
    applyBoardOrientation(true);
  });

  orientationLock.addEventListener('change', () => {
    orientationLocked = orientationLock.checked;

    board.setOrientationLock(orientationLocked);

    if (!orientationLocked) {
      applyBoardOrientation();
    }
  });

  $('#gz-color').addEventListener('change', event => {
    playerColor = event.target.value;
    resetMatch();
  });

  $('#gz-level').addEventListener('change', event => {
    aiLevel = Number(event.target.value);
    status.textContent = 'AI difficulty updated.';
  });

  $('#gz-sound').addEventListener('change', event => {
    soundEnabled = event.target.checked;
  });

  $('#gz-meme').addEventListener('change', event => {
    memeEnabled = event.target.checked;
  });

  $('#gz-restart').addEventListener('click', resetMatch);
  $('#gz-again').addEventListener('click', resetMatch);

  board = create3DBoard($('#gz-board'), handleSquareClick);

  board.setViewMode('3d');
  applyBoardOrientation();

  resetMatch();

  return {
    destroy() {
      requestId++;
      stopEngine();

      if (clockInterval) {
        clearInterval(clockInterval);
        clockInterval = null;
      }

      board?.destroy?.();
    }
  };
}
