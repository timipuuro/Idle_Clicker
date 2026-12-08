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