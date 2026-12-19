
import { mountGenZGame } from './genz.js';
import { mountChessGame } from './game.js';
import './style.css';

document.querySelector('#app').innerHTML = `
  <header class="navbar">
    <a class="logo" href="#" aria-label="ChessVerse home">CHESS<span>VERSE</span></a>

    <nav class="nav-links">
      <a href="#home">HOME</a>
      <a href="#modes">GAME MODES</a>
      <a href="#roots">OUR HISTORY</a>
    </nav>

    <a href="#modes" class="nav-btn">ENTER THE GAME <span>↗</span></a>
  </header>

  <main>
    <section class="hero" id="home">
      <div class="hero-content">
        <p class="eyebrow"><span class="eyebrow-line"></span> THE GAME OF STRATEGY. REIMAGINED.</p>

        <h1>
          THINK.<br>
          MOVE.<br>
          <span>DOMINATE.</span>
        </h1>

        <p class="hero-description">
          Every move tells a story. Every decision changes the game.
          Enter a new dimension of chess, where timeless strategy
          meets a modern experience.
        </p>

        <div class="hero-buttons">
          <a href="#modes" class="primary-btn">EXPLORE THE GAME <span>↗</span></a>
          <button class="secondary-btn" id="hero-history-btn">
            DISCOVER CHESS HISTORY <span>↗</span>
          </button>
        </div>

        <div class="hero-stats">
          <div><strong>01</strong><span>STRATEGY</span></div>
          <div><strong>02</strong><span>PRECISION</span></div>
          <div><strong>03</strong><span>LEGACY</span></div>
        </div>
      </div>

      <div class="chess-visual">
        <div class="hero-orbit hero-orbit-one"></div>
        <div class="hero-orbit hero-orbit-two"></div>
        <div class="hero-grid-pattern"></div>
        <div class="hero-piece">♞</div>
        <div class="hero-piece-shadow"></div>
        <div class="visual-corner visual-corner-top"></div>
        <div class="visual-corner visual-corner-bottom"></div>
        <p class="visual-label">YOUR NEXT MOVE STARTS HERE.</p>
        <span class="visual-coordinate">E4 / THE OPENING</span>
      </div>

      <div class="hero-bottom-line">
        <span>EST. IN STRATEGY</span>
        <span>INDIA • THE WORLD • CHESSVERSE</span>
      </div>
    </section>

    <section class="modes" id="modes">
      <div class="section-heading">
        <p class="eyebrow">CHOOSE YOUR EXPERIENCE</p>
        <h2>TWO WORLDS. <span>ONE GAME.</span></h2>
        <p>Choose your arena. Make your move. Own the board.</p>
      </div>

      <div class="mode-grid">
        <article class="mode-card classic">
          <div class="mode-card-top">
            <span class="mode-number">01 / CLASSIC</span>
            <span class="mode-icon">♔</span>
          </div>
          <div class="mode-card-art classic-art">♞</div>
          <div class="mode-card-content">
            <p class="mode-tag">THE ORIGINAL EXPERIENCE</p>
            <h3>CLASSIC MODE</h3>
            <p>Pure strategy. Traditional chess. Challenge a friend locally, face the computer, or compete online.</p>
            <button id="classic-btn" class="mode-button">
              ENTER CLASSIC <span>↗</span>
            </button>
          </div>
        </article>

        <article class="mode-card genz">
          <div class="mode-card-top">
            <span class="mode-number">02 / GEN-Z</span>
            <span class="mode-icon">⚡</span>
          </div>
          <div class="mode-card-art genz-art">♛</div>
          <div class="mode-card-content">
            <p class="mode-tag">STRATEGY WITH ATTITUDE</p>
            <h3>GEN-Z MODE</h3>
            <p>Fast-paced chess, unexpected moments, memes and a little chaos. The board has a different personality here.</p>
            <button id="genz-btn" class="mode-button">
              ENTER GEN-Z <span>↗</span>
            </button>
          </div>
        </article>
      </div>

      <div class="modes-bottom-note">
        <span>♟</span> TWO EXPERIENCES. INFINITE POSSIBILITIES.
      </div>
    </section>

    <section class="roots" id="roots">
      <div class="roots-inner">
        <div class="roots-symbol">♜</div>
        <div class="roots-content">
          <p class="eyebrow">OUR HISTORY. OUR GAME.</p>
          <h2>FROM CHATURANGA<br>TO <span>CHESSVERSE.</span></h2>
          <p>
            A game born from strategy in ancient India travelled across
            continents and generations. Discover the journey that
            transformed Chaturanga into the chess we know today.
          </p>
          <button class="roots-button" id="roots-history-btn">
            EXPLORE THE HISTORY <span>↗</span>
          </button>
          <div class="roots-caption">INDIAN HERITAGE • STRATEGIC THINKING • GLOBAL GAME</div>
        </div>
      </div>
    </section>

    <section id="game-section" class="game-section"></section>
  </main>

  <footer class="site-footer">
    <a class="logo" href="#">CHESS<span>VERSE</span></a>
    <p>BUILT ON STRATEGY. INSPIRED BY HISTORY.</p>
    <span>© 2026 CHESSVERSE</span>
  </footer>

  <div class="history-modal" id="history-modal" hidden>
    <div class="history-modal-backdrop" data-close-history></div>

    <div class="history-dialog" role="dialog" aria-modal="true"
      aria-labelledby="history-title">
      <button class="history-close" id="history-close" aria-label="Close history">×</button>

      <div class="history-dialog-header">
        <p class="eyebrow">A JOURNEY THROUGH TIME</p>
        <h2 id="history-title">THE HISTORY OF <span>CHESS.</span></h2>
        <p>From ancient India to a game played across the world.</p>
      </div>

      <div class="history-layout">
        <div class="history-timeline" role="tablist" aria-label="Chess history chapters">
          <button class="history-tab active" data-history="0" role="tab" aria-selected="true">
            <span>01</span><span><strong>Chaturanga</strong><small>Ancient India</small></span>
          </button>
          <button class="history-tab" data-history="1" role="tab" aria-selected="false">
            <span>02</span><span><strong>Shatranj</strong><small>Persia & beyond</small></span>
          </button>
          <button class="history-tab" data-history="2" role="tab" aria-selected="false">
            <span>03</span><span><strong>Europe</strong><small>New rules</small></span>
          </button>
          <button class="history-tab" data-history="3" role="tab" aria-selected="false">
            <span>04</span><span><strong>Modern Chess</strong><small>Global game</small></span>
          </button>
        </div>

        <article class="history-chapter" aria-live="polite">
          <div class="history-chapter-number" id="history-number">CHAPTER 01</div>
          <div class="history-chapter-art" id="history-art">♟</div>
          <p class="history-era" id="history-era">ANCIENT INDIA</p>
          <h3 id="history-chapter-title">THE BIRTH OF CHATURANGA</h3>
          <p id="history-description">
            Chess is widely traced to Chaturanga, an early strategy game
            that developed in India around the 6th century CE. Its name
            referred to the four divisions of an army.
          </p>
          <div class="history-fact" id="history-fact">
            <span>✦</span> Chaturanga is considered an important ancestor of modern chess.
          </div>
          <div class="history-navigation">
            <button id="history-prev" disabled>← PREVIOUS</button>
            <button id="history-next">NEXT CHAPTER →</button>
          </div>
        </article>
      </div>

      <p class="history-footnote">
        A brief historical overview. The exact origins and development of chess
        are subjects of ongoing historical research.
      </p>
    </div>
  </div>
`;

