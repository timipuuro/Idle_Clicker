 const STORAGE_KEY = "idleFantasiaSave";
    const canvas = document.getElementById("gameCanvas");
    const context = canvas.getContext("2d");
    let coins = 0;
    let CoinsPerClick = 1;

    const coinRadius = 116;
    const coinCenterX = canvas.width / 2;
    const coinCenterY = canvas.height / 2;

    try {
      const saved = Number.parseInt(localStorage.getItem(STORAGE_KEY), 10);
      if (Number.isFinite(saved) && saved >= 0) coins = saved;
    } catch (error) {
      console.error("Could not load the saved game.", error);
    }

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

document.getElementById("menuButton").addEventListener("click", () => {
  popup.hidden = !popup.hidden;
});


      context.clearRect(0, 0, canvas.width, canvas.height);
      const gradient = context.createRadialGradient(coinCenterX, coinCenterY, 40, coinCenterX, coinCenterY, 300);
      gradient.addColorStop(0, "#7657d6");
      gradient.addColorStop(1, "#16082f");
      context.fillStyle = gradient;
      context.fillRect(0, 0, canvas.width, canvas.height);

      context.beginPath();
      context.arc(coinCenterX, coinCenterY, coinRadius, 0, Math.PI * 2);
      context.fillStyle = "#f3b82d";
      context.shadowColor = "rgba(255, 211, 106, .8)";
      context.shadowBlur = 28;
      
      context.fill();
      context.shadowBlur = 0;

      
    }

    function showCoinPopup(amount, x, y) {
      const popup = document.createElement("span");
      popup.className = "coin-popup";
      popup.textContent = `+${amount}`;
      popup.setAttribute("aria-hidden", "true");
      popup.style.left = `${x + 12}px`;
      popup.style.top = `${y - 18}px`;
      popup.addEventListener("animationend", () => popup.remove(), { once: true });
      document.body.appendChild(popup);
    }

    function earnCoin(x, y) {
      coins += CoinsPerClick;
      save();
      draw();
      showCoinPopup(CoinsPerClick, x, y);
    }
  }, 100);
}

function stopAutoClicker() {
  if (autoClickTimer !== null) {
    window.clearInterval(autoClickTimer);
    autoClickTimer = null;
  }
}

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

    canvas.addEventListener("click", (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * canvas.width / rect.width;
      const y = (event.clientY - rect.top) * canvas.height / rect.height;
      if (Math.hypot(x - coinCenterX, y - coinCenterY) <= coinRadius) {
        earnCoin(event.clientX, event.clientY);
      }
    });

    canvas.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const rect = canvas.getBoundingClientRect();
        earnCoin(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    });

    document.getElementById("resetButton").addEventListener("click", () => {
      coins = 0;
      save();
      draw();
    });

    draw();
