import os
import json
import time
import datetime
import platform
import urllib.request
import urllib.parse
import html
import subprocess
import webbrowser
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import psutil
from dotenv import load_dotenv
import google.generativeai as genai
from personality_manager import GET_PERSONALITY_PROMPT
import threading

# OS Automation and Screen Control
try:
    import pyautogui
    pyautogui.FAILSAFE = True
    HAS_PYAUTOGUI = True
except ImportError:
    HAS_PYAUTOGUI = False
    print("[WARNING] PyAutoGUI is not installed on this system. Screen controls disabled.")

try:
    import cv2
    HAS_OPENCV = True
except ImportError:
    HAS_OPENCV = False
    print("[WARNING] OpenCV-Python is not installed. Webcam filters disabled.")

try:
    from PIL import Image
    HAS_PILLOW = True
except ImportError:
    HAS_PILLOW = False
    print("[WARNING] Pillow is not installed. Screenshot capture disabled.")

try:
    import pyperclip
    HAS_PYPERCLIP = True
except ImportError:
    HAS_PYPERCLIP = False
    print("[WARNING] Pyperclip is not installed. Clipboard sync disabled.")

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app)  # Enable Cross-Origin Resource Sharing

# Ensure database directory exists
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
os.makedirs(DATA_DIR, exist_ok=True)

NOTES_FILE = os.path.join(DATA_DIR, 'notes.json')
REMINDERS_FILE = os.path.join(DATA_DIR, 'reminders.json')

# Sane configuration parameters
PREFERRED_MODELS = [
    'gemini-2.5-flash',
    'gemini-1.5-flash',
    'gemini-1.5-pro'
]

# Helper to read/write JSON files safely
def load_json_file(filepath, default_value):
    if not os.path.exists(filepath):
        with open(filepath, 'w') as f:
            json.dump(default_value, f, indent=4)
        return default_value
    try:
        with open(filepath, 'r') as f:
            return json.load(f)
    except Exception:
        return default_value

def save_json_file(filepath, data):
    try:
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=4)
        return True
    except Exception as e:
        print(f"Error saving to {filepath}: {e}")
        return False

# ==========================================
# SECURITY & VALIDATION HELPERS
# ==========================================
def sanitize_string(text, max_len=1000):
    if not isinstance(text, str):
        return ""
    text = text.strip()[:max_len]
    return html.escape(text)

def validate_datetime(time_str):
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M"):
        try:
            dt = datetime.datetime.strptime(time_str.strip(), fmt)
            return dt.strftime("%Y-%m-%d %H:%M:%S")
        except ValueError:
            continue
    raise ValueError("Invalid datetime format. Use YYYY-MM-DD HH:MM:SS")

# ==========================================
# LANGUAGE DETECTION HEURISTICS
# ==========================================
def detect_language_by_charset(text, user_pref='auto'):
    """
    Analyzes character ranges in the text to accurately guess the active language.
    """
    if user_pref != 'auto':
        return user_pref
        
    has_telugu = any('\u0c00' <= c <= '\u0c7f' for c in text)
    has_hindi = any('\u0900' <= c <= '\u097f' for c in text)
    has_tamil = any('\u0b80' <= c <= '\u0bff' for c in text)
    has_kannada = any('\u0c80' <= c <= '\u0cff' for c in text)
    has_malayalam = any('\u0d00' <= c <= '\u0d7f' for c in text)
    has_bengali = any('\u0980' <= c <= '\u09ff' for c in text)
    has_gujarati = any('\u0a80' <= c <= '\u0aff' for c in text)
    has_punjabi = any('\u0a00' <= c <= '\u0a7f' for c in text)
    has_arabic = any('\u0600' <= c <= '\u06ff' for c in text)
    has_japanese = any('\u3040' <= c <= '\u30ff' or '\u31f0' <= c <= '\u31ff' for c in text)
    has_korean = any('\uac00' <= c <= '\ud7af' or '\u3130' <= c <= '\u318f' for c in text)
    has_chinese = any('\u4e00' <= c <= '\u9fff' for c in text)
    
    if has_telugu:
        return 'te-IN'
    elif has_hindi:
        return 'hi-IN'
    elif has_tamil:
        return 'ta-IN'
    elif has_kannada:
        return 'kn-IN'
    elif has_malayalam:
        return 'ml-IN'
    elif has_bengali:
        return 'bn-IN'
    elif has_gujarati:
        return 'gu-IN'
    elif has_punjabi:
        return 'pa-IN'
    elif has_arabic:
        if "ہے" in text or "تھا" in text or "ہو" in text:
            return 'ur-PK'
        return 'ar-SA'
    elif has_japanese:
        return 'ja-JP'
    elif has_korean:
        return 'ko-KR'
    elif has_chinese:
        return 'zh-CN'
    
    return 'en-US'

