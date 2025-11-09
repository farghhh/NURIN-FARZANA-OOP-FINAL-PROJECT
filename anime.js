// anime.js

const API_URL = "https://api.jikan.moe/v4/anime/";

// Simple popup message
function showMessage(text, type = "info") {
  const msg = document.createElement("div");
  msg.textContent = text;
  msg.className = `message ${type}`;
  msg.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    padding: 12px 18px;
    border-radius: 8px;
    color: white;
    font-weight: 600;
    z-index: 2000;
    background-color: ${
      type === "success"
        ? "#10b981"
        : type === "error"
        ? "#ef4444"
        : "#667eea"
    };
  `;
  document.body.appendChild(msg);
  setTimeout(() => msg.remove(), 3000);
}

// Load anime details using
function loadAnimeDetails() {
  const animeId = sessionStorage.getItem("selectedAnimeId");

  if (!animeId) {
    document.getElementById("content").innerHTML =
      "<div class='loading'>No anime selected.</div>";
    return;
  }

  fetch(`${API_URL}${animeId}/full`)
    .then((res) => res.json())
    .then((data) => {
      const anime = data.data;
      if (!anime) {
        document.getElementById("content").innerHTML =
          "<div class='loading'>Anime not found.</div>";
        return;
      }

      const genres = anime.genres
        .map((g) => `<span class="genre-tag">${g.name}</span>`)
        .join("");
      const producers = anime.producers.map((p) => p.name).join(", ") || "N/A";

      document.getElementById("content").innerHTML = `
        <div class="anime-details">
          <div class="anime-poster">
            <img src="${anime.images.jpg.large_image_url}" alt="${anime.title}">
          </div>
          
          <div class="anime-info">
            <h1>${anime.title}</h1>
            <div class="genres">${genres}</div>

            <div class="info-grid">
              <div class="info-item"><div class="info-label">Score</div><div class="info-value">⭐ ${anime.score || "N/A"}</div></div>
              <div class="info-item"><div class="info-label">Rank</div><div class="info-value">#${anime.rank || "N/A"}</div></div>
              <div class="info-item"><div class="info-label">Popularity</div><div class="info-value">#${anime.popularity || "N/A"}</div></div>
              <div class="info-item"><div class="info-label">Episodes</div><div class="info-value">${anime.episodes || "?"}</div></div>
              <div class="info-item"><div class="info-label">Type</div><div class="info-value">${anime.type || "N/A"}</div></div>
              <div class="info-item"><div class="info-label">Source</div><div class="info-value">${anime.source || "N/A"}</div></div>
              <div class="info-item"><div class="info-label">Rating</div><div class="info-value">${anime.rating || "N/A"}</div></div>
              <div class="info-item"><div class="info-label">Aired</div><div class="info-value">${anime.aired.string || "N/A"}</div></div>
            </div>

            <div class="info-item" style="margin-bottom: 15px;">
              <div class="info-label">Producers</div>
              <div class="info-value" style="font-size: 14px;">${producers}</div>
            </div>

            <div class="actions">
              <button class="btn btn-primary" id="add-watchlist-btn">➕ Add to Watchlist</button>
              <button class="btn btn-secondary" onclick="window.open('${anime.url}', '_blank')">🔗 View on MyAnimeList</button>
            </div>
          </div>
        </div>

        <div class="synopsis">
          <h2>Synopsis</h2>
          <p>${anime.synopsis || "No synopsis available."}</p>
        </div>
      `;

      // Store globally
      window.currentAnime = anime;

      // Add listener
      document.getElementById("add-watchlist-btn").addEventListener("click", addToWatchlist);
    })
    .catch((error) => {
      console.error("Error loading details:", error);
      document.getElementById("content").innerHTML =
        "<div class='loading'>Failed to load anime details.</div>";
    });
}

// Add anime to watchlist
function addToWatchlist() {
  const anime = window.currentAnime;
  if (!anime) return;

  const watchlist = JSON.parse(localStorage.getItem("watchlist")) || [];

  const alreadyInList = watchlist.some(item => item.mal_id === anime.mal_id);
  if (alreadyInList) {
    showMessage("Anime already in watchlist!", "error");
    return;
  }

  watchlist.push({
    mal_id: anime.mal_id,
    title: anime.title,
    image: anime.images.jpg.large_image_url,
    episodes: anime.episodes || 0,
    watched_episodes: 0,
    status: "watching"
  });

  localStorage.setItem("watchlist", JSON.stringify(watchlist));
  showMessage("Added to watchlist!", "success");
}

// Run when page loads
document.addEventListener("DOMContentLoaded", loadAnimeDetails);