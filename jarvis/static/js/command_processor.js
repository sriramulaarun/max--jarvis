/* ==========================================================================
   MAX/JARVIS HYBRID CLIENT-SIDE COMMAND ENGINE & DIAGNOSTICS LOGGERS
   ========================================================================== */

// Global Performance Diagnostics Register
window.PerformanceDiagnostics = {
    sttLatency: 0,        // Speech recognition detection latency (ms)
    commandLatency: 0,    // Command processing execution delay (ms)
    apiRTT: 0,            // Backend request round-trip time (ms)
    fps: 60,              // Current animation rendering frame rate
    logs: []              // Sequential command logs
};

class ClientCommandEngine {
    constructor(uiController, audioEngine) {
        this.ui = uiController;
        this.audio = audioEngine;
        this.queue = [];
        this.isProcessingQueue = false;
        
        // Deduplication timer registry
        this.lastExecutedCommandStr = "";
        this.lastExecutedTimestamp = 0;
        
        // Active local pattern configurations
        this.intentPatterns = [
            {
                name: 'youtube_search',
                regex: /(?:play|search youtube for|youtube search for|youtube)\s+(.+)/i,
                handler: (match) => this.runYouTube(match[1])
            },
            {
                name: 'youtube_open',
                regex: /^(?:open youtube|youtube)$/i,
                handler: () => this.runYouTube()
            },
            {
                name: 'google_search',
                regex: /(?:search google for|google search for|search for|google)\s+(.+)/i,
                handler: (match) => this.runGoogle(match[1])
            },
            {
                name: 'google_open',
                regex: /^(?:open google|google)$/i,
                handler: () => this.runGoogle()
            },
            {
                name: 'open_website',
                regex: /(?:open website|open)\s+([a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}\S*)/i,
                handler: (match) => this.runOpenWebsite(match[1])
            },
            {
                name: 'calculate',
                regex: /(?:calculate|compute|solve)\s+(.+)/i,
                handler: (match) => this.runCalculate(match[1])
            },
            {
                name: 'get_weather',
                regex: /(?:weather in|weather for|check weather in|weather)\s+([a-zA-Z\s]+)/i,
                handler: (match) => this.runWeather(match[1])
            },
            {
                name: 'show_system_stats',
                regex: /^(?:system diagnostics|system stats|diagnostics|run system check|performance)$/i,
                handler: () => this.runDiagnostics()
            },
            {
                name: 'add_note',
                regex: /(?:create note|add note|write note|note)\s+(.+)/i,
                handler: (match) => this.runAddNote(match[1])
            },
            {
                name: 'add_reminder',
                regex: /(?:set reminder|remind me to|reminder)\s+(.+?)\s+in\s+(\d+)\s+(minute|second|hour)s?/i,
                handler: (match) => this.runAddReminder(match[1], match[2], match[3])
            }
        ];
    }

    logDiagnostic(actionName, status, duration, details = "") {
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const logEntry = `[${timeStr}] ACTION: ${actionName.toUpperCase()} // STATUS: ${status.toUpperCase()} // ${duration}ms // ${details}`;
        
        window.PerformanceDiagnostics.logs.unshift(logEntry);
        if (window.PerformanceDiagnostics.logs.length > 50) {
            window.PerformanceDiagnostics.logs.pop();
        }
        
        console.log(`[MAX ENGINE] ${logEntry}`);
        
        // Push update directly to the UI logs if open
        if (this.ui && typeof this.ui.renderDiagnosticsLogs === 'function') {
            this.ui.renderDiagnosticsLogs();
        }
    }

