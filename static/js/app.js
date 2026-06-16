document.addEventListener('DOMContentLoaded', () => {
    const refreshBtn = document.getElementById('refresh-btn');
    const container = document.getElementById('releases-container');

    let releasesData = [];

    // Helper to format date
    function formatDate(dateString) {
        if (!dateString) return 'Recent';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (e) {
            return dateString;
        }
    }

    // Helper to strip HTML tags for twitter preview text
    function stripHtml(html) {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return doc.body.textContent || "";
    }

    // Fetch and render release notes
    async function loadReleases() {
        // Show loading state
        refreshBtn.classList.add('loading');
        container.innerHTML = '<div style="text-align: center; color: var(--text-secondary);">Loading release notes...</div>';

        try {
            const response = await fetch('/api/releases');
            if (!response.ok) {
                throw new Error('API failed');
            }
            releasesData = await response.json();
            renderReleases(releasesData);
        } catch (error) {
            console.error('Error fetching release notes:', error);
            container.innerHTML = `
                <div class="card error-card">
                    <p class="error-msg">Failed to load BigQuery release notes.</p>
                    <button class="refresh-btn" id="retry-btn" style="margin: 0 auto;">Retry</button>
                </div>
            `;
            document.getElementById('retry-btn').addEventListener('click', loadReleases);
        } finally {
            refreshBtn.classList.remove('loading');
        }
    }

    // Render cards to UI
    function renderReleases(releases) {
        if (!releases || releases.length === 0) {
            container.innerHTML = '<div style="text-align: center; color: var(--text-secondary);">No release notes found.</div>';
            return;
        }

        container.innerHTML = '';
        releases.forEach((release, index) => {
            const card = document.createElement('div');
            card.className = 'card';

            const formattedDate = formatDate(release.updated);

            card.innerHTML = `
                <div class="card-header">
                    <div>
                        <span class="card-date">${formattedDate}</span>
                        <h2 class="card-title">${release.title || 'BigQuery Update'}</h2>
                    </div>
                </div>
                <div class="card-content">
                    ${release.content}
                </div>
                <div class="card-actions">
                    <button class="tweet-btn" data-index="${index}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block; vertical-align:middle; margin-right:4px;">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        Tweet
                    </button>
                </div>
            `;

            container.appendChild(card);
        });

        // Add event listeners for tweet buttons
        container.querySelectorAll('.tweet-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = e.currentTarget.getAttribute('data-index');
                shareOnTwitter(idx);
            });
        });
    }

    // Twitter Web Intent logic
    function shareOnTwitter(index) {
        const release = releasesData[index];
        if (!release) return;

        const dateStr = formatDate(release.updated);
        const titleText = release.title || 'BigQuery Update';
        const cleanContent = stripHtml(release.content).replace(/\s+/g, ' ').trim();
        const fallbackUrl = 'https://cloud.google.com/bigquery/docs/release-notes';
        const shareUrl = release.link || fallbackUrl;

        // Draft Tweet text
        const prefix = `[BigQuery Release - ${dateStr}] ${titleText}: `;
        const suffix = ` ${shareUrl}`;

        // Max characters limit: 280
        // Twitter treats URL as 23 characters
        const urlLength = 23;
        const availableLength = 280 - prefix.length - urlLength - 4; // 4 for quotes and ellipsis

        let bodyText = cleanContent;
        if (bodyText.length > availableLength) {
            bodyText = bodyText.substring(0, availableLength - 3) + '...';
        }

        const tweetText = `${prefix}"${bodyText}"${suffix}`;
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;

        window.open(tweetUrl, '_blank', 'noopener,noreferrer');
    }

    // Initialize load on load
    loadReleases();

    // Event listener for main refresh button
    refreshBtn.addEventListener('click', loadReleases);
});
