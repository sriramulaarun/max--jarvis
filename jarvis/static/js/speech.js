/* ==========================================================================
   MAX AUDIO & SPEECH SYNTHESIS ENGINE
   ========================================================================== */

// Standardize Web Speech APIs across vendor prefixes
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const SpeechGrammarList = window.SpeechGrammarList || window.webkitSpeechGrammarList;

class MaxAudioEngine {
    constructor() {
        this.synthesis = window.speechSynthesis;
        this.recognition = null;
        this.isListening = false;
        
        // Audio Synthesizer Context (Web Audio API)
        this.audioCtx = null;
        
        // Configuration state
        this.selectedVoiceName = 'default';
        this.speedRate = 1.0;
        this.wakeWordEnabled = true;
        this.sfxEnabled = true;
        
        // Continuous Wake Word recognition state
        this.wakeRecognition = null;
        this.isWakeMonitorActive = false;
        
        // Listeners/Callbacks
        this.onSpeechStart = null;
        this.onSpeechEnd = null;
        this.onResult = null; // Fired during dictation: callback(text, isFinal)
        this.onWakeWord = null; // Fired when "Hey Max" is heard
        this.onStateChange = null; // Fired to update system logs
        
        this.initAudioContext();
        this.initSpeechSynthesis();
        this.initSpeechRecognition();
    }

