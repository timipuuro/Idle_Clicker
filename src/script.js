const STORAGE_KEY = "idleFantasiaSave";
const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

let coins = 0;
let autoClickerCost = 10;
let autoClickerCount = 0;
let multiplierCost = 10;
let multiplier = 5;
let critValue = 10;
let weakPoints = 10;
let hoveringSymbol = false;
let autoClickTimer = null;


const popup = document.getElementById("Popup");
const speedInput = document.getElementById("speed");
const clickTypeSelect = document.getElementById("clicktype");

document.getElementById("menuButton").addEventListener("click", () => {
  popup.hidden = !popup.hidden;
});


function loadGameState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    if (!saved.startsWith("{")) {
      const legacyCoins = Number.parseInt(saved, 10);
      if (Number.isFinite(legacyCoins) && legacyCoins >= 0) coins = legacyCoins;
      return;
    }

    const state = JSON.parse(saved);
    const savedCoins = Number(state.coins);
    const savedAutoClickerCost = Number(state.autoClickerCost);
    const savedAutoClickerCount = Number(state.autoClickerCount);
    const savedMultiplierCost = Number(state.multiplierCost);
    const savedMultiplier = Number(state.multiplier);

    coins = Number.isFinite(savedCoins) && savedCoins >= 0 ? savedCoins : 0;
    autoClickerCost = Number.isFinite(savedAutoClickerCost) && savedAutoClickerCost >= 10
      ? savedAutoClickerCost : 10;
    autoClickerCount = Number.isFinite(savedAutoClickerCount) && savedAutoClickerCount >= 0
      ? savedAutoClickerCount : 0;
    multiplierCost = Number.isFinite(savedMultiplierCost) && savedMultiplierCost >= 10
      ? savedMultiplierCost : 10;
    multiplier = Number.isFinite(savedMultiplier) && savedMultiplier >= 1
      ? savedMultiplier : 1;
  } catch (error) {
    console.error("Could not load the saved game.", error);
  }
}

function saveGameState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    coins,
    autoClickerCost,
    autoClickerCount,
    multiplierCost,
    multiplier
  }));
}

function draw() {
  document.getElementById("coinCount").textContent = String(coins);
  document.getElementById("autoClicker").textContent =
    `Auto-clicker: ${autoClickerCost} (${autoClickerCount})`;
  document.getElementById("multiplier").textContent =
    `Multiplier: ${multiplierCost} (x${multiplier})`;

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

  context.beginPath();
  context.arc(450, 260, 76, 0, Math.PI * 2);
  context.fillStyle = "#fff0a6";
  context.fill();

  context.fillStyle = "#5a3917";
  context.font = "700 48px Segoe UI";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("+", 450, 260);
}

function earnCoins(amount = multiplier) {
  coins += amount;
  saveGameState();
  draw();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}

function isOverSymbol(event) {
  const point = canvasPoint(event);
  return Math.hypot(point.x - 450, point.y - 260) <= 116;
}

function startAutoClicker() {
  if (autoClickTimer !== null) return;

  autoClickTimer = window.setInterval(() => {
    if (hoveringSymbol && autoClickerCount > 0) {
      const clicks = clickTypeSelect.value === "double" ? 2 : 1;
      earnCoins(autoClickerCount * multiplier * clicks);
    }
  }, 1000 / getAutoClickSpeed());
}

function getAutoClickSpeed() {
  const requestedSpeed = Number(speedInput.value);
  if (!Number.isFinite(requestedSpeed)) return 10;
  return Math.max(1, Math.min(100, requestedSpeed));
}

function stopAutoClicker() {
  if (autoClickTimer !== null) {
    window.clearInterval(autoClickTimer);
    autoClickTimer = null;
  }
}




function restartAutoClicker() {
  if (autoClickTimer === null) return;
  stopAutoClicker();
  startAutoClicker();
}

speedInput.addEventListener("change", restartAutoClicker);
canvas.addEventListener("pointermove", (event) => {
  hoveringSymbol = isOverSymbol(event);
  if (hoveringSymbol && autoClickerCount > 0) startAutoClicker();
});

canvas.addEventListener("pointerleave", () => {
  hoveringSymbol = false;
  stopAutoClicker();
});

canvas.addEventListener("click", (event) => {
  if (isOverSymbol(event)) earnCoins();
});

canvas.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    earnCoins();
  }
});

document.getElementById("autoClicker").addEventListener("click", () => {
  if (coins < autoClickerCost) return;

  coins -= autoClickerCost;
  autoClickerCount++;
  autoClickerCost *= 2;
  saveGameState();
  draw();
  if (hoveringSymbol) startAutoClicker();
});

document.getElementById("multiplier").addEventListener("click", () => {
  if (coins < multiplierCost) return;

  coins -= multiplierCost;
  multiplier++;
  multiplierCost *= 2;
  saveGameState();
  draw();
});

document.getElementById("resetButton").addEventListener("click", () => {
  stopAutoClicker();
  coins = 0;
  autoClickerCost = 10;
  autoClickerCount = 0;
  multiplierCost = 10;
  multiplier = 1;
  hoveringSymbol = false;
  saveGameState();
  draw();
});

loadGameState();
draw();
