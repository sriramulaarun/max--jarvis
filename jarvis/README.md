# MAX // Futuristic Holographic AI Assistant

MAX is a highly advanced, state-of-the-art futuristic AI Assistant (inspired by JARVIS and the legendary robot Max) built using a **Python Flask REST API backend** and a premium, high-fidelity **glassmorphic HUD frontend** styled in space navy and holographic neon cyan.

MAX integrates continuous hands-free **Wake Word Detection ("Hey Max")**, low-latency **Text-to-Speech synthesis**, and real-time **Microphone Speech-to-Text**, driving deep server diagnostics, smart local calculators, notepad trackers, and Google Gemini AI context integrations!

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
  - **Scheduler Reminders**: High-precision 10s background cron scanning. If a scheduled reminder triggers, Max plays a alarm chirp, displays a red warning flash card, and reads the task details aloud!
  - **Satellite Weather**: Coordinates dynamic temperature, wind, and conditions lookup.
  - **Local Math Calculator**: Safely sanitizes and evaluates math boundaries.
  - **Browser Portals**: Instantly redirects to Google/YouTube searches or launches custom URLs.

---

## 📂 Project Architecture

```
jarvis/
├── app.py                  # Main Flask API Server (serves UI & API requests)
├── requirements.txt        # Backend python dependencies
├── .env.example            # Environment variables configuration template
├── .env                    # Active configurations file
├── README.md               # User operations guide
└── static/                 # Holographic UI static assets
    ├── index.html          # HUD layouts and overlay popups
    ├── css/
    │   └── style.css       # Premium responsive glassmorphism styles
    └── js/
        ├── app.js          # Main coordinator (notes, reminders, speech triggers)
        ├── speech.js       # Audio synthesis, Wake word detection, mic trackers
        ├── ui.js           # Clock ticks, canvas sine waves, gauge updates, modal bindings
        └── api.js          # REST fetching routines
```

---

## 🚀 Setup & Launch Protocol

### 1. Prerequisite Installations
Ensure that you have **Python 3.8+** installed on your platform.

### 2. Install Package Dependencies (Virtual Environment Isolated Setup)
To avoid system conflicts and file locks, set up and run inside an isolated virtual environment:
```bash
# 1. Create a virtual environment
& "C:/Program Files/Python314/python.exe" -m venv .venv

# 2. Install dependencies inside the virtual environment
.\.venv\Scripts\pip.exe install -r requirements.txt
```

### 3. API Key & Environments Setup
1. Duplicate the template config file:
   ```bash
   copy .env.example .env
   ```
2. Edit the active `.env` file and insert your Gemini API Key:
   ```env
   GEMINI_API_KEY=AIzaSyYourKeyHere...
   ```
   *Note: If you do not have an API key yet, leave it blank! Max will automatically load in **Active Offline Simulation Mode**, which mock-routes all actions locally so you can still completely evaluate the gauges, search capabilities, note taking, alarms, calculator, and custom styling out of the box!*

### 4. Initiate Neural Core Link (Start Server)
Run the server using your virtual environment Python executable:
```bash
.\.venv\Scripts\python.exe app.py
```
Upon startup, the console will output:
```
============================================================
MAX AI ASSISTANT SYSTEM INITIALIZING...
Platform: Windows 10
API Port: 5000
Gemini AI Integration: Configured
============================================================
* Running on http://127.0.0.1:5000/
```

### 5. Launch UI Browser Portal
Open your web browser and navigate to:
```
http://127.0.0.1:5000/
```
*For the absolute best visual fidelity, microphone capture speeds, and speech synthesis rates, we recommend running on modern **Google Chrome** or **Microsoft Edge**.*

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
