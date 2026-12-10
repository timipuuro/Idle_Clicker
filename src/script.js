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
const autoClickerImage = new Image();
autoClickerImage.src = "../stuff/Mauno.png";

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
const upgradeSquareSize = 80;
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
let autoClickerAnimationFrame = null;
const autoClickerImageCrop = { x: 56, y: 112, width: 41, height: 38 };

// Määritä kolikoiden symbolin sijainti ja säde
let coinRadius = 116;
let coinCenterX = canvas.width * 0.38;
let coinCenterY = canvas.height * 0.54;

function getGameAreaWidth() {
  const panelWidth = canvas.width <= 700
    ? Math.min(300, canvas.width - 160)
    : Math.max(230, Math.min(340, canvas.width * 0.32 - 24));
  return Math.max(upgradeSquareSize, Math.min(canvas.width * 0.68, canvas.width - panelWidth - 24));
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(bounds.width));
  canvas.height = Math.max(1, Math.round(bounds.height));
  coinRadius = Math.min(116, canvas.width * 0.12, canvas.height * 0.23);
  coinCenterX = Math.max(
    coinRadius,
    Math.min(canvas.width * 0.38, getGameAreaWidth() - coinRadius)
  );
  coinCenterY = canvas.height * 0.54;
  draw();
}
// Lataa tallennettu pelitila paikallisesta tallennustilasta
try {
  const saved = Number.parseFloat(localStorage.getItem(STORAGE_KEY));
  if (Number.isFinite(saved) && saved >= 0) coins = saved;
} catch (error) {
  console.error("Could not load the saved game.", error);
}
// Tallenna kolikoiden määrä paikalliseen tallennustilaan
function saveGameState() {
  localStorage.setItem(STORAGE_KEY, String(coins));
}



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
    const y = canvas.height - upgradeSquareSize;
    if (square.upgrade === "autoClicker") {
      if (autoClickerImage.complete && autoClickerImage.naturalWidth > 0) {
        context.drawImage(
          autoClickerImage,
          autoClickerImageCrop.x,
          autoClickerImageCrop.y,
          autoClickerImageCrop.width,
          autoClickerImageCrop.height,
          square.x,
          y,
          upgradeSquareSize,
          upgradeSquareSize
        );
      }
    } else {
      context.fillStyle = square.color;
      context.fillRect(square.x, y, upgradeSquareSize, upgradeSquareSize);
    }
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
autoClickerImage.addEventListener("load", draw);
autoClickerImage.addEventListener("error", () => {
  console.error("Could not load the auto-clicker image.");
});

function animateAutoClickers() {
  if (autoClickerAnimationFrame !== null) return;

  const animate = () => {
    if (!upgradeSquares.some((square) => square.upgrade === "autoClicker")) {
      autoClickerAnimationFrame = null;
      return;
    }

    draw();
    autoClickerAnimationFrame = window.requestAnimationFrame(animate);
  };

  autoClickerAnimationFrame = window.requestAnimationFrame(animate);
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
  if (upgrade === "autoClicker") animateAutoClickers();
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
  coins = Math.round((coins + amount) * 100) / 100;
  saveGameState();
  draw();
  showCoinPopup(amount, x, y);
}
// Luo Weak Pointin satunnaiseen sijaintiin
function spawnWeakPoint() {
  const gameAreaWidth = Math.max(weakPointRadius * 2, getGameAreaWidth());
  const minY = Math.min(96, canvas.height / 4);
  const maxY = Math.max(minY + weakPointRadius, canvas.height - 110);
  const point = {
    x: weakPointRadius + Math.random() * (gameAreaWidth - weakPointRadius * 2),
    y: minY + Math.random() * (maxY - minY),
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







/// päivitykset ///

// Lisää auto-clicker
autoClickerButton.addEventListener("click", () => {
  if (coins < autoClickerCost) return;

  coins -= autoClickerCost;
  autoClickerCount++;
  UpgradeBuildings("autoClicker");
  autoClickerCost *= 2;
  saveGameState();
  draw();
  startAutoClicker();
  if (hoveringSymbol) startAutoClicker();
});
// Lisää klikkauksen arvoa
moreClickValueButton.addEventListener("click", () => {
  if (coins < moreClickValueCost) return;

  coins -= moreClickValueCost;
  moreClickValuePurchases++;
  UpgradeBuildings("moreClickValue");
  moreClickValueCost *= 2;
  saveGameState();
  draw();
});
// Lisää Crit-päivitys
critButton.addEventListener("click", () => {
  if (coins < critCost) return;

  coins -= critCost;
  critCount++;
  UpgradeBuildings("crit");
  
  critCost *= 2;
  saveGameState();
  draw();
});
// Lisää Weak Points -päivitys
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
  autoClickerCost = 10;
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
  hoveringSymbol = false;
  saveGameState();
  draw();
});

draw();


window.addEventListener("resize", resizeCanvas);
resizeCanvas();
