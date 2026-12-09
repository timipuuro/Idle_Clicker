const STORAGE_KEY = "idleFantasiaSave";
const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
const coinCountElement = document.getElementById("coinCount");
const passiveIncomeElement = document.getElementById("passiveIncome");
const popup = document.getElementById("Popup");
const autoClickerButton = document.getElementById("autoClicker");
const moreClickValueButton = document.getElementById("moreClickValue");
const critValueButton = document.getElementById("CritValue");

let coins = 0;
let autoClickerCost = 10;
let autoClickerCount = 0;
let moreClickValueCost = 45;
let moreClickValuePurchases = 0;
let critValueCost = 10;
let critValuePurchases = 0;
let autoClickTimer = null;

const coinRadius = 116;
const coinCenterX = canvas.width - coinRadius - 28;
const coinCenterY = canvas.height - coinRadius - 28;

function loadGameState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    if (!saved.trim().startsWith("{")) {
      const legacyCoins = Number(saved);
      if (Number.isFinite(legacyCoins) && legacyCoins >= 0) coins = legacyCoins;
      return;
    }

    const state = JSON.parse(saved);
    const savedCoins = Number(state.coins);
    const savedAutoClickerCost = Number(state.autoClickerCost);
    const savedAutoClickerCount = Number(state.autoClickerCount);
    const savedMoreClickCost = Number(state.moreClickValueCost);
    const savedMoreClickPurchases = Number(state.moreClickValuePurchases);
    const savedCritCost = Number(state.critValueCost);
    const savedCritPurchases = Number(state.critValuePurchases);

    coins = Number.isFinite(savedCoins) && savedCoins >= 0 ? savedCoins : 0;
    autoClickerCost = Number.isFinite(savedAutoClickerCost) && savedAutoClickerCost >= 10
      ? savedAutoClickerCost : 10;
    autoClickerCount = Number.isInteger(savedAutoClickerCount) && savedAutoClickerCount >= 0
      ? savedAutoClickerCount : 0;
    moreClickValueCost = Number.isFinite(savedMoreClickCost) && savedMoreClickCost >= 45
      ? savedMoreClickCost : 45;
    moreClickValuePurchases = Number.isInteger(savedMoreClickPurchases) && savedMoreClickPurchases >= 0
      ? savedMoreClickPurchases : 0;
    critValueCost = Number.isFinite(savedCritCost) && savedCritCost >= 10
      ? savedCritCost : 10;
    critValuePurchases = Number.isInteger(savedCritPurchases) && savedCritPurchases >= 0
      ? savedCritPurchases : 0;
  } catch (error) {
    console.error("Could not load the saved game.", error);
  }
}

function saveGameState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      coins,
      autoClickerCost,
      autoClickerCount,
      moreClickValueCost,
      moreClickValuePurchases,
      critValueCost,
      critValuePurchases
    }));
  } catch (error) {
    console.error("Could not save the game.", error);
  }
}

function getCoinsPerClick() {
  const flatBonus = moreClickValuePurchases * 5;
  const percentageBonus = moreClickValuePurchases * 0.05;
  return Math.round((1 + flatBonus) * (1 + percentageBonus) * 100) / 100;
}

function getClickAmount() {
  const baseAmount = getCoinsPerClick();
  const critChance = critValuePurchases * 0.025;
  return Math.random() < critChance ? baseAmount * 2 : baseAmount;
}

function getPassiveIncomePerSecond() {
  const critChance = Math.min(critValuePurchases * 0.025, 1);
  return getCoinsPerClick() * autoClickerCount * (1 + critChance);
}

