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

    function save() {
      localStorage.setItem(STORAGE_KEY, String(coins));
    }

    function draw() {
      document.getElementById("coinCount").textContent = String(coins);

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