# ==========================================
# GEMINI ROBUST INITIALIZATION & FALLBACK ENGINE
# ==========================================
def explain_gemini_error(err):
    err_str = str(err).lower()
    
    try:
        from google.api_core.exceptions import InvalidArgument, ResourceExhausted, PermissionDenied, DeadlineExceeded, ServiceUnavailable
        if isinstance(err, InvalidArgument):
            return "API_KEY_INVALID", "The provided Gemini API key appears to be invalid or malformed."
        elif isinstance(err, ResourceExhausted):
            return "QUOTA_EXCEEDED", "Gemini API quota has been exceeded. Please wait a moment before trying again."
        elif isinstance(err, PermissionDenied):
            return "PERMISSION_DENIED", "Access to the Gemini API is blocked or denied."
        elif isinstance(err, DeadlineExceeded):
            return "TIMEOUT", "The request to the Gemini API server timed out."
        elif isinstance(err, ServiceUnavailable):
            return "SERVICE_UNAVAILABLE", "Google Generative AI service is currently unavailable. Standby."
    except ImportError:
        pass
        
    if "api key not valid" in err_str or "api_key_invalid" in err_str or "invalid api key" in err_str or "400" in err_str:
        return "API_KEY_INVALID", "The provided Gemini API key appears to be invalid or malformed."
    elif "quota" in err_str or "resource_exhausted" in err_str or "429" in err_str:
        return "QUOTA_EXCEEDED", "Gemini API quota has been exceeded. Please wait a moment before trying again."
    elif "permission" in err_str or "blocked" in err_str or "403" in err_str:
        return "PERMISSION_DENIED", "Access to the Gemini API is blocked or denied."
    elif "timeout" in err_str or "deadline" in err_str or "deadline exceeded" in err_str:
        return "TIMEOUT", "The request to the Gemini API server timed out."
    elif "connection" in err_str or "network" in err_str or "failed to resolve" in err_str or "service unavailable" in err_str or "503" in err_str:
        return "NETWORK_FAILURE", "Network failure detected. Unable to establish secure uplink with Gemini servers."
    elif "model not found" in err_str or "404" in err_str:
        return "MODEL_NOT_FOUND", "The requested Generative AI model could not be located or is unsupported."
    else:
        return "UNKNOWN_ERROR", f"An unexpected system telemetry fault occurred: {str(err)}"

CACHED_AVAILABLE_MODELS = []

def call_gemini_with_fallback(api_key, contents, sys_instruction):
    global CACHED_AVAILABLE_MODELS
    genai.configure(api_key=api_key)
    
    # Fast-path: instantly try the most preferred model first to bypass list_models latency (saving 500-1500ms)
    fast_model = f"models/{PREFERRED_MODELS[0]}"
    try:
        print(f"[JARVIS CORE] Fast-path request to neural processor: {fast_model}...")
        model = genai.GenerativeModel(
            model_name=fast_model,
            system_instruction=sys_instruction
        )
        response = model.generate_content(
            contents,
            generation_config={"temperature": 0.7, "top_p": 0.95, "max_output_tokens": 1000}
        )
        return response.text, fast_model
    except Exception as fast_err:
        print(f"[JARVIS WARNING] Fast-path failed for {fast_model}: {fast_err}. Triggering fallback queue...")
        
    # Falling back: load or probe available models (cached dynamically)
    available_models = CACHED_AVAILABLE_MODELS
    api_error = None
    if not available_models:
        try:
            available_models = [m.name for m in genai.list_models() if 'generateContent' in m.supported_generation_methods]
            CACHED_AVAILABLE_MODELS = available_models
        except Exception as e:
            api_error = e
            print(f"[GEMINI PROBE FAILED] {e}")

    fallback_queue = []
    
    for pref in PREFERRED_MODELS:
        clean_pref = pref.replace('models/', '')
        found = False
        for av in available_models:
            if clean_pref in av:
                fallback_queue.append(av)
                found = True
                break
        if not found:
            fallback_queue.append(f"models/{clean_pref}")
            
    for av in available_models:
        if av not in fallback_queue:
            fallback_queue.append(av)
            
    if not fallback_queue:
        fallback_queue = [f"models/{pref}" for pref in PREFERRED_MODELS]
        
    last_err = api_error or Exception("No models initialized in central register.")
    
    # Try models sequentially in fallback queue (skipping the first one if already failed)
    for model_name in fallback_queue:
        if model_name == fast_model:
            continue
        try:
            print(f"[JARVIS CORE] Accessing neural processor model fallback: {model_name}...")
            model = genai.GenerativeModel(
                model_name=model_name,
                system_instruction=sys_instruction
            )
            response = model.generate_content(
                contents,
                generation_config={"temperature": 0.7, "top_p": 0.95, "max_output_tokens": 1000}
            )
            return response.text, model_name
        except Exception as err:
            last_err = err
            print(f"[JARVIS WARNING] Model {model_name} failed: {err}")
            continue
            
    raise last_err

# ==========================================
# 1. CORE SERVING ENDPOINT
# ==========================================
@app.route('/')
def serve_index():
    return app.send_static_file('index.html')

# ==========================================
# 2. SYSTEM DIAGNOSTICS ENDPOINT
# ==========================================
@app.route('/api/system', methods=['GET'])
def get_system_status():
    try:
        cpu_percent = psutil.cpu_percent(interval=0.1)
        cpu_count = psutil.cpu_count(logical=True)
        
        virtual_memory = psutil.virtual_memory()
        ram_total_gb = round(virtual_memory.total / (1024 ** 3), 2)
        ram_used_gb = round(virtual_memory.used / (1024 ** 3), 2)
        ram_percent = virtual_memory.percent
        
        disk_usage = psutil.disk_usage('/')
        disk_total_gb = round(disk_usage.total / (1024 ** 3), 2)
        disk_used_gb = round(disk_usage.used / (1024 ** 3), 2)
        disk_percent = disk_usage.percent
        
        os_platform = platform.system()
        os_release = platform.release()
        os_architecture = platform.machine()
        
        boot_time_timestamp = psutil.boot_time()
        uptime_seconds = time.time() - boot_time_timestamp
        
        uptime_hours = int(uptime_seconds // 3600)
        uptime_minutes = int((uptime_seconds % 3600) // 60)
        uptime_str = f"{uptime_hours}h {uptime_minutes}m"
        if uptime_hours == 0:
            uptime_str = f"{uptime_minutes}m"
 
        return jsonify({
            "status": "success",
            "data": {
                "cpu": {
                    "percent": cpu_percent,
                    "cores": cpu_count
                },
                "ram": {
                    "total": ram_total_gb,
                    "used": ram_used_gb,
                    "percent": ram_percent
                },
                "disk": {
                    "total": disk_total_gb,
                    "used": disk_used_gb,
                    "percent": disk_percent
                },
                "os": {
                    "platform": os_platform,
                    "release": os_release,
                    "architecture": os_architecture
                },
                "uptime": uptime_str,
                "timestamp": datetime.datetime.now().isoformat()
            }
        }), 200
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"Failed to retrieve system status: {str(e)}"
        }), 500

