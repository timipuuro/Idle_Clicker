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
let weakPointsCost = 10;
let weakPointsPurchases = 0;
let autoClickTimer = null;
let weakPointTimer = null;
let weakPointTimeout = null;
let weakPoint = null;
let pointerX = 0;
let pointerY = 0;

const boughtUpgrades = {
  "autoClicker": 0,
  "moreClickValue": 0,
  "crit": 0,
  "weakPoints": 0
};
const upgradeSquareSize = 40;
const upgradeSquareColors = {
  "autoClicker": "#54d6ff",
  "moreClickValue": "#ff6bd6",
  "crit": "#ff4d4d",
  "weakPoints": "#78e08f"
};
const upgradeSquares = [];

// Määritä kolikoiden symbolin sijainti ja säde
const coinRadius = 116;
const coinCenterX = canvas.width - coinRadius - 28;
const coinCenterY = canvas.height - coinRadius - 28;
// Lataa tallennettu pelitila paikallisesta tallennustilasta
try {
  const savedValue = localStorage.getItem(STORAGE_KEY);
  if (savedValue) {
    const saved = JSON.parse(savedValue);
    if (typeof saved === "number") {
      if (Number.isFinite(saved) && saved >= 0) coins = saved;
    } else if (saved && typeof saved === "object") {
      if (Number.isFinite(saved.coins) && saved.coins >= 0) coins = saved.coins;
      if (Number.isInteger(saved.autoClickerCount) && saved.autoClickerCount >= 0) {
        autoClickerCount = saved.autoClickerCount;
      }
      if (Number.isInteger(saved.moreClickValuePurchases) && saved.moreClickValuePurchases >= 0) {
        moreClickValuePurchases = saved.moreClickValuePurchases;
      }
      if (Number.isInteger(saved.critCount) && saved.critCount >= 0) critCount = saved.critCount;
      if (Number.isInteger(saved.weakPointsPurchases) && saved.weakPointsPurchases >= 0) {
        weakPointsPurchases = saved.weakPointsPurchases;
      }
      if (Number.isFinite(saved.autoClickerCost) && saved.autoClickerCost >= 10) {
        autoClickerCost = saved.autoClickerCost;
      }
      if (Number.isFinite(saved.moreClickValueCost) && saved.moreClickValueCost >= 45) {
        moreClickValueCost = saved.moreClickValueCost;
      }
      if (Number.isFinite(saved.critCost) && saved.critCost >= 100) critCost = saved.critCost;
      if (Number.isFinite(saved.weakPointsCost) && saved.weakPointsCost >= 10) {
        weakPointsCost = saved.weakPointsCost;
      }
    }
  }
} catch (error) {
  console.error("Could not load the saved game.", error);
}
boughtUpgrades.autoClicker = 0;
boughtUpgrades.moreClickValue = 0;
boughtUpgrades.crit = 0;
boughtUpgrades.weakPoints = 0;

for (let i = 0; i < autoClickerCount; i++) {
  UpgradeBuildings("autoClicker");
}
for (let i = 0; i < moreClickValuePurchases; i++) {
  UpgradeBuildings("moreClickValue");
}
for (let i = 0; i < critCount; i++) {
  UpgradeBuildings("crit");
}
for (let i = 0; i < weakPointsPurchases; i++) {
  UpgradeBuildings("weakPoints");
}
// Tallenna kolikoiden määrä paikalliseen tallennustilaan
function saveGameState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    coins,
    autoClickerCount,
    autoClickerCost,
    moreClickValuePurchases,
    moreClickValueCost,
    critCount,
    critCost,
    weakPointsPurchases,
    weakPointsCost
  }));
}






// kolikoiden laskenta

// Laske kolikoiden määrä per klikkaus
function getCoinsPerClick() {
  const flatBonus = moreClickValuePurchases * 5;
  const percentageBonus = moreClickValuePurchases * 0.05;
  
  return Math.round((1 + flatBonus) * (1 + percentageBonus) * 100) / 100;
}


// Laske kolikoiden määrä useammalle klikkaukselle
function getCoinsForClicks(clickCount) {
  const coinsPerClick = getCoinsPerClick();
  const critChance = Math.min(critCount * 0.025, 1);
  let earnings = 0;

  for (let click = 0; click < clickCount; click++) {
    earnings += coinsPerClick * (Math.random() < critChance ? 2 : 1);
  }

  return earnings;
}






