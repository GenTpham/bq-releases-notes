# BigQuery Release Notes Tracker

A sleek, lightweight web application built with Python Flask (backend) and plain vanilla HTML, CSS, and JavaScript (frontend). It fetches and displays the Google Cloud BigQuery release notes Atom feed, providing an interactive dashboard to read updates and easily share them on Twitter/X.

## Features

- **Live Fetching**: Pulls the latest release notes directly from the official Google Cloud feed.
- **Premium Dark Theme**: Sleek modern UI designed with responsive CSS Grid and Flexbox.
- **AJAX Refreshing**: Background update mechanism with a smooth loading spinner.
- **Twitter Web Intent Integration**: Easily tweet any selected release note. Pre-drafted tweets automatically fit within the 280-character limit with a link pointing directly to the release.
- **Robust Error Handling**: Friendly error displays and quick retry button if the Google feed is unreachable.

## Getting Started

### Prerequisites

- Python 3.8+
- `pip` package manager

### Installation

1. Clone the repository (if not already local):
   ```bash
   git clone https://github.com/GenTpham/bq-releases-notes.git
   cd bq-releases-notes
   ```

2. Install the required dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Running the Application

Start the Flask development server:
   ```bash
   python app.py
   ```

Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

## Running Tests

Run the test suite using `pytest`:
```bash
pytest
```
