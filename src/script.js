const STORAGE_KEY = "idleFantasiaSave";
const gameView = document.querySelector(".game");
const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const coinCountElement = document.getElementById("coinCount");
const popup = document.getElementById("Popup");
const settingsPanel = document.getElementById("settingsPanel");
const autoClickerButton = document.getElementById("autoClicker");
const moreClickValueButton = document.getElementById("moreClickValue");
const critButton = document.getElementById("CritValue");
const weakPointsButton = document.getElementById("WeakPoints");
const KiehkuraPointsButton = document.getElementById("KiehkuraPoints");
const moneyBonusStatus = document.getElementById("moneyBonusStatus");

let coins = 0;
let autoClickerCost = 45;
let autoClickerCount = 0;
let moreClickValueCost = 45;
let moreClickValuePurchases = 0;
let critCount = 0;
let critCost = 100;
let weakPointsCost = 400;
let weakPointsCount = 0;
let autoClickTimer = null;
let weakPointSpawnTimer = null;
let moneyBonusUntil = 0;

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
// Määritä pelialueen leveys ja korkeus
const upgradeSquares = [];
const weakPoints = [];

// Määritä kolikoiden symbolin sijainti ja säde
const coinRadius = 116;
const coinCenterX = canvas.width - coinRadius - 28;
const coinCenterY = canvas.height - coinRadius - 28;

function getIncomeMultiplier() {
  return Date.now() < moneyBonusUntil ? 1.25 : 1;
}

function getGameAreaWidth() {
  const panelWidth = canvas.width <= 700
    ? Math.max(0, canvas.width - 160)
    : Math.max(230, Math.min(340, canvas.width * 0.32 - 24));
  return Math.max(upgradeSquareSize, canvas.width - panelWidth - 24);
}

function getSavedNumber(savedGame, key, fallback) {
  const value = savedGame[key];
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : fallback;
}

// Lataa tallennettu pelitila paikallisesta tallennustilasta.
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

    coins = getSavedNumber(savedGame, "coins", coins);
    autoClickerCost = getSavedNumber(savedGame, "autoClickerCost", autoClickerCost);
    autoClickerCount = Math.floor(getSavedNumber(savedGame, "autoClickerCount", autoClickerCount));
    moreClickValueCost = getSavedNumber(savedGame, "moreClickValueCost", moreClickValueCost);
    moreClickValuePurchases = Math.floor(getSavedNumber(savedGame, "moreClickValuePurchases", moreClickValuePurchases));
    critCost = getSavedNumber(savedGame, "critCost", critCost);
    critCount = Math.floor(getSavedNumber(savedGame, "critCount", critCount));
    weakPointsCost = getSavedNumber(savedGame, "weakPointsCost", weakPointsCost);
    weakPointsCount = Math.floor(getSavedNumber(savedGame, "weakPointsCount", weakPointsCount));

    boughtUpgrades.autoClicker = autoClickerCount;
    boughtUpgrades.moreClickValue = moreClickValuePurchases;
    boughtUpgrades.crit = critCount;
    boughtUpgrades.weakPoints = weakPointsCount;

    if (Array.isArray(savedGame.upgradeSquares)) {
      for (const square of savedGame.upgradeSquares) {
        const upgrade = square && upgradeSquareColors[square.upgrade]
          ? square.upgrade
          : Object.keys(upgradeSquareColors).find((key) => square && upgradeSquareColors[key] === square.color);
        if (
          square &&
          Number.isFinite(square.x) &&
          square.x >= 0 &&
          square.x <= canvas.width - upgradeSquareSize &&
          upgrade
        ) {
          upgradeSquares.push({
            x: square.x,
            color: upgradeSquareColors[upgrade],
            upgrade
          });
        }
      }
    } else {
      const savedCounts = {
        autoClicker: autoClickerCount,
        moreClickValue: moreClickValuePurchases,
        crit: critCount,
        weakPoints: weakPointsCount
      };
      for (const [upgrade, count] of Object.entries(savedCounts)) {
        for (let index = 0; index < count; index++) {
          const x = Math.floor(Math.random() * (getGameAreaWidth() - upgradeSquareSize + 1));
          upgradeSquares.push({ x, color: upgradeSquareColors[upgrade], upgrade });
        }
      }
    }
  } catch (error) {
    console.error("Could not load the saved game.", error);
  }
}

// Tallenna kolikot, päivitykset ja niiden ruudut.
function saveGameState() {
  const gameSave = {
    coins,
    autoClickerCost,
    autoClickerCount,
    moreClickValueCost,
    moreClickValuePurchases,
    critCost,
    critCount,
    weakPointsCost,
    weakPointsCount,
    upgradeSquares: upgradeSquares.map(({ x, upgrade }) => ({ x, upgrade }))
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameSave));
  } catch (error) {
    console.error("Could not save the game.", error);
  }
}

loadGameState();






// kolikoiden laskenta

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

function getWeakPointReward() {
  const normalClickReward = getCoinsPerClick();
  const baseReward = 15 + normalClickReward * 1.5;
  const reward = baseReward + weakPointsCount * (10 + normalClickReward * 0.1);
  return reward * (Math.random() < getCritChance() ? 2 : 1);
}