// Piirrä kolikoiden symboli ja päivitä käyttöliittymä
function draw() {
  coinCountElement.textContent = String(Number(coins.toFixed(2)));
  autoClickerButton.textContent = `Auto-clicker: ${autoClickerCost} (${autoClickerCount})`;
  moreClickValueButton.textContent = `PV • MoreClickValue: ${moreClickValueCost}`;
  critButton.textContent = `PV • Crit: ${critCost} (${critCount})`;
  weakPointsButton.textContent = `PV • Weak Points: ${weakPointsCost} (${weakPointsPurchases})`;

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

  if (weakPoint) {
    context.beginPath();
    context.arc(weakPoint.x, weakPoint.y, weakPoint.radius, 0, Math.PI * 2);
    context.fillStyle = "#78e08f";
    context.shadowColor = "rgba(120, 224, 143, .9)";
    context.shadowBlur = 18;
    context.fill();
    context.shadowBlur = 0;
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
// Tarkista, onko hiiren osoitin symbolin päällä
function isOverSymbol(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  return Math.hypot(x - coinCenterX, y - coinCenterY) <= coinRadius;
}

function isOverWeakPoint(event) {
  if (!weakPoint) return false;

  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  return Math.hypot(x - weakPoint.x, y - weakPoint.y) <= weakPoint.radius;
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
    earnCoins(getCoinsForClicks(autoClickerCount), pointerX, pointerY);
  }, 1000);
}

function removeWeakPoint() {
  if (weakPointTimeout !== null) {
    window.clearTimeout(weakPointTimeout);
    weakPointTimeout = null;
  }
  weakPoint = null;
  draw();
}

function spawnWeakPoint() {
  if (weakPointPurchases === 0 || weakPoint !== null) return;

  const spawnChance = Math.min(weakPointPurchases * 0.25, 1);
  if (Math.random() >= spawnChance) return;

  const radius = 18;
  weakPoint = {
    x: radius + Math.random() * (canvas.width - radius * 2),
    y: radius + Math.random() * (canvas.height - radius * 2),
    radius
  };
  draw();
  weakPointTimeout = window.setTimeout(removeWeakPoint, 3000);
}

function stopWeakPoints() {
  if (weakPointTimer !== null) {
    window.clearInterval(weakPointTimer);
    weakPointTimer = null;
  }
  removeWeakPoint();
}

function startWeakPoints() {
  if (weakPointTimer !== null || weakPointPurchases === 0) return;
  weakPointTimer = window.setInterval(spawnWeakPoint, 5000);
}

// Lisää valikon avausnappi
document.getElementById("menuButton").addEventListener("click", () => {
  popup.hidden = !popup.hidden;
});


// Lisää hiiren liikkeen kuuntelija
canvas.addEventListener("pointermove", (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
});


// Lisää hiiren klikkauksen kuuntelija
canvas.addEventListener("click", (event) => {
  if (isOverWeakPoint(event)) {
    const reward = Math.round((coins * 0.5 + 15) * 100) / 100;
    earnCoins(reward, event.clientX, event.clientY);
    removeWeakPoint();
  } else if (isOverSymbol(event)) {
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
  weakPointsPurchases++;
  UpgradeBuildings("weakPoints");
  weakPointsCost *= 2;
  saveGameState();
  draw();
  startWeakPoints();
});
// nollaus
document.getElementById("resetButton").addEventListener("click", () => {
  stopAutoClicker();
  stopWeakPoints();
  coins = 0;
  autoClickerCost = 10;
  autoClickerCount = 0;
  moreClickValueCost = 45;
  moreClickValuePurchases = 0;
  critCost = 100;
  critCount = 0;
  weakPointsCost = 10;
  weakPointsPurchases = 0;
// Tyhjennä ostetut päivitykset ja nollaa tila
  boughtUpgrades.autoClicker = 0;
  boughtUpgrades.moreClickValue = 0;
  boughtUpgrades.crit = 0;
  boughtUpgrades.weakPoints = 0;
  upgradeSquares.length = 0;
  saveGameState();
  draw();
});

draw();
startAutoClicker();
startWeakPoints();