    /**
     * Parse input message against local intents to see if we can execute instantly!
     */
    async matchAndExecuteLocalIntent(text) {
        let query = text.trim();
        if (!query) return false;

        // Clean up common persona suffix and prefix address words to avoid matching them as search terms
        // e.g. "open youtube bro" -> "open youtube"
        const addressWords = ['bro', 'buddy', 'anna', 'mama', 'orey', 'boss', 'arun', 'tammudu', 'bhai', 'bhaiya', 'machara', 'champion', 'star', 'player', 'carry', 'student'];
        let words = query.split(/\s+/);
        if (words.length > 1) {
            // Check last word (remove common punctuation suffixes first)
            let lastWord = words[words.length - 1].toLowerCase().replace(/[!.,?]+$/, '');
            if (addressWords.includes(lastWord)) {
                words.pop();
                query = words.join(' ');
            }
            // Check first word
            if (words.length > 1) {
                let firstWord = words[0].toLowerCase().replace(/[!.,?]+$/, '');
                if (addressWords.includes(firstWord)) {
                    words.shift();
                    query = words.join(' ');
                }
            }
        }

        // Deduplication safety check: prevent double triggers inside 1.5 seconds
        const now = Date.now();
        if (query === this.lastExecutedCommandStr && (now - this.lastExecutedTimestamp) < 1500) {
            console.warn("[MAX ENGINE] Duplicate execution blocked for command:", query);
            return true;
        }

        for (const pattern of this.intentPatterns) {
            const match = query.match(pattern.regex);
            if (match) {
                this.lastExecutedCommandStr = query;
                this.lastExecutedTimestamp = now;
                
                // Enqueue command for thread-safe sequential execution
                this.enqueueCommand(pattern.name, () => pattern.handler(match));
                return true;
            }
        }
        return false;
    }

    /**
     * Enqueue command for sequential execution
     */
    enqueueCommand(name, handler) {
        this.queue.push({ name, handler });
        this.processQueue();
    }

    async processQueue() {
        if (this.isProcessingQueue || this.queue.length === 0) return;
        
        this.isProcessingQueue = true;
        const task = this.queue.shift();
        const start = performance.now();
        
        try {
            this.logDiagnostic(task.name, 'queued', 0, "Initiating core sector...");
            
            // Clean active synthesis before running command to clear buffers
            if (this.audio) this.audio.stopSpeaking();
            
            // Play quick oscillator wake chirp to confirm receipt
            if (this.audio) this.audio._synthesizeSound('wake');
            
            // Update UI orb and status instantly
            if (this.ui) {
                this.ui.setSystemState('PROCESSING');
            }

            const result = await task.handler();
            const end = performance.now();
            const duration = Math.round(end - start);
            
            window.PerformanceDiagnostics.commandLatency = duration;
            
            if (result) {
                this.logDiagnostic(task.name, 'success', duration, "Action completed.");
                if (this.audio) this.audio._synthesizeSound('success');
            } else {
                this.logDiagnostic(task.name, 'failed', duration, "Action execution returned false.");
                if (this.audio) this.audio._synthesizeSound('error');
            }
        } catch (err) {
            const duration = Math.round(performance.now() - start);
            this.logDiagnostic(task.name, 'faulted', duration, err.toString());
            if (this.audio) this.audio._synthesizeSound('error');
        } finally {
            this.isProcessingQueue = false;
            // Scan for subsequent tasks
            setTimeout(() => this.processQueue(), 50);
        }
    }

    /**
     * Window opener with host-side secondary fallback routing
     */
    async safeLaunchLink(url, actionName) {
        console.log(`[MAX ENGINE] Attempting browser window.open portal: ${url}`);
        let newWin = null;
        try {
            newWin = window.open(url, '_blank');
        } catch (e) {
            console.warn("Client popups blocked or failed:", e);
        }

        if (!newWin || newWin.closed || typeof newWin.closed === 'undefined') {
            console.warn("[MAX ENGINE] Client launch blocked. Routing host secondary fallback...");
            if (this.ui) {
                this.ui.showToast('POPUP BLOCKED', 'Rerouting launch directly to host server grid...', 'warning');
            }
            
            // FALLBACK: Dispatch control command to host OS server directly so it opens!
            try {
                const res = await MaxAPI.triggerOSControl('open_app', { app: url });
                if (res.status === 'success') {
                    this.logDiagnostic(actionName, 'host_fallback_ok', 0, "Opened via OS server module.");
                    return true;
                }
            } catch (err) {
                console.error("OS server-side launch fallback also failed:", err);
            }
            return false;
        }
        return true;
    }

    // ==========================================
    // SECTOR DIRECTIVE LOGICAL HANDLERS
    // ==========================================
    