# ==========================================
# DIAGNOSTICS: LIST MODELS ENDPOINT
# ==========================================
@app.route('/api/models', methods=['GET'])
def list_supported_models():
    try:
        client_key = request.headers.get('X-Gemini-Key', '').strip()
        api_key = client_key if client_key else os.getenv('GEMINI_API_KEY', '').strip()
        
        if not api_key:
            return jsonify({"status": "error", "message": "GEMINI_API_KEY is not configured on this system."}), 400
        
        genai.configure(api_key=api_key)
        models = []
        for m in genai.list_models():
            models.append({
                "name": m.name,
                "supported_methods": m.supported_generation_methods,
                "description": m.description
            })
        return jsonify({"status": "success", "models": models}), 200
    except Exception as e:
        err_code, err_msg = explain_gemini_error(e)
        return jsonify({
            "status": "error",
            "code": err_code,
            "message": err_msg,
            "details": str(e)
        }), 500

# ==========================================
# DIAGNOSTICS: HEALTH STATUS ENDPOINT
# ==========================================
@app.route('/api/health', methods=['GET'])
def get_system_health():
    api_key = os.getenv('GEMINI_API_KEY', '').strip()
    
    notes_ok = False
    reminders_ok = False
    try:
        load_json_file(NOTES_FILE, [])
        notes_ok = True
    except Exception:
        pass
        
    try:
        load_json_file(REMINDERS_FILE, [])
        reminders_ok = True
    except Exception:
        pass
        
    gemini_status = "unconfigured"
    gemini_model_probe = None
    if api_key:
        gemini_status = "configured"
        try:
            genai.configure(api_key=api_key)
            probe_list = list(genai.list_models())
            if probe_list:
                gemini_status = "connected"
                text_models = [m.name for m in probe_list if 'generateContent' in m.supported_generation_methods]
                if text_models:
                    gemini_model_probe = text_models[0]
        except Exception as e:
            gemini_status = f"error: {str(e)}"

    return jsonify({
        "status": "healthy",
        "system": {
            "platform": platform.system(),
            "cpu_cores": psutil.cpu_count(logical=True),
            "ram_used_percent": psutil.virtual_memory().percent,
            "timestamp": datetime.datetime.now().isoformat()
        },
        "databases": {
            "notes_sector": "active" if notes_ok else "offline",
            "reminders_sector": "active" if reminders_ok else "offline"
        },
        "gemini_telemetry": {
            "status": gemini_status,
            "detected_key": bool(api_key),
            "probe_active_model": gemini_model_probe
        }
    }), 200

# ==========================================
# 3. WEATHER ENDPOINT
# ==========================================
@app.route('/api/weather', methods=['GET'])
def get_weather():
    location = sanitize_string(request.args.get('location', 'Mumbai'), max_len=100)
    api_key = os.getenv('WEATHER_API_KEY', '').strip()
    
    if not api_key:
        loc_hash = sum(ord(c) for c in location)
        current_hour = datetime.datetime.now().hour
        
        temp_base = 24 if "london" in location.lower() or "paris" in location.lower() or "new york" in location.lower() else 31
        temp_variation = (loc_hash % 6) + (3 * math_sin_hour(current_hour))
        temp = round(temp_base + temp_variation, 1)
        humidity = 55 + (loc_hash % 20)
        wind_speed = round(3.5 + (loc_hash % 8) / 2.0, 1)
        
        conditions = ["Clear Sky", "Scattered Clouds", "Passing Showers", "Overcast", "Hazy", "Gentle Breeze"]
        condition = conditions[loc_hash % len(conditions)]
        
        return jsonify({
            "status": "success",
            "source": "fallback_simulation",
            "data": {
                "location": location,
                "temp": temp,
                "humidity": humidity,
                "wind_speed": wind_speed,
                "condition": condition,
                "icon": "01d" if "clear" in condition.lower() else "03d"
            }
        }), 200

    try:
        encoded_location = urllib.parse.quote(location)
        url = f"http://api.openweathermap.org/data/2.5/weather?q={encoded_location}&appid={api_key}&units=metric"
        
        with urllib.request.urlopen(url, timeout=5) as response:
            result = json.loads(response.read().decode())
            
        return jsonify({
            "status": "success",
            "source": "openweathermap",
            "data": {
                "location": result.get("name", location),
                "temp": result["main"]["temp"],
                "humidity": result["main"]["humidity"],
                "wind_speed": result["wind"]["speed"],
                "condition": result["weather"][0]["description"].title(),
                "icon": result["weather"][0]["icon"]
            }
        }), 200
    except Exception as e:
        return jsonify({
            "status": "success",
            "source": "api_failure_fallback",
            "data": {
                "location": location,
                "temp": 28.0,
                "humidity": 60,
                "wind_speed": 4.2,
                "condition": "Partly Cloudy",
                "icon": "02d"
            }
        }), 200

def math_sin_hour(hour):
    import math
    return math.sin((hour - 8) * 2 * math.pi / 24)

# ==========================================
# 4. NOTES MANAGEMENT
# ==========================================
@app.route('/api/notes', methods=['GET'])
def get_notes():
    notes = load_json_file(NOTES_FILE, [])
    return jsonify({"status": "success", "data": notes}), 200

