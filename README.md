# Personal Expense Tracker

A standalone, static web application for tracking personal expenses, automatically calculating total spending and visualizing data using a bar chart.

## Features
- **Add Expenses**: Easily add new expenses with a name and amount.
- **Dynamic List**: View all expenses with easy delete capability.
- **Real-time Totals**: Total spending recalculates automatically (`Array.reduce`).
- **Data Visualization**: A clean bar chart visualizes expenses using Chart.js.
- **Data Persistence**: Data is safely stored in `LocalStorage` so you don't lose records upon refresh.

## Tech Stack
- HTML5 (Semantic Structure & Accessibility support)
- CSS3 (Custom Variables, Flexbox, Grid, Glassmorphism touches)
- Vanilla JavaScript (ES6+ classes, no frontend framework)
- Chart.js (via CDN for drawing Canvas charts)

## Security Addressed
As requested, security isn't just an afterthought here:
1. **Cross-Site Scripting (XSS)**: We use strict `textContent` injections instead of `innerHTML` when presenting user-generated content (Expense Name). This prevents arbitrary script execution.
2. **Data Structure Integrity**: `StorageManager` dynamically type-checks the payload reconstructed from `LocalStorage`. If malicious payloads or malformed JSON exist, the application gracefully skips or resets the data state instead of throwing hard exceptions or corrupting UI state.
3. **Data Validation**: Enforced amount validations (enshrining numbers > 0) to avoid data pollution. Input sanitation is handled logically.

## Setup
Simply open `index.html` in your web browser. There is no build step or backend required.
