# MAX // Futuristic Holographic HUD AI Assistant

[![Python Version](https://img.shields.io/badge/Python-3.8%2B-blue?logo=python&logoColor=white)](https://www.python.org/)
[![Flask REST API](https://img.shields.io/badge/Flask-3.0%2B-black?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Gemini AI Engine](https://img.shields.io/badge/Gemini%20AI-1.5%20Flash-orange?logo=google-gemini&logoColor=white)](https://aistudio.google.com/)
[![PWA Support](https://img.shields.io/badge/PWA-Supported-green?logo=progressive-web-apps&logoColor=white)](#-pwa-desktop-installation)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](https://opensource.org/licenses/MIT)

MAX is a state-of-the-art, high-fidelity holographic AI assistant inspired by JARVIS. Built on a robust **Python Flask REST API backend** and a premium, responsive **glassmorphic HUD frontend** styled in space navy and holographic neon cyan, MAX delivers a stunning user experience.

The application integrates continuous hands-free **Wake Word Detection ("Hey Max")**, low-latency **Text-to-Speech synthesis**, and real-time **Microphone Speech-to-Text**, driving deep server diagnostics, smart local calculators, notepad trackers, and Google Gemini AI context integrations!

---

## 🖼️ Interface Preview

| Startup Boot Loader | Holographic HUD Dashboard |
|:---:|:---:|
| <img src="scrrenshot/boot.png" width="400" alt="Boot Loader"/> | <img src="scrrenshot/dashboard.png" width="400" alt="HUD Dashboard"/> |

---

## ⚡ Core Telemetry Features

- **Holographic Glassmorphic UI**: Beautiful grid HUD with layered rotating orbital rings, ticking compass dials, canvas-based overlapping sine-wave visualizers, and responsive collapsable mobile drawers.
- **Continuous Wake Core**: Continually monitors in the background for `"Hey Max"` or `"Max"`. When heard, triggers a high-tech synthesized sound effect, updates the central core color, and starts listening.
- **Client Audio Synthesizer**: Utilizes the standard browser Web Audio API to synthesize high-tech Sci-Fi warning tones, upward pitch sweeps, and action completions entirely in code! No static `.mp3` files needed.
- **Gemini AI Integration**: Connects to the fast `gemini-1.5-flash` model with customized futuristic character instructions.
- **AI-Driven Local Tools**: Using clean structural command interceptors, Max can dynamically trigger browser actions and backend services:
  - **Core Diagnostics**: Live CPU, RAM, and Disk capacity gauges polled from the backend using `psutil`.
  - **Client Diagnostics**: Local client battery cell capacity metrics and charging status using Web Battery APIs.
  - **Notepad Memorandums**: Server-side JSON persistent data storage interface to list, create, and purge text memos.
  - **Scheduler Reminders**: High-precision 10s background cron scanning. If a scheduled reminder triggers, Max plays an alarm chirp, displays a red warning flash card, and reads the task details aloud!
  - **Satellite Weather**: Coordinates dynamic temperature, wind, and conditions lookup.
  - **Local Math Calculator**: Safely sanitizes and evaluates math boundaries.
  - **Browser Portals**: Instantly redirects to Google/YouTube searches or launches custom URLs.
  - **System Automation Controls**: Remotely controls the host mouse, keyboard, manages active windows, and captures system screenshots via PyAutoGUI.
  - **Sandboxed File Operations**: Serves a sandboxed system where the AI can read, write, list, and delete files inside a secure local folder.

---

## 📂 Project Architecture

```text
jarvis/
├── app.py                  # Main Flask API Server (serves UI & API requests)
├── requirements.txt        # Backend python dependencies
├── personality_manager.py  # Voice profiles and system prompt instructions
├── .env.example            # Environment variables configuration template
├── .env                    # Active local credentials (ignored by git)
├── README.md               # Operations & developer documentation
├── scrrenshot/             # Interface preview screenshots
│   ├── boot.png
│   └── dashboard.png
└── static/                 # Holographic UI static PWA assets
    ├── index.html          # HUD layouts and overlay popups
    ├── manifest.json       # PWA Application descriptor
    ├── sw.js               # Service Worker cache controller
    ├── css/
    │   └── style.css       # Premium responsive glassmorphism styles
    └── js/
        ├── app.js          # Main coordinator (notes, reminders, speech triggers)
        ├── speech.js       # Audio synthesis, Wake word detection, mic trackers
        ├── ui.js           # Clock ticks, canvas sine waves, gauge updates, modal bindings
        ├── api.js          # REST fetching client routines
        ├── voice_manager.js# Personality voice packs manager
        └── language_manager.js # Locale and speech code dictionary
```

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend UI** | HTML5, Vanilla CSS3 (Custom Grid/Variables) | Futuristic, responsive glassmorphic dashboard |
| **Logic Engine** | Vanilla JavaScript (ES6 Modules) | Event coordination, DOM manipulation, storage |
| **Audio Core** | Web Audio API (Oscillators) | Procedural sound generation (chimes, sweeps, alarm chaps) |
| **Speech Core** | Web Speech API (Recognition/Synthesis) | Real-time voice wake-word triggers and narration |
| **App Server** | Python 3.8+, Flask 3.x, Flask-CORS | API Endpoint routing and static file serving |
| **Cognitive AI** | Google Gemini SDK (`google-generativeai`) | Multilingual natural language responses and directives |
| **System API** | `psutil`, `pyautogui`, `cv2`, `PIL` | Hardware metrics, system automation, and web camera overlays |

---

## 🚀 Setup & Launch Protocol

### 1. Prerequisite Installations
Ensure that you have **Python 3.8+** installed on your platform.

### 2. Install Package Dependencies (Virtual Environment Isolated Setup)
To avoid system conflicts and file locks, set up and run inside an isolated virtual environment:
```bash
# 1. Create a virtual environment
python -m venv .venv

# 2. Activate the virtual environment
# On Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# On Windows Command Prompt:
.\.venv\Scripts\activate.bat
# On macOS/Linux:
source .venv/bin/activate

# 3. Install dependencies inside the virtual environment
pip install -r requirements.txt
```

### 3. API Key & Environments Setup
1. Duplicate the template config file:
   ```bash
   copy .env.example .env
   ```
2. Edit the active `.env` file and insert your Google Gemini API Key:
   ```env
   GEMINI_API_KEY=AIzaSyYourKeyHere...
   ```
   *Note: If you do not have an API key yet, leave it blank! Max will automatically load in **Active Offline Simulation Mode**, which mock-routes all actions locally so you can still completely evaluate the gauges, search capabilities, note taking, alarms, calculator, and custom styling out of the box!*

### 4. Initiate Neural Core Link (Start Server)
Run the server using your virtual environment Python executable:
```bash
python app.py
```
Upon startup, the console will output:
```text
=============================================================
        J.A.R.V.I.S. // NEURAL HARDWARE DIAGNOSTICS SEQUENCER
=============================================================
[*] Engine Platform: Windows 10
[+] GEMINI_API_KEY: DETECTED (System key validated)
[*] Transmitting ping to Google Generative AI mainframe...
[+] Connection secure. Uplink fully established.
[*] CORE STATUS: ONLINE AND AT YOUR SERVICE, BOSS ARUN
=============================================================
* Running on http://127.0.0.1:5000/
```

### 5. Launch UI Browser Portal
Open your web browser and navigate to:
```text
http://127.0.0.1:5000/
```
*For the absolute best visual fidelity, microphone capture speeds, and speech synthesis rates, we recommend running on modern **Google Chrome** or **Microsoft Edge**.*

---

## 📡 API Reference Specifications

The Flask backend provides a series of REST endpoints to link the browser client UI with native OS libraries and databases.

| Endpoint | Method | Params / Payload | Description |
|---|---|---|---|
| `/` | `GET` | None | Serves the main holographic HUD interface |
| `/api/system` | `GET` | None | Returns live CPU, RAM, Disk capacity, and OS uptime |
| `/api/weather` | `GET` | `?location=City` | Fetches current weather info (simulated if no key is present) |
| `/api/notes` | `GET` | None | Retrieves list of persistent text memos |
| `/api/notes` | `POST` | `{"title": "...", "content": "..."}` | Adds a new memorandum record to local JSON storage |
| `/api/notes/<id>` | `DELETE`| None | Deletes a memorandum from local storage |
| `/api/reminders` | `GET` | None | Retrieves all scheduled reminders |
| `/api/reminders` | `POST` | `{"text": "...", "time": "YYYY-MM-DD HH:MM:SS"}` | Adds a scheduled reminder |
| `/api/reminders/<id>` | `DELETE`| None | Deletes a scheduled reminder |
| `/api/files` | `GET` | None | Lists all files inside the local sandbox folder |
| `/api/files` | `POST` | `{"action": "write/read/delete", "filename": "...", "content": "..."}` | Performs sandboxed file operations |
| `/api/system/control` | `POST` | `{"action": "...", "params": {...}}` | Controls host OS (screenshots, app launch/close, mouse/keys) |
| `/api/chat` | `POST` | `multipart/form-data` or `json` | Sends user query and session context to Gemini AI models |

---

## 🎙️ Sample Vocal Directives

Say **"Hey Max"** (or click the glowing central core), wait for the holographic upward chirp, and try:

- `"Search Google for quantum computing advancements"`
- `"Play the trailer for Iron Man on YouTube"`
- `"Open the website github.com"`
- `"Calculate (450 * 12) / 3"`
- `"Check the weather in London"`
- `"Perform system diagnostics"` (Launches hardware scans)
- `"Create a note complete coding assignment before midnight"`
- `"Set a reminder to calibrate thruster cores in 2 minutes"`
- `"Take a system screenshot"`

---

## 📲 PWA Desktop Installation

MAX is configured as a fully compliant **Progressive Web App (PWA)**. 

To install MAX as a native standalone desktop app on your system:
1. Open the UI portal (`http://127.0.0.1:5000/`) in **Google Chrome** or **Microsoft Edge**.
2. Click the **PWA Install Icon** (a computer screen with an arrow) on the right side of the address bar.
3. Click **Install**.
4. The app will launch in an independent borderless window, complete with its own taskbar icon and desktop shortcut.
