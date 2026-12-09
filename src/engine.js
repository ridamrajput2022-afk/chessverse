
let worker = null;
let readyPromise = null;
let searchResolve = null;
let searchReject = null;

const waitForEngine = () => {
  if (readyPromise) return readyPromise;

  readyPromise = new Promise((resolve, reject) => {
    worker = new Worker('/engine/stockfish-19-lite-single.js');

    worker.onerror = (error) => {
      reject(error);
      readyPromise = null;
    };

    worker.onmessage = (event) => {
      const line = String(event.data);

      if (line === 'uciok') {
        worker.postMessage('isready');
      }

      if (line === 'readyok') {
        resolve();
      }

      if (line.startsWith('bestmove')) {
        const move = line.split(' ')[1];

        if (searchResolve) {
          searchResolve(move);
          searchResolve = null;
          searchReject = null;
        }
      }
    };

    worker.postMessage('uci');
  });

  return readyPromise;
};

export async function getBestMove(fen, level = 3) {
  await waitForEngine();

  const levels = {
    1: { skill: 0, depth: 2 },
    2: { skill: 4, depth: 4 },
    3: { skill: 8, depth: 7 },
    4: { skill: 14, depth: 10 },
    5: { skill: 20, depth: 13 }
  };

  const settings = levels[level] || levels[3];

  return new Promise((resolve, reject) => {
    searchResolve = resolve;
    searchReject = reject;

    worker.postMessage(
      `setoption name Skill Level value ${settings.skill}`
    );

    worker.postMessage('ucinewgame');
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go depth ${settings.depth}`);
  });
}

export function stopEngine() {
  if (worker) {
    worker.postMessage('stop');
  }
}

export function closeEngine() {
  if (worker) {
    worker.terminate();
    worker = null;
    readyPromise = null;
    searchResolve = null;
    searchReject = null;
  }
}
