// profile.js

// ===== Simple Message Popup =====
const showMessage = (message, type = 'success') => {
    const msg = document.createElement('div');
    msg.className = `message ${type}`;
    msg.textContent = message;
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 3000);
};

//  Local Storage Helpers 
const StorageManager = {
    get(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
};

const { ipcRenderer } = require("electron"); // <-- IPC for saving data.txt

let currentReviewAnimeId = null;

//  Load User Profile Stats 
function renderStats() {
    const watchlist = StorageManager.get('watchlist') || [];
    const totalEpisodes = watchlist.reduce((sum, item) => sum + (item.watched_episodes || 0), 0);
    const completed = watchlist.filter(item => item.episodes > 0 && item.watched_episodes >= item.episodes).length;

    const container = document.getElementById('stats');
    container.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${watchlist.length}</div>
            <div class="stat-label">Total Anime</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${totalEpisodes}</div>
            <div class="stat-label">Episodes Watched</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${completed}</div>
            <div class="stat-label">Completed</div>
        </div>
    `;
}

//  Render Watchlist 
function renderWatchlist() {
    const watchlist = StorageManager.get('watchlist') || [];
    const reviews = StorageManager.get('reviews') || {};
    const container = document.getElementById('watchlist');

    if (!watchlist.length) {
        container.innerHTML = `
            <div class="empty-state">
                <h2>Your watchlist is empty</h2>
                <p>Start adding anime from the home page!</p>
                <button class="btn btn-update" style="margin-top: 20px;" onclick="window.location.href='index.html'">
                    Browse Anime
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = watchlist.map(item => {
        const progress = item.episodes > 0 ? (item.watched_episodes / item.episodes) * 100 : 0;
        const hasReview = !!reviews[item.mal_id];

        return `
            <div class="watchlist-item">
                <div class="item-image">
                    <img src="${item.image}" alt="${item.title}">
                </div>

                <div class="item-info">
                    <h3>${item.title}</h3>
                    <div class="item-progress">
                        <p class="progress-text">Episodes: ${item.watched_episodes} / ${item.episodes || '?'}</p>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                    </div>
                    <div class="item-controls">
                        <div class="episode-input">
                            <input type="number" id="episodes-${item.mal_id}" value="${item.watched_episodes}" min="0" max="${item.episodes || 999}">
                            <button class="btn btn-update" onclick="updateProgress(${item.mal_id})">Update</button>
                        </div>
                    </div>
                </div>

                <div class="item-actions">
                    <button class="btn btn-review" onclick="openReviewModal(${item.mal_id})">
                        ${hasReview ? '➕ Add Review' : '➕ Add Review'}
                    </button>
                    <button class="btn btn-delete" onclick="deleteFromWatchlist(${item.mal_id})">🗑️ Remove</button>
                </div>
            </div>
        `;
    }).join('');
}

//  Update Progress 
function updateProgress(mal_id) {
    const watchlist = StorageManager.get('watchlist') || [];
    const item = watchlist.find(a => a.mal_id === mal_id);
    if (!item) return showMessage('Anime not found', 'error');

    const value = parseInt(document.getElementById(`episodes-${mal_id}`).value) || 0;
    if (value < 0 || (item.episodes && value > item.episodes)) {
        return showMessage('Invalid episode number', 'error');
    }

    item.watched_episodes = value;
    StorageManager.set('watchlist', watchlist);
    showMessage('Progress updated!', 'success');
    renderStats();
    renderWatchlist();
}

//  Delete Anime from Watchlist 
function deleteFromWatchlist(mal_id) {
    if (!confirm('Remove this anime from watchlist?')) return;

    let watchlist = StorageManager.get('watchlist') || [];
    watchlist = watchlist.filter(a => a.mal_id !== mal_id);
    StorageManager.set('watchlist', watchlist);

    // Also remove review if exists
    const reviews = StorageManager.get('reviews') || {};
    delete reviews[mal_id];
    StorageManager.set('reviews', reviews);

    // Save updated reviews to data.txt
    saveReviewsToFile();

    showMessage('Anime removed!', 'success');
    renderStats();
    renderWatchlist();
}

//  Review Modal 
function openReviewModal(mal_id) {
    currentReviewAnimeId = mal_id;
    const reviews = StorageManager.get('reviews') || {};
    document.getElementById('reviewText').value = reviews[mal_id]?.text || '';
    document.getElementById('reviewModal').classList.add('active');
}

function closeReviewModal() {
    document.getElementById('reviewModal').classList.remove('active');
    currentReviewAnimeId = null;
}

//  Save Review 
function saveReview() {
    if (!currentReviewAnimeId) return;

    const reviewText = document.getElementById('reviewText').value.trim();
    if (!reviewText) return showMessage('Please write a review', 'error');

    // Update localStorage
    const reviews = StorageManager.get('reviews') || {};
    reviews[currentReviewAnimeId] = {
        text: reviewText,
        date: new Date().toISOString()
    };
    StorageManager.set('reviews', reviews);

    // Save to data.txt via main process
    saveReviewsToFile();

    showMessage('Review saved!', 'success');
    closeReviewModal();
    renderWatchlist();
}

//  Save reviews to data.txt via IPC 
function saveReviewsToFile() {
    const reviews = StorageManager.get('reviews') || {};
    const data = { reviews };

    ipcRenderer.invoke("save-review-data", data)
        .then(response => {
            if (response.success) {
                console.log("✅ Reviews saved to data.txt:", response.path);
            } else {
                console.error("❌ Save failed:", response.error);
            }
        })
        .catch(err => console.error("IPC Error:", err));
}

//  Initialize 
document.addEventListener('DOMContentLoaded', () => {
    renderStats();
    renderWatchlist();
});