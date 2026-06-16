# BigQuery Release Notes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Python Flask web application that fetches Google Cloud BigQuery release notes from an XML feed, parses them to JSON, displays them in a modern, dark-mode-first dashboard with a refresh spinner, and allows tweeting selected releases.

**Architecture:** A single-page Flask web application. Flask serves static HTML/JS/CSS assets and exposes a `/api/releases` endpoint that fetches the external XML feed and parses it. The client uses AJAX to fetch this endpoint, renders the feed entries as interactive cards, and launches Twitter Web Intents for sharing.

**Tech Stack:** Python 3, Flask, requests, pytest (testing), vanilla HTML5, CSS3, JavaScript (ES6).

---

### Task 1: Scaffolding, Dependencies, and Test Setup

**Files:**
- Create: `requirements.txt`
- Create: `tests/conftest.py`
- Create: `tests/test_routes.py`

- [ ] **Step 1: Create requirements.txt**
Create `requirements.txt` with Flask, requests, and pytest.
```
flask==3.0.3
requests==2.31.0
pytest==8.2.1
```

- [ ] **Step 2: Install dependencies**
Run: `pip install -r requirements.txt` (or verify it runs successfully).

- [ ] **Step 3: Create tests/conftest.py**
Set up the pytest fixture for testing the Flask client.
```python
import pytest
import sys
import os

# Add project root to python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

@pytest.fixture
def client():
    from app import app
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client
```

- [ ] **Step 4: Create a failing route test**
Write a basic test checking that `GET /` returns a 200 OK.
```python
def test_home_page(client):
    response = client.get('/')
    assert response.status_code == 200
```

- [ ] **Step 5: Run tests to verify it fails**
Run: `pytest tests/test_routes.py`
Expected: Fail (ModuleNotFoundError: No module named 'app')

- [ ] **Step 6: Commit**
```bash
git add requirements.txt tests/conftest.py tests/test_routes.py
git commit -m "test: add routing test setup and requirements"
```


### Task 2: Serve Home Page Route

**Files:**
- Create: `app.py`
- Create: `templates/index.html`

- [ ] **Step 1: Write a minimal HTML template**
Create `templates/index.html` with a basic layout and page title:
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BigQuery Release Notes</title>
</head>
<body>
    <h1>BigQuery Release Notes Tracker</h1>
</body>
</html>
```

- [ ] **Step 2: Write minimal Flask server**
Create `app.py` to serve the index.html on `/`.
```python
from flask import Flask, render_template

app = Flask(__name__)

@app.route('/')
def home():
    return render_template('index.html')

if __name__ == '__main__':
    app.run(debug=True)
```

- [ ] **Step 3: Run the test to verify it passes**
Run: `pytest tests/test_routes.py`
Expected: PASS

- [ ] **Step 4: Commit**
```bash
git add app.py templates/index.html
git commit -m "feat: serve home page route"
```


### Task 3: Implement Feed Parsing Endpoint `/api/releases`

**Files:**
- Modify: `tests/test_routes.py`
- Modify: `app.py`

- [ ] **Step 1: Write test for /api/releases with mocked feed**
Modify `tests/test_routes.py` to assert that the releases API endpoint parses an XML feed and returns correctly formatted JSON.
Add these tests:
```python
from unittest.mock import patch, MagicMock

SAMPLE_ATOM_FEED = """<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>BigQuery Release Notes</title>
  <entry>
    <id>tag:google.com,2026:bq-note-1</id>
    <title>BigQuery update on 2026-06-15</title>
    <updated>2026-06-15T12:00:00Z</updated>
    <content type="html">&lt;p&gt;BigQuery now supports new SQL features.&lt;/p&gt;</content>
    <link href="https://cloud.google.com/bigquery/docs/release-notes#June_15_2026"/>
  </entry>
</feed>
"""

@patch('requests.get')
def test_get_releases_endpoint(mock_get, client):
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.content = SAMPLE_ATOM_FEED.encode('utf-8')
    mock_get.return_value = mock_response

    response = client.get('/api/releases')
    assert response.status_code == 200
    data = response.json
    assert len(data) == 1
    assert data[0]['id'] == "tag:google.com,2026:bq-note-1"
    assert data[0]['title'] == "BigQuery update on 2026-06-15"
    assert data[0]['updated'] == "2026-06-15T12:00:00Z"
    assert "BigQuery now supports new SQL features" in data[0]['content']
    assert data[0]['link'] == "https://cloud.google.com/bigquery/docs/release-notes#June_15_2026"

@patch('requests.get')
def test_get_releases_endpoint_failure(mock_get, client):
    mock_get.side_effect = Exception("Connection error")
    response = client.get('/api/releases')
    assert response.status_code == 500
    assert response.json == {"error": "Failed to fetch or parse release notes"}
```

- [ ] **Step 2: Run test to verify it fails**
Run: `pytest tests/test_routes.py`
Expected: FAIL on `test_get_releases_endpoint` and `test_get_releases_endpoint_failure` (404 /api/releases Not Found)

- [ ] **Step 3: Implement `/api/releases` parsing in `app.py`**
Modify `app.py` to fetch and parse the XML feed using standard XML libraries.
```python
import requests
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        # Parse XML
        root = ET.fromstring(response.content)
        
        # Atom namespaces
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        releases = []
        for entry in root.findall('atom:entry', ns):
            id_val = entry.find('atom:id', ns)
            title_val = entry.find('atom:title', ns)
            updated_val = entry.find('atom:updated', ns)
            if updated_val is None:
                updated_val = entry.find('atom:published', ns)
            content_val = entry.find('atom:content', ns)
            link_el = entry.find('atom:link', ns)
            
            link_href = link_el.attrib.get('href', '') if link_el is not None else ''
            
            releases.append({
                'id': id_val.text if id_val is not None else '',
                'title': title_val.text if title_val is not None else 'BigQuery Release Note',
                'updated': updated_val.text if updated_val is not None else '',
                'content': content_val.text if content_val is not None else '',
                'link': link_href
            })
            
        return jsonify(releases)
    except Exception as e:
        return jsonify({"error": "Failed to fetch or parse release notes"}), 500

