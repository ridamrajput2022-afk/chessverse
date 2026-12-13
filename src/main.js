import { mountGenZGame } from './genz.js';
import './style.css';
import { mountChessGame } from './game.js';


document.querySelector('#app').innerHTML = `
  <header class="navbar">
    <a class="logo" href="#">CHESS<span>VERSE</span></a>

    <nav>
      <a href="#modes">Game Modes</a>
      <a href="#roots">Roots of Chess</a>
    </nav>

    <a href="#modes" class="nav-btn">ENTER THE GAME ↗</a>
  </header>

  <main>
    <section class="hero">
      <div class="hero-content">
        <p class="eyebrow">♟ THE GAME OF STRATEGY. REIMAGINED.</p>
        <h1>THINK.<br>MOVE.<br><span>DOMINATE.</span></h1>

        <p class="hero-description">
          A new dimension of chess. Challenge your mind,
          master your moves and experience the game differently.
        </p>

        <a href="#modes" class="primary-btn">EXPLORE THE GAME ↗</a>
      </div>

      <div class="chess-visual">
        <div class="chess-symbol">♞</div>
        <div class="circle circle-one"></div>
        <div class="circle circle-two"></div>
        <p class="visual-label">YOUR NEXT MOVE STARTS HERE.</p>
      </div>
    </section>

    <section class="modes" id="modes">
      <p class="eyebrow">CHOOSE YOUR EXPERIENCE</p>
      <h2>TWO WORLDS. ONE GAME.</h2>

      <div class="mode-grid">
        <article class="mode-card classic">
          <span class="mode-number">01 / CLASSIC</span>
          <div class="mode-icon">♔</div>
          <h3>CLASSIC MODE</h3>
          <p>Pure strategy. Traditional chess. No distractions.</p>
          <button id="classic-btn">PLAY CLASSIC ↗</button>
        </article>

        <article class="mode-card genz">
          <span class="mode-number">02 / GEN-Z</span>
          <div class="mode-icon">⚡</div>
          <h3>GEN-Z MODE</h3>
          <p>Memes, unexpected moments and chess with attitude.</p>
          <button id="genz-btn">PLAY GEN-Z ↗</button>
        </article>
      </div>
    </section>

    <section id="game-section" class="game-section"></section>

    <section class="roots" id="roots">
      <p class="eyebrow">OUR HISTORY. OUR GAME.</p>
      <h2>FROM CHATURANGA<br>TO CHESSVERSE.</h2>
      <p>
        Chess has a fascinating history rooted in India.
        Its early form, Chaturanga, helped shape the game
        enjoyed around the world today.
      </p>
      <span>INDIAN HERITAGE • STRATEGIC THINKING • GLOBAL GAME</span>
    </section>
  </main>

  <footer>
    <a class="logo" href="#">CHESS<span>VERSE</span></a>
    <p>BUILT ON STRATEGY. INSPIRED BY HISTORY.</p>
    <p>© 2026 CHESSVERSE</p>
  </footer>
`;


const gameSection = document.querySelector('#game-section');

let activeGame = null;

function openGame(mode) {
  document.body.classList.add('playing');
  gameSection.innerHTML = '';

  const topbar = document.createElement('div');
  topbar.className = 'arena-topbar';

  topbar.innerHTML = `
    <a class="arena-logo" href="#">CHESS<span>VERSE</span></a>
    <div class="arena-label">
      ${mode === 'genz' ? 'GEN-Z ARENA' : 'CLASSIC ARENA'}
    </div>
    <button class="back-button" id="back-to-modes">
      ← BACK TO MODES
    </button>
  `;

  gameSection.appendChild(topbar);

  const gameMount = document.createElement('div');
  gameSection.appendChild(gameMount);

  if (mode === 'genz') {
    activeGame = mountGenZGame(gameMount);
  } else {
    mountChessGame(gameMount);
  }

  topbar.querySelector('#back-to-modes').addEventListener('click', () => {
    activeGame?.destroy?.();
    activeGame = null;

    document.body.classList.remove('playing');
    gameSection.innerHTML = '';

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  window.scrollTo(0, 0);
}

document.querySelector('#classic-btn').addEventListener('click', () => {
  openGame('classic');
});

document.querySelector('#genz-btn').addEventListener('click', () => {
  openGame('genz');
});


function openClassicMode() {
  // Show the dedicated chess arena.
  document.body.classList.add('playing');

  // Create the chess game using your existing game.js.
  mountChessGame(gameSection);

  // Add the arena navigation bar.
  const topbar = document.createElement('div');
  topbar.className = 'arena-topbar';

  topbar.innerHTML = `
    <a class="arena-logo" href="#">CHESS<span>VERSE</span></a>

    <div class="arena-label">CLASSIC ARENA</div>

    <button class="back-button" id="back-to-modes">
      ← BACK TO MODES
    </button>
  `;

  gameSection.prepend(topbar);

  // Return to the homepage.
  document.querySelector('#back-to-modes').addEventListener('click', () => {
    document.body.classList.remove('playing');
    gameSection.innerHTML = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.scrollTo(0, 0);
}

document.querySelector('#classic-btn').addEventListener('click', openClassicMode);

document.querySelector('#genz-btn').addEventListener('click', () => {
  document.querySelector('#genz-btn').addEventListener('click', () => {
  openGame('genz');
});
});
