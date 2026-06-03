/* ==========================================================================
   MAX CONFIGURATION & API SERVICE CLIENT
   ========================================================================== */

const API_BASE_URL = window.location.origin; // Automatically resolves to the Flask host

// Secure browser storage configuration keys
const CONFIG_KEYS = {
    GEMINI_KEY: 'max_gemini_api_key',
    WEATHER_LOC: 'max_weather_location',
    TTS_VOICE: 'max_tts_voice_name',
    TTS_RATE: 'max_tts_speed_rate',
    WAKE_WORD: 'max_wake_word_enabled',
    SFX_ENABLED: 'max_sound_fx_enabled'
};

const MaxAPI = {
    /**
     * Load settings from Browser localStorage with sensible defaults
     */
    getSettings() {
        return {
            geminiKey: localStorage.getItem(CONFIG_KEYS.GEMINI_KEY) || '',
            weatherLocation: localStorage.getItem(CONFIG_KEYS.WEATHER_LOC) || 'Mumbai',
            ttsVoice: localStorage.getItem(CONFIG_KEYS.TTS_VOICE) || 'default',
            ttsRate: parseFloat(localStorage.getItem(CONFIG_KEYS.TTS_RATE) || '1.0'),
            wakeWordEnabled: localStorage.getItem(CONFIG_KEYS.WAKE_WORD) !== 'false', // Default true
            sfxEnabled: localStorage.getItem(CONFIG_KEYS.SFX_ENABLED) !== 'false' // Default true
        };
    },

    /**
     * Save settings to Browser localStorage
     */
    saveSettings(settings) {
        if (settings.geminiKey !== undefined) localStorage.setItem(CONFIG_KEYS.GEMINI_KEY, settings.geminiKey);
        if (settings.weatherLocation !== undefined) localStorage.setItem(CONFIG_KEYS.WEATHER_LOC, settings.weatherLocation.trim());
        if (settings.ttsVoice !== undefined) localStorage.setItem(CONFIG_KEYS.TTS_VOICE, settings.ttsVoice);
        if (settings.ttsRate !== undefined) localStorage.setItem(CONFIG_KEYS.TTS_RATE, settings.ttsRate.toString());
        if (settings.wakeWordEnabled !== undefined) localStorage.setItem(CONFIG_KEYS.WAKE_WORD, settings.wakeWordEnabled.toString());
        if (settings.sfxEnabled !== undefined) localStorage.setItem(CONFIG_KEYS.SFX_ENABLED, settings.sfxEnabled.toString());
    },

    /**
     * Standardized request helper to handle JSON responses and errors
     */
    async _request(endpoint, options = {}) {
        const start = performance.now();
        try {
            const url = `${API_BASE_URL}${endpoint}`;
            const settings = this.getSettings();
            
            const headers = {
                ...options.headers
            };
            if (!options.isFormData) {
                headers['Content-Type'] = 'application/json';
            }
            if (settings.geminiKey) {
                headers['X-Gemini-Key'] = settings.geminiKey;
            }

            const response = await fetch(url, {
                ...options,
                headers
            });

            const result = await response.json();
            
            // Record exact round-trip latency to the diagnostics registry
            const duration = Math.round(performance.now() - start);
            window.PerformanceDiagnostics.apiRTT = duration;

            if (!response.ok) {
                throw new Error(result.message || `API server returned status ${response.status}`);
            }
            return result;
        } catch (err) {
            const duration = Math.round(performance.now() - start);
            window.PerformanceDiagnostics.apiRTT = duration;
            console.error(`API Telemetry Failure [${endpoint}]:`, err);
            throw err;
        }
    },

    /**
     * Get system diagnostics
     */
    async getSystemStatus() {
        return this._request('/api/system');
    },

    /**
     * Get weather information
     */
    async getWeather(location) {
        const queryLoc = location || this.getSettings().weatherLocation;
        return this._request(`/api/weather?location=${encodeURIComponent(queryLoc)}`);
    },

    /**
     * Get all memorandums (notes)
     */
    async getNotes() {
        return this._request('/api/notes');
    },

    /**
     * Add a memorandum
     */
    async addNote(title, content) {
        return this._request('/api/notes', {
            method: 'POST',
            body: JSON.stringify({ title, content })
        });
    },

    /**
     * Delete a memorandum
     */
    async deleteNote(id) {
        return this._request(`/api/notes/${id}`, {
            method: 'DELETE'
        });
    },

    /**
     * Get all reminders
     */
    async getReminders() {
        return this._request('/api/reminders');
    },

    /**
     * Add a reminder
     */
    async addReminder(text, dateTimeStr) {
        return this._request('/api/reminders', {
            method: 'POST',
            body: JSON.stringify({ text, time: dateTimeStr })
        });
    },

    /**
     * Delete a reminder
     */
    async deleteReminder(id) {
        return this._request(`/api/reminders/${id}`, {
            method: 'DELETE'
        });
    },

    /**
     * Mark reminder as completed
     */
    async completeReminder(id) {
        return this._request(`/api/reminders/${id}/complete`, {
            method: 'POST'
        });
    },

    /**
     * Transmit conversational chat prompt
     */
    async sendChat(message, history = [], filesList = []) {
        const selectedLang = typeof LanguageManager !== 'undefined' ? LanguageManager.getSelectedLanguage() : 'auto';
        const selectedPers = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'jarvis';
        
        if (filesList && filesList.length > 0) {
            const formData = new FormData();
            formData.append('message', message);
            formData.append('history', JSON.stringify(history));
            formData.append('language', selectedLang);
            formData.append('personality', selectedPers);
            
            filesList.forEach(file => {
                formData.append('files', file);
            });

            return this._request('/api/chat', {
                method: 'POST',
                body: formData,
                isFormData: true
            });
        } else {
            return this._request('/api/chat', {
                method: 'POST',
                body: JSON.stringify({ 
                    message, 
                    history,
                    language: selectedLang,
                    personality: selectedPers
                })
            });
        }
    },

    /**
     * Sandboxed file operations
     */
    async fileOperations(action, filename, content = '') {
        return this._request('/api/files', {
            method: 'POST',
            body: JSON.stringify({ action, filename, content })
        });
    },

    /**
     * Get list of sandboxed files
     */
    async getSandboxFiles() {
        return this._request('/api/files', {
            method: 'GET'
        });
    },

    /**
     * Trigger host OS controls
     */
    async triggerOSControl(action, params = {}) {
        return this._request('/api/system/control', {
            method: 'POST',
            body: JSON.stringify({ action, params })
        });
    },

    /**
     * Rapid health check connection ping to determine online/offline fallback instantly
     */
    async ping() {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 1000);
            await fetch(`${API_BASE_URL}/api/health`, { method: 'GET', signal: controller.signal });
            clearTimeout(timeoutId);
            return true;
        } catch (e) {
            return false;
        }
    }
};