if __name__ == '__main__':
    app.run(debug=True)
```

- [ ] **Step 4: Run tests to verify they pass**
Run: `pytest tests/test_routes.py`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add app.py tests/test_routes.py
git commit -m "feat: implement /api/releases parsing feed endpoint"
```


### Task 4: UI Design and Semantic HTML Layout

**Files:**
- Create: `static/css/style.css`
- Modify: `templates/index.html`

- [ ] **Step 1: Write modern premium CSS stylesheet**
Create `static/css/style.css` with dark mode aesthetic, layout grid, cards, and refresh spinner styling.
```css
:root {
    --bg-primary: #0f172a;
    --bg-secondary: #1e293b;
    --text-primary: #f8fafc;
    --text-secondary: #94a3b8;
    --accent: #3b82f6;
    --accent-hover: #2563eb;
    --accent-light: rgba(59, 130, 246, 0.1);
    --border: #334155;
    --error: #ef4444;
}

* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}

body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background-color: var(--bg-primary);
    color: var(--text-primary);
    line-height: 1.6;
    padding: 2rem 1rem;
    display: flex;
    justify-content: center;
}

.container {
    max-width: 900px;
    width: 100%;
}

header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    border-bottom: 1px solid var(--border);
    padding-bottom: 1.5rem;
}

h1 {
    font-size: 1.8rem;
    font-weight: 700;
    letter-spacing: -0.025em;
}

.refresh-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background-color: var(--accent);
    color: #ffffff;
    border: none;
    padding: 0.6rem 1.2rem;
    border-radius: 0.375rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s, transform 0.1s;
}

.refresh-btn:hover {
    background-color: var(--accent-hover);
}

.refresh-btn:active {
    transform: scale(0.98);
}

.spinner {
    width: 1rem;
    height: 1rem;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: #ffffff;
    border-radius: 50%;
    display: none;
    animation: spin 0.8s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

.loading .spinner {
    display: inline-block;
}

#releases-container {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.card {
    background-color: var(--bg-secondary);
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    padding: 1.5rem;
    transition: border-color 0.2s;
}

.card:hover {
    border-color: var(--accent);
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1rem;
}

.card-date {
    font-size: 0.875rem;
    color: var(--text-secondary);
    background-color: var(--accent-light);
    color: var(--accent);
    padding: 0.2rem 0.6rem;
    border-radius: 0.25rem;
    font-weight: 600;
}

.card-title {
    font-size: 1.2rem;
    margin-top: 0.5rem;
    font-weight: 600;
}

.card-content {
    color: var(--text-secondary);
    font-size: 0.95rem;
    margin-bottom: 1.2rem;
}

.card-content p {
    margin-bottom: 0.75rem;
}

.card-content p:last-child {
    margin-bottom: 0;
}

.card-content a {
    color: var(--accent);
    text-decoration: none;
}

.card-content a:hover {
    text-decoration: underline;
}

.card-actions {
    display: flex;
    gap: 1rem;
}

.tweet-btn {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    background-color: transparent;
    border: 1px solid var(--accent);
    color: var(--accent);
    padding: 0.5rem 1rem;
    border-radius: 0.375rem;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s, color 0.2s;
}

.tweet-btn:hover {
    background-color: var(--accent);
    color: #ffffff;
}

.error-card {
    border-color: var(--error);
    background-color: rgba(239, 68, 68, 0.05);
    text-align: center;
    padding: 2rem;
}

.error-msg {
    color: var(--error);
    font-weight: 600;
    margin-bottom: 1rem;
}
```

- [ ] **Step 2: Update HTML layout**
Modify `templates/index.html` to load Google Fonts, reference styles and javascript, and specify UI wrapper structure.
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BigQuery Release Notes</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ url_for('static', filename='css/style.css') }}">
</head>
<body>
    <div class="container">
        <header>
            <h1>BigQuery Release Notes</h1>
            <button id="refresh-btn" class="refresh-btn">
                <span class="spinner" id="refresh-spinner"></span>
                <span id="refresh-text">Refresh</span>
            </button>
        </header>

        <main id="releases-container">
            <!-- Dynamic release cards injected here -->
        </main>
    </div>
    <script src="{{ url_for('static', filename='js/app.js') }}"></script>
</body>
</html>
```

- [ ] **Step 3: Commit UI setup**
```bash
git add static/css/style.css templates/index.html
git commit -m "feat: design dashboard UI layout and styles"
```


### Task 5: Dynamic Client Fetch, Rendering, and Twitter Share

**Files:**
- Create: `static/js/app.js`

- [ ] **Step 1: Write frontend JS script**
Create `static/js/app.js` implementing:
1. XML/JSON response fetching from `/api/releases`.
2. UI card generation from results.
3. Date formatting (e.g. `2026-06-15T12:00:00Z` to readable string).
4. Twitter intent formulation (formatting and shortening tweet text to meet the 280 character limit).
```javascript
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
```

- [ ] **Step 2: Commit javascript logic**
```bash
git add static/js/app.js
git commit -m "feat: add frontend api fetch, rendering, and Twitter sharing logic"
```
