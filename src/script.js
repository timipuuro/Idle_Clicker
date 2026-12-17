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
const autoClickerImage = new Image();
autoClickerImage.src = "../textures/Mauno.png";
const critLanternImage = new Image();
critLanternImage.src = "../textures/CritLantern.png";
const CoinImage = new Image();
CoinImage.src = "../textures/Patsas.png";
const moreclickvalueImage = new Image();
moreclickvalueImage.src = "../textures/Torni.png";
const weakPointImage = new Image();
weakPointImage.src = "../textures/puu.png";
const weakPointImage2 = new Image();
weakPointImage2.src = "../textures/kukka.png";
const kiehkuraImage = new Image();
kiehkuraImage.src = "../textures/cater.png";


let coins = 0;
let autoClickerCost = 45;
let autoClickerCount = 0;
let moreClickValueCost = 45;
let moreClickValuePurchases = 0;
let critCount = 0;
let critCost = 100;
let weakPointsCost = 400;
let weakPointsCount = 0;
let KiehkuraPointsCost = 1000;
let KiehkuraPointsCount = 0;
let autoClickTimer = null;
let weakPointSpawnTimer = null;
let kiehkuraSpawnTimer = null;
let moneyBonusTimer = null;
let moneyBonusExpiryTimer = null;
let moneyBonusUntil = 0;
let pointerX = 0;
let pointerY = 0;
let pointerDown = false;
let suppressNextClick = false;
let draggedUpgradeSquare = null;
let upgradeDragOffsetX = 0;
let activeKiehkuraSlider = null;

const boughtUpgrades = {
  "autoClicker": 0,
  "moreClickValue": 0,
  "crit": 0,
  "weakPoints": 0,
  "KiehkuraPoints": 0
};
const upgradeSquareSize = 100;
const weakPointUpgradeImageSize = 150;
const foregroundHeightRatio = 0.2;
const foregroundGroundYRatio = 136.23 / 144;
const weakPointRadius = 45;
const weakPointLifetime = 3000;
const weakPointSpawnInterval = 5000;
const weakPointSpriteFrameCount = 16;
const weakPointSpriteFrameDuration = 150;
const weakPointSpriteCropSize = 140;
const weakPointSpriteCropOffsetX = 305;
const weakPointSpriteCropOffsetY = 292;
const upgradeSquareColors = {
  "autoClicker": "#54d6ff",
  "moreClickValue": "#ff6bd6",
  "crit": "#ff4d4d",
  "weakPoints": "#82ff6b",
  "KiehkuraPoints": "#ffcc00"
};
// Määritä pelialueen leveys ja korkeus
const upgradeSquares = [];
const weakPoints = [];
const kiehkuras = [];
const kiehkuraRadius = 25.5;
const kiehkuraPointCount = 6;
const kiehkuraSliderTrackWidth = 10;
const kiehkuraBallCanvas = document.createElement("canvas");
kiehkuraBallCanvas.width = 17;
kiehkuraBallCanvas.height = 17;
const kiehkuraBallContext = kiehkuraBallCanvas.getContext("2d");
kiehkuraBallContext.beginPath();
kiehkuraBallContext.arc(8.5, 8.5, 8.5, 0, Math.PI * 2);
kiehkuraBallContext.fillStyle = "#bfeeea";
kiehkuraBallContext.fill();
kiehkuraBallContext.lineWidth = 1;
kiehkuraBallContext.strokeStyle = "#5f5f5f";
kiehkuraBallContext.stroke();
const kiehkuraSliderPixelScale = 1 / 3;
const kiehkuraSliderCanvas = document.createElement("canvas");
const kiehkuraSliderContext = kiehkuraSliderCanvas.getContext("2d");
const critLanternFrameCount = 7;
const critLanternFrameDuration = 200; // millisekunteina
const critLanternGlowFrames = [20, 23, 19, 22, 18, 24, 20];
let animatedBuildingFrame = null;
const autoClickerFrameCount = 12;
const autoClickerFrameDuration = 150;
const autoClickerImageCrop = { x: 208, y: 440, width: 200, height: 160 };
const autoClickerDrawWidth = 72;
const autoClickerDrawHeight = 58;
let autoClickerFrameIndex = 0;
let lastAutoClickerFrameAt = null;
const moreclickvalueImageCrop = { x: 159, y: 260, width: 200, height: 190 };
const weakPointImageCrop = { x: 0, y: 0, width: 200, height: 200 };

// Luo satunnaisen aloituskehyksen CritLantern-animaatiolle
function createCritLanternAnimation(upgrade) {
  if (upgrade !== "crit") return {};

  return {
    critFrameIndex: Math.floor(Math.random() * critLanternFrameCount),
    critFrameDuration: critLanternFrameDuration + Math.floor(Math.random() * 161),
    lastCritLanternFrameAt: null
  };
}

// Määritä kolikoiden symbolin sijainti ja säde
let coinRadius = 116;
let coinCenterX = canvas.width - coinRadius - 28;
let coinCenterY = canvas.height - coinRadius - 28;

function getIncomeMultiplier() {
  return Date.now() < moneyBonusUntil
    ? (KiehkuraPointsCount >= 5 ? 1.40 : 1.25)
    : 1;
}
// Laske pelialueen leveys, joka on käytettävissä päivitysneliöille
function getGameAreaWidth() {
  const panelWidth = canvas.width <= 700
    ? Math.max(0, canvas.width - 160)
    : Math.max(230, Math.min(340, canvas.width * 0.32 - 24));
  return Math.max(upgradeSquareSize, canvas.width - panelWidth - 24);
}
  const isMobile = canvas.width <= 700;
  const panelWidth = isMobile
    ? Math.min(300, Math.max(0, canvas.width - 160))
    : Math.max(230, Math.min(400, canvas.width * 0.32 - 24));
  const panelRight = isMobile ? 12 : 24;
  const panelSafeRight = canvas.width - panelWidth - panelRight - 16;
  const coinSafeRight = coinCenterX - coinRadius - 16;
  return Math.max(0, Math.floor(Math.min(panelSafeRight, coinSafeRight)));
}

