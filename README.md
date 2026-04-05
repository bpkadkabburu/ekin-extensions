# Kinerja BKN Helper Extension

## Installation

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode** (toggle in the top right).
3. Click **Load unpacked**.
4. Select this directory (`d:\Projects\bpkad\ekin-extensions`).

## Usage

1. Go to a Kinerja BKN SKP page (e.g., `https://kinerja.bkn.go.id/skp/ba53244...`).
2. You should see a blue **"Load RHK Atasan"** button in the bottom right corner.
3. Click the button to fetch and view the RHK Atasan data in a modal.

## Files

- `manifest.json`: Extension configuration.
- `content.js`: Main logic (UI injection, API fetching).
- `styles.css`: Styling for the button and modal.
