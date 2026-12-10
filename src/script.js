const STORAGE_KEY = "idleFantasiaSave";
const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const coinCountElement = document.getElementById("coinCount");
const popup = document.getElementById("Popup");
const autoClickerButton = document.getElementById("autoClicker");
const moreClickValueButton = document.getElementById("moreClickValue");
const critButton = document.getElementById("CritValue");
const weakPointsButton = document.getElementById("WeakPoints");

let coins = 0;
let autoClickerCost = 10;
let autoClickerCount = 0;
let moreClickValueCost = 45;
let moreClickValuePurchases = 0;
let critCount = 0;
let critCost = 100;
let weakPointsCost = 400;
let weakPointsCount = 0;
let hoveringSymbol = false;
let autoClickTimer = null;
let weakPointSpawnTimer = null;
let pointerX = 0;
let pointerY = 0;

const boughtUpgrades = {
  "autoClicker": 0,
  "moreClickValue": 0,
  "crit": 0,
  "weakPoints": 0
};
const upgradeSquareSize = 40;
const weakPointRadius = 18;
const weakPointLifetime = 3000;
const weakPointSpawnInterval = 5000;
const upgradeSquareColors = {
  "autoClicker": "#54d6ff",
  "moreClickValue": "#ff6bd6",
  "crit": "#ff4d4d",
  "weakPoints": "#82ff6b"
};
const upgradeSquares = [];
const weakPoints = [];

// Määritä kolikoiden symbolin sijainti ja säde
const coinRadius = 116;
const coinCenterX = canvas.width - coinRadius - 28;
const coinCenterY = canvas.height - coinRadius - 28;
function loadGameState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return;

    const savedGame = JSON.parse(stored);
    if (typeof savedGame === "number") {
      if (Number.isFinite(savedGame) && savedGame >= 0) coins = savedGame;
      return;
    }
    if (!savedGame || typeof savedGame !== "object" || Array.isArray(savedGame)) return;

    const getSavedValue = (key, fallback) => {
      const value = savedGame[key];
      return typeof value === "number" && Number.isFinite(value) && value >= 0
        ? value
        : fallback;
    };

    coins = getSavedValue("coins", coins);
    autoClickerCost = getSavedValue("autoClickerCost", autoClickerCost);
    autoClickerCount = Math.floor(getSavedValue("autoClickerCount", autoClickerCount));
    moreClickValueCost = getSavedValue("moreClickValueCost", moreClickValueCost);
    moreClickValuePurchases = Math.floor(getSavedValue("moreClickValuePurchases", moreClickValuePurchases));
    critCount = Math.floor(getSavedValue("critCount", critCount));
    critCost = getSavedValue("critCost", critCost);
    weakPointsCost = getSavedValue("weakPointsCost", weakPointsCost);
    weakPointsCount = Math.floor(getSavedValue("weakPointsCount", weakPointsCount));
    boughtUpgrades.autoClicker = autoClickerCount;
    boughtUpgrades.moreClickValue = moreClickValuePurchases;
    boughtUpgrades.crit = critCount;
    boughtUpgrades.weakPoints = weakPointsCount;

    if (Array.isArray(savedGame.upgradeSquares)) {
      upgradeSquares.length = 0;
      for (const square of savedGame.upgradeSquares) {
        if (
          square &&
          Number.isFinite(square.x) &&
          square.x >= 0 &&
          square.x <= canvas.width - upgradeSquareSize &&
          Object.values(upgradeSquareColors).includes(square.color)
        ) {
          upgradeSquares.push({ x: square.x, color: square.color });
        }
      }
    }
  } catch (error) {
    console.error("Could not load the saved game.", error);
  }
}

function saveGameState() {
  const gameSave = {
    coins,
    autoClickerCost,
    autoClickerCount,
    moreClickValueCost,
    moreClickValuePurchases,
    critCount,
    critCost,
    weakPointsCost,
    weakPointsCount,
    boughtUpgrades,
    upgradeSquares: upgradeSquares.map(({ x, color }) => ({ x, color }))
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameSave));
  } catch (error) {
    console.error("Could not save the game.", error);
  }
}

loadGameState();



//     kolikoiden laskenta     //

// Laske kolikoiden määrä per klikkaus
function getCoinsPerClick() {
  const flatBonus = moreClickValuePurchases * 5;
  const percentageBonus = moreClickValuePurchases * 0.05;
  
  return Math.round((1 + flatBonus) * (1 + percentageBonus) * 100) / 100;
}

function getCritChance() {
  return Math.min(critCount * 0.025, 1);
}

