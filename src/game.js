
import { Chess } from 'chess.js';
import { create3DBoard } from './threeBoard.js';
import { getBestMove, stopEngine } from './engine.js';
import { authenticateUser, db } from './firebase.js';

import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from 'firebase/firestore';

const chess = new Chess();

let soundEnabled = true;
let audioContext = null;

let selectedSquare = null;
let legalMoves = [];
let gameMode = 'pvp';
let playerColor = 'w';
let aiThinking = false;
let aiRequestId = 0;

let multiplayerRoom = null;
let multiplayerUnsubscribe = null;
let multiplayerBusy = false;
let destroyed = false;

let resultShown = false;
let chessBeforeMoveFen = chess.fen();

function playTone(frequency, duration = 0.12, type = 'sine', volume = 0.12) {
  if (!soundEnabled) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.warn('Sound playback unavailable:', error);
  }
}

function playMoveSound(move, game) {
  if (!move || !soundEnabled) return;

  if (game.isCheckmate()) {
    playTone(523, 0.2, 'triangle');
    setTimeout(() => playTone(659, 0.2, 'triangle'), 180);
    setTimeout(() => playTone(784, 0.4, 'triangle'), 360);
  } else if (game.isCheck()) {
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

export function mountChessGame(container) {
  destroyed = false;
  chess.reset();

  playerColor = 'w';
  selectedSquare = null;
  legalMoves = [];
  gameMode = 'pvp';
  aiThinking = false;
  multiplayerRoom = null;
  multiplayerBusy = false;
  resultShown = false;
  chessBeforeMoveFen = chess.fen();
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
          <option value="online">Online Multiplayer</option>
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

      <div id="online-panel" class="online-panel" style="display:none;">
        <h3>ONLINE MULTIPLAYER</h3>
        <button id="create-room-btn">CREATE ROOM</button>
        <div class="room-join">
          <input id="room-code-input" maxlength="6"
            placeholder="ENTER ROOM CODE" autocomplete="off">
          <button id="join-room-btn">JOIN ROOM</button>
        </div>
        <p id="room-info">Create a room or join your friend's room.</p>
        <p id="room-code-display"></p>
        <button id="copy-room-btn" style="display:none;">COPY ROOM CODE</button>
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

      <div class="game-status" id="game-status">White's turn</div>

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

    <div id="chess-result" class="chess-result" hidden>
      <div class="chess-result-card">
        <div id="result-icon" class="result-icon">🏆</div>
        <p class="result-eyebrow">CHESSVERSE / GAME OVER</p>
        <h2 id="result-title">YOU WON!</h2>
        <p id="result-message">Victory belongs to you.</p>
        <button id="result-play-again">PLAY AGAIN</button>
        <button id="result-close">CLOSE</button>
      </div>
    </div>
  `;

  const $ = selector => container.querySelector(selector);

  const statusElement = $('#game-status');
  const historyElement = $('#move-history');
  const threeContainer = $('#three-board');

  const modeSelect = $('#game-mode');
  const levelSelect = $('#ai-level');
  const colorSelect = $('#player-color');

  const undoButton = $('#undo-btn');
  const soundButton = $('#sound-btn');

  const boardViewSelect = $('#board-view');
  const orientationSelect = $('#board-orientation');
  const orientationLock = $('#board-lock');

  const onlinePanel = $('#online-panel');
  const roomInfo = $('#room-info');
  const roomCodeDisplay = $('#room-code-display');

  const resultOverlay = $('#chess-result');
  const resultTitle = $('#result-title');
  const resultMessage = $('#result-message');
  const resultIcon = $('#result-icon');

  let orientationLocked = false;
  let confettiFrame = null;

  function setRoomMessage(message) {
    roomInfo.textContent = message;
  }

  function stopRoomListener() {
    if (multiplayerUnsubscribe) {
      multiplayerUnsubscribe();
      multiplayerUnsubscribe = null;
    }
  }

  function leaveOnlineRoom() {
    stopRoomListener();
    multiplayerRoom = null;
    multiplayerBusy = false;
    roomCodeDisplay.textContent = '';
    $('#copy-room-btn').style.display = 'none';
  }

  function stopConfetti() {
    if (confettiFrame !== null) {
      cancelAnimationFrame(confettiFrame);
      confettiFrame = null;
    }

    container.querySelectorAll('.chess-confetti').forEach(element => element.remove());
  }

  function launchConfetti() {
    stopConfetti();

    const colors = ['#d5a84f', '#f5e1a4', '#ffffff', '#68d391', '#e879f9', '#60a5fa'];

    for (let i = 0; i < 100; i++) {
      const particle = document.createElement('span');
      particle.className = 'chess-confetti';
      particle.style.left = `${Math.random() * 100}%`;
      particle.style.background = colors[Math.floor(Math.random() * colors.length)];
      particle.style.setProperty('--fall-duration', `${2.5 + Math.random() * 3}s`);
      particle.style.setProperty('--fall-delay', `${Math.random() * 1.5}s`);
      particle.style.setProperty('--spin', `${Math.random() * 900 - 450}deg`);
      container.appendChild(particle);
    }

    const started = performance.now();

    function animateConfetti(now) {
      if (destroyed || now - started > 6500) {
        stopConfetti();
        return;
      }

      confettiFrame = requestAnimationFrame(animateConfetti);
    }

    confettiFrame = requestAnimationFrame(animateConfetti);
  }

  function hideResult() {
    resultOverlay.hidden = true;
    stopConfetti();
  }

  function showResult() {
    if (!chess.isGameOver() || resultShown) return;

    resultShown = true;

    let title;
    let message;
    let icon;
    let won = false;

    if (chess.isDraw()) {
      title = "IT'S A DRAW!";
      message = 'A well-fought game. Neither side wins.';
      icon = '🤝';
    } else {
      const winnerColor = chess.turn() === 'w' ? 'b' : 'w';

      if (gameMode === 'online' || gameMode === 'computer') {
        won = winnerColor === playerColor;
        title = won ? 'YOU WON!' : 'YOU LOST!';
      } else {
        title = `${winnerColor === 'w' ? 'WHITE' : 'BLACK'} WINS!`;
      }

      message = chess.isCheckmate()
        ? 'CHECKMATE! The game is over.'
        : 'The game is over.';

      icon = won ? '🏆' : '♟';
    }

    resultTitle.textContent = title;
    resultMessage.textContent = message;
    resultIcon.textContent = icon;

    resultOverlay.hidden = false;

    if (won) launchConfetti();
    else stopConfetti();
  }

  soundEnabled = true;
  soundButton.textContent = '🔊 SOUND ON';

  soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundButton.textContent = soundEnabled ? '🔊 SOUND ON' : '🔇 SOUND OFF';

    if (soundEnabled && audioContext?.state === 'suspended') {
      audioContext.resume();
    }
  });

  const pieceSymbols = {
    p: '♟', n: '♞', b: '♝', r: '♜', q: '♛'
  };

  const pieceValues = {
    p: 1, n: 3, b: 3, r: 5, q: 9
  };

  const threeBoard = create3DBoard(threeContainer, handleSquareClick);

  function applyBoardOrientation() {
    const choice = orientationSelect.value;

    if (choice === 'auto') {
      if (orientationLocked) return;

      const automaticColor =
        gameMode === 'computer' || gameMode === 'online'
          ? playerColor
          : 'w';

      threeBoard.setOrientation(automaticColor === 'b' ? 'black' : 'white');
      return;
    }

    threeBoard.setOrientation(choice === 'black' ? 'black' : 'white');
  }

  boardViewSelect.addEventListener('change', () => {
    threeBoard.setViewMode(boardViewSelect.value);
    renderBoard();
  });

  orientationSelect.addEventListener('change', applyBoardOrientation);

  orientationLock.addEventListener('change', () => {
    orientationLocked = orientationLock.checked;
    threeBoard.setOrientationLock(orientationLocked);

    if (!orientationLocked) applyBoardOrientation();
  });

  function updateCapturedPieces() {
    const captured = { w: [], b: [] };

    chess.history({ verbose: true }).forEach(move => {
      if (move.captured) {
        captured[move.color === 'w' ? 'b' : 'w'].push(move.captured);
      }
    });

    $('#black-captured').textContent =
      captured.b.map(piece => pieceSymbols[piece]).join(' ') || '—';

    $('#white-captured').textContent =
      captured.w.map(piece => pieceSymbols[piece]).join(' ') || '—';

    const whiteScore = captured.b.reduce(
      (total, piece) => total + pieceValues[piece], 0
    );

    const blackScore = captured.w.reduce(
      (total, piece) => total + pieceValues[piece], 0
    );

    const advantage = whiteScore - blackScore;

    $('#material-advantage').textContent =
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
      const rookFrom = move.flags.includes('k') ? `h${rank}` : `a${rank}`;
      const rookTo = move.flags.includes('k') ? `f${rank}` : `d${rank}`;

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

    undoButton.disabled =
      history.length === 0 || aiThinking || gameMode === 'online';

    if (chess.isGameOver()) showResult();
  }

  function renderRemotePosition(data) {
    if (!data.pgn) {
      chess.reset();
    } else {
      chess.loadPgn(data.pgn);
    }

    selectedSquare = null;
    legalMoves = [];

    renderBoard();
    updateStatus();

    if (data.status === 'finished') {
      setRoomMessage('Game finished!');
    } else if (data.blackUid) {
      setRoomMessage(
        `Room ${multiplayerRoom.code} — opponent connected. You are ${playerColor === 'w' ? 'White' : 'Black'}.`
      );
    }
  }

  async function watchRoom(roomCode) {
    stopRoomListener();

    const roomRef = doc(db, 'rooms', roomCode);

    multiplayerUnsubscribe = onSnapshot(
      roomRef,
      snapshot => {
        if (!snapshot.exists()) {
          setRoomMessage('Room no longer exists.');
          return;
        }

        const data = snapshot.data();

        if (
          data.whiteUid !== multiplayerRoom.uid &&
          data.blackUid !== multiplayerRoom.uid
        ) {
          setRoomMessage('You are not a player in this room.');
          return;
        }

        renderRemotePosition(data);
      },
      error => {
        console.error('Room listener error:', error);
        setRoomMessage('Connection error: ' + error.message);
      }
    );
  }

  async function createRoom() {
    if (multiplayerBusy) return;

    multiplayerBusy = true;
    setRoomMessage('Creating your room...');

    try {
      const user = await authenticateUser();

      let roomCode;
      let created = false;

      for (let attempt = 0; attempt < 8 && !created; attempt++) {
        roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();

        const roomRef = doc(db, 'rooms', roomCode);

        created = await runTransaction(db, async transaction => {
          const existing = await transaction.get(roomRef);

          if (existing.exists()) return false;

          transaction.set(roomRef, {
            whiteUid: user.uid,
            blackUid: null,
            fen: chess.fen(),
            pgn: '',
            turn: 'w',
            status: 'waiting',
            lastMove: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });

          return true;
        });
      }

      if (!created) throw new Error('Could not generate a unique room code.');

      multiplayerRoom = {
        code: roomCode,
        uid: user.uid,
        color: 'w'
      };

      playerColor = 'w';
      colorSelect.value = 'w';

      roomCodeDisplay.textContent = `ROOM CODE: ${roomCode}`;
      $('#copy-room-btn').style.display = 'inline-block';

      setRoomMessage('Waiting for your friend to join...');
      applyBoardOrientation();

      await watchRoom(roomCode);
    } catch (error) {
      console.error(error);
      setRoomMessage('Could not create room: ' + error.message);
    } finally {
      multiplayerBusy = false;
    }
  }

  async function joinRoom() {
    if (multiplayerBusy) return;

    const roomCode = $('#room-code-input').value.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
      setRoomMessage('Enter a valid 6-character room code.');
      return;
    }

    multiplayerBusy = true;
    setRoomMessage('Joining room...');

    try {
      const user = await authenticateUser();
      const roomRef = doc(db, 'rooms', roomCode);

      await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(roomRef);

        if (!snapshot.exists()) throw new Error('Room not found.');

        const data = snapshot.data();

        if (data.whiteUid === user.uid || data.blackUid === user.uid) {
          throw new Error('You are already in this room.');
        }

        if (data.status !== 'waiting' || data.blackUid !== null) {
          throw new Error('This room is already full.');
        }

        transaction.update(roomRef, {
          blackUid: user.uid,
          status: 'active'
        });
      });

      multiplayerRoom = {
        code: roomCode,
        uid: user.uid,
        color: 'b'
      };

      playerColor = 'b';
      colorSelect.value = 'b';

      roomCodeDisplay.textContent = `ROOM CODE: ${roomCode}`;
      $('#copy-room-btn').style.display = 'inline-block';

      applyBoardOrientation();
      await watchRoom(roomCode);
    } catch (error) {
      console.error(error);
      setRoomMessage('Could not join room: ' + error.message);
    } finally {
      multiplayerBusy = false;
    }
  }

  async function submitOnlineMove() {
    if (!multiplayerRoom || multiplayerBusy) return;

    multiplayerBusy = true;

    const roomRef = doc(db, 'rooms', multiplayerRoom.code);
    const moveFen = chess.fen();
    const movePgn = chess.pgn();
    const nextTurn = chess.turn();

    try {
      await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(roomRef);

        if (!snapshot.exists()) throw new Error('Room not found.');

        const data = snapshot.data();

        if (data.status !== 'active') {
          throw new Error('The room is not active.');
        }

        const expectedUid =
          data.turn === 'w' ? data.whiteUid : data.blackUid;

        if (expectedUid !== multiplayerRoom.uid) {
          throw new Error('It is not your turn.');
        }

        if (data.fen !== chessBeforeMoveFen) {
          throw new Error('Board changed. Please try again.');
        }

        transaction.update(roomRef, {
          fen: moveFen,
          pgn: movePgn,
          turn: nextTurn,
          status: chess.isGameOver() ? 'finished' : 'active',
          lastMove: movePgn.split(' ').slice(-1)[0] || null,
          updatedAt: serverTimestamp()
        });
      });
    } catch (error) {
      console.error('Move sync error:', error);
      setRoomMessage('Move sync failed: ' + error.message);
      await refreshRoom();
    } finally {
      multiplayerBusy = false;
    }
  }

  async function refreshRoom() {
    if (!multiplayerRoom) return;

    try {
      const snapshot = await getDoc(doc(db, 'rooms', multiplayerRoom.code));
      if (snapshot.exists()) renderRemotePosition(snapshot.data());
    } catch (error) {
      console.error(error);
    }
  }

  $('#create-room-btn').addEventListener('click', createRoom);
  $('#join-room-btn').addEventListener('click', joinRoom);

  $('#copy-room-btn').addEventListener('click', async () => {
    if (!multiplayerRoom) return;

    try {
      await navigator.clipboard.writeText(multiplayerRoom.code);
      setRoomMessage('Room code copied! Send it to your friend.');
    } catch {
      setRoomMessage('Copy failed. Copy the room code manually.');
    }
  });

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
      const bestMove = await getBestMove(chess.fen(), Number(levelSelect.value));

      if (requestId !== aiRequestId || destroyed) return;

      if (
        gameMode !== 'computer' ||
        chess.turn() === playerColor ||
        chess.isGameOver()
      ) return;

      if (!bestMove || bestMove === '(none)' || bestMove === '0000') return;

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
    if (chess.isGameOver() || aiThinking || multiplayerBusy) return;

    if (gameMode === 'computer' && chess.turn() !== playerColor) return;

    if (gameMode === 'online') {
      if (!multiplayerRoom || chess.turn() !== playerColor) return;
    }

    const piece = chess.get(square);
    let moveWasPlayed = false;

    if (selectedSquare && legalMoves.some(move => move.to === square)) {
      chessBeforeMoveFen = chess.fen();

      const move = chess.move({
        from: selectedSquare,
        to: square,
        promotion: 'q'
      });

      if (!move) return;

      playMoveSound(move, chess);

      selectedSquare = null;
      legalMoves = [];
      moveWasPlayed = true;

      renderBoard(getAnimationMoves(move));

      if (gameMode === 'online') submitOnlineMove();
    } else if (piece && piece.color === chess.turn()) {
      selectedSquare = square;
      legalMoves = chess.moves({ square, verbose: true });
      renderBoard();
    } else {
      selectedSquare = null;
      legalMoves = [];
      renderBoard();
    }

    updateStatus();

    if (moveWasPlayed && gameMode === 'computer') makeAIMove();
  }

  function resetLocalGame() {
    aiRequestId++;
    stopEngine();

    chess.reset();
    selectedSquare = null;
    legalMoves = [];
    aiThinking = false;
    resultShown = false;
    chessBeforeMoveFen = chess.fen();

    hideResult();
    threeBoard.resetBoard(chess.board(), selectedSquare, legalMoves);
    applyBoardOrientation();
    updateStatus();

    if (gameMode === 'computer' && playerColor === 'b') {
      makeAIMove();
    }
  }

  modeSelect.addEventListener('change', () => {
    aiRequestId++;
    stopEngine();
    leaveOnlineRoom();

    gameMode = modeSelect.value;
    playerColor = colorSelect.value;
    aiThinking = false;
    resultShown = false;
    chessBeforeMoveFen = chess.fen();

    hideResult();

    onlinePanel.style.display = gameMode === 'online' ? 'block' : 'none';
    colorSelect.disabled = gameMode === 'online';
    $('#undo-btn').disabled = gameMode === 'online';

    chess.reset();
    selectedSquare = null;
    legalMoves = [];

    applyBoardOrientation();
    threeBoard.resetBoard(chess.board(), selectedSquare, legalMoves);
    updateStatus();

    if (gameMode === 'computer' && playerColor === 'b') makeAIMove();
  });

  colorSelect.addEventListener('change', () => {
    if (gameMode !== 'computer') return;

    playerColor = colorSelect.value;
    resetLocalGame();
  });

  undoButton.addEventListener('click', () => {
    if (
      chess.history().length === 0 ||
      aiThinking ||
      gameMode === 'online'
    ) return;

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
    resultShown = false;
    hideResult();

    chessBeforeMoveFen = chess.fen();

    const animations = undoneMoves.flatMap(move =>
      getAnimationMoves(move, true)
    );

    renderBoard(animations);
    updateStatus();
  });

  $('#restart-btn').addEventListener('click', () => {
    if (gameMode === 'online') {
      setRoomMessage('Online restart is not available yet. Create a new room.');
      return;
    }

    resetLocalGame();
  });

  $('#result-play-again').addEventListener('click', () => {
    if (gameMode === 'online') {
      setRoomMessage('Create a new room to play another online match.');
      return;
    }

    resetLocalGame();
  });

  $('#result-close').addEventListener('click', hideResult);

  threeBoard.setViewMode('3d');
  applyBoardOrientation();
  renderBoard();
  updateStatus();

  return {
    destroy() {
      destroyed = true;
      aiRequestId++;
      stopEngine();
      leaveOnlineRoom();
      stopConfetti();
      threeBoard.destroy?.();
    }
  };
}
