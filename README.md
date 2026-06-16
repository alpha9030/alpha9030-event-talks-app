# ⚡ BigQuery Release Pulse

**BigQuery Release Pulse** is a modern, high-fidelity web dashboard built using **Python Flask** on the backend and **vanilla HTML5, CSS3, and JavaScript** on the frontend. It fetches, parses, caches, and displays Google BigQuery release notes in real-time. It also provides a premium, interactive Twitter Composer and Preview Card modal to easily share key updates.

---

## 🎨 User Interface Preview

![BigQuery Release Pulse Dashboard Mockup](file:///C:/Users/alasa/.gemini/antigravity-cli/brain/0541de5a-f1e4-473d-a7e7-ab418dacee37/bigquery_dashboard_mockup_1781601817743.jpg)

---

## ✨ Features

- **Real-Time Aggregation**: Automatically fetches, structures, and groups release notes from the official Google Cloud Atom feed.
- **Smart Server Cache**: Features an in-memory caching system (expires every 10 minutes) that speeds up page loads and prevents redundant external HTTP requests.
- **Keyword Search & Filter Pills**: Instantly filter updates by text input queries or by release category tabs (`Features`, `Changes`, `Announcements`, `Issues`, `Breaking`).
- **Interactive Twitter Composer**: Customize and preview your tweets directly inside the app using a layout that replicates Twitter/X's native editor.
- **Circular Character Tracker**: Visual circular progress bar that counts down the 280-character limit, highlighting warnings (amber) and limits reached (red).
- **Tweet Compilation**: Select multiple release notes simultaneously and generate a compiled tweet summarizing the updates.
- **Responsive Theme**: A premium glassmorphism dark-mode UI designed for desktop and mobile screen layouts.

---

## 📂 Project Structure

```text
bigquery-release-notes/
│
├── app.py                 # Flask server, Atom XML parser, cache manager
├── README.md              # Project documentation
├── .gitignore             # Standard gitignore configurations
│
├── templates/
│   └── index.html         # Main client viewport & composer modal markup
│
└── static/
    ├── css/
    │   └── style.css      # Custom HSL palettes, transitions, scrollbars
    └── js/
        └── app.js         # Client state management, search/filters, tweet builder
```

---

## ⚙️ Setup and Installation

### Prerequisites
Make sure you have Python 3.8+ installed on your machine.

### 1. Clone the Repository
```bash
git clone https://github.com/alpha9030/alpha9030-event-talks-app.git
cd alpha9030-event-talks-app
```

### 2. Install Flask
If you don't have Flask installed, run:
```bash
pip install Flask
```

### 3. Run the Server
Launch the Flask development server:
```bash
python app.py
```

### 4. Open the Web Application
Open your web browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🛠️ How to Use

1. **Viewing Updates**: Release notes are automatically grouped by date card packages. Click on the **Source** link on any date header to view the official documentation.
2. **Filtering**: Click on any category pill (e.g., `Features`, `Breaking`) to view only relevant updates. Type inside the search bar to locate specific tags (e.g., `Gemini` or `UDF`).
3. **Refreshing**: Click the **Refresh Feed** button at the top right to force a new sync with Google's XML feed.
4. **Tweeting**:
   - **Single Card**: Click the **Tweet** button under any update item to open the interactive composer modal, edit the text, and post it.
   - **Multiple Cards**: Check the boxes on the left side of cards. A bottom action bar will slide up. Click **Tweet Compilation** to review a combined summary tweet of all checked items.

---

## 📜 License
This project is licensed under the MIT License.
