window.LeaderboardApi = Object.freeze({
  async getLeaderboard() {
    const response = await fetch("api.php", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Leaderboardin haku epäonnistui.");
    }

    return response.json();
  },

  async saveScore(name, score) {
    const response = await fetch("api.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ name, score })
    });

    if (!response.ok) {
      throw new Error("Pisteiden tallennus epäonnistui.");
    }
  }
});
