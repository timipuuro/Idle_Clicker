<<<<<<< HEAD
import http from 'node:http';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { CanvasError, createCanvas, joinSession } from '@github/copilot-sdk/extension';
import declaration from './extension.json' with { type: 'json' };

const extensionDir = path.dirname(fileURLToPath(import.meta.url));
const gameHtml = await fsp.readFile(path.join(extensionDir, 'game.html'), 'utf8');
const canvasId = 'idle-clicker-canvas';
const copilotHome = process.env.COPILOT_HOME
  ? process.env.COPILOT_HOME
  : path.join(os.homedir(), '.copilot');
const dataDir = path.join(copilotHome, 'extension-data', canvasId);
const stateFile = path.join(dataDir, 'state.json');
const servers = new Map();
const states = new Map();

function freshState() {
  return {
    coins: 0,
    clickLevel: 0,
    coinsPerClick: 1,
    clickCost: 10,
    autoLevel: 0,
    coinsPerSecond: 0,
    autoCost: 25,
  };
}

function validState(state) {
  return state && typeof state === 'object'
    && Number.isFinite(state.coins) && state.coins >= 0
    && Number.isInteger(state.clickLevel) && state.clickLevel >= 0
    && Number.isFinite(state.coinsPerClick) && state.coinsPerClick >= 1
    && Number.isFinite(state.clickCost) && state.clickCost >= 10
    && Number.isInteger(state.autoLevel) && state.autoLevel >= 0
    && Number.isFinite(state.coinsPerSecond) && state.coinsPerSecond >= 0
    && Number.isFinite(state.autoCost) && state.autoCost >= 25;
}

async function loadState() {
  await fsp.mkdir(dataDir, { recursive: true });
  try {
    await fsp.access(stateFile);
  } catch {
    return new Map();
  }

  let stored;
  try {
    stored = JSON.parse(await fsp.readFile(stateFile, 'utf8'));
  } catch {
    throw new CanvasError('corrupt_storage', 'The saved game state is corrupt.');
  }

  if (!stored.records || typeof stored.records !== 'object') {
    throw new CanvasError('invalid_storage', 'The saved game state is unrecognized.');
  }

  const supportedFormat =
    (stored.format === 'idle-fantasia-state' && stored.version === 1)
    || (stored.format === 'idle-clicker-state' && stored.version === 1);
  if (!supportedFormat) {
    throw new CanvasError('invalid_storage', 'The saved game state is unrecognized.');
  }

  const records = new Map();
  for (const [instanceId, state] of Object.entries(stored.records)) {
    const migrated = stored.format === 'idle-clicker-state'
      ? {
          coins: state.coins,
          clickLevel: state.clickLevel,
          coinsPerClick: state.coinsPerClick,
          clickCost: state.clickCost,
          autoLevel: state.idleLevel,
          coinsPerSecond: state.coinsPerSecond,
          autoCost: state.idleCost,
        }
      : state;
    if (!validState(migrated)) {
      throw new CanvasError('corrupt_storage', 'The saved game state is corrupt.');
    }
    records.set(instanceId, migrated);
  }
  return records;
}

async function saveStates() {
  await fsp.mkdir(dataDir, { recursive: true });
  const document = {
    format: 'idle-fantasia-state',
    version: 1,
    records: Object.fromEntries(states),
  };
  const temporary = path.join(
    dataDir,
    `.state-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`
  );
  await fsp.writeFile(temporary, JSON.stringify(document), 'utf8');
  await fsp.rename(temporary, stateFile);
}

function getState(instanceId) {
  if (!states.has(instanceId)) states.set(instanceId, freshState());
  return states.get(instanceId);
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

function startServer(instanceId) {
  if (servers.has(instanceId)) return servers.get(instanceId);

  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      if (request.method === 'GET' && url.pathname === '/') {
        response.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        response.end(gameHtml);
        return;
      }
      if (request.method === 'GET' && url.pathname === '/state') {
        sendJson(response, 200, getState(instanceId));
        return;
      }
      if (request.method !== 'POST') {
        sendJson(response, 404, { error: 'Not found' });
        return;
      }

      const state = getState(instanceId);
      if (url.pathname === '/click') {
        state.coins += state.coinsPerClick;
      } else if (url.pathname === '/buy-click') {
        if (state.coins < state.clickCost) {
          sendJson(response, 400, { error: 'Not enough coins.' });
          return;
        }
        state.coins -= state.clickCost;
        state.clickLevel += 1;
        state.coinsPerClick += 1;
        state.clickCost = Math.ceil(state.clickCost * 1.65);
      } else if (url.pathname === '/buy-auto') {
        if (state.coins < state.autoCost) {
          sendJson(response, 400, { error: 'Not enough coins.' });
          return;
        }
        state.coins -= state.autoCost;
        state.autoLevel += 1;
        state.coinsPerSecond += 1;
        state.autoCost = Math.ceil(state.autoCost * 1.75);
      } else if (url.pathname === '/reset') {
        states.set(instanceId, freshState());
      } else {
        sendJson(response, 404, { error: 'Not found' });
        return;
      }

      await saveStates();
      sendJson(response, 200, getState(instanceId));
    } catch {
      sendJson(response, 500, { error: 'Could not save the game state.' });
    }
  });

  server.listen(0, '127.0.0.1');
  servers.set(instanceId, server);
  return server;
}