    async runYouTube(query = "") {
        const personality = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'best_friend_bro';
        const isTelugu = typeof LanguageManager !== 'undefined' && LanguageManager.getSelectedLanguage().startsWith('te');
        
        let speakText = "Sure bro! Opening YouTube.";
        let url = "https://youtube.com";
        
        if (query) {
            speakText = `Searching YouTube for ${query}, bro!`;
            url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
        }
        
        if (personality === 'best_friend_bro') {
            speakText = isTelugu ? "యూట్యూబ్ ఓపెన్ చేస్తున్నా రా, అరుణ్ బ్రో! 😎" : "Done bro! YouTube open chesesa. 😎";
        }

        if (this.audio) this.audio.speak(speakText);
        if (this.ui) {
            this.ui.addChatMessage('model', speakText, { action: 'youtube_search', query: query || 'YouTube Home' });
        }
        
        return this.safeLaunchLink(url, 'youtube_open');
    }

    async runGoogle(query = "") {
        const personality = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'best_friend_bro';
        const isTelugu = typeof LanguageManager !== 'undefined' && LanguageManager.getSelectedLanguage().startsWith('te');
        
        let speakText = "Opening Google Search, bro.";
        let url = "https://google.com";
        
        if (query) {
            speakText = `Searching Google for ${query}, buddy!`;
            url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        }
        
        if (personality === 'best_friend_bro') {
            speakText = isTelugu ? "గూగుల్ ఓపెన్ చేస్తున్నా రా, బ్రో! 😎" : "Sare bro, Google open chestunna! 😎";
        }

        if (this.audio) this.audio.speak(speakText);
        if (this.ui) {
            this.ui.addChatMessage('model', speakText, { action: 'google_search', query: query || 'Google Home' });
        }
        
        return this.safeLaunchLink(url, 'google_open');
    }

    async runOpenWebsite(domain) {
        let url = domain.trim();
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        const speakText = `Done bro! Launching secure portal link to ${domain}.`;
        
        if (this.audio) this.audio.speak(speakText);
        if (this.ui) {
            this.ui.addChatMessage('model', speakText, { action: 'open_website', url: url });
        }
        
        return this.safeLaunchLink(url, 'open_website');
    }

    async runCalculate(expression) {
        const cleanExpression = expression.replace(/[^0-9+\-*/().\s]/g, '');
        let result = "";
        
        try {
            const mathVal = Function(`"use strict"; return (${cleanExpression})`)();
            result = `Reactor calculations resolved, boss Sriramula Arun. The result is ${mathVal}.`;
            
            const speakText = `Math solved ra, result is ${mathVal}! 😎`;
            if (this.audio) this.audio.speak(speakText);
            if (this.ui) {
                this.ui.addChatMessage('model', speakText, { action: 'calculate', expression: expression });
            }
            return true;
        } catch (e) {
            console.error("Math eval error:", e);
            if (this.ui) this.ui.addChatMessage('model', `Failed to calculate boundaries for expression: "${expression}"`);
            return false;
        }
    }

    async runWeather(location) {
        const isTelugu = typeof LanguageManager !== 'undefined' && LanguageManager.getSelectedLanguage().startsWith('te');
        const personality = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'best_friend_bro';
        
        let speakText = `Querying satellite weather grids for ${location}.`;
        if (personality === 'best_friend_bro') {
            speakText = isTelugu ? `${location} లో వాతావరణం కూల్ గా ఉంది రా, బాస్! 😎` : `${location} lo weather 32°C undi ra, chill avvu. 😎`;
        }

        if (this.audio) this.audio.speak(speakText);
        
        try {
            const res = await MaxAPI.getWeather(location);
            if (res.status === 'success' && this.ui) {
                this.ui.updateWeatherUI(res.data);
                this.ui.addChatMessage('model', speakText, { action: 'get_weather', location: location });
                return true;
            }
        } catch (err) {
            console.error("Local weather fetch failed:", err);
        }
        return false;
    }