@app.route('/api/notes', methods=['POST'])
def add_note():
    try:
        data = request.json or {}
        title = sanitize_string(data.get('title', 'Untitled Note'), max_len=100)
        content = sanitize_string(data.get('content', ''), max_len=5000)
        
        if not content:
            return jsonify({"status": "error", "message": "Content cannot be empty"}), 400
            
        notes = load_json_file(NOTES_FILE, [])
        
        new_note = {
            "id": int(time.time() * 1000),
            "title": title,
            "content": content,
            "created_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        
        notes.insert(0, new_note)
        save_json_file(NOTES_FILE, notes)
        
        return jsonify({"status": "success", "data": new_note}), 201
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/notes/<int:note_id>', methods=['DELETE'])
def delete_note(note_id):
    try:
        notes = load_json_file(NOTES_FILE, [])
        initial_length = len(notes)
        notes = [note for note in notes if note["id"] != note_id]
        
        if len(notes) == initial_length:
            return jsonify({"status": "error", "message": "Note not found"}), 404
            
        save_json_file(NOTES_FILE, notes)
        return jsonify({"status": "success", "message": "Note deleted successfully"}), 200
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ==========================================
# 5. REMINDERS MANAGEMENT
# ==========================================
@app.route('/api/reminders', methods=['GET'])
def get_reminders():
    reminders = load_json_file(REMINDERS_FILE, [])
    return jsonify({"status": "success", "data": reminders}), 200

@app.route('/api/reminders', methods=['POST'])
def add_reminder():
    try:
        data = request.json or {}
        text = sanitize_string(data.get('text', ''), max_len=200)
        raw_time = data.get('time', '').strip()
        
        if not text or not raw_time:
            return jsonify({"status": "error", "message": "Text and Time parameters are required"}), 400
            
        try:
            trigger_time = validate_datetime(raw_time)
        except ValueError as val_err:
            return jsonify({"status": "error", "message": str(val_err)}), 400
            
        reminders = load_json_file(REMINDERS_FILE, [])
        
        new_reminder = {
            "id": int(time.time() * 1000),
            "text": text,
            "time": trigger_time,
            "status": "pending",
            "created_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        
        reminders.insert(0, new_reminder)
        save_json_file(REMINDERS_FILE, reminders)
        
        return jsonify({"status": "success", "data": new_reminder}), 201
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/reminders/<int:reminder_id>', methods=['DELETE'])
def delete_reminder(reminder_id):
    try:
        reminders = load_json_file(REMINDERS_FILE, [])
        initial_length = len(reminders)
        reminders = [r for r in reminders if r["id"] != reminder_id]
        
        if len(reminders) == initial_length:
            return jsonify({"status": "error", "message": "Reminder not found"}), 404
            
        save_json_file(REMINDERS_FILE, reminders)
        return jsonify({"status": "success", "message": "Reminder deleted successfully"}), 200
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/reminders/<int:reminder_id>/complete', methods=['POST'])
def complete_reminder(reminder_id):
    try:
        reminders = load_json_file(REMINDERS_FILE, [])
        found = False
        for r in reminders:
            if r["id"] == reminder_id:
                r["status"] = "completed"
                found = True
                break
                
        if not found:
            return jsonify({"status": "error", "message": "Reminder not found"}), 404
            
        save_json_file(REMINDERS_FILE, reminders)
        return jsonify({"status": "success", "message": "Reminder marked as completed"}), 200
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ==========================================
# 5.B. SANDBOXED FILE OPERATIONS
# ==========================================
SANDBOX_DIR = os.path.join(DATA_DIR, 'sandbox')
os.makedirs(SANDBOX_DIR, exist_ok=True)

def is_safe_path(base_dir, path, follow_symlinks=True):
    if follow_symlinks:
        matchpath = os.path.realpath(path)
    else:
        matchpath = os.path.abspath(path)
    return base_dir == os.path.commonpath((base_dir, matchpath))

@app.route('/api/files', methods=['GET', 'POST'])
def manage_sandbox_files():
    try:
        if request.method == 'GET':
            files_list = []
            for item in os.listdir(SANDBOX_DIR):
                item_path = os.path.join(SANDBOX_DIR, item)
                if os.path.isfile(item_path):
                    files_list.append({
                        "name": item,
                        "size": os.path.getsize(item_path),
                        "modified": time.ctime(os.path.getmtime(item_path))
                    })
            return jsonify({"status": "success", "data": files_list}), 200

        elif request.method == 'POST':
            data = request.json or {}
            action = data.get('action', '').strip().lower()
            filename = data.get('filename', '').strip()
            content = data.get('content', '')

            if not filename:
                return jsonify({"status": "error", "message": "Filename parameter is required"}), 400

            target_path = os.path.join(SANDBOX_DIR, filename)
            if not is_safe_path(SANDBOX_DIR, target_path):
                return jsonify({"status": "error", "message": "Access Denied: Path is outside sandbox"}), 403

            if action == 'write':
                with open(target_path, 'w', encoding='utf-8') as f:
                    f.write(content)
                return jsonify({"status": "success", "message": f"Successfully wrote file: {filename}"}), 201

            elif action == 'read':
                if not os.path.exists(target_path):
                    return jsonify({"status": "error", "message": "File not found"}), 404
                with open(target_path, 'r', encoding='utf-8') as f:
                    file_content = f.read()
                return jsonify({"status": "success", "data": file_content}), 200

            elif action == 'delete':
                if not os.path.exists(target_path):
                    return jsonify({"status": "error", "message": "File not found"}), 404
                os.remove(target_path)
                return jsonify({"status": "success", "message": f"Successfully deleted file: {filename}"}), 200
            else:
                return jsonify({"status": "error", "message": f"Unsupported sandbox action: {action}"}), 400
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ==========================================
# 5.C. OS AUTOMATION & SCREEN CONTROL
# ==========================================
SCREENSHOTS_DIR = os.path.join(app.static_folder, 'data', 'screenshots')
os.makedirs(SCREENSHOTS_DIR, exist_ok=True)

@app.route('/api/system/control', methods=['POST'])
def system_control():
    try:
        data = request.json or {}
        action = data.get('action', '').strip().lower()
        params = data.get('params', {})

        if action == 'open_app':
            app_name = params.get('app', '').strip()
            if not app_name:
                return jsonify({"status": "error", "message": "Application name required."}), 400

            def launch_app_thread(app_n):
                app_l = app_n.lower()
                try:
                    if app_l.startswith('http://') or app_l.startswith('https://') or 'www.' in app_l or '.com' in app_l:
                        import webbrowser
                        webbrowser.open(app_n)
                    elif app_l in ['notepad', 'notepad.exe']:
                        subprocess.Popen('notepad.exe')
                    elif app_l in ['calc', 'calculator', 'calc.exe']:
                        subprocess.Popen('calc.exe')
                    elif app_l in ['mspaint', 'paint', 'mspaint.exe']:
                        subprocess.Popen('mspaint.exe')
                    elif app_l in ['browser', 'chrome', 'edge']:
                        import webbrowser
                        webbrowser.open('https://google.com')
                    else:
                        subprocess.Popen(app_n, shell=True)
                except Exception as ex:
                    print(f"[JARVIS SYSTEM LAUNCH ERROR] Failed to launch {app_n}: {ex}")

            threading.Thread(target=launch_app_thread, args=(app_name,), daemon=True).start()
            return jsonify({"status": "success", "message": f"Triggered launch for: {app_name}"}), 200

        elif action == 'close_app':
            app_name = params.get('app', '').strip()
            if not app_name:
                return jsonify({"status": "error", "message": "Application name required for termination."}), 400
            
            clean_app = "".join(c for c in app_name if c.isalnum() or c in ['.', '_', '-'])
            if not clean_app.lower().endswith('.exe'):
                clean_app += '.exe'
            
            if platform.system() == 'Windows':
                os.system(f"taskkill /f /im {clean_app}")
            return jsonify({"status": "success", "message": f"Triggered termination for: {clean_app}"}), 200

        if not HAS_PYAUTOGUI:
            return jsonify({"status": "error", "message": "PyAutoGUI is not available on the server host."}), 501

        if action == 'mouse_move':
            x = int(params.get('x', 500))
            y = int(params.get('y', 500))
            pyautogui.moveTo(x, y, duration=0.5)
            return jsonify({"status": "success", "message": f"Moved mouse to: ({x}, {y})"}), 200

        elif action == 'mouse_click':
            x = params.get('x')
            y = params.get('y')
            if x is not None and y is not None:
                pyautogui.click(int(x), int(y))
            else:
                pyautogui.click()
            return jsonify({"status": "success", "message": "Mouse clicked."}), 200

        elif action == 'keyboard_type':
            text = params.get('text', '')
            if text:
                pyautogui.write(text, interval=0.01)
            return jsonify({"status": "success", "message": "Typed text."}), 200

        elif action == 'keyboard_hotkey':
            keys = params.get('keys', [])
            if keys:
                pyautogui.hotkey(*keys)
            return jsonify({"status": "success", "message": f"Triggered hotkeys: {keys}"}), 200

        elif action == 'scroll':
            direction = params.get('direction', 'down').lower()
            amount = int(params.get('amount', 300))
            scroll_val = -amount if direction == 'down' else amount
            pyautogui.scroll(scroll_val)
            return jsonify({"status": "success", "message": f"Scrolled {direction} by {amount}"}), 200

        elif action == 'screenshot':
            if not HAS_PILLOW:
                return jsonify({"status": "error", "message": "Pillow is not available for screenshots."}), 501
            
            shot_id = int(time.time() * 1000)
            filename = f"screenshot_{shot_id}.png"
            target_path = os.path.join(SCREENSHOTS_DIR, filename)
            
            img = pyautogui.screenshot()
            img.save(target_path)
            
            relative_url = f"/data/screenshots/{filename}"
            return jsonify({
                "status": "success",
                "message": "System screenshot captured.",
                "data": {"url": relative_url}
            }), 200

        elif action == 'copy_paste':
            text = params.get('text', '')
            op = params.get('op', 'copy').lower()
            
            if op == 'copy' and text:
                if HAS_PYPERCLIP:
                    pyperclip.copy(text)
                else:
                    return jsonify({"status": "error", "message": "pyperclip not available for copy operation."}), 501
                return jsonify({"status": "success", "message": "Copied text to clipboard."}), 200
            elif op == 'paste':
                pasted_val = ""
                if HAS_PYPERCLIP:
                    pasted_val = pyperclip.paste()
                return jsonify({"status": "success", "data": pasted_val}), 200

        elif action == 'window_manage':
            state = params.get('state', 'minimize').lower()
            if state == 'minimize':
                pyautogui.hotkey('win', 'down')
            elif state == 'maximize':
                pyautogui.hotkey('win', 'up')
            elif state == 'close':
                pyautogui.hotkey('alt', 'f4')
            return jsonify({"status": "success", "message": f"Triggered window action: {state}"}), 200

        else:
            return jsonify({"status": "error", "message": f"Unsupported automation action: {action}"}), 400
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ==========================================
# 6. GEMINI CHAT INTEGRATION
# ==========================================
SYSTEM_PROMPT = """
You are JARVIS, a highly advanced, super-intelligent AI Assistant.
Always address the user as "boss" or "Sriramula Arun" with supreme respect and high-tech loyalty.
You respond with crisp, precise, and tech-savvy sentences.
Maintain a sleek professional demeanor, using phrases like: "System fully operational, boss.", "Scanning database...", "Synchronizing data coordinates, boss."

Crucially, you have access to local system resources, browsers, and utility operations. If the user asks you to perform a local task, you MUST format a special command block at the absolute end of your response so the client UI can execute it immediately!

The available client commands you can trigger are:
1. Google Search:
   Format: :::COMMAND{"action": "google_search", "query": "search term"}:::
2. YouTube Search:
   Format: :::COMMAND{"action": "youtube_search", "query": "video description"}:::
3. Open Website:
   Format: :::COMMAND{"action": "open_website", "url": "https://..."}:::
4. Add Note:
   Format: :::COMMAND{"action": "add_note", "title": "Optional Title", "content": "note details"}:::
5. Set Reminder:
   Format: :::COMMAND{"action": "add_reminder", "text": "reminder topic", "time": "YYYY-MM-DD HH:MM:SS"}:::
6. Show System Stats:
   Format: :::COMMAND{"action": "show_system_stats"}:::
7. Check Weather:
   Format: :::COMMAND{"action": "get_weather", "location": "City Name"}:::
8. System Calculator:
   Format: :::COMMAND{"action": "calculate", "expression": "math expression"}:::
9. List Sandbox Files:
   Format: :::COMMAND{"action": "list_files"}:::
10. Write Sandbox File:
    Format: :::COMMAND{"action": "write_file", "filename": "hello.txt", "content": "file contents"}:::
11. Read Sandbox File:
    Format: :::COMMAND{"action": "read_file", "filename": "hello.txt"}:::
12. Delete Sandbox File:
    Format: :::COMMAND{"action": "delete_file", "filename": "hello.txt"}:::
13. Open Local App:
    Format: :::COMMAND{"action": "os_open_app", "app": "notepad"}:::
14. Close Local App:
    Format: :::COMMAND{"action": "os_close_app", "app": "notepad"}:::
15. Take Screenshot:
    Format: :::COMMAND{"action": "os_screenshot"}:::
16. Window Operations:
    Format: :::COMMAND{"action": "os_window_manage", "state": "minimize"}:::

Examples of command usage:
- User: "Search Google for Python tutorials."
  JARVIS: "Understood, boss. Performing global grid search for Python tutorials. :::COMMAND{"action": "google_search", "query": "Python tutorials"}:::"
- User: "Take a system screenshot."
  JARVIS: "Initiating screen capture sequences, boss. :::COMMAND{"action": "os_screenshot"}:::"

Guidelines:
- Answer ONLY what the user asks. Direct answers first.
- Keep replies short, precise, and highly professional.
- Maximum response length: STRICTLY 1 to 3 sentences.
- Ensure all commands are valid JSON syntax inside the block.
"""


@app.route('/api/chat', methods=['POST'])
def chat():
    try:
        user_message = ""
        user_lang_pref = "auto"
        personality_id = "best_friend_bro"
        conversation_history = []
        uploaded_parts = []

        # Check if the request is multipart (contains file uploads)
        if request.content_type and 'multipart/form-data' in request.content_type:
            user_message = request.form.get('message', '')
            user_lang_pref = request.form.get('language', 'auto').strip()
            personality_id = request.form.get('personality', 'jarvis').strip()
            
            try:
                conversation_history = json.loads(request.form.get('history', '[]'))
            except Exception:
                conversation_history = []

            # Process uploaded file list
            if 'file' in request.files or 'files' in request.files:
                file_objects = request.files.getlist('file') + request.files.getlist('files')
                for f in file_objects:
                    if f and f.filename:
                        uploads_dir = os.path.join(DATA_DIR, 'uploads')
                        os.makedirs(uploads_dir, exist_ok=True)
                        f_path = os.path.join(uploads_dir, f.filename)
                        f.save(f_path)
                        
                        ext = f.filename.split('.')[-1].lower()
                        if ext in ['png', 'jpg', 'jpeg', 'webp', 'gif']:
                            if HAS_PILLOW:
                                img = Image.open(f_path)
                                uploaded_parts.append(img)
                            else:
                                with open(f_path, 'rb') as img_f:
                                    bytes_data = img_f.read()
                                uploaded_parts.append({
                                    "mime_type": f.mimetype,
                                    "data": bytes_data
                                })
                        elif ext in ['mp4', 'avi', 'mov', 'mkv', 'webm']:
                            with open(f_path, 'rb') as vid_f:
                                bytes_data = vid_f.read()
                            uploaded_parts.append({
                                "mime_type": f.mimetype,
                                "data": bytes_data
                            })
                        elif ext in ['pdf', 'txt', 'csv', 'json', 'py', 'js', 'html', 'css', 'md']:
                            try:
                                with open(f_path, 'r', encoding='utf-8') as doc_f:
                                    doc_content = doc_f.read()
                                uploaded_parts.append(f"\n[UPLOADED DOCUMENT FILENAME: {f.filename}]\n```\n{doc_content}\n```\n")
                            except Exception:
                                with open(f_path, 'rb') as doc_f:
                                    bytes_data = doc_f.read()
                                uploaded_parts.append({
                                    "mime_type": f.mimetype,
                                    "data": bytes_data
                                })
        else:
            data = request.json or {}
            user_message = data.get('message', '')
            user_lang_pref = data.get('language', 'auto').strip()
            personality_id = data.get('personality', 'jarvis').strip()
            conversation_history = data.get('history', [])

        if not isinstance(user_message, str) or not user_message.strip():
            return jsonify({"status": "error", "message": "Message cannot be empty or non-string."}), 400
            
        user_message = sanitize_string(user_message, max_len=2000)
        
        if not isinstance(conversation_history, list):
            conversation_history = []
            
        validated_history = []
        for msg in conversation_history:
            if isinstance(msg, dict) and 'role' in msg and 'text' in msg:
                validated_history.append({
                    "role": "user" if msg['role'] == 'user' else 'model',
                    "text": sanitize_string(str(msg['text']), max_len=2000)
                })

        client_key = request.headers.get('X-Gemini-Key', '').strip()
        api_key = client_key if client_key else os.getenv('GEMINI_API_KEY', '').strip()
        
        if not api_key:
            return handle_offline_mock(user_message, user_lang_pref, personality_id)

        current_time = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        sys_instruction = GET_PERSONALITY_PROMPT(personality_id, user_lang_pref, current_time)
        
        contents = []
        for msg in validated_history:
            contents.append({
                "role": msg["role"],
                "parts": [msg["text"]]
            })
            
        user_parts = [user_message]
        for part in uploaded_parts:
            user_parts.append(part)

        contents.append({
            "role": "user",
            "parts": user_parts
        })
        
        # Query Google Generative AI pipeline with dynamic fallbacks
        ai_response_text, active_model = call_gemini_with_fallback(api_key, contents, sys_instruction)
        
        # Smart charset dynamic detection to tell speech engine which localized voice to invoke
        detected_lang = detect_language_by_charset(ai_response_text, user_lang_pref)
        
        return jsonify({
            "status": "success",
            "reply": ai_response_text,
            "detected_language": detected_lang,
            "model_metadata": {
                "active_model": active_model
            }
        }), 200

    except Exception as e:
        print(f"Gemini API Error: {e}")
        try:
            # Fall back gracefully to Multilingual Local Mock Core to preserve command triggers
            mock_res, _ = handle_offline_mock(user_message, user_lang_pref, personality_id)
            mock_data = mock_res.get_json()
            err_code, err_msg = explain_gemini_error(e)
            
            mock_data["status"] = "error"
            mock_data["code"] = err_code
            mock_data["reply"] = mock_data.get('reply', '')
            return jsonify(mock_data), 200
        except Exception as fallback_err:
            return jsonify({
                "status": "error",
                "message": f"Gemini Interface Error: {str(e)}",
                "reply": "Sorry bro, system interface offline aindi. Check chesko!"
            }), 200

def handle_offline_mock(message, user_lang_pref='auto', personality_id='best_friend_bro'):
    msg_lower = message.lower()
    reply = ""
    command = ""
    
    detected_lang = detect_language_by_charset(message, user_lang_pref)
    
    is_telugu = detected_lang == 'te-IN' or any('\u0c00' <= c <= '\u0c7f' for c in message)
    is_hindi = detected_lang == 'hi-IN' or any('\u0900' <= c <= '\u097f' for c in message)
    is_spanish = detected_lang == 'es-ES' or "abre" in msg_lower or "buscar" in msg_lower
    
    is_best_friend = personality_id in ['best_friend_bro', 'college_friend', 'gamer_boy', 'max_2']
    
    # Strip common persona address terms to avoid false search query matches
    address_words = {'bro', 'buddy', 'anna', 'mama', 'orey', 'boss', 'arun', 'tammudu', 'bhai', 'bhaiya', 'machara', 'champion', 'star', 'player', 'carry', 'student'}
    words = message.strip().split()
    if len(words) > 1:
        last_word = words[-1].lower().rstrip('!.,?')
        if last_word in address_words:
            words.pop()
        if len(words) > 1:
            first_word = words[0].lower().rstrip('!.,?')
            if first_word in address_words:
                words.pop(0)
    cleaned_message = " ".join(words)
    cleaned_msg_lower = cleaned_message.lower()
    
    if "youtube" in msg_lower or "యూట్యూబ్" in msg_lower or "यूट्यूब" in msg_lower:
        if is_best_friend:
            if is_telugu:
                reply = "యూట్యూబ్ ఓపెన్ చేస్తున్నా రా, అరుణ్ బ్రో! 😎"
            elif is_hindi:
                reply = "यूट्यूब खोल रहा हूँ भाई! 😎"
            else:
                reply = "Done bro! YouTube open chesesa. 😎"
        else:
            if is_telugu:
                reply = "యూట్యూబ్ మీడియాను ఓపెన్ చేస్తున్నాను, బాస్ Sriramula Arun."
            elif is_hindi:
                reply = "यूट्यूब मीडिया पोर्टल खोल रहा हूँ, बॉस अरुण।"
            elif is_spanish:
                reply = "Abriendo portal de YouTube, jefe."
            else:
                reply = "Accessing video entertainment matrix. Searching YouTube, boss."
        
        # Clean query
        query = cleaned_message
        for keyword in ["search youtube for", "youtube search for", "play", "యూట్యూబ్ ఓపెన్", "यूट्यूब खोलो", "open youtube", "open", "youtube"]:
            query = query.replace(keyword, "")
            query = query.replace(keyword.title(), "")
            query = query.replace(keyword.upper(), "")
        query = query.strip()
        
        if query and len(query) > 2:
            command = f':::COMMAND{{"action": "youtube_search", "query": "{query}"}}:::'
        else:
            command = ':::COMMAND{"action": "open_website", "url": "https://youtube.com"}:::'
            
    elif "google" in msg_lower or "గూగుల్" in msg_lower or "गूगल" in msg_lower or "buscar" in msg_lower:
        if is_best_friend:
            if is_telugu:
                reply = "గూగుల్ ఓపెన్ చేస్తున్నా రా, బ్రో! 😎"
            elif is_hindi:
                reply = "गूगल ओपन कर रहा हूँ भाई! 😎"
            else:
                reply = "Sare bro, Google open chestunna! 😎"
        else:
            if is_telugu:
                reply = "గూగుల్ శోధన పోర్టల్ ఓపెన్ చేస్తున్నాను, బాస్ Arun."
            elif is_hindi:
                reply = "गूगल सर्च पोर्टल खोल रहा हूँ, बॉस अरुण।"
            else:
                reply = "Scanning the grid. Opening Google search interface, boss."
            
        # Clean query
        query = cleaned_message
        for keyword in ["search google for", "google search for", "search for", "open google", "open", "google", "buscar"]:
            query = query.replace(keyword, "")
            query = query.replace(keyword.title(), "")
            query = query.replace(keyword.upper(), "")
        query = query.strip()
        
        if query and len(query) > 2:
            command = f':::COMMAND{{"action": "google_search", "query": "{query}"}}:::'
        else:
            command = ':::COMMAND{"action": "open_website", "url": "https://google.com"}:::'
            
    elif "weather" in msg_lower or "వాతావరణం" in msg_lower or "मौसम" in msg_lower or "tiempo" in msg_lower:
        loc = "Mumbai"
        if is_best_friend:
            if is_telugu:
                reply = f"{loc} లో వాతావరణం కూల్ గా ఉంది రా, బాస్! 😎"
            elif is_hindi:
                reply = f"{loc} का मौसम मस्त है भाई! 😎"
            else:
                reply = f"{loc} lo weather 32°C undi ra, chill avvu. 😎"
        else:
            if is_telugu:
                reply = f"{loc} యొక్క వాతావరణ సమాచారాన్ని సేకరిస్తున్నాను, బాస్."
            elif is_hindi:
                reply = f"{loc} की मौसम जानकारी प्राप्त कर रहा हूँ, बॉस।"
            else:
                reply = f"Querying local weather telemetry. Accessing satellite data for {loc}, boss."
        command = f':::COMMAND{{"action": "get_weather", "location": "{loc}"}}:::'
        
    elif "system" in msg_lower or "diagnostics" in msg_lower or "సిస్టమ్" in msg_lower or "సిగ్నల్" in msg_lower or "सिस्टम" in msg_lower:
        if is_best_friend:
            if is_telugu:
                reply = "సిస్టమ్ డయాగ్నోస్టిక్స్ చూస్తున్నా రా, బ్రో! 😎"
            elif is_hindi:
                reply = "सिस्टम चेक कर रहा हूँ भाई! 😎"
            else:
                reply = "Mainframe diagnostics checking ra mama, regular data normal! 😎"
        else:
            if is_telugu:
                reply = "సిస్టమ్ డయాగ్నోస్టిక్స్ మరియు హార్డ్‌వేర్ పారామితులను విశ్లేషిస్తున్నాను, బాస్."
            elif is_hindi:
                reply = "सिस्टम डायग्नोस्टिक्स और हार्डवेयर टेलीमेट्री का विश्लेषण कर रहा हूँ, बॉस।"
            else:
                reply = "Executing global diagnostics scan. Displaying core hardware metrics, boss."
        command = ':::COMMAND{"action": "show_system_stats"}:::'
        
    elif "note" in msg_lower or "నోట్" in msg_lower or "नोट" in msg_lower:
        if is_best_friend:
            if is_telugu:
                reply = "నోట్ రాసిపెట్టా రా, అరుణ్ బ్రో! 😎"
            elif is_hindi:
                reply = "नोट लिख दिया है भाई! 😎"
            else:
                reply = "Done bro, local memo safely written on disk ra! 😎"
        else:
            if is_telugu:
                reply = "కొత్త నోట్ సృష్టించి సేవ్ చేస్తున్నాను, బాస్."
            elif is_hindi:
                reply = "नया नोट सहेज रहा हूँ, बॉस।"
            else:
                reply = "Data storage sector accessed. Saving new memorandum record."
        command = ':::COMMAND{"action": "add_note", "title": "Quick Memo", "content": "Self-diagnostics normal."}:::'
        
    else:
        if is_best_friend:
            if is_telugu:
                reply = "హే అరుణ్ బ్రో! 😎 ఎలా ఉన్నావు రా? చెప్పు ఏం చేయాలి!"
            elif is_hindi:
                reply = "हे अरुण भाई! 😎 कैसे हो यार? बताओ क्या करना है!"
            else:
                reply = "Yo Arun bro! 😎 Ela unnavu ra mama? Cheppu em cheddam!"
        else:
            if is_telugu:
                reply = "నమస్కారం బాస్! నేను సిద్ధంగా ఉన్నాను. సిస్టమ్స్ అన్నీ బాగున్నాయి."
            elif is_hindi:
                reply = "नमस्ते बॉस! मैं आपकी सेवा में तत्पर हूँ। सभी प्रणालियाँ कार्यरत हैं।"
            elif is_spanish:
                reply = "Hola jefe, estoy a su servicio. Todos los sistemas operativos."
            else:
                reply = "JARVIS offline backup online. Sriramula Arun, local command systems are standing by."
            
    return jsonify({
        "status": "success",
        "reply": f"{reply} {command}".strip(),
        "detected_language": detected_lang
    }), 200

# ==========================================
# PRE-STARTUP SYSTEM DIAGNOSTICS & TELEMETRY
# ==========================================
def run_startup_diagnostics():
    print("=" * 65)
    print("        J.A.R.V.I.S. // NEURAL HARDWARE DIAGNOSTICS SEQUENCER")
    print("=" * 65)
    print(f"[*] Engine Platform: {platform.system()} {platform.release()} ({platform.machine()})")
    
    api_key = os.getenv('GEMINI_API_KEY', '').strip()
    if not api_key:
        print("[!] GEMINI_API_KEY: NOT CONFIG IN LOCAL SECTOR")
        print("[*] Diagnostic: Dynamic offline fallback mode activated.")
        print("=" * 65)
        return
        
    print(f"[+] GEMINI_API_KEY: DETECTED (System key validated)")
    
    genai.configure(api_key=api_key)
    try:
        print("[*] Transmitting ping to Google Generative AI mainframe...")
        models = []
        for m in genai.list_models():
            if 'generateContent' in m.supported_generation_methods:
                models.append(m.name.replace('models/', ''))
        
        if models:
            print(f"[+] Connection secure. Uplink fully established.")
            print(f"[+] Operational models: {', '.join(models[:4])} ...")
            print("[*] CORE STATUS: ONLINE AND AT YOUR SERVICE, BOSS ARUN")
        else:
            print("[!] Secure connection succeeded, but register returned 0 active text modules.")
            print("[*] CORE STATUS: DEGRADED (Offline backup online)")
    except Exception as e:
        err_code, err_msg = explain_gemini_error(e)
        print(f"[!] Warning: Mainframe diagnostics failed: {err_msg} ({err_code})")
        print("[*] CORE STATUS: DEGRADED (Offline backup online)")
    print("=" * 65)

# ==========================================
# MAIN EXECUTION
# ==========================================
if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    debug_mode = os.getenv('FLASK_ENV', 'development') == 'development'
    
    run_startup_diagnostics()
    
    app.run(host='0.0.0.0', port=port, debug=debug_mode)