function draw() {
  coinCountElement.textContent = String(Number(coins.toFixed(2)));
  passiveIncomeElement.textContent =
    `Passiiviset hiiret: ${autoClickerCount} · tulo: ${Number(getPassiveIncomePerSecond().toFixed(2))} kolikkoa/s`;
  autoClickerButton.textContent = `Auto-clicker: ${autoClickerCost} (${autoClickerCount})`;
  moreClickValueButton.textContent = `PV • MoreClickValue: ${moreClickValueCost}`;
  critValueButton.textContent =
    `Crit Value: ${critValueCost} (${critValuePurchases * 2.5}%)`;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.beginPath();
  context.arc(coinCenterX, coinCenterY, coinRadius, 0, Math.PI * 2);
  context.fillStyle = "#f3b82d";
  context.shadowColor = "rgba(255, 211, 106, .8)";
  context.shadowBlur = 28;
  context.fill();
  context.shadowBlur = 0;

  context.beginPath();
  context.arc(coinCenterX, coinCenterY, coinRadius * 0.66, 0, Math.PI * 2);
  context.fillStyle = "#fff0a6";
  context.fill();

  context.fillStyle = "#5a3917";
  context.font = "700 48px Segoe UI";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("+", coinCenterX, coinCenterY);
}

function showCoinPopup(amount, x, y) {
  const coinPopup = document.createElement("span");
  coinPopup.className = "coin-popup";
  coinPopup.textContent = `+${Number(amount.toFixed(2))}`;
  coinPopup.setAttribute("aria-hidden", "true");
  coinPopup.style.left = `${x + 12}px`;
  coinPopup.style.top = `${y - 18}px`;
  coinPopup.addEventListener("animationend", () => coinPopup.remove(), { once: true });
  document.body.appendChild(coinPopup);
}

function earnCoins(amount, x, y) {
  coins = Math.round((coins + amount) * 100) / 100;
  saveGameState();
  draw();
  showCoinPopup(amount, x, y);
}

function isOverSymbol(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  return Math.hypot(x - coinCenterX, y - coinCenterY) <= coinRadius;
}

function stopAutoClicker() {
  if (autoClickTimer !== null) {
    window.clearInterval(autoClickTimer);
    autoClickTimer = null;
  }
}

function getCoinScreenPosition() {
  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + rect.width * coinCenterX / canvas.width,
    y: rect.top + rect.height * coinCenterY / canvas.height
  };
}

function startAutoClicker() {
  if (autoClickTimer !== null || autoClickerCount === 0) return;

  autoClickTimer = window.setInterval(() => {
    let amount = 0;
    for (let i = 0; i < autoClickerCount; i++) {
      amount += getClickAmount();
    }
    const position = getCoinScreenPosition();
    earnCoins(amount, position.x, position.y);
  }, 1000);
}

document.getElementById("menuButton").addEventListener("click", () => {
  popup.hidden = !popup.hidden;
});

canvas.addEventListener("click", (event) => {
  if (isOverSymbol(event)) {
    earnCoins(getClickAmount(), event.clientX, event.clientY);
  }
});

canvas.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    earnCoins(
      getClickAmount(),
      rect.left + rect.width * coinCenterX / canvas.width,
      rect.top + rect.height * coinCenterY / canvas.height
    );
  }
});

autoClickerButton.addEventListener("click", () => {
  if (coins < autoClickerCost) return;

  coins -= autoClickerCost;
  autoClickerCount++;
  autoClickerCost *= 2;
  saveGameState();
  draw();
  startAutoClicker();
});

moreClickValueButton.addEventListener("click", () => {
  if (coins < moreClickValueCost) return;

  coins -= moreClickValueCost;
  moreClickValuePurchases++;
  moreClickValueCost *= 2;
  saveGameState();
  draw();
});

critValueButton.addEventListener("click", () => {
  if (coins < critValueCost) return;

  coins -= critValueCost;
  critValuePurchases++;
  critValueCost *= 2;
  saveGameState();
  draw();
});

document.getElementById("resetButton").addEventListener("click", () => {
  stopAutoClicker();
  coins = 0;
  autoClickerCost = 10;
  autoClickerCount = 0;
  moreClickValueCost = 45;
  moreClickValuePurchases = 0;
  critValueCost = 10;
  critValuePurchases = 0;
  saveGameState();
  draw();
});

loadGameState();
draw();
startAutoClicker();