function getUpgradeBounds(square) {
  const groundY = getUpgradeGroundY();
  const squareY = groundY - upgradeSquareSize;
  if (square.upgrade === "crit") {
    const size = upgradeSquareSize + 12;
    return {
      x: square.x - (size - upgradeSquareSize) / 2,
      y: squareY - (size - upgradeSquareSize),
      width: size,
      height: size
    };
  }

  if (square.upgrade === "weakPoints") {
    const size = Math.min(weakPointUpgradeImageSize, getGameAreaWidth());
    const x = Math.max(0, Math.min(
      square.x - (size - upgradeSquareSize) / 2,
      getGameAreaWidth() - size
    ));
    return {
      x,
      y: groundY - size,
      width: size,
      height: size
    };
  }

  return {
    x: square.x,
    y: squareY,
    width: upgradeSquareSize,
    height: upgradeSquareSize
  };
}

function getUpgradeGroundY() {
  const foregroundHeight = canvas.height * foregroundHeightRatio;
  return Math.round(
    canvas.height - foregroundHeight * (1 - foregroundGroundYRatio)
  );
}

function getUpgradeAreaTop() {
  const reservedHeight = Math.max(
    upgradeSquareSize + 12,
    Math.min(weakPointUpgradeImageSize, getGameAreaWidth())
  );
  return getUpgradeGroundY() - reservedHeight;
}
// Muuta pelialueen kokoa ja päivitä kolikoiden symbolin sijainti
function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(bounds.width));
  canvas.height = Math.max(1, Math.round(bounds.height));
  context.imageSmoothingEnabled = false;
  coinRadius = Math.min(180, canvas.width * 0.18, canvas.height * 0.3);
  coinCenterX = canvas.width / 2;
  coinCenterY = canvas.height - coinRadius;
  const maxX = Math.max(0, getGameAreaWidth() - upgradeSquareSize);
  for (const square of upgradeSquares) {
    square.x = Math.max(0, Math.min(maxX, square.x));
  }
  coinRadius = Math.min(
    180,
    canvas.width * 0.18,
    canvas.height * 0.3,
    Math.max(0, canvas.width / 2 - upgradeSquareSize - 16)
  );
  coinCenterX = canvas.width / 2;
  coinCenterY = canvas.height - coinRadius;
  for (const square of upgradeSquares) {
    square.x = Math.min(square.x, Math.max(0, getGameAreaWidth() - upgradeSquareSize));
  }
  for (const point of weakPoints) window.clearTimeout(point.expirationTimer);
  weakPoints.length = 0;
  for (const kiehkura of kiehkuras) window.clearTimeout(kiehkura.expirationTimer);
  kiehkuras.length = 0;
  activeKiehkuraSlider = null;
  draw();
}
// Hae tallennettu arvo ja varmista, että se on kelvollinen numero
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
    KiehkuraPointsCost = getSavedNumber(savedGame, "KiehkuraPointsCost", KiehkuraPointsCost);
KiehkuraPointsCount = Math.floor(
  getSavedNumber(savedGame, "KiehkuraPointsCount", KiehkuraPointsCount)
);
boughtUpgrades.KiehkuraPoints = KiehkuraPointsCount;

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
            upgrade,
            ...createCritLanternAnimation(upgrade)
          });
        }
      }
    } else {
      const savedCounts = {
        autoClicker: autoClickerCount,
        moreClickValue: moreClickValuePurchases,
        crit: critCount,
        weakPoints: weakPointsCount,
        KiehkuraPoints: KiehkuraPointsCount
      };
      for (const [upgrade, count] of Object.entries(savedCounts)) {
        for (let index = 0; index < count; index++) {
          const x = Math.floor(Math.random() * (getGameAreaWidth() - upgradeSquareSize + 1));
          upgradeSquares.push({
            x,
            color: upgradeSquareColors[upgrade],
            upgrade,
            ...createCritLanternAnimation(upgrade)
          });
        }
      }
    }
  } catch (error) {
    console.error("Could not load the saved game.", error);
  }
}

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
    KiehkuraPointsCost = getSavedNumber(savedGame, "KiehkuraPointsCost", KiehkuraPointsCost);
KiehkuraPointsCount = Math.floor(
  getSavedNumber(savedGame, "KiehkuraPointsCount", KiehkuraPointsCount)
);
boughtUpgrades.KiehkuraPoints = KiehkuraPointsCount;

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
            x: Math.min(
              square.x,
              Math.max(0, getGameAreaWidth() - upgradeSquareSize)
            ),
            color: upgradeSquareColors[upgrade],
            upgrade,
            ...createCritLanternAnimation(upgrade)
          });
        }
      }
    } else {
      const savedCounts = {
        autoClicker: autoClickerCount,
        moreClickValue: moreClickValuePurchases,
        crit: critCount,
        weakPoints: weakPointsCount,
        KiehkuraPoints: KiehkuraPointsCount
      };
      for (const [upgrade, count] of Object.entries(savedCounts)) {
        for (let index = 0; index < count; index++) {
          const x = Math.floor(Math.random() * (getGameAreaWidth() - upgradeSquareSize + 1));
          upgradeSquares.push({
            x,
            color: upgradeSquareColors[upgrade],
            upgrade,
            ...createCritLanternAnimation(upgrade)
          });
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
    KiehkuraPointsCost,
    KiehkuraPointsCount,
    upgradeSquares: upgradeSquares.map(({ x, upgrade }) => ({ x, upgrade }))
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameSave));
  } catch (error) {
    console.error("Could not save the game.", error);
  }
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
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
  let critCountForClicks = 0;
  isCrit: critCountForClicks > 0;

  for (let click = 0; click < clickCount; click++) {
    const isCrit = Math.random() < critChance;
    earnings += coinsPerClick * (isCrit ? 2 : 1);
    if (isCrit) critCountForClicks++;
  }

  return {
    amount: earnings,
    isCrit: clickCount === 1 && critCountForClicks === 1
  };
}