function spawnWeakPoint() {
  const gameAreaWidth = Math.max(weakPointRadius * 2, getGameAreaWidth());
  const minY = Math.min(96, canvas.height / 4);
  const maxY = Math.max(minY + weakPointRadius, canvas.height - 110);
  const point = {
    x: weakPointRadius + Math.random() * (gameAreaWidth - weakPointRadius * 2),
    y: minY + Math.random() * (maxY - minY),
    expirationTimer: null
  };
  point.expirationTimer = window.setTimeout(() => {
    const index = weakPoints.indexOf(point);
    if (index === -1) return;
    weakPoints.splice(index, 1);
    draw();
  }, weakPointLifetime);
  weakPoints.push(point);
}

function startWeakPointSpawner() {
  if (weakPointSpawnTimer !== null || weakPointsCount === 0) return;
  weakPointSpawnTimer = window.setInterval(() => {
    for (let index = 0; index < Math.ceil(weakPointsCount / 2); index++) {
      spawnWeakPoint();
    }
    draw();
  }, weakPointSpawnInterval);
}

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
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}





// Piirrä kolikoiden symboli ja päivitä käyttöliittymä
function updateStatus() {
  coinCountElement.textContent = String(Number(coins.toFixed(2)));
  const bonusTimeLeft = Math.max(0, moneyBonusUntil - Date.now());
  moneyBonusStatus.textContent = bonusTimeLeft > 0
    ? `(+25% raha: ${(bonusTimeLeft / 1000).toFixed(1)} s)`
    : "";
}

function draw() {
  updateStatus();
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
    context.lineWidth = 3;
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
  const gameAreaWidth = Math.floor(getGameAreaWidth());
  const x = Math.floor(Math.random() * (gameAreaWidth - upgradeSquareSize + 1));
  upgradeSquares.push({ x, color, upgrade });
}

// Näytä kolikoiden popup
function showCoinPopup(amount, x, y) {
  const coinPopup = document.createElement("span");
  coinPopup.className = "coin-popup";
  coinPopup.textContent = `+${amount}`;
  coinPopup.setAttribute("aria-hidden", "true");
  const bounds = gameView.getBoundingClientRect();
  coinPopup.style.left = `${x - bounds.left + 12}px`;
  coinPopup.style.top = `${y - bounds.top - 18}px`;
  coinPopup.addEventListener("animationend", () => coinPopup.remove(), { once: true });
  gameView.appendChild(coinPopup);
}
// Lisää kolikoita ja näytä popup
function earnCoins(amount, x, y) {
  const adjustedAmount = Math.round(amount * getIncomeMultiplier() * 100) / 100;
  coins = Math.round((coins + adjustedAmount) * 100) / 100;
  saveGameState();
  draw();
  showCoinPopup(adjustedAmount, x, y);
}
// Tarkista, onko hiiren osoitin symbolin päällä
function isOverSymbol(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  return Math.hypot(x - coinCenterX, y - coinCenterY) <= coinRadius;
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
    const x = rect.left + coinCenterX * rect.width / canvas.width;
    const y = rect.top + coinCenterY * rect.height / canvas.height;
    earnCoins(getCoinsForClicks(autoClickerCount), x, y);
  }, 1000);
}

// Lisää valikon avausnappi
document.getElementById("menuButton").addEventListener("click", () => {
  popup.hidden = !popup.hidden;
  settingsPanel.hidden = true;
  document.getElementById("menuButton").setAttribute("aria-expanded", String(!popup.hidden));
  document.getElementById("settingsButton").setAttribute("aria-expanded", "false");
});

document.getElementById("settingsButton").addEventListener("click", () => {
  settingsPanel.hidden = !settingsPanel.hidden;
  popup.hidden = true;
  document.getElementById("settingsButton").setAttribute("aria-expanded", String(!settingsPanel.hidden));
  document.getElementById("menuButton").setAttribute("aria-expanded", "false");
});









// hiiren liikkeen ja klikkauksen kuuntelijat

// Lisää hiiren klikkauksen kuuntelija
canvas.addEventListener("click", (event) => {
  const position = getCanvasPosition(event);
  if (!position) return;

  const weakPointIndex = weakPoints.findIndex((point) =>
    Math.hypot(position.x - point.x, position.y - point.y) <= weakPointRadius
  );
  if (weakPointIndex !== -1) {
    const [point] = weakPoints.splice(weakPointIndex, 1);
    window.clearTimeout(point.expirationTimer);
    earnCoins(getWeakPointReward(), event.clientX, event.clientY);
    return;
  }

  if (isOverSymbol(event)) {
    earnCoins(getCoinsForClicks(1), event.clientX, event.clientY);
  }
});







/// päivitykset ///

// Lisää auto-clicker
autoClickerButton.addEventListener("click", () => {
  if (coins < autoClickerCost) return;

  coins -= autoClickerCost;
  autoClickerCount++;
  UpgradeBuildings("autoClicker");
  autoClickerCost *= 3;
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

// nollaus
document.getElementById("resetButton").addEventListener("click", () => {
  stopAutoClicker();
  clearWeakPoints();
  coins = 0;
  autoClickerCost = 45;
  autoClickerCount = 0;
  moreClickValueCost = 45;
  moreClickValuePurchases = 0;
  critCost = 100;
  critCount = 0;
  weakPointsCost = 400;
  weakPointsCount = 0;
// Tyhjennä ostetut päivitykset ja nollaa tila
  boughtUpgrades.autoClicker = 0;
  boughtUpgrades.moreClickValue = 0;
  boughtUpgrades.crit = 0;
  boughtUpgrades.weakPoints = 0;
  upgradeSquares.length = 0;
  saveGameState();
  draw();
});



startAutoClicker();
startWeakPointSpawner();
draw();
