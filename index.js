// index.js

// API Base URL
const API_BASE = "https://api.jikan.moe/v4";

// Message Popup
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

// Fetch Helper (using .then())
function fetchAnime(endpoint) {
  return fetch(`${API_BASE}${endpoint}`)
    .then((res) => res.json())
    .then((data) => data.data || [])
    .catch((err) => {
      console.error("API Error:", err);
      showMessage("Failed to fetch data", "error");
      return [];
    });
}

// Hero / Spotlight Anime
function loadHeroAnime() {
  fetchAnime("/seasons/now?limit=1").then((data) => {
    if (data.length > 0) updateHeroSection(data[0]);
  });
}

function updateHeroSection(anime) {
  const heroSection = document.querySelector(".hero-section");
  const titleEl = document.querySelector(".hero-title");
  const descEl = document.querySelector(".hero-description");
  const metaEl = document.querySelector(".hero-meta");
  const badgeEl = document.querySelector(".spotlight-badge");

  const bgImage =
    anime.trailer?.images?.maximum_image_url ||
    anime.images?.jpg?.large_image_url;

  heroSection.style.backgroundImage = `
    linear-gradient(to top, rgba(26, 26, 46, 0.95), rgba(26, 26, 46, 0.4)),
    url("${bgImage}")
  `;
  heroSection.style.backgroundSize = "cover";
  heroSection.style.backgroundPosition = "center";

  badgeEl.textContent = `#${anime.rank || "1"} Spotlight`;
  titleEl.textContent = anime.title;
  metaEl.innerHTML = `
    <span>📺 ${anime.type || "TV"}</span>
    <span>⭐ ${anime.score || "N/A"}</span>
    <span>📅 ${anime.aired?.string || "N/A"}</span>
  `;
  descEl.textContent = anime.synopsis || "No description available.";

  // Buttons
  document.querySelector(".btn-primary").onclick = () =>
    goToAnimeDetails(anime.mal_id);
  document.querySelector(".btn-secondary").onclick = () =>
    addToWatchlist(anime);
}

// Trending Anime Section
function loadTrendingAnime() {
  const list = document.querySelector(".anime-slider");
  list.innerHTML = `<div class="loading">Loading trending anime...</div>`;

  fetchAnime("/top/anime?limit=12").then((data) => {
    if (data.length === 0) {
      list.innerHTML = `<div class="loading">No trending anime found.</div>`;
      return;
    }

    list.innerHTML = data
      .map(
        (anime) => `
        <div class="anime-card" data-id="${anime.mal_id}">
          <div class="anime-card-image">
            <img src="${anime.images.jpg.large_image_url}" alt="${anime.title}">
            <div class="anime-badge">${anime.type || "TV"}</div>
          </div>
          <h3 class="anime-title">${anime.title}</h3>
        </div>
      `
      )
      .join("");

    // Add click listeners for details
    document.querySelectorAll(".anime-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-id");
        goToAnimeDetails(id);
      });
    });
  });
}

// Search Anime
function searchAnime() {
  const query = document.querySelector(".search-input").value.trim();
  const resultSection = document.querySelector(".anime-slider");

  if (!query) {
    showMessage("Please enter a search term", "error");
    return;
  }

  resultSection.innerHTML = `<div class="loading">Searching for "${query}"...</div>`;

  fetchAnime(`/anime?q=${encodeURIComponent(query)}&limit=20`).then((results) => {
    if (results.length > 0) {
      showMessage(`Found ${results.length} results`, "success");
      displayAnimeResults(results);
    } else {
      resultSection.innerHTML = `<div class="loading">No anime found for "${query}".</div>`;
      showMessage("No anime found", "info");
    }
  });
}

// Display Anime Results
function displayAnimeResults(animeList) {
  const container = document.querySelector(".anime-slider");
  container.innerHTML = animeList
    .map(
      (anime) => `
      <div class="anime-card" data-id="${anime.mal_id}">
        <div class="anime-card-image">
          <img src="${anime.images.jpg.large_image_url}" alt="${anime.title}">
          <div class="anime-badge">${anime.type || "TV"}</div>
        </div>
        <h3 class="anime-title">${anime.title}</h3>
      </div>
    `
    )
    .join("");

  // Add click listeners for anime cards
  document.querySelectorAll(".anime-card").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.getAttribute("data-id");
      goToAnimeDetails(id);
    });
  });
}

// Navigation — go to detail page
function goToAnimeDetails(id) {
  // Store anime ID in sessionStorage so details page can use it
  sessionStorage.setItem("selectedAnimeId", id);
  window.location.href = "anime.html";
}

// Page Load
document.addEventListener("DOMContentLoaded", function () {
  const searchBtn = document.querySelector(".search-btn");
  const searchInput = document.querySelector(".search-input");

  // Search functionality
  searchBtn.addEventListener("click", searchAnime);
  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") searchAnime();
  });

  // Random Anime button
  const randomBtn = document.getElementById("randomAnimeLink");
  randomBtn.addEventListener("click", (e) => {
    e.preventDefault(); // Prevent default anchor behavior
    goToRandomAnime();  // Call the function that selects a random anime
  });

  // Load initial content
  loadHeroAnime();
  loadTrendingAnime();
});

// Random Anime Feature
function goToRandomAnime() {
  // Fetch top 25  anime
  fetchAnime("/top/anime?limit=25").then((data) => {
    if (data.length === 0) {
      showMessage("No anime available for random selection", "error");
      return;
    }

    // Pick a random anime from the list
    const randomIndex = Math.floor(Math.random() * data.length);
    const randomAnime = data[randomIndex];

    // Store the selected anime ID in sessionStorage
    sessionStorage.setItem("selectedAnimeId", randomAnime.mal_id);

    // Redirect to anime.html
    window.location.href = "anime.html";
  });
}