function getWeakPointReward() {
  const baseReward = 15 + getCoinsPerClick() * 1.5;
  const rewardBeforeCrit = baseReward * (1 + weakPointsCount * 0.5) + weakPointsCount * 10;
  const isCrit = Math.random() < getCritChance();
  return {
    amount: rewardBeforeCrit * (isCrit ? 2 : 1),
    isCrit
  };
}

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height
  };
}







//piirto//








// Piirrä kolikoiden symboli ja päivitä käyttöliittymä
function updateStatus() {
  coinCountElement.textContent = String(Number(coins.toFixed(2)));
  const bonusTimeLeft = Math.max(0, moneyBonusUntil - Date.now());
  const bonusPercent = KiehkuraPointsCount >= 5 ? 40 : 25;
  moneyBonusStatus.textContent = bonusTimeLeft > 0
    ? `(+${bonusPercent}% raha: ${(bonusTimeLeft / 1000).toFixed(1)} s)`
    : "";
}
// Piirrä pelialueen sisältö
function draw() {
  updateStatus();
  autoClickerButton.textContent = `Auto-clicker: ${autoClickerCost} (${autoClickerCount})`;
  moreClickValueButton.textContent = `PV • MoreClickValue: ${moreClickValueCost}`;
  critButton.textContent = `PV • Crit: ${critCost} (${critCount})`;
  weakPointsButton.textContent = `PV • Weak Points: ${weakPointsCost} (${weakPointsCount})`;
  KiehkuraPointsButton.textContent = `PV • Kiehkura Points: ${KiehkuraPointsCost} (${KiehkuraPointsCount})`;

  context.clearRect(0, 0, canvas.width, canvas.height);

// Piirrä patsas symboli
  context.beginPath();
  context.arc(coinCenterX, coinCenterY, coinRadius, 0, Math.PI * 2);
  if (CoinImage.complete && CoinImage.naturalWidth > 0) {
    context.drawImage(
      CoinImage,
      coinCenterX - coinRadius,
      coinCenterY - coinRadius,
      coinRadius * 2,
      coinRadius * 2
    );
  }
// Piirrä ostetut päivitykset

  for (const square of upgradeSquares) {
    const y = getUpgradeGroundY() - upgradeSquareSize;
    const bounds = getUpgradeBounds(square);
    if (square.upgrade === "autoClicker") {
      if (autoClickerImage.complete && autoClickerImage.naturalWidth > 0) {
        const frameWidth = autoClickerImage.naturalWidth / autoClickerFrameCount;
        context.drawImage(
          autoClickerImage,
          autoClickerFrameIndex * frameWidth + autoClickerImageCrop.x,
          autoClickerImageCrop.y,
          autoClickerImageCrop.width,
          autoClickerImageCrop.height,
          square.x + (upgradeSquareSize - autoClickerDrawWidth) / 2,
          y + upgradeSquareSize - autoClickerDrawHeight,
          autoClickerDrawWidth,
          autoClickerDrawHeight
        );
      }
      // Piirrä varjostus auto-clickerille
    } else if (square.upgrade === "crit" &&
        critLanternImage.complete && critLanternImage.naturalWidth > 0) {
      const frameWidth = critLanternImage.naturalWidth / critLanternFrameCount;
      const critLanternSize = upgradeSquareSize + 12;
      // Piirrä varjostus CritLanternille, jos se on ladattu ja sillä on päivitys
    } else if (square.upgrade === "crit" &&
        critLanternImage.complete && critLanternImage.naturalWidth > 0) {
      const frameWidth = critLanternImage.naturalWidth / critLanternFrameCount;
      context.shadowColor = "rgba(248, 45, 18, 0.9)";
      context.shadowBlur = critLanternGlowFrames[square.critFrameIndex];
      context.drawImage(
        critLanternImage,
        square.critFrameIndex * frameWidth,
        0,
        frameWidth,
        critLanternImage.naturalHeight,
        square.x - (critLanternSize - upgradeSquareSize) / 2,
        y - (critLanternSize - upgradeSquareSize),
        critLanternSize,
        critLanternSize
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height
      );
      context.shadowBlur = 0;
    } else if (square.upgrade === "moreClickValue") {
      if (moreclickvalueImage.complete && moreclickvalueImage.naturalWidth > 0) {
        context.drawImage(
          moreclickvalueImage,
          moreclickvalueImageCrop.x,
          moreclickvalueImageCrop.y,
          moreclickvalueImageCrop.width,
          moreclickvalueImageCrop.height,
          square.x,
          y,
          upgradeSquareSize,
          upgradeSquareSize
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height
        );
      } else {
        context.fillStyle = square.color;
        context.fillRect(square.x, y, upgradeSquareSize, upgradeSquareSize);
      }
    } else if (square.upgrade === "weakPoints" &&
        weakPointImage.complete && weakPointImage.naturalWidth > 0) {
      const weakPointImageSize = coinRadius;
      const weakPointImageX = Math.max(
        0,
        Math.min(
          square.x + (upgradeSquareSize - weakPointImageSize) / 1.5,
          getGameAreaWidth() - weakPointImageSize
        )
      );
      const weakPointImageY = Math.max(
        0,
        Math.min(
          y + (upgradeSquareSize - weakPointImageSize) / 1.5,
          canvas.height - weakPointImageSize
        )
      );
      context.drawImage(
        weakPointImage,
        weakPointImageX,
        weakPointImageY,
        weakPointImageSize,
        weakPointImageSize
      context.drawImage(
        weakPointImage,
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height
      );
    } else if (square.upgrade === "KiehkuraPoints" &&
        kiehkuraImage.complete && kiehkuraImage.naturalWidth > 0) {
      context.drawImage(
        kiehkuraImage,
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height
      );
    } else {
      context.fillStyle = square.color;
      context.fillRect(square.x, y, weakPointImageCrop.width, weakPointImageCrop.height);
    }

  }

// Piirrä Weak Pointit
  for (const point of weakPoints) {
    if (weakPointImage2.complete && weakPointImage2.naturalWidth > 0) {
      const frameWidth = weakPointImage2.naturalWidth / weakPointSpriteFrameCount;
      context.drawImage(
        weakPointImage2,
        point.frameIndex * frameWidth + weakPointSpriteCropOffsetX,
        weakPointSpriteCropOffsetY,
        weakPointSpriteCropSize,
        weakPointSpriteCropSize,
        point.x - weakPointRadius,
        point.y - weakPointRadius,
        weakPointRadius * 2,
        weakPointRadius * 2
      );
    }
  }
// Piirrä Kiehkura-liukupolku ja sen pallo
  for (const kiehkura of kiehkuras) {
    context.save();
    const sliderCanvasWidth = Math.max(1, Math.ceil(canvas.width * kiehkuraSliderPixelScale));
    const sliderCanvasHeight = Math.max(1, Math.ceil(canvas.height * kiehkuraSliderPixelScale));
    if (kiehkuraSliderCanvas.width !== sliderCanvasWidth ||
        kiehkuraSliderCanvas.height !== sliderCanvasHeight) {
      kiehkuraSliderCanvas.width = sliderCanvasWidth;
      kiehkuraSliderCanvas.height = sliderCanvasHeight;
    }

    kiehkuraSliderContext.setTransform(
      kiehkuraSliderPixelScale,
      0,
      0,
      kiehkuraSliderPixelScale,
      0,
      0
    );
    kiehkuraSliderContext.clearRect(0, 0, canvas.width, canvas.height);
    kiehkuraSliderContext.beginPath();
    kiehkuraSliderContext.moveTo(kiehkura.points[0].x, kiehkura.points[0].y);
    for (let index = 1; index < kiehkura.points.length; index++) {
      kiehkuraSliderContext.lineTo(kiehkura.points[index].x, kiehkura.points[index].y);
    }
    context.lineWidth = 5;
    context.strokeStyle = "rgba(255, 255, 255, .7)";
    context.stroke();
// Piirrä Kiehkura-pisteet
    kiehkura.points.forEach((point, index) => {
      context.beginPath();
      context.arc(point.x, point.y, kiehkuraRadius, 0, Math.PI * 2);
      context.fillStyle = point.pressed
        ? "#ffcc00"
        : index === kiehkura.nextPoint
          ? "#ff8c42"
          : "#7c4dff";
      context.fill();
      context.lineWidth = 3;
      context.strokeStyle = "#ffffff";
      context.stroke();
      context.fillStyle = "#ffffff";
      context.font = "14px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(index + 1), point.x, point.y);
    });
    kiehkuraSliderContext.lineCap = "round";
    kiehkuraSliderContext.lineJoin = "round";
    kiehkuraSliderContext.lineWidth = kiehkuraSliderTrackWidth + 35;
    kiehkuraSliderContext.strokeStyle = "#94c9bf";
    kiehkuraSliderContext.stroke();
    kiehkuraSliderContext.lineWidth = kiehkuraSliderTrackWidth;
    kiehkuraSliderContext.strokeStyle = "#6A8A99";
    kiehkuraSliderContext.stroke();

    context.imageSmoothingEnabled = false;
    context.drawImage(kiehkuraSliderCanvas, 0, 0, canvas.width, canvas.height);
    const ball = kiehkura.ballPosition;
    context.drawImage(
      kiehkuraBallCanvas,
      ball.x - kiehkuraRadius,
      ball.y - kiehkuraRadius,
      kiehkuraRadius * 2,
      kiehkuraRadius * 2
    );
    context.restore();
  }
}
// Piirrä auto-clicker-kuva, kun se on ladattu
autoClickerImage.addEventListener("load", draw);
autoClickerImage.addEventListener("error", () => {
  console.error("Could not load the auto-clicker image.");
});
critLanternImage.addEventListener("load", draw);
critLanternImage.addEventListener("error", () => {
  console.error("Could not load the CritLantern texture.");
});
moreclickvalueImage.addEventListener("load", draw);
moreclickvalueImage.addEventListener("error", () => {
  console.error("Could not load the more click value image.");
});
weakPointImage.addEventListener("load", draw);
weakPointImage.addEventListener("error", () => {
  console.error("Could not load the weak point upgrade image.");
});
kiehkuraImage.addEventListener("load", draw);
kiehkuraImage.addEventListener("error", () => {
  console.error("Could not load the Kiehkura building image.");
});
weakPointImage2.addEventListener("load", () => {
  draw();
  animateUpgradeBuildings();
});
weakPointImage2.addEventListener("error", () => {
  console.error("Could not load the weak point image.");
});




// Animaatio rakennuksille, joilla on animoitu tekstuuri.
function animateUpgradeBuildings() {
  if (animatedBuildingFrame !== null) return;

  const animate = (timestamp) => {
    const hasAutoClickers = upgradeSquares.some((square) => square.upgrade === "autoClicker");
    const hasCritLanterns = upgradeSquares.some((square) => square.upgrade === "crit");
    const hasWeakPoints = weakPoints.length > 0 &&
      weakPointImage2.complete && weakPointImage2.naturalWidth > 0;
    if (!hasAutoClickers && !hasCritLanterns && !hasWeakPoints) {
      animatedBuildingFrame = null;
      autoClickerFrameIndex = 0;
      lastAutoClickerFrameAt = null;
      return;
    }

    let shouldDraw = false;
    if (hasAutoClickers) {
      if (lastAutoClickerFrameAt === null) {
        lastAutoClickerFrameAt = timestamp;
        shouldDraw = true;
      } else if (timestamp - lastAutoClickerFrameAt >= autoClickerFrameDuration) {
        autoClickerFrameIndex = (autoClickerFrameIndex + 1) % autoClickerFrameCount;
        lastAutoClickerFrameAt = timestamp;
        shouldDraw = true;
      } else if (timestamp - lastAutoClickerFrameAt >= autoClickerFrameDuration) {
        autoClickerFrameIndex = (autoClickerFrameIndex + 1) % autoClickerFrameCount;
        lastAutoClickerFrameAt = timestamp;
        shouldDraw = true;
      }
    } else {
      autoClickerFrameIndex = 0;
      lastAutoClickerFrameAt = null;
    }

    if (hasCritLanterns) {
      for (const square of upgradeSquares) {
        if (square.upgrade !== "crit") continue;

        if (square.lastCritLanternFrameAt === null) {
          square.lastCritLanternFrameAt = timestamp;
        } else if (timestamp - square.lastCritLanternFrameAt >= square.critFrameDuration) {
          square.critFrameIndex = (square.critFrameIndex + 1) % critLanternFrameCount;
          square.lastCritLanternFrameAt = timestamp;
          shouldDraw = true;
        }
      }
    }

    if (hasWeakPoints) {
      for (const point of weakPoints) {
        if (point.lastFrameAt === null) {
          point.lastFrameAt = timestamp;
        } else if (timestamp - point.lastFrameAt >= weakPointSpriteFrameDuration) {
          point.frameIndex = (point.frameIndex + 1) % weakPointSpriteFrameCount;
          point.lastFrameAt = timestamp;
          shouldDraw = true;
        }
      }
    } else {
      autoClickerFrameIndex = 0;
      lastAutoClickerFrameAt = null;
    }

    if (hasCritLanterns) {
      for (const square of upgradeSquares) {
        if (square.upgrade !== "crit") continue;

        if (square.lastCritLanternFrameAt === null) {
          square.lastCritLanternFrameAt = timestamp;
        } else if (timestamp - square.lastCritLanternFrameAt >= square.critFrameDuration) {
          square.critFrameIndex = (square.critFrameIndex + 1) % critLanternFrameCount;
          square.lastCritLanternFrameAt = timestamp;
          shouldDraw = true;
        }
      }
    }

    if (hasWeakPoints) {
      for (const point of weakPoints) {
        if (point.lastFrameAt === null) {
          point.lastFrameAt = timestamp;
        } else if (timestamp - point.lastFrameAt >= weakPointSpriteFrameDuration) {
          point.frameIndex = (point.frameIndex + 1) % weakPointSpriteFrameCount;
          point.lastFrameAt = timestamp;
          shouldDraw = true;
        }
      }
    }

    if (shouldDraw) draw();
    animatedBuildingFrame = window.requestAnimationFrame(animate);
  };

  animatedBuildingFrame = window.requestAnimationFrame(animate);
}

// Lisää ostetun päivityksen neliö
function UpgradeBuildings(upgrade) {
  const color = upgradeSquareColors[upgrade];
  if (!color) return;
// Lisää neliö satunnaiseen x-koordinaattiin
  boughtUpgrades[upgrade]++;
  const gameAreaWidth = Math.floor(getGameAreaWidth());
  const x = Math.floor(Math.random() * (gameAreaWidth - upgradeSquareSize + 1));
  upgradeSquares.push({
    x,
    color,
    upgrade,
    ...createCritLanternAnimation(upgrade)
  });
  if (upgrade === "autoClicker" || upgrade === "crit") animateUpgradeBuildings();
}

// Näytä kolikoiden popup
function showCoinPopup(amount, x, y, isCrit = false) {
  const coinPopup = document.createElement("span");
  coinPopup.className = "coin-popup";
  if (isCrit) coinPopup.classList.add("crit");
  coinPopup.textContent = `+${amount}`;
  coinPopup.setAttribute("aria-hidden", "true");
  const bounds = gameView.getBoundingClientRect();
  coinPopup.style.left = `${x - bounds.left + 12}px`;
  coinPopup.style.top = `${y - bounds.top - 18}px`;
  coinPopup.addEventListener("animationend", () => coinPopup.remove(), { once: true });
  gameView.appendChild(coinPopup);
}
// Lisää kolikoita ja näytä popup
function earnCoins(amount, x, y, isCrit = false) {
  const adjustedAmount = Math.round(amount * getIncomeMultiplier() * 100) / 100;
  coins = Math.round((coins + adjustedAmount) * 100) / 100;
  saveGameState();
  draw();
  showCoinPopup(adjustedAmount, x, y, isCrit);
}





 // weak points spawnin hallinta //
// Luo Weak Pointin satunnaiseen sijaintiin
  function spawnWeakPoint() {
    const gameAreaWidth = Math.max(weakPointRadius * 2, getGameAreaWidth());
    const minY = Math.min(96, canvas.height / 4);
    const maxY = Math.max(minY + weakPointRadius, canvas.height - 110);
    const point = {
      x: weakPointRadius + Math.random() * (gameAreaWidth - weakPointRadius * 2),
      y: minY + Math.random() * (maxY - minY),
      frameIndex: 0,
      lastFrameAt: null,
      expirationTimer: null,
    };
    point.expirationTimer = window.setTimeout(() => {
      const index = weakPoints.indexOf(point);
      if (index === -1) return;

      weakPoints.splice(index, 1);
      draw();
    }, weakPointLifetime);
    weakPoints.push(point);
    animateUpgradeBuildings();
function spawnWeakPoint() {
  const gameAreaWidth = getGameAreaWidth();
  const minX = weakPointRadius;
  const maxX = gameAreaWidth - weakPointRadius;
  const minY = Math.min(96, canvas.height / 4);
  const maxY = getUpgradeAreaTop() - weakPointRadius - 24;
  if (maxX < minX || maxY < minY) return;

  let point = null;
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = {
      x: minX + Math.random() * (maxX - minX),
      y: minY + Math.random() * (maxY - minY)
    };
    const overlapsWeakPoint = weakPoints.some(
      (existing) => Math.hypot(candidate.x - existing.x, candidate.y - existing.y) <
        weakPointRadius * 2 + 16
    );
    const overlapsKiehkura = kiehkuras.some((kiehkura) =>
      kiehkura.points.some((existing) =>
        Math.hypot(candidate.x - existing.x, candidate.y - existing.y) <
          weakPointRadius + kiehkuraRadius + 16
      )
    );
    if (!overlapsWeakPoint && !overlapsKiehkura) {
      point = candidate;
      break;
    }
  }
  if (point === null) return;

  point.frameIndex = 0;
  point.lastFrameAt = null;
  point.expirationTimer = window.setTimeout(() => {
    const index = weakPoints.indexOf(point);
    if (index === -1) return;

    weakPoints.splice(index, 1);
    draw();
  }, weakPointLifetime);
  weakPoints.push(point);
  animateUpgradeBuildings();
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

function removeKiehkura(kiehkura) {
  const index = kiehkuras.indexOf(kiehkura);
  if (index === -1) return;

  kiehkuras.splice(index, 1);
  window.clearTimeout(kiehkura.expirationTimer);
  if (activeKiehkuraSlider === kiehkura) activeKiehkuraSlider = null;
  draw();
}

// Luo liukupolku pelialueelle.
function spawnKiehkura() {
  if (KiehkuraPointsCount < 5 && kiehkuras.length >= 1) return;
  const gameAreaWidth = Math.max(kiehkuraRadius * 2, getGameAreaWidth());
  const gameAreaWidth = getGameAreaWidth();
  const minX = kiehkuraRadius;
  const maxX = gameAreaWidth - kiehkuraRadius;
  const minY = Math.min(canvas.height / 2, Math.max(kiehkuraRadius + 12, 96));
  const maxY = getUpgradeAreaTop() - kiehkuraRadius - 24;
  if (maxX < minX || maxY < minY) {
    console.warn("No room to spawn a non-overlapping Kiehkura.");
    return;
  }
  const pointDistance = kiehkuraRadius * 2 + 4;
  const minimumDistanceSquared = pointDistance * pointDistance - 0.000001;
  const weakPointDistance = kiehkuraRadius + weakPointRadius + 16;
  const weakPointDistanceSquared = weakPointDistance * weakPointDistance;
  const occupiedPoints = [];
  for (const existingKiehkura of kiehkuras) {
    for (const point of existingKiehkura.points) occupiedPoints.push(point);
  }
  const canPlacePoint = (candidate, points) => {
    if (candidate.x < minX || candidate.x > maxX ||
        candidate.y < minY || candidate.y > maxY) return false;

    for (const point of occupiedPoints) {
      const deltaX = candidate.x - point.x;
      const deltaY = candidate.y - point.y;
      if (deltaX * deltaX + deltaY * deltaY < minimumDistanceSquared) return false;
    }
    for (const weakPoint of weakPoints) {
      const deltaX = candidate.x - weakPoint.x;
      const deltaY = candidate.y - weakPoint.y;
      if (deltaX * deltaX + deltaY * deltaY < weakPointDistanceSquared) return false;
    }
    for (const point of points) {
      const deltaX = candidate.x - point.x;
      const deltaY = candidate.y - point.y;
      if (deltaX * deltaX + deltaY * deltaY < minimumDistanceSquared) return false;
    }
    return true;
  };
  let points = [];

  for (let chainAttempt = 0; chainAttempt < 100; chainAttempt++) {
    points = [];
    const firstPoint = {
      x: minX + Math.random() * (maxX - minX),
      y: minY + Math.random() * (maxY - minY),
    };
    if (!canPlacePoint(firstPoint, points)) continue;
    points.push(firstPoint);

    for (let index = 1; index < kiehkuraPointCount; index++) {
      const angleRange = 100 * Math.PI / 180;
      let nextPoint = null;

      for (let attempt = 0; attempt < 100; attempt++) {
        const angle = Math.random() * angleRange;
        const candidate = {
          x: points[index - 1].x + Math.cos(angle) * pointDistance,
          y: points[index - 1].y + Math.sin(angle) * pointDistance,
        };
        if (canPlacePoint(candidate, points)) {
          nextPoint = candidate;
          break;
        }
      }

      if (nextPoint === null) {
        const angleStep = Math.PI / 180;
        const angleOffset = Math.random() * angleRange;
        const angleCount = Math.ceil(angleRange / angleStep);
        for (let attempt = 0; attempt < angleCount; attempt++) {
          const angle = (angleOffset + attempt * angleStep) % angleRange;
          const candidate = {
            x: points[index - 1].x + Math.cos(angle) * pointDistance,
            y: points[index - 1].y + Math.sin(angle) * pointDistance,
          };
          if (canPlacePoint(candidate, points)) {
            nextPoint = candidate;
            break;
          }
        }
      }
// Jos ei löydy sopivaa pistettä, keskeytä ketjun luonti
      if (nextPoint === null) {
        points = [];
        break;
      }
      points.push(nextPoint);
    }
// Jos ketju on onnistuneesti luotu, keskeytä ketjun luontiyritykset
    if (points.length === kiehkuraPointCount) break;
  }
// Jos ei löydy sopivaa ketjua, näytä varoitus ja keskeytä
  if (points.length !== kiehkuraPointCount) {
    console.warn("No room to spawn a non-overlapping Kiehkura.");
    return;
  }
  const totalLength = points.slice(1).reduce(
    (length, point, index) =>
      length + Math.hypot(point.x - points[index].x, point.y - points[index].y),
    0
  );
  const firstPoint = points[0];
  const kiehkura = {
    points,
    totalLength,
    progress: 0,
    ballPosition: { x: firstPoint.x, y: firstPoint.y },
    dragging: false,
    expirationTimer: null
  };
  kiehkura.expirationTimer = window.setTimeout(
    () => removeKiehkura(kiehkura),
    weakPointLifetime + (KiehkuraPointsCount >= 5 ? 2000 : 0)
  );
  kiehkuras.push(kiehkura);
  draw();
}

function startKiehkuraSpawner() {
  if (kiehkuraSpawnTimer !== null) return;

  kiehkuraSpawnTimer = window.setInterval(() => {
    const pointsToSpawn = Math.min(2, Math.ceil(KiehkuraPointsCount / 2));
    for (let index = 0; index < pointsToSpawn; index++) {
      spawnKiehkura();
    }
  }, weakPointSpawnInterval);
}

function clearKiehkuras() {
  if (kiehkuraSpawnTimer !== null) {
    window.clearInterval(kiehkuraSpawnTimer);
    kiehkuraSpawnTimer = null;
  }
  for (const kiehkura of kiehkuras) {
    window.clearTimeout(kiehkura.expirationTimer);
  }
  kiehkuras.length = 0;
  activeKiehkuraSlider = null;
}

function activateMoneyBonus() {
  const duration = 6000 + KiehkuraPointsCount * 250;
  moneyBonusUntil = Math.max(Date.now(), moneyBonusUntil) + duration;

  if (moneyBonusTimer !== null) window.clearInterval(moneyBonusTimer);
  if (moneyBonusExpiryTimer !== null) window.clearTimeout(moneyBonusExpiryTimer);

  moneyBonusTimer = window.setInterval(updateStatus, 100);
  moneyBonusExpiryTimer = window.setTimeout(() => {
    moneyBonusUntil = 0;
    window.clearInterval(moneyBonusTimer);
    moneyBonusTimer = null;
    moneyBonusExpiryTimer = null;
    updateStatus();
  }, Math.max(0, moneyBonusUntil - Date.now()));
  updateStatus();
}

function getKiehkuraReward() {
  return (60 + getCoinsPerClick() * 3) * (1 + KiehkuraPointsCount * 0.25);
}

function getKiehkuraSliderProjection(kiehkura, position) {
  let distanceAlongPath = 0;
  let closestProjection = null;
  let closestDistanceSquared = Infinity;

  for (let index = 0; index < kiehkura.points.length - 1; index++) {
    const start = kiehkura.points[index];
    const end = kiehkura.points[index + 1];
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const segmentLengthSquared = deltaX * deltaX + deltaY * deltaY;
    const segmentLength = Math.sqrt(segmentLengthSquared);
    const progress = Math.max(0, Math.min(
      1,
      ((position.x - start.x) * deltaX + (position.y - start.y) * deltaY) /
        segmentLengthSquared
    ));
    const x = start.x + deltaX * progress;
    const y = start.y + deltaY * progress;
    const offsetX = position.x - x;
    const offsetY = position.y - y;
    const distanceSquared = offsetX * offsetX + offsetY * offsetY;

    if (distanceSquared < closestDistanceSquared) {
      closestDistanceSquared = distanceSquared;
      closestProjection = {
        x,
        y,
        progress: distanceAlongPath + segmentLength * progress
      };
    }
    distanceAlongPath += segmentLength;
  }

  if (closestProjection === null) return null;
  return {
    ...closestProjection,
    distance: Math.sqrt(closestDistanceSquared)
  };
}

function beginKiehkuraSlider(position) {
  for (let index = kiehkuras.length - 1; index >= 0; index--) {
    const kiehkura = kiehkuras[index];
    if (Math.hypot(
      position.x - kiehkura.ballPosition.x,
      position.y - kiehkura.ballPosition.y
    ) > kiehkuraRadius) continue;

    activeKiehkuraSlider = kiehkura;
    kiehkura.dragging = true;
    suppressNextClick = true;
    return true;
  }
  return false;
}

function traceKiehkuraSlider(position) {
  const kiehkura = activeKiehkuraSlider;
  if (!pointerDown || !kiehkura || !kiehkura.dragging) return;

  const projection = getKiehkuraSliderProjection(kiehkura, position);
  if (!projection || projection.distance > kiehkuraRadius) return;

  kiehkura.progress = projection.progress;
  kiehkura.ballPosition = { x: projection.x, y: projection.y };
  suppressNextClick = true;

  if (kiehkura.progress >= kiehkura.totalLength - 1) {
    removeKiehkura(kiehkura);
    activateMoneyBonus();
    earnCoins(getKiehkuraReward(), pointerX, pointerY);
    return;
  }
  draw();
}

function endKiehkuraSlider() {
  if (activeKiehkuraSlider) activeKiehkuraSlider.dragging = false;
  activeKiehkuraSlider = null;
}

function collectWeakPointAtPosition(position, clientX, clientY) {
  for (let index = weakPoints.length - 1; index >= 0; index--) {
    const point = weakPoints[index];
    if (Math.hypot(position.x - point.x, position.y - point.y) > weakPointRadius) continue;

    weakPoints.splice(index, 1);
    window.clearTimeout(point.expirationTimer);
    const reward = getWeakPointReward();
    earnCoins(reward.amount, clientX, clientY, reward.isCrit);
    return true;
  }
  return false;
}

function getUpgradeSquareAtPosition(position) {
  const y = canvas.height - upgradeSquareSize;
  for (let index = upgradeSquares.length - 1; index >= 0; index--) {
    const square = upgradeSquares[index];
    if (
      position.x >= square.x &&
      position.x <= square.x + upgradeSquareSize &&
      position.y >= y &&
      position.y <= y + upgradeSquareSize
    ) {
      return square;
    }
  }
  return null;
}

function moveDraggedUpgradeSquare(position) {
  if (draggedUpgradeSquare === null || position === null) return;
  const maxX = Math.max(0, getGameAreaWidth() - upgradeSquareSize);
  draggedUpgradeSquare.x = Math.max(
    0,
    Math.min(maxX, position.x - upgradeDragOffsetX)
  );
  draw();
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
    const bounds = canvas.getBoundingClientRect();
    const x = bounds.left + coinCenterX * bounds.width / canvas.width;
    const y = bounds.top + coinCenterY * bounds.height / canvas.height;
    const result = getCoinsForClicks(autoClickerCount);
    earnCoins(result.amount, x, y, result.isCrit);
    return {
  amount: earnings,
  isCrit: critCountForClicks > 0
};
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

// Lisää hiiren liikkeen kuuntelija
canvas.addEventListener("pointermove", (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
  const position = getCanvasPosition(event);
  if (position !== null) {
    if (draggedUpgradeSquare !== null) {
      moveDraggedUpgradeSquare(position);
    } else {
      traceKiehkuras(position, lastCanvasPointerPosition);
      if (pointerDown && collectWeakPointAtPosition(position, event.clientX, event.clientY)) {
        suppressNextClick = true;
      }
    traceKiehkuraSlider(position);
    if (pointerDown && collectWeakPointAtPosition(position, event.clientX, event.clientY)) {
      suppressNextClick = true;
    }
  }
});
// Lisää hiiren painalluksen kuuntelija
canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;

  pointerDown = true;
  pointerX = event.clientX;
  pointerY = event.clientY;
  lastCanvasPointerPosition = getCanvasPosition(event);
  if (lastCanvasPointerPosition !== null) {
    draggedUpgradeSquare = getUpgradeSquareAtPosition(lastCanvasPointerPosition);
    if (draggedUpgradeSquare !== null) {
      upgradeDragOffsetX = lastCanvasPointerPosition.x - draggedUpgradeSquare.x;
  const position = getCanvasPosition(event);
  if (position !== null) {
    beginKiehkuraSlider(position);
    if (collectWeakPointAtPosition(position, event.clientX, event.clientY)) {
      suppressNextClick = true;
      canvas.classList.add("dragging");
    } else {
      traceKiehkuras(lastCanvasPointerPosition, lastCanvasPointerPosition);
      if (collectWeakPointAtPosition(lastCanvasPointerPosition, event.clientX, event.clientY)) {
        suppressNextClick = true;
      }
    }
  }
  canvas.setPointerCapture(event.pointerId);
});
// Lisää hiiren vapauttamisen kuuntelija
canvas.addEventListener("pointerup", (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
  const position = getCanvasPosition(event);
  if (pointerDown && position !== null) {
    if (draggedUpgradeSquare !== null) {
      moveDraggedUpgradeSquare(position);
      saveGameState();
    } else {
      traceKiehkuras(position, lastCanvasPointerPosition);
      if (collectWeakPointAtPosition(position, event.clientX, event.clientY)) {
        suppressNextClick = true;
      }
    traceKiehkuraSlider(position);
    if (collectWeakPointAtPosition(position, event.clientX, event.clientY)) {
      suppressNextClick = true;
    }
  }
  draggedUpgradeSquare = null;
  upgradeDragOffsetX = 0;
  canvas.classList.remove("dragging");
  pointerDown = false;
  endKiehkuraSlider();
});
// Lisää hiiren poistumisen kuuntelija 
canvas.addEventListener("pointercancel", () => {
  pointerDown = false;
  lastCanvasPointerPosition = null;
  draggedUpgradeSquare = null;
  upgradeDragOffsetX = 0;
  canvas.classList.remove("dragging");
  endKiehkuraSlider();
  suppressNextClick = false;
});
// Lisää hiiren klikkauksen kuuntelija
function isOverSymbol(event) {
  const position = getCanvasPosition(event);
  return position !== null &&
    Math.hypot(position.x - coinCenterX, position.y - coinCenterY) <= coinRadius;
}

canvas.addEventListener("click", (event) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }

  const position = getCanvasPosition(event);
  if (position === null) return;

  if (collectWeakPointAtPosition(position, event.clientX, event.clientY)) return;

  if (isOverSymbol(event)) {
    const result = getCoinsForClicks(1);
    earnCoins(result.amount, event.clientX, event.clientY, result.isCrit);
    earnCoins(getCoinsForClicks(1), event.clientX, event.clientY);
  }
});



/// päivitykset kaupassa ///

// Lisää auto-clicker
autoClickerButton.addEventListener("click", () => {
  if (coins < autoClickerCost) return;

  coins -= autoClickerCost;
  autoClickerCount++;
  UpgradeBuildings("autoClicker");
  autoClickerCost *= 3;
  saveGameState();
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
// Lisää Kiehkura Points -päivitys
KiehkuraPointsButton.addEventListener("click", () => {
  if (coins < KiehkuraPointsCost) return;

  coins -= KiehkuraPointsCost;
  KiehkuraPointsCount++;
  UpgradeBuildings("KiehkuraPoints");
  KiehkuraPointsCost *= 3;
  saveGameState();
  draw();
  spawnKiehkura();
  startKiehkuraSpawner();
});






// nollaus
document.getElementById("resetButton").addEventListener("click", () => {
  stopAutoClicker();
  clearWeakPoints();
  clearKiehkuras();
  if (moneyBonusTimer !== null) window.clearInterval(moneyBonusTimer);
  if (moneyBonusExpiryTimer !== null) window.clearTimeout(moneyBonusExpiryTimer);
  moneyBonusTimer = null;
  moneyBonusExpiryTimer = null;
  moneyBonusUntil = 0;
  pointerDown = false;
  suppressNextClick = false;
  draggedUpgradeSquare = null;
  upgradeDragOffsetX = 0;
  canvas.classList.remove("dragging");
  coins = 0;
  autoClickerCost = 45;
  autoClickerCount = 0;
  moreClickValueCost = 45;
  moreClickValuePurchases = 0;
  critCost = 100;
  critCount = 0;
  weakPointsCost = 400;
  weakPointsCount = 0;
  KiehkuraPointsCost = 1000;
  KiehkuraPointsCount = 0;
// Tyhjennä ostetut päivitykset ja nollaa tila
  boughtUpgrades.autoClicker = 0;
  boughtUpgrades.moreClickValue = 0;
  boughtUpgrades.crit = 0;
  boughtUpgrades.weakPoints = 0;
  boughtUpgrades.KiehkuraPoints = 0;
  upgradeSquares.length = 0;
  saveGameState();
  draw();

});



startAutoClicker();
startWeakPointSpawner();
if (KiehkuraPointsCount > 0) {
  spawnKiehkura();
  startKiehkuraSpawner();
}
draw();
