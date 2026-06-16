# Design Specification: BigQuery Release Notes Web Application
Date: 2026-06-16
Status: Proposed

## 1. Overview
The goal is to build a lightweight web application that fetches, parses, and displays Google Cloud BigQuery release notes. The application will be built using Python Flask (backend) and vanilla HTML, CSS, and JavaScript (frontend).

## 2. Architecture & File Structure
```
bq-releases-notes/
├── docs/
│   └── superpowers/
│       └── specs/
│           └── 2026-06-16-bq-release-notes-design.md  # This document
├── app.py                                             # Flask server
├── requirements.txt                                   # Python dependencies
├── static/
│   ├── css/
│   │   └── style.css                                  # Application styling
│   └── js/
│       └── app.js                                     # Frontend logic (AJAX, rendering, Tweeting)
└── templates/
    └── index.html                                     # Main HTML layout
```

## 3. Backend Specification (`app.py`)
Flask will serve as a simple web server and proxy.
- **Routing:**
  - `GET /`: Serves `templates/index.html`.
  - `GET /api/releases`: Fetches the XML feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml` using `urllib.request` or `requests`. Parses the Atom XML feed into JSON and returns it.
- **Feed Parsing Details:**
  - The feed uses the Atom format (`http://www.w3.org/2005/Atom`).
  - Required fields to extract from each `<entry>`:
    - `id`: Unique identifier for the release.
    - `updated` or `published`: Timestamp of the release.
    - `title`: Header of the release note.
    - `content`: HTML description of the release.
    - `link`: URL pointing to the release details (if available).
  - The list will be sorted in descending chronological order (latest first).

## 4. Frontend Specification
### HTML (`templates/index.html`)
- Semantic structure using a header, main container, and footer.
- A "Refresh" button in the header containing both a text label and a CSS spinner icon.
- A container `#releases-container` to inject the dynamically generated release notes.

### Styling (`static/css/style.css`)
- **Visual Design:** Dark-mode-first aesthetic. Slate backgrounds, white text, and cobalt-blue highlights.
- **Layout:** Flexbox for headers and cards, grid for layout responsiveness.
- **Typography:** Sans-serif clean fonts (Inter or system defaults).
- **Spinner:** CSS keyframe animation rotating the spinner when a `loading` class is active on the container or button.
- **Card Styling:** Rounded corners, subtle drop shadows, and visual distinction between headers and text.

### JavaScript (`static/js/app.js`)
- **State Management:**
  - `releases`: Stores the parsed JSON array of release notes fetched from the API.
- **Functions:**
  - `fetchReleases()`: Triggers API request, updates loading spinner state, handles errors.
  - `renderReleases()`: Loops through the releases data and dynamically constructs the HTML cards.
  - `tweetRelease(index)`: Prepares the text for the tweet. Text layout: `"[BigQuery] Title - Content Summary... https://cloud.google.com/bigquery/docs/release-notes"`. Truncates the text dynamically so the total length (including URL) fits within Twitter's 280-character limit, then opens `https://twitter.com/intent/tweet?text=<text>` in a new tab.

## 5. Error Handling
- **API Failures:** If fetching the external feed fails, Flask will return `{"error": "Failed to fetch release notes"}` with a `500` HTTP status.
- **UI Failures:** The frontend will catch any fetch failure or JSON parsing failure, hide the spinner, and display an error card with a "Retry" button.