const gameSection = document.querySelector('#game-section');

let activeGame = null;

function openGame(mode) {
  activeGame?.destroy?.();
  activeGame = null;

  document.body.classList.add('playing');
  gameSection.innerHTML = '';

  const topbar = document.createElement('div');
  topbar.className = 'arena-topbar';

  topbar.innerHTML = `
    <a class="arena-logo" href="#">CHESS<span>VERSE</span></a>
    <div class="arena-label">
      ${mode === 'genz' ? 'GEN-Z ARENA' : 'CLASSIC ARENA'}
    </div>
    <button class="back-button" id="back-to-modes">← BACK TO MODES</button>
  `;

  gameSection.appendChild(topbar);

  const gameMount = document.createElement('div');
  gameSection.appendChild(gameMount);

  if (mode === 'genz') {
    activeGame = mountGenZGame(gameMount);
  } else {
    activeGame = mountChessGame(gameMount);
  }

  topbar.querySelector('#back-to-modes').addEventListener('click', () => {
    activeGame?.destroy?.();
    activeGame = null;

    document.body.classList.remove('playing');
    gameSection.innerHTML = '';

    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelector('#classic-btn').addEventListener('click', () => {
  openGame('classic');
});

document.querySelector('#genz-btn').addEventListener('click', () => {
  openGame('genz');
});

// CHESS HISTORY POPUP

const historyModal = document.querySelector('#history-modal');
const historyTabs = [...document.querySelectorAll('.history-tab')];

const historyChapters = [
  {
    number: 'CHAPTER 01',
    era: 'ANCIENT INDIA · AROUND THE 6TH CENTURY CE',
    title: 'THE BIRTH OF CHATURANGA',
    art: '♟',
    description: 'Chess is widely traced to Chaturanga, an early strategy game that developed in India. Its name referred to the four divisions of an army: infantry, cavalry, elephants and chariots.',
    fact: 'Chaturanga is considered an important ancestor of modern chess.'
  },
  {
    number: 'CHAPTER 02',
    era: 'PERSIA · LATE ANTIQUITY',
    title: 'THE GAME TRAVELS WEST',
    art: '♞',
    description: 'The game travelled from India into Persia, where it became known as Shatranj. Persian culture helped shape its terminology and traditions before it spread further.',
    fact: 'The familiar expression “checkmate” comes through Persian and Arabic language traditions.'
  },
  {
    number: 'CHAPTER 03',
    era: 'EUROPE · MEDIEVAL PERIOD',
    title: 'A NEW ERA OF RULES',
    art: '♜',
    description: 'Chess spread through the Islamic world into Europe. Over time, the rules changed. During the late 15th century, major changes to the queen and bishop made the game faster and more dynamic.',
    fact: 'These changes helped create the foundations of modern chess.'
  },
  {
    number: 'CHAPTER 04',
    era: '19TH CENTURY TO TODAY',
    title: 'A GLOBAL GAME',
    art: '♛',
    description: 'Modern chess developed through organised competitions, published theory and international tournaments. Today, players compete in clubs, schools, championships and online platforms.',
    fact: 'Chess is now enjoyed by people across cultures, ages and countries.'
  }
];

let currentHistoryChapter = 0;
let previousFocus = null;

function showHistoryChapter(index) {
  currentHistoryChapter = Math.max(0, Math.min(index, historyChapters.length - 1));

  const chapter = historyChapters[currentHistoryChapter];

  document.querySelector('#history-number').textContent = chapter.number;
  document.querySelector('#history-era').textContent = chapter.era;
  document.querySelector('#history-chapter-title').textContent = chapter.title;
  document.querySelector('#history-art').textContent = chapter.art;
  document.querySelector('#history-description').textContent = chapter.description;
  document.querySelector('#history-fact').innerHTML =
    `<span>✦</span> ${chapter.fact}`;

  historyTabs.forEach((tab, tabIndex) => {
    const isActive = tabIndex === currentHistoryChapter;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });

  document.querySelector('#history-prev').disabled = currentHistoryChapter === 0;
  document.querySelector('#history-next').disabled =
    currentHistoryChapter === historyChapters.length - 1;
}

function openHistory() {
  previousFocus = document.activeElement;
  showHistoryChapter(0);
  historyModal.hidden = false;
  document.body.classList.add('history-open');
  document.querySelector('#history-close').focus();
}

function closeHistory() {
  historyModal.hidden = true;
  document.body.classList.remove('history-open');
  previousFocus?.focus?.();
}

document.querySelector('#hero-history-btn').addEventListener('click', openHistory);
document.querySelector('#roots-history-btn').addEventListener('click', openHistory);
document.querySelector('#history-close').addEventListener('click', closeHistory);

historyModal.querySelector('[data-close-history]').addEventListener('click', closeHistory);

historyTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    showHistoryChapter(Number(tab.dataset.history));
  });
});

document.querySelector('#history-prev').addEventListener('click', () => {
  showHistoryChapter(currentHistoryChapter - 1);
});

document.querySelector('#history-next').addEventListener('click', () => {
  showHistoryChapter(currentHistoryChapter + 1);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !historyModal.hidden) {
    closeHistory();
  }
});