// Laske kolikoiden määrä useammalle klikkaukselle
function getCoinsForClicks(clickCount) {
  const coinsPerClick = getCoinsPerClick();
  const critChance = getCritChance();
  let earnings = 0;

  for (let click = 0; click < clickCount; click++) {
    earnings += coinsPerClick * (Math.random() < critChance ? 2 : 1);
  }

  return earnings;
}
// Weak Pointin palkinnon laskenta
function getWeakPointReward() {
  const baseReward = 15 + getCoinsPerClick() * 1.5;
  const rewardBeforeCrit = baseReward * (1 + weakPointsCount * 0.1) + weakPointsCount * 10;
  return rewardBeforeCrit * (Math.random() < getCritChance() ? 2 : 1);
}






// Piirrä kolikoiden symboli ja päivitä käyttöliittymä
function draw() {
  coinCountElement.textContent = String(Number(coins.toFixed(2)));
  autoClickerButton.textContent = `Auto-clicker: ${autoClickerCost} (${autoClickerCount})`;
  moreClickValueButton.textContent = `PV • MoreClickValue: ${moreClickValueCost}`;
  critButton.textContent = `PV • Crit: ${critCost} (${critCount})`;
  weakPointsButton.textContent = `PV • Weak Points: ${weakPointsCost} (${weakPointsCount})`;

  context.clearRect(0, 0, canvas.width, canvas.height);


  context.beginPath();
  context.arc(coinCenterX, coinCenterY, coinRadius, 0, Math.PI * 2);
  context.fillStyle = "#f3b82d";
  context.shadowColor = "rgba(255, 211, 106, .8)";
  context.shadowBlur = 28;
  context.fill();
  context.shadowBlur = 0;

  for (const square of upgradeSquares) {
    context.fillStyle = square.color;
    context.fillRect(square.x, canvas.height - upgradeSquareSize, upgradeSquareSize, upgradeSquareSize);
  }

  for (const point of weakPoints) {
    context.beginPath();
    context.arc(point.x, point.y, weakPointRadius, 0, Math.PI * 2);
    context.fillStyle = upgradeSquareColors.weakPoints;
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = "#ffffff";
    context.stroke();
  }
}
// Lisää ostetun päivityksen neliö
function UpgradeBuildings(upgrade) {
  const color = upgradeSquareColors[upgrade];
  if (!color) return;
// Lisää neliö satunnaiseen x-koordinaattiin
  boughtUpgrades[upgrade]++;
  const x = Math.floor(Math.random() * (canvas.width - upgradeSquareSize + 1));
  upgradeSquares.push({ x, color });
}

// Näytä kolikoiden popup
function showCoinPopup(amount, x, y) {
  const coinPopup = document.createElement("span");
  coinPopup.className = "coin-popup";
  coinPopup.textContent = `+${amount}`;
  coinPopup.setAttribute("aria-hidden", "true");
  coinPopup.style.left = `${x + 12}px`;
  coinPopup.style.top = `${y - 18}px`;
  coinPopup.addEventListener("animationend", () => coinPopup.remove(), { once: true });
  document.body.appendChild(coinPopup);
}
// Lisää kolikoita ja näytä popup
function earnCoins(amount, x, y) {
  coins = Math.round((coins + amount) * 100) / 100;
  saveGameState();
  draw();
  showCoinPopup(amount, x, y);
}
// Luo Weak Pointin satunnaiseen sijaintiin
function spawnWeakPoint() {
  const point = {
    x: weakPointRadius + Math.random() * (canvas.width - weakPointRadius * 2),
    y: weakPointRadius + Math.random() * (canvas.height - weakPointRadius * 2),
    expirationTimer: null,
  };
  point.expirationTimer = window.setTimeout(() => {
    const index = weakPoints.indexOf(point);
    if (index === -1) return;

    weakPoints.splice(index, 1);
    draw();
  }, weakPointLifetime);
  weakPoints.push(point);
}
// Käynnistä Weak Points -spawnin ajastin, jos se ei ole jo käynnissä
function startWeakPointSpawner() {
  if (weakPointSpawnTimer !== null) return;

  weakPointSpawnTimer = window.setInterval(() => {
    const pointsToSpawn = Math.ceil(weakPointsCount / 2);
    for (let index = 0; index < pointsToSpawn; index++) {
      spawnWeakPoint();
    }
    draw();
  }, weakPointSpawnInterval);
}
// Pysäytä Weak Points -spawnin ajastin ja poista kaikki spawnatut Weak Pointsit
function clearWeakPoints() {
  if (weakPointSpawnTimer !== null) {
    window.clearInterval(weakPointSpawnTimer);
    weakPointSpawnTimer = null;
  }
  for (const point of weakPoints) {
    window.clearTimeout(point.expirationTimer);
  }
  weakPoints.length = 0;
}

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;

  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height,
  };
}