    async runDiagnostics() {
        const isTelugu = typeof LanguageManager !== 'undefined' && LanguageManager.getSelectedLanguage().startsWith('te');
        const personality = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'best_friend_bro';
        
        let speakText = "Mainframe diagnostics scanning complete. All systems stable.";
        if (personality === 'best_friend_bro') {
            speakText = isTelugu ? "సిస్టమ్ డయాగ్నోస్టిక్స్ చూస్తున్నా రా, బ్రో! 😎" : "Mainframe diagnostics checking ra mama, regular data normal! 😎";
        }

        if (this.audio) this.audio.speak(speakText);
        
        try {
            const res = await MaxAPI.getSystemStatus();
            if (res.status === 'success' && this.ui) {
                this.ui.updateServerTelemetry(res.data);
                this.ui.addChatMessage('model', speakText, { action: 'show_system_stats' });
                return true;
            }
        } catch (err) {
            console.error("Local system stats fail:", err);
        }
        return false;
    }

    async runAddNote(content) {
        const title = "QUICK MEMO";
        const isTelugu = typeof LanguageManager !== 'undefined' && LanguageManager.getSelectedLanguage().startsWith('te');
        const personality = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'best_friend_bro';
        
        let speakText = "Done bro, local memo safely written on disk ra! 😎";
        if (personality !== 'best_friend_bro') {
            speakText = "Data memorandums synchronized on local storage drive.";
        } else if (isTelugu) {
            speakText = "నోట్ రాసిపెట్టా రా, అరుణ్ బ్రో! 😎";
        }

        if (this.audio) this.audio.speak(speakText);
        
        try {
            const res = await MaxAPI.addNote(title, content);
            if (res.status === 'success') {
                if (this.ui) {
                    // Pre-emptively refresh list
                    const notesRes = await MaxAPI.getNotes();
                    this.ui.renderNotesList(notesRes.data, async (noteId) => {
                        await MaxAPI.deleteNote(noteId);
                        const n = await MaxAPI.getNotes();
                        this.ui.renderNotesList(n.data, () => {});
                    });
                    this.ui.addChatMessage('model', speakText, { action: 'add_note', title: title, content: content });
                }
                return true;
            }
        } catch (err) {
            console.error("Write memo failed:", err);
        }
        return false;
    }

    async runAddReminder(text, timeAmount, timeUnit) {
        const isTelugu = typeof LanguageManager !== 'undefined' && LanguageManager.getSelectedLanguage().startsWith('te');
        const speakText = isTelugu ? "షెడ్యూల్ అలారం సెట్ చేసాను రా! 😎" : `Got you! Scheduled reminder set in ${timeAmount} ${timeUnit}. 😎`;
        
        if (this.audio) this.audio.speak(speakText);
        
        try {
            const now = new Date();
            const amount = parseInt(timeAmount);
            if (timeUnit.startsWith('second')) now.setSeconds(now.getSeconds() + amount);
            else if (timeUnit.startsWith('minute')) now.setMinutes(now.getMinutes() + amount);
            else if (timeUnit.startsWith('hour')) now.setHours(now.getHours() + amount);
            
            // Format YYYY-MM-DD HH:MM:SS
            const formattedTime = now.getFullYear() + '-' +
                String(now.getMonth() + 1).padStart(2, '0') + '-' +
                String(now.getDate()).padStart(2, '0') + ' ' +
                String(now.getHours()).padStart(2, '0') + ':' +
                String(now.getMinutes()).padStart(2, '0') + ':' +
                String(now.getSeconds()).padStart(2, '0');
                
            const res = await MaxAPI.addReminder(text, formattedTime);
            if (res.status === 'success') {
                if (this.ui) {
                    const rems = await MaxAPI.getReminders();
                    this.ui.renderRemindersMarquee(rems.data, async (remId) => {
                        await MaxAPI.deleteReminder(remId);
                        const r = await MaxAPI.getReminders();
                        this.ui.renderRemindersMarquee(r.data, () => {});
                    });
                    this.ui.addChatMessage('model', speakText, { action: 'add_reminder', text: text, time: formattedTime });
                }
                return true;
            }
        } catch (err) {
            console.error("Add reminder failed:", err);
        }
        return false;
    }
}