async function open({ instanceId }) {
  const server = startServer(instanceId);
  if (!server.listening) {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
  }
  return `http://127.0.0.1:${server.address().port}/`;
}

async function actionClick(instanceId) {
  const state = getState(instanceId);
  state.coins += state.coinsPerClick;
  await saveStates();
  return { coins: state.coins, coinsPerClick: state.coinsPerClick };
}

async function buyClick(instanceId) {
  const state = getState(instanceId);
  if (state.coins < state.clickCost) {
    throw new CanvasError('insufficient_coins', 'Not enough coins.');
  }
  state.coins -= state.clickCost;
  state.clickLevel += 1;
  state.coinsPerClick += 1;
  state.clickCost = Math.ceil(state.clickCost * 1.65);
  await saveStates();
  return state;
}

async function buyAuto(instanceId) {
  const state = getState(instanceId);
  if (state.coins < state.autoCost) {
    throw new CanvasError('insufficient_coins', 'Not enough coins.');
  }
  state.coins -= state.autoCost;
  state.autoLevel += 1;
  state.coinsPerSecond += 1;
  state.autoCost = Math.ceil(state.autoCost * 1.75);
  await saveStates();
  return state;
}

async function resetGame(instanceId) {
  states.set(instanceId, freshState());
  await saveStates();
  return getState(instanceId);
}

for (const [instanceId, state] of await loadState()) {
  states.set(instanceId, state);
}

setInterval(() => {
  for (const state of states.values()) {
    if (state.coinsPerSecond > 0) state.coins += state.coinsPerSecond;
  }
  if (states.size > 0) saveStates().catch(() => {});
}, 1000);

const actionHandlers = {
  click: async ({ instanceId }) => actionClick(instanceId),
  buy_click_upgrade: async ({ instanceId }) => buyClick(instanceId),
  buy_auto_upgrade: async ({ instanceId }) => buyAuto(instanceId),
  reset_game: async ({ instanceId }) => resetGame(instanceId),
};

await joinSession({
  canvases: declaration.canvases.map(canvas => createCanvas({
    ...canvas,
    actions: canvas.actions?.map(action => ({
      ...action,
      handler: actionHandlers[action.name],
    })),
    open,
    onClose: async ({ instanceId }) => {
      const server = servers.get(instanceId);
      if (server) {
        await new Promise(resolve => server.close(resolve));
        servers.delete(instanceId);
      }
    },
  })),
});
=======
 const STORAGE_KEY = "idleFantasiaSave";
    const canvas = document.getElementById("gameCanvas");
    const context = canvas.getContext("2d");
    let coins = 0;
    let CoinsPerclick = 1;

    try {
      const saved = Number.parseInt(localStorage.getItem(STORAGE_KEY), 10);
      if (Number.isFinite(saved) && saved >= 0) coins = saved;
    } catch (error) {
      console.error("Could not load the saved game.", error);
    }

    function save() {
      localStorage.setItem(STORAGE_KEY, String(coins));
    }

    function draw() {
      document.getElementById("coinCount").textContent = String(coins);

      context.clearRect(0, 0, canvas.width, canvas.height);
      const gradient = context.createRadialGradient(450, 260, 40, 450, 260, 300);
      gradient.addColorStop(0, "#7657d6");
      gradient.addColorStop(1, "#16082f");
      context.fillStyle = gradient;
      context.fillRect(0, 0, canvas.width, canvas.height);

      context.beginPath();
      context.arc(450, 260, 116, 0, Math.PI * 2);
      context.fillStyle = "#f3b82d";
      context.shadowColor = "rgba(255, 211, 106, .8)";
      context.shadowBlur = 28;
      context.fill();
      context.shadowBlur = 0;

   

  
    }

    function earnCoin() {
      coins += CoinsPerclick;
      save();
      draw();
    }

    canvas.addEventListener("click", (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * canvas.width / rect.width;
      const y = (event.clientY - rect.top) * canvas.height / rect.height;
      if (Math.hypot(x - 450, y - 260) <= 116) earnCoin();
    });

    canvas.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        earnCoin();
      }
    });

    document.getElementById("resetButton").addEventListener("click", () => {
      coins = 0;
      save();
      draw();
    });

    draw();
>>>>>>> af7dfc7260e8791f166a5f5be3b51c7fab5803c8