    /**
     * Lazy-load Web Audio API context safely (must be user action safe)
     */
    initAudioContext() {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.audioCtx = new AudioContextClass();
            }
        } catch (e) {
            console.warn("Web Audio API not supported on this browser platform:", e);
        }
    }

    /**
     * High-Tech Sci-Fi Synthesized SFX Generator using oscillators
     */
    _synthesizeSound(type) {
        if (!this.sfxEnabled) return;
        
        // Re-initialize context if suspended
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        
        if (!this.audioCtx) return;
        
        const ctx = this.audioCtx;
        const now = ctx.currentTime;
        
        try {
            if (type === 'wake') {
                // High-tech sliding synth chirp (cyan wake-up tone)
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(450, now);
                osc.frequency.exponentialRampToValueAtTime(1200, now + 0.15);
                
                gain.gain.setValueAtTime(0.01, now);
                gain.gain.linearRampToValueAtTime(0.12, now + 0.05);
                gain.gain.linearRampToValueAtTime(0, now + 0.15);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                
                osc.start(now);
                osc.stop(now + 0.16);
            } 
            else if (type === 'success') {
                // Bright C-major high-tech chime (action completed)
                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(523.25, now); // C5
                osc1.frequency.setValueAtTime(659.25, now + 0.08); // E5
                
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(783.99, now + 0.04); // G5
                osc2.frequency.setValueAtTime(1046.50, now + 0.12); // C6
                
                gain.gain.setValueAtTime(0.01, now);
                gain.gain.linearRampToValueAtTime(0.1, now + 0.04);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(ctx.destination);
                
                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 0.4);
                osc2.stop(now + 0.4);
            } 
            else if (type === 'error') {
                // Dynamic detuned square-wave warning buzzer
                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc1.type = 'sawtooth';
                osc1.frequency.setValueAtTime(220, now);
                osc1.frequency.linearRampToValueAtTime(110, now + 0.25);
                
                osc2.type = 'square';
                osc2.frequency.setValueAtTime(223, now);
                osc2.frequency.linearRampToValueAtTime(111, now + 0.25);
                
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(ctx.destination);
                
                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 0.35);
                osc2.stop(now + 0.35);
            }
            else if (type === 'reminder') {
                // Repeating pulse alarm (radar scan chime)
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, now);
                osc.frequency.exponentialRampToValueAtTime(440, now + 0.3);
                
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                
                osc.start(now);
                osc.stop(now + 0.35);
            }
        } catch (err) {
            console.error("Synthesizer osc crash:", err);
        }
    }

    /**
     * TTS Engine initialization
     */
    initSpeechSynthesis() {
        if (!this.synthesis) {
            console.warn("Speech Synthesis API not supported in this browser environment.");
            return;
        }
        
        // Wait for voices to load dynamically (Chrome/Firefox requirement)
        if (this.synthesis.onvoiceschanged !== undefined) {
            this.synthesis.onvoiceschanged = () => {
                this.getVoices();
            };
        }
    }

    /**
     * Retrieve supported speech synthesizers list
     */
    getVoices() {
        if (!this.synthesis) return [];
        return this.synthesis.getVoices();
    }

    /**
     * Clean and strip command brackets `:::COMMAND...:::` for raw speak string
     */
    _stripCommands(text) {
        return text.replace(/:::\s*COMMAND\s*{[\s\S]*?}\s*:::/gi, '').trim();
    }

    /**
     * Synth speak prompt text
     */
    speak(rawText, targetLang = null) {
        if (!this.synthesis) return;
        
        // Instantly cease current sound output before initializing a new one
        this.stopSpeaking();
        
        const cleanText = this._stripCommands(rawText);
        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);
        
        // Bind rate configuration parameters - default to a snappier 1.2x speed for maximum responsiveness
        utterance.rate = Math.max(1.2, this.speedRate || 1.25);
        utterance.pitch = 1.0;
        
        // Resolve target language code (fallback to en-US)
        let resolvedLang = targetLang || LanguageManager.getSelectedLanguage();
        if (resolvedLang === 'auto') {
            resolvedLang = 'en-US';
        }
        
        // Ensure standard BCP-47 comparison prefix
        const langPrefix = resolvedLang.split('-')[0].toLowerCase();
        
        // Resolve voice configuration based on resolvedLang and preferred gender
        const voices = this.getVoices();
        const preferredGender = LanguageManager.getVoiceGender(); // 'male' or 'female'
        
        console.log(`[JARVIS SPEECH] Resolving voice for: lang=${resolvedLang} (prefix=${langPrefix}), gender=${preferredGender}`);
        
        // Filter voices matching the target language prefix (e.g. 'te', 'hi', 'en')
        let matchingVoices = voices.filter(v => v.lang.toLowerCase().startsWith(langPrefix));
        
        // If no matching language voices found, fallback to standard English
        if (matchingVoices.length === 0) {
            matchingVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));
        }
        
        // Find best match according to gender
        let bestVoice = null;
        if (preferredGender === 'male') {
            bestVoice = matchingVoices.find(v => 
                v.name.toLowerCase().includes('male') || 
                v.name.toLowerCase().includes('david') || 
                v.name.toLowerCase().includes('ravi') || 
                v.name.toLowerCase().includes('george') || 
                v.name.toLowerCase().includes('microsoft david')
            );
        } else {
            bestVoice = matchingVoices.find(v => 
                v.name.toLowerCase().includes('female') || 
                v.name.toLowerCase().includes('zira') || 
                v.name.toLowerCase().includes('google') || 
                v.name.toLowerCase().includes('hazel') || 
                v.name.toLowerCase().includes('microsoft zira')
            );
        }
        
        // Final fallback if no gender-specific match is found
        if (!bestVoice && matchingVoices.length > 0) {
            bestVoice = matchingVoices[0];
        }
        
        if (bestVoice) {
            utterance.voice = bestVoice;
            utterance.lang = bestVoice.lang;
            console.log(`[JARVIS SPEECH] Selected voice profile: ${bestVoice.name} (${bestVoice.lang})`);
        } else {
            console.warn(`[JARVIS SPEECH] No local voice engines matching "${resolvedLang}" were found.`);
        }

        // Garbage collection prevention: store globally
        window.activeUtterances = window.activeUtterances || [];
        window.activeUtterances.push(utterance);

        // Setup event hooks to trigger Orb pulse and CSS visualizer changes
        utterance.onstart = () => {
            if (this.onSpeechStart) this.onSpeechStart();
            // Temporarily pause wake word listener during synthesis so Max doesn't wake on its own voice!
            this.stopWakeMonitor();
        };

        const cleanUtteranceRef = () => {
            const idx = window.activeUtterances.indexOf(utterance);
            if (idx > -1) {
                window.activeUtterances.splice(idx, 1);
            }
        };

        utterance.onend = () => {
            cleanUtteranceRef();
            if (this.onSpeechEnd) this.onSpeechEnd();
            // Resume hands-free wake core monitoring when speaking ceases
            this.startWakeMonitor();
        };

        utterance.onerror = (e) => {
            console.error("Speech Synthesis Error:", e);
            cleanUtteranceRef();
            if (this.onSpeechEnd) this.onSpeechEnd();
            this.startWakeMonitor();
        };

        // Trigger high-tech robotic sound FX overlay chime if active
        if (typeof VoicePackManager !== 'undefined' && VoicePackManager.isRobotEffectEnabled()) {
            VoicePackManager.triggerRobotSynthChime(this.audioCtx);
        }

        this.synthesis.speak(utterance);
    }

    stopSpeaking() {
        if (this.synthesis) {
            this.synthesis.cancel();
        }
        window.activeUtterances = [];
    }

    /**
     * Speech Recognition STT Engine Initialization
     */
    initSpeechRecognition() {
        if (!SpeechRecognition) {
            console.warn("Speech Recognition API is not supported on this browser.");
            return;
        }

        // 1. Configure the core Dictation Recognition service
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        this.recognition.onstart = () => {
            this.isListening = true;
            this.sttStart = performance.now();
            this.stopWakeMonitor(); // Silence background monitor
            if (this.onStateChange) this.onStateChange('LISTENING');
        };

        this.recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                } else {
                    interimTranscript += event.results[i][0].transcript;
                }
            }

            if (finalTranscript) {
                const sttEnd = performance.now();
                window.PerformanceDiagnostics.sttLatency = Math.round(sttEnd - (this.sttStart || sttEnd));
            }

            const currentSpeech = finalTranscript || interimTranscript;
            if (this.onResult) {
                this.onResult(currentSpeech, !!finalTranscript);
            }
        };

        this.recognition.onerror = (event) => {
            console.warn("Speech recognition error:", event.error);
            if (event.error !== 'no-speech') {
                this._synthesizeSound('error');
            }
            this.isListening = false;
            if (this.onStateChange) this.onStateChange('STANDBY');
            this.startWakeMonitor();
        };

        this.recognition.onend = () => {
            this.isListening = false;
            // Short delay to avoid double mic state clashes
            setTimeout(() => {
                if (!this.isListening) {
                    if (this.onStateChange) this.onStateChange('STANDBY');
                    this.startWakeMonitor();
                }
            }, 300);
        };

        // 2. Configure the Continuous Wake Word engine
        this.wakeRecognition = new SpeechRecognition();
        this.wakeRecognition.continuous = true;
        this.wakeRecognition.interimResults = true;
        this.wakeRecognition.lang = 'en-US';

        this.wakeRecognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                const phrase = event.results[i][0].transcript.toLowerCase();
                
                // Wake up parameters matching wake key "Hey Max" or "Max" or "Hey Jarvis" or "Jarvis"
                if (phrase.includes('hey jarvis') || phrase.includes('jarvis') || 
                    phrase.includes('hey max') || phrase.includes('max') ||
                    phrase.includes('hey macs') || phrase.includes('macs')) {
                    
                    this.stopWakeMonitor();
                    this._synthesizeSound('wake');
                    
                    if (this.onWakeWord) {
                        this.onWakeWord();
                    }
                    break;
                }
            }
        };

        this.wakeRecognition.onerror = (event) => {
            // Quiet restart on standard continuous timeout errors
            if (event.error === 'network') {
                console.warn("Wake Monitor network error. Restarting...");
            }
        };

        this.wakeRecognition.onend = () => {
            // Keep background listener continuously running
            if (this.isWakeMonitorActive && !this.isListening && !(this.synthesis && this.synthesis.speaking)) {
                try {
                    this.wakeRecognition.start();
                } catch (e) {
                    // Ignore already running error states
                }
            }
        };
    }

    /**
     * Start the dictation listener (user clicks microphone)
     */
    startListening() {
        if (!this.recognition) {
            alert("Speech recognition is not supported in this browser. Please use a modern Chrome or Edge browser.");
            return;
        }
        
        this.stopSpeaking();
        this.stopWakeMonitor();

        if (this.isListening) return;

        try {
            // Set dynamic language code
            const langCode = LanguageManager.getSelectedLanguage();
            this.recognition.lang = langCode === 'auto' ? 'en-US' : langCode;
            console.log(`[JARVIS SPEECH ENGINE] Setting speech recognition language to: ${this.recognition.lang}`);
            
            this.recognition.start();
        } catch (err) {
            console.error("Start Recognition failed:", err);
        }
    }

    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
        }
    }

    /**
     * Start continuous background monitor for "Hey Max" wake word
     */
    startWakeMonitor() {
        if (!this.wakeWordEnabled || !this.wakeRecognition) return;
        
        // Never wake-monitor when dictating or synthesis audio is speaking
        if (this.isListening || (this.synthesis && this.synthesis.speaking)) return;

        this.isWakeMonitorActive = true;
        try {
            const langCode = LanguageManager.getSelectedLanguage();
            this.wakeRecognition.lang = langCode === 'auto' ? 'en-US' : langCode;
            this.wakeRecognition.start();
        } catch (e) {
            // Ignore already running
        }
    }

    stopWakeMonitor() {
        this.isWakeMonitorActive = false;
        if (this.wakeRecognition) {
            try {
                this.wakeRecognition.stop();
            } catch (e) {
                // Ignore
            }
        }
    }

    /**
     * Dynamic system calibration configurations
     */
    updateConfiguration(settings) {
        if (settings.ttsVoice !== undefined) this.selectedVoiceName = settings.ttsVoice;
        if (settings.ttsRate !== undefined) this.speedRate = settings.ttsRate;
        if (settings.sfxEnabled !== undefined) this.sfxEnabled = settings.sfxEnabled;
        
        if (settings.wakeWordEnabled !== undefined) {
            const oldWake = this.wakeWordEnabled;
            this.wakeWordEnabled = settings.wakeWordEnabled;
            
            if (this.wakeWordEnabled && !oldWake) {
                this.startWakeMonitor();
            } else if (!this.wakeWordEnabled && oldWake) {
                this.stopWakeMonitor();
            }
        }
    }
}