// Tarkista, onko hiiren osoitin symbolin päällä
function isOverSymbol(event) {
  const position = getCanvasPosition(event);
  return position !== null &&
    Math.hypot(position.x - coinCenterX, position.y - coinCenterY) <= coinRadius;
}
// Lopeta auto-clicker, jos se on käynnissä
function stopAutoClicker() {
  if (autoClickTimer !== null) {
    window.clearInterval(autoClickTimer);
    autoClickTimer = null;
  }
}

// Käynnistä auto-clicker, jos se ei ole jo käynnissä
function startAutoClicker() {
  if (autoClickTimer !== null || autoClickerCount === 0) return;

  autoClickTimer = window.setInterval(() => {
    const rect = canvas.getBoundingClientRect();
    const popupX = rect.left + (coinCenterX / canvas.width) * rect.width;
    const popupY = rect.top + (coinCenterY / canvas.height) * rect.height;
    earnCoins(getCoinsForClicks(autoClickerCount), popupX, popupY);
  }, 1000);
}

// Lisää valikon avausnappi
document.getElementById("menuButton").addEventListener("click", () => {
  popup.hidden = !popup.hidden;
});


// Lisää hiiren liikkeen kuuntelija
canvas.addEventListener("pointermove", (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
  hoveringSymbol = isOverSymbol(event);
});

// Lisää hiiren poistumisen kuuntelija
canvas.addEventListener("pointerleave", () => {
  hoveringSymbol = false;
});


// Lisää hiiren klikkauksen kuuntelija
canvas.addEventListener("click", (event) => {
  const position = getCanvasPosition(event);
  if (position === null) return;

  for (let index = weakPoints.length - 1; index >= 0; index--) {
    const point = weakPoints[index];
    if (Math.hypot(position.x - point.x, position.y - point.y) <= weakPointRadius) {
      weakPoints.splice(index, 1);
      window.clearTimeout(point.expirationTimer);
      earnCoins(getWeakPointReward(), event.clientX, event.clientY);
      return;
    }
  }

  if (Math.hypot(position.x - coinCenterX, position.y - coinCenterY) <= coinRadius) {
    earnCoins(getCoinsForClicks(1), event.clientX, event.clientY);
  }
});



autoClickerButton.addEventListener("click", () => {
  if (coins < autoClickerCost) return;

  coins -= autoClickerCost;
  autoClickerCount++;
  UpgradeBuildings("autoClicker");
  autoClickerCost *= 2;
  saveGameState();
  draw();
  startAutoClicker();
});

moreClickValueButton.addEventListener("click", () => {
  if (coins < moreClickValueCost) return;

  coins -= moreClickValueCost;
  moreClickValuePurchases++;
  UpgradeBuildings("moreClickValue");
  moreClickValueCost *= 2;
  saveGameState();
  draw();
});

critButton.addEventListener("click", () => {
  if (coins < critCost) return;

  coins -= critCost;
  critCount++;
  UpgradeBuildings("crit");
  
  critCost *= 2;
  saveGameState();
  draw();
});

weakPointsButton.addEventListener("click", () => {
  if (coins < weakPointsCost) return;

  coins -= weakPointsCost;
  weakPointsCount++;
  UpgradeBuildings("weakPoints");
  weakPointsCost *= 2;
  saveGameState();
  draw();
  startWeakPointSpawner();
});

document.getElementById("resetButton").addEventListener("click", () => {
  stopAutoClicker();
  clearWeakPoints();
  coins = 0;
  autoClickerCost = 10;
  autoClickerCount = 0;
  moreClickValueCost = 45;
  moreClickValuePurchases = 0;
  critCost = 100;
  critCount = 0;
  weakPointsCost = 400;
  weakPointsCount = 0;

  boughtUpgrades.autoClicker = 0;
  boughtUpgrades.moreClickValue = 0;
  boughtUpgrades.crit = 0;
  boughtUpgrades.weakPoints = 0;
  upgradeSquares.length = 0;
  hoveringSymbol = false;
  upgradeSquareColors;
  saveGameState();
  draw();
});

draw();
startAutoClicker();
if (weakPointsCount > 0) startWeakPointSpawner();