// review.js

const { ipcRenderer } = require("electron");


// Popup message handler

const showMessage = (message, type = "success") => {
    const msg = document.createElement("div");
    msg.className = `message ${type}`;
    msg.textContent = message;
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 3000);
};


// State

let currentEditAnimeId = null;


// Load review data from data.txt via main process

function loadReviewsFromFile() {
    ipcRenderer.invoke("load-review-data").then((data) => {
        if (data && data.reviews) {
            localStorage.setItem("reviews", JSON.stringify(data.reviews));
            console.log("✅ Reviews loaded from file.");
        } else {
            console.log("ℹ️ No existing review data found, starting fresh.");
        }
        renderRatingStats();
        renderReviews();
    }).catch((err) => {
        console.error("❌ Error loading review data:", err);
    });
}


// Render Rating Stats

function renderRatingStats() {
    const reviews = JSON.parse(localStorage.getItem("reviews")) || {};
    const watchlist = JSON.parse(localStorage.getItem("watchlist")) || [];

    const totalReviews = Object.keys(reviews).length;
    const totalAnime = watchlist.length;
    const reviewPercentage =
        totalAnime > 0 ? Math.round((totalReviews / totalAnime) * 100) : 0;

    const statsContainer = document.getElementById("ratingStats");
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-value">${totalReviews}</div>
                <div class="stat-label">Total Reviews</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${reviewPercentage}%</div>
                <div class="stat-label">Anime Reviewed</div>
            </div>
        `;
    }
}


// Render Reviews

function renderReviews() {
    const reviews = JSON.parse(localStorage.getItem("reviews")) || {};
    const watchlist = JSON.parse(localStorage.getItem("watchlist")) || [];
    const container = document.getElementById("reviewsList");

    if (!container) return;

    if (Object.keys(reviews).length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h2>No reviews yet</h2>
                <p>Start adding reviews from your watchlist!</p>
                <button class="btn btn-edit" style="margin-top: 20px;" onclick="window.location.href='profile.html'">
                    Go to Watchlist
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = Object.entries(reviews)
        .map(([animeId, review]) => {
            const anime = watchlist.find((a) => a.mal_id == animeId);
            if (!anime) return "";

            const reviewDate = new Date(review.date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
            });

            return `
                <div class="review-card">
                    <div class="review-image">
                        <img src="${anime.image}" alt="${anime.title}">
                    </div>
                    <div class="review-content">
                        <h3>${anime.title}</h3>
                        <div class="review-meta">
                            <span>📅 ${reviewDate}</span>
                            <span>📺 ${anime.watched_episodes || 0}/${anime.episodes || "?"} episodes</span>
                        </div>
                        <div class="review-text">${review.text}</div>
                        <div class="review-actions">
                            <button class="btn btn-edit" onclick="openEditModal(${animeId})">✏️ Edit Review</button>
                            <button class="btn btn-delete" onclick="deleteReview(${animeId})">🗑️ Delete Review</button>
                        </div>
                    </div>
                </div>
            `;
        })
        .join("");
}


// Open & Close Edit Modal

function openEditModal(animeId) {
    currentEditAnimeId = animeId;
    const reviews = JSON.parse(localStorage.getItem("reviews")) || {};
    const review = reviews[animeId];

    if (review) {
        document.getElementById("editReviewText").value = review.text;
        document.getElementById("editModal").classList.add("active");
    }
}

function closeEditModal() {
    document.getElementById("editModal").classList.remove("active");
    currentEditAnimeId = null;
}


// Save or Edit Review

function saveEditedReview() {
    if (!currentEditAnimeId) return;

    const reviewText = document.getElementById("editReviewText").value.trim();
    if (!reviewText) return showMessage("Review cannot be empty", "error");

    const reviews = JSON.parse(localStorage.getItem("reviews")) || {};
    reviews[currentEditAnimeId] = {
        text: reviewText,
        date: new Date().toISOString(),
    };

    localStorage.setItem("reviews", JSON.stringify(reviews));
    showMessage("Review saved successfully!", "success");
    closeEditModal();

    renderRatingStats();
    renderReviews();

    // Save to file through main process
    saveDataToTextFile();
}


// Delete Review

function deleteReview(animeId) {
    if (!confirm("Are you sure you want to delete this review?")) return;

    const reviews = JSON.parse(localStorage.getItem("reviews")) || {};
    delete reviews[animeId];
    localStorage.setItem("reviews", JSON.stringify(reviews));

    showMessage("Review deleted successfully!", "success");

    renderRatingStats();
    renderReviews();

    saveDataToTextFile();
}


// Save to data.txt via Electron IPC

function saveDataToTextFile() {
    const reviews = JSON.parse(localStorage.getItem("reviews")) || {};
    const data = { reviews };

    ipcRenderer.invoke("save-review-data", data)
        .then((response) => {
            if (response.success) {
                console.log("✅ Reviews saved to:", response.path);
            } else {
                console.error("❌ Save failed:", response.error);
            }
        })
        .catch((err) => console.error("IPC Error:", err));
}


// Initialize on page load

document.addEventListener("DOMContentLoaded", () => {
    loadReviewsFromFile();
});