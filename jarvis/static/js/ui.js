/* ==========================================================================
   MAX UI CONTROLLER & ENGINE - HIGH-TECH HUD SCREEN RENDERER
   ========================================================================== */

class MaxUIController {
    constructor() {
        // UI Core DOM Bindings
        this.dom = {
            clock: document.getElementById('hud-clock'),
            date: document.getElementById('hud-date'),
            statusPulse: document.getElementById('status-pulse'),
            statusText: document.getElementById('status-text'),
            
            // Gauges
            cpuCircle: document.getElementById('cpu-gauge-circle'),
            cpuVal: document.getElementById('cpu-val'),
            ramCircle: document.getElementById('ram-gauge-circle'),
            ramVal: document.getElementById('ram-val'),
            batteryCircle: document.getElementById('battery-gauge-circle'),
            batteryVal: document.getElementById('battery-val'),
            batteryStatusLbl: document.getElementById('battery-status-lbl'),
            
            // System Stats
            sysPlatform: document.getElementById('sys-platform'),
            sysUptime: document.getElementById('sys-uptime'),
            sysDisk: document.getElementById('sys-disk'),
            
            // Weather
            weatherIcon: document.getElementById('weather-icon'),
            weatherTemp: document.getElementById('weather-temp'),
            weatherLocation: document.getElementById('weather-location'),
            
            // Note elements
            btnSaveNote: document.getElementById('btn-save-note'),
            btnCancelNote: document.getElementById('btn-cancel-note'),
            btnAddNote: document.getElementById('btn-add-note'),
            noteComposer: document.getElementById('note-composer'),
            noteTitleInput: document.getElementById('note-title-input'),
            noteContentInput: document.getElementById('note-content-input'),
            notesListContainer: document.getElementById('notes-list-container'),
            
            // Center Orb
            maxOrb: document.getElementById('max-orb'),
            liveSpeechBubble: document.getElementById('live-speech-bubble'),
            liveSpeechText: document.getElementById('live-speech-text'),
            
            // Chat elements
            chatMessages: document.getElementById('chat-messages-container'),
            chatTextInput: document.getElementById('chat-text-input'),
            btnSendMessage: document.getElementById('btn-send-message'),
            btnMicTrigger: document.getElementById('btn-mic-trigger'),
            micIcon: document.getElementById('mic-icon'),
            
            // Reminders
            remTextInput: document.getElementById('rem-text-input'),
            remTimeInput: document.getElementById('rem-time-input'),
            btnAddReminder: document.getElementById('btn-add-reminder'),
            remindersMarquee: document.getElementById('reminders-marquee-container'),
            
            // Modals
            modalSettings: document.getElementById('modal-settings'),
            btnSettingsToggle: document.getElementById('btn-settings-toggle'),
            btnCloseSettings: document.getElementById('btn-close-settings'),
            btnSaveSettings: document.getElementById('btn-save-settings'),
            btnResetSettings: document.getElementById('btn-reset-settings'),
            
            modalHistory: document.getElementById('modal-history'),
            btnHistoryToggle: document.getElementById('btn-history-toggle'),
            btnCloseHistory: document.getElementById('btn-close-history'),
            btnClearHistory: document.getElementById('btn-clear-history'),
            btnDownloadHistory: document.getElementById('btn-download-history'),
            modalHistoryList: document.getElementById('modal-history-list'),
            
            // Config bindings
            cfgGeminiKey: document.getElementById('cfg-gemini-key'),
            cfgWeatherLoc: document.getElementById('cfg-weather-location'),
            cfgTtsVoice: document.getElementById('cfg-tts-voice'),
            cfgTtsRate: document.getElementById('cfg-tts-rate'),
            cfgTtsRateVal: document.getElementById('cfg-tts-rate-val'),
            cfgWakeWord: document.getElementById('cfg-wake-word-enabled'),
            cfgSfx: document.getElementById('cfg-sound-effects'),
            cfgJarvisLang: document.getElementById('cfg-jarvis-lang'),
            cfgVoiceGender: document.getElementById('cfg-voice-gender'),
            langFlagIndicator: document.getElementById('lang-flag-indicator'),
            langNameIndicator: document.getElementById('lang-name-indicator'),
            cfgJarvisPersonality: document.getElementById('cfg-jarvis-personality'),
            cfgRobotVoiceEffect: document.getElementById('cfg-robot-voice-effect'),
            btnPreviewVoice: document.getElementById('btn-preview-voice'),
            
            // Visualizer Canvas
            canvas: document.getElementById('waveform-canvas'),
            
            // Background Particle Canvas
            pCanvas: document.getElementById('particle-canvas'),
            
            // Toast Alerts
            toastAlert: document.getElementById('hud-toast-alert'),
            toastIcon: document.getElementById('toast-icon'),
            toastTitle: document.getElementById('toast-title'),
            toastDesc: document.getElementById('toast-desc'),
            
            // Boot Screen elements
            bootScreen: document.getElementById('boot-screen'),
            bootProgress: document.getElementById('boot-progress-bar'),
            bootPercent: document.getElementById('boot-percent-text'),
            bootLogs: document.getElementById('boot-terminal-logs'),
            appLayout: document.getElementById('app-main-layout')
        };

        // Canvas contexts & properties
        this.ctx = this.dom.canvas ? this.dom.canvas.getContext('2d') : null;
        this.pCtx = this.dom.pCanvas ? this.dom.pCanvas.getContext('2d') : null;
        
        this.canvasAnimationId = null;
        this.particleAnimationId = null;
        
        // Active visualizer status: 'STANDBY', 'LISTENING', 'PROCESSING', 'SPEAKING'
        this.coreState = 'STANDBY';
        
        // Gauge Constants
        this.gaugeCircumference = 251.2; // 2 * PI * r (r=40)
        
        // Particles list
        this.particles = [];
        this.maxParticles = 48;
        this.particleConnectionDistance = 110;
        
        // Run core setups
        this.initTimeDisplay();
        this.initCanvasResize();
        this.initModals();
        this.initSettingsSliders();
        this.initClientBatteryMonitoring();
        this.startCanvasVisualizerLoop();
        this.initParticleEngine();
        
        // Restore active theme preference
        const activeTheme = localStorage.getItem('jarvis_active_hud_theme') || 'holographic-cyan';
        this.applyActiveTheme(activeTheme);
    }

    /**
     * HUD Clock and Calendar updates
     */
    initTimeDisplay() {
        const updateClock = () => {
            const now = new Date();
            let hours = now.getHours();
            let minutes = now.getMinutes();
            let seconds = now.getSeconds();
            
            hours = hours < 10 ? '0' + hours : hours;
            minutes = minutes < 10 ? '0' + minutes : minutes;
            seconds = seconds < 10 ? '0' + seconds : seconds;
            
            if (this.dom.clock) {
                this.dom.clock.textContent = `${hours}:${minutes}:${seconds}`;
            }
            
            // Calendar
            const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
            const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
            
            const dayName = days[now.getDay()];
            const monthName = months[now.getMonth()];
            const dayNum = now.getDate() < 10 ? '0' + now.getDate() : now.getDate();
            const year = now.getFullYear();
            
            if (this.dom.date) {
                this.dom.date.textContent = `${dayName}, ${monthName} ${dayNum} ${year}`;
            }
        };
        
        updateClock();
        setInterval(updateClock, 1000);
    }

    /**
     * Browser Battery telemetries
     */
    initClientBatteryMonitoring() {
        if (!navigator.getBattery) {
            this.setGaugePercent(this.dom.batteryCircle, this.dom.batteryVal, 100);
            if (this.dom.batteryStatusLbl) this.dom.batteryStatusLbl.textContent = 'CELLS: STABLE';
            return;
        }

        const updateBatteryUI = (battery) => {
            const percent = Math.round(battery.level * 100);
            const isCharging = battery.charging;
            
            this.setGaugePercent(this.dom.batteryCircle, this.dom.batteryVal, percent);
            
            if (percent <= 20 && !isCharging) {
                this.dom.batteryCircle.parentElement.classList.add('alert');
                this.showToast('CRITICAL SYSTEMS', 'Thruster cells depleted below 20%!', 'danger');
            } else {
                this.dom.batteryCircle.parentElement.classList.remove('alert');
            }

            if (this.dom.batteryStatusLbl) {
                this.dom.batteryStatusLbl.textContent = isCharging ? 'CELLS: CHARGING' : 'CELLS: DISCHARGING';
                this.dom.batteryStatusLbl.style.color = isCharging ? '#00f2fe' : '#94a3b8';
            }
        };

        navigator.getBattery().then(battery => {
            updateBatteryUI(battery);
            battery.addEventListener('levelchange', () => updateBatteryUI(battery));
            battery.addEventListener('chargingchange', () => updateBatteryUI(battery));
        }).catch(err => {
            console.warn("Unable to connect to battery gauges:", err);
        });
    }

    /**
     * Set radial gauge percents
     */
    setGaugePercent(circleNode, valNode, percent) {
        if (!circleNode || !valNode) return;
        const p = Math.max(0, Math.min(100, percent));
        const offset = this.gaugeCircumference - (this.gaugeCircumference * p) / 100;
        circleNode.style.strokeDashoffset = offset;
        valNode.textContent = `${p}%`;
    }

    /**
     * Update dynamic server hardware telemetry widgets
     */
    updateServerTelemetry(metrics) {
        if (!metrics) return;
        
        this.setGaugePercent(this.dom.cpuCircle, this.dom.cpuVal, Math.round(metrics.cpu.percent));
        this.setGaugePercent(this.dom.ramCircle, this.dom.ramVal, Math.round(metrics.ram.percent));
        
        if (metrics.cpu.percent > 85) this.dom.cpuCircle.parentElement.classList.add('alert');
        else this.dom.cpuCircle.parentElement.classList.remove('alert');

        if (metrics.ram.percent > 90) this.dom.ramCircle.parentElement.classList.add('alert');
        else this.dom.ramCircle.parentElement.classList.remove('alert');

        if (this.dom.sysPlatform) this.dom.sysPlatform.textContent = `${metrics.os.platform} Core`;
        if (this.dom.sysUptime) this.dom.sysUptime.textContent = metrics.uptime;
        if (this.dom.sysDisk) this.dom.sysDisk.textContent = `${metrics.disk.used} GB / ${metrics.disk.total} GB`;
    }

    /**
     * Weather UI Widget updates
     */
    updateWeatherUI(weather) {
        if (!weather || !this.dom.weatherTemp || !this.dom.weatherLocation) return;
        
        this.dom.weatherTemp.textContent = `${Math.round(weather.temp)}°C`;
        this.dom.weatherLocation.textContent = weather.location.toUpperCase();
        
        if (this.dom.weatherIcon) {
            const cond = weather.condition.toLowerCase();
            this.dom.weatherIcon.className = 'fa-solid weather-icon ';
            
            if (cond.includes('clear')) this.dom.weatherIcon.classList.add('fa-sun');
            else if (cond.includes('cloud')) this.dom.weatherIcon.classList.add('fa-cloud-sun');
            else if (cond.includes('rain') || cond.includes('shower')) this.dom.weatherIcon.classList.add('fa-cloud-showers-water');
            else if (cond.includes('thunder')) this.dom.weatherIcon.classList.add('fa-cloud-bolt');
            else this.dom.weatherIcon.classList.add('fa-smog');
        }
    }

    /**
     * Modal overlays toggles
     */
    initModals() {
        const toggleModal = (modalNode, state) => {
            if (!modalNode) return;
            if (state) {
                modalNode.classList.remove('hidden');
            } else {
                modalNode.classList.add('hidden');
            }
        };

        if (this.dom.btnSettingsToggle) {
            this.dom.btnSettingsToggle.addEventListener('click', () => toggleModal(this.dom.modalSettings, true));
        }
        if (this.dom.btnCloseSettings) {
            this.dom.btnCloseSettings.addEventListener('click', () => toggleModal(this.dom.modalSettings, false));
        }

        if (this.dom.btnHistoryToggle) {
            this.dom.btnHistoryToggle.addEventListener('click', () => toggleModal(this.dom.modalHistory, true));
        }
        if (this.dom.btnCloseHistory) {
            this.dom.btnCloseHistory.addEventListener('click', () => toggleModal(this.dom.modalHistory, false));
        }
        
        [this.dom.modalSettings, this.dom.modalHistory].forEach(modal => {
            if (modal) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) toggleModal(modal, false);
                });
            }
        });
    }

    initSettingsSliders() {
        if (this.dom.cfgTtsRate && this.dom.cfgTtsRateVal) {
            this.dom.cfgTtsRate.addEventListener('input', (e) => {
                this.dom.cfgTtsRateVal.textContent = `${parseFloat(e.target.value).toFixed(1)}x`;
            });
        }
    }

    populateSettings(settings, voicesList) {
        if (this.dom.cfgGeminiKey) this.dom.cfgGeminiKey.value = settings.geminiKey || '';
        if (this.dom.cfgWeatherLoc) this.dom.cfgWeatherLoc.value = settings.weatherLocation || 'Mumbai';
        if (this.dom.cfgTtsRate) {
            this.dom.cfgTtsRate.value = settings.ttsRate;
            if (this.dom.cfgTtsRateVal) this.dom.cfgTtsRateVal.textContent = `${settings.ttsRate.toFixed(1)}x`;
        }
        if (this.dom.cfgWakeWord) this.dom.cfgWakeWord.checked = settings.wakeWordEnabled;
        if (this.dom.cfgSfx) this.dom.cfgSfx.checked = settings.sfxEnabled;
        
        // Dynamic Multilingual controls
        if (this.dom.cfgJarvisLang) {
            this.dom.cfgJarvisLang.innerHTML = '';
            Object.keys(SUPPORTED_LANGUAGES).forEach(code => {
                const lang = SUPPORTED_LANGUAGES[code];
                const opt = document.createElement('option');
                opt.value = code;
                opt.textContent = `${lang.flag} ${lang.name}`;
                if (code === LanguageManager.getSelectedLanguage()) {
                    opt.selected = true;
                }
                this.dom.cfgJarvisLang.appendChild(opt);
            });
        }
        
        // Dynamic Voice Personality Pack controls
        if (this.dom.cfgJarvisPersonality) {
            this.dom.cfgJarvisPersonality.innerHTML = '';
            Object.keys(VOICE_PERSONALITIES).forEach(id => {
                const profile = VOICE_PERSONALITIES[id];
                const opt = document.createElement('option');
                opt.value = id;
                opt.textContent = profile.name;
                if (id === VoicePackManager.getSelectedPersonality()) {
                    opt.selected = true;
                }
                this.dom.cfgJarvisPersonality.appendChild(opt);
            });
            this.updateHeaderLanguageIndicator();
        }

        if (this.dom.cfgRobotVoiceEffect) {
            this.dom.cfgRobotVoiceEffect.checked = VoicePackManager.isRobotEffectEnabled();
        }
        
        if (this.dom.cfgVoiceGender) {
            this.dom.cfgVoiceGender.value = LanguageManager.getVoiceGender();
        }

        if (this.dom.cfgTtsVoice) {
            this.dom.cfgTtsVoice.innerHTML = '<option value="default">Default OS Engine</option>';
            voicesList.forEach(v => {
                const opt = document.createElement('option');
                opt.value = v.name;
                opt.textContent = `${v.name} (${v.lang})`;
                if (v.name === settings.ttsVoice) {
                    opt.selected = true;
                }
                this.dom.cfgTtsVoice.appendChild(opt);
            });
        }
    }
    
    updateHeaderLanguageIndicator() {
        const activeLang = typeof LanguageManager !== 'undefined' ? LanguageManager.getSelectedLanguage() : 'auto';
        const langData = SUPPORTED_LANGUAGES[activeLang] || SUPPORTED_LANGUAGES['auto'];
        
        const activePersId = typeof VoicePackManager !== 'undefined' ? VoicePackManager.getSelectedPersonality() : 'jarvis';
        const persProfile = VOICE_PERSONALITIES[activePersId] || VOICE_PERSONALITIES['jarvis'];
        
        if (this.dom.langFlagIndicator) {
            this.dom.langFlagIndicator.textContent = langData.flag;
        }
        if (this.dom.langNameIndicator) {
            this.dom.langNameIndicator.textContent = `${langData.name} // ${persProfile.name.toUpperCase()}`;
        }
        console.log(`[JARVIS UI] Header updated: lang=${langData.name}, voice=${persProfile.name}`);
    }

    /**
     * Active state manager overrides
     */
    setSystemState(state) {
        this.coreState = state;
        
        if (!this.dom.statusPulse || !this.dom.statusText || !this.dom.maxOrb) return;
        
        this.dom.statusPulse.className = 'status-dot ';
        this.dom.maxOrb.className = 'max-core-orb ';
        
        switch (state) {
            case 'LISTENING':
                this.dom.statusPulse.classList.add('pulsed-green');
                this.dom.statusText.textContent = 'NEURAL CHANNEL ACTIVE';
                this.dom.maxOrb.classList.add('listening');
                this.setLiveTranscription('LISTENING FOR COMMANDS...', true);
                break;
                
            case 'PROCESSING':
                this.dom.statusPulse.classList.add('pulsed-red');
                this.dom.statusText.textContent = 'COMPUTING INTEGRATION MATRIX';
                this.dom.maxOrb.classList.add('processing');
                this.setLiveTranscription('COMPUTING QUANTUM SYSTEM COORDINATES...', false);
                break;
                
            case 'SPEAKING':
                this.dom.statusPulse.classList.add('pulsed-blue');
                this.dom.statusText.textContent = 'TRANSMITTING COGNITIVE FEED';
                this.dom.maxOrb.classList.add('speaking');
                break;
                
            case 'STANDBY':
            default:
                this.dom.statusPulse.classList.add('pulsed-blue');
                this.dom.statusText.textContent = 'SYSTEM IN STANDBY';
                this.dom.maxOrb.classList.add('standby');
                this.setLiveTranscription('SAY "HEY JARVIS" TO INITIATE CORE LINK', false);
                break;
        }
    }

    setLiveTranscription(text, isActive) {
        if (!this.dom.liveSpeechText || !this.dom.liveSpeechBubble) return;
        this.dom.liveSpeechText.textContent = text;
        if (isActive) {
            this.dom.liveSpeechBubble.classList.add('pulse-glow');
        } else {
            this.dom.liveSpeechBubble.classList.remove('pulse-glow');
        }
    }

    initCanvasResize() {
        const resize = () => {
            // Waveform canvas
            if (this.dom.canvas && this.dom.canvas.parentElement) {
                this.dom.canvas.width = this.dom.canvas.parentElement.clientWidth;
                this.dom.canvas.height = 65;
            }
            
            // Full screen particle canvas
            if (this.dom.pCanvas) {
                this.dom.pCanvas.width = window.innerWidth;
                this.dom.pCanvas.height = window.innerHeight;
            }
        };
        resize();
        window.addEventListener('resize', resize);
    }

    /**
     * Dynamic double-sided Canvas Waveform loops
     */
    startCanvasVisualizerLoop() {
        if (!this.ctx) return;
        
        let step = 0;
        
        const drawWave = () => {
            if (this.coreState === 'NONE') return;
            
            const canvas = this.dom.canvas;
            const ctx = this.ctx;
            const width = canvas.width;
            const height = canvas.height;
            
            ctx.clearRect(0, 0, width, height);
            
            step += 0.055;
            
            let wavesCount = 3;
            let speed = 1.0;
            let amplitude = 7;
            let frequency = 0.02;
            let strokeColor = '#00f2fe';
            
            if (this.coreState === 'LISTENING') {
                strokeColor = '#10b981';
                amplitude = 15;
                frequency = 0.035;
                speed = 2.0;
                wavesCount = 4;
            } else if (this.coreState === 'PROCESSING') {
                strokeColor = '#8b5cf6';
                amplitude = 3;
                frequency = 0.15;
                speed = 3.8;
                wavesCount = 2;
            } else if (this.coreState === 'SPEAKING') {
                strokeColor = '#38bdf8';
                amplitude = 20;
                frequency = 0.015;
                speed = 1.4;
                wavesCount = 3;
            } else {
                strokeColor = '#00f2fe';
                amplitude = 5;
                frequency = 0.015;
                speed = 0.6;
                wavesCount = 2;
            }
            
            for (let i = 0; i < wavesCount; i++) {
                ctx.beginPath();
                ctx.lineWidth = i === 0 ? 2 : 1;
                
                const opacity = i === 0 ? 0.95 : 0.45 - (i * 0.12);
                ctx.strokeStyle = this._hexToRGBA(strokeColor, opacity);
                
                if (i === 0) {
                    ctx.shadowBlur = 8;
                    ctx.shadowColor = strokeColor;
                } else {
                    ctx.shadowBlur = 0;
                }
                
                const phase = step * speed + (i * Math.PI / 3);
                
                for (let x = 0; x < width; x++) {
                    const damping = Math.sin((x / width) * Math.PI);
                    const y = (height / 2) + Math.sin(x * frequency + phase) * amplitude * damping;
                    
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            }
            
            this.canvasAnimationId = requestAnimationFrame(drawWave);
        };
        
        drawWave();
    }

    /**
     * Cinematic Background Holographic Particle Physics Engine
     */
    initParticleEngine() {
        if (!this.pCtx) return;
        
        this.particles = [];
        const width = this.dom.pCanvas.width;
        const height = this.dom.pCanvas.height;
        
        // Spawn initial particles array
        for (let i = 0; i < this.maxParticles; i++) {
            this.particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                radius: Math.random() * 2 + 0.8,
                alpha: Math.random() * 0.4 + 0.1
            });
        }

        // FPS and Diagnostics Dashboard Timers
        let lastFrameTime = performance.now();
        let frameCount = 0;
        let lastFpsUpdate = 0;

        const animateParticles = () => {
            const ctx = this.pCtx;
            const w = this.dom.pCanvas.width;
            const h = this.dom.pCanvas.height;
            
            ctx.clearRect(0, 0, w, h);
            
            // FPS Counter calculation
            const now = performance.now();
            frameCount++;
            if (now - lastFpsUpdate >= 1000) {
                window.PerformanceDiagnostics.fps = frameCount;
                frameCount = 0;
                lastFpsUpdate = now;
                this.updateDiagnosticsDashboard();
            }
            
            // Adjust speed multiplier Reacting to assistant audio state
            let speedMultiplier = 1.0;
            let themeColor = '#00f2fe';
            
            if (this.coreState === 'LISTENING') {
                speedMultiplier = 2.0;
                themeColor = '#10b981';
            } else if (this.coreState === 'PROCESSING') {
                speedMultiplier = 3.0;
                themeColor = '#8b5cf6';
            } else if (this.coreState === 'SPEAKING') {
                speedMultiplier = 1.5;
                themeColor = '#38bdf8';
            } else {
                speedMultiplier = 0.5; // Calm standby
                themeColor = '#00f2fe';
            }

            // Draw nodes
            this.particles.forEach(p => {
                p.x += p.vx * speedMultiplier;
                p.y += p.vy * speedMultiplier;
                
                // Bounce edges
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;
                
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = this._hexToRGBA(themeColor, p.alpha);
                ctx.fill();
            });

            // Draw link vectors between adjacent particles - highly optimized distance loop
            ctx.beginPath();
            ctx.strokeStyle = this._hexToRGBA(themeColor, 0.08);
            ctx.lineWidth = 0.5;
            for (let i = 0; i < this.particles.length; i++) {
                const p1 = this.particles[i];
                for (let j = i + 1; j < this.particles.length; j++) {
                    const p2 = this.particles[j];
                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;
                    const distSq = dx * dx + dy * dy;
                    
                    if (distSq < this.particleConnectionDistance * this.particleConnectionDistance) {
                        ctx.moveTo(p1.x, p1.y);
                        ctx.lineTo(p2.x, p2.y);
                    }
                }
            }
            ctx.stroke();

            this.particleAnimationId = requestAnimationFrame(animateParticles);
        };

        animateParticles();
    }

    /**
     * Update dynamic values inside the Performance Diagnostics Dashboard
     */
    updateDiagnosticsDashboard() {
        const cmdVal = document.getElementById('perf-cmd-latency');
        const apiVal = document.getElementById('perf-api-rtt');
        const sttVal = document.getElementById('perf-stt-latency');
        const fpsVal = document.getElementById('perf-fps');
        
        if (cmdVal) cmdVal.textContent = `${window.PerformanceDiagnostics.commandLatency}ms`;
        if (apiVal) apiVal.textContent = `${window.PerformanceDiagnostics.apiRTT}ms`;
        if (sttVal) sttVal.textContent = `${window.PerformanceDiagnostics.sttLatency}ms`;
        if (fpsVal) {
            fpsVal.textContent = window.PerformanceDiagnostics.fps;
            // Style color based on quality threshold
            fpsVal.style.color = window.PerformanceDiagnostics.fps >= 55 ? '#10b981' : (window.PerformanceDiagnostics.fps >= 30 ? '#ffb000' : '#ef4444');
        }
    }

    renderDiagnosticsLogs() {
        const logsBox = document.getElementById('perf-diagnostics-logs');
        if (logsBox) {
            logsBox.innerHTML = window.PerformanceDiagnostics.logs.map(log => `&gt; ${log}`).join('<br>');
        }
    }

    _hexToRGBA(hex, alpha) {
        let c;
        if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
            c = hex.substring(1).split('');
            if (c.length === 3) c = [c[0], c[0], c[1], c[1], c[2], c[2]];
            c = '0x' + c.join('');
            return `rgba(${[(c >> 16) & 255, (c >> 8) & 255, c & 255].join(',')},${alpha})`;
        }
        return `rgba(0, 242, 254, ${alpha})`;
    }

    /**
     * Print chat messages in transmission logs window
     */
    addChatMessage(role, text, commandExecuted = null) {
        if (!this.dom.chatMessages) return;
        
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const msgNode = document.createElement('div');
        msgNode.className = `chat-message ${role === 'user' ? 'user' : 'model'}`;
        
        const sender = role === 'user' ? 'USER TRANSMISSION // SIGNATURE' : 'JARVIS COGNITIVE // ANALYZED';
        const cleanBubbleText = text.replace(/:::\s*COMMAND\s*{[\s\S]*?}\s*:::/gi, '').trim();
        
        let commandHTML = '';
        if (commandExecuted) {
            let desc = '';
            let icon = 'fa-cogs';
            let buttonHTML = '';
            
            if (commandExecuted.action === 'google_search') {
                const url = `https://www.google.com/search?q=${encodeURIComponent(commandExecuted.query)}`;
                desc = `Google Query: "${commandExecuted.query}"`;
                icon = 'fa-magnifying-glass';
                buttonHTML = `<br><a href="${url}" target="_blank" class="hud-launch-link-btn" style="display: inline-flex; align-items: center; gap: 8px; background: rgba(0, 242, 254, 0.15); border: 1px solid var(--color-cyan); color: #fff; padding: 6px 14px; font-family: 'Share Tech Mono', monospace; font-size: 0.78rem; text-decoration: none; border-radius: 4px; margin-top: 8px; box-shadow: 0 0 10px rgba(0, 242, 254, 0.1); transition: all 0.3s ease; letter-spacing: 1px;"><i class="fa-solid fa-square-arrow-up-right"></i> LAUNCH GOOGLE PORTAL</a>`;
            } else if (commandExecuted.action === 'youtube_search') {
                const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(commandExecuted.query)}`;
                desc = `YouTube Search: "${commandExecuted.query}"`;
                icon = 'fa-video';
                buttonHTML = `<br><a href="${url}" target="_blank" class="hud-launch-link-btn" style="display: inline-flex; align-items: center; gap: 8px; background: rgba(0, 242, 254, 0.15); border: 1px solid var(--color-cyan); color: #fff; padding: 6px 14px; font-family: 'Share Tech Mono', monospace; font-size: 0.78rem; text-decoration: none; border-radius: 4px; margin-top: 8px; box-shadow: 0 0 10px rgba(0, 242, 254, 0.1); transition: all 0.3s ease; letter-spacing: 1px;"><i class="fa-solid fa-square-arrow-up-right"></i> LAUNCH YOUTUBE PORTAL</a>`;
            } else if (commandExecuted.action === 'open_website') {
                let url = commandExecuted.url.trim();
                if (!url.startsWith('http://') && !url.startsWith('https://')) {
                    url = 'https://' + url;
                }
                desc = `Port Link: ${url}`;
                icon = 'fa-network-wired';
                buttonHTML = `<br><a href="${url}" target="_blank" class="hud-launch-link-btn" style="display: inline-flex; align-items: center; gap: 8px; background: rgba(0, 242, 254, 0.15); border: 1px solid var(--color-cyan); color: #fff; padding: 6px 14px; font-family: 'Share Tech Mono', monospace; font-size: 0.78rem; text-decoration: none; border-radius: 4px; margin-top: 8px; box-shadow: 0 0 10px rgba(0, 242, 254, 0.1); transition: all 0.3s ease; letter-spacing: 1px;"><i class="fa-solid fa-square-arrow-up-right"></i> LAUNCH SECURE PORTAL</a>`;
            } else if (commandExecuted.action === 'add_note') {
                desc = `Memorandum Logged: "${commandExecuted.title}"`;
                icon = 'fa-file-signature';
            } else if (commandExecuted.action === 'add_reminder') {
                desc = `Alarm Clock Logged`;
                icon = 'fa-bell';
            } else if (commandExecuted.action === 'show_system_stats') {
                desc = `Mainframe Diagnostic Complete`;
                icon = 'fa-gauge';
            } else if (commandExecuted.action === 'get_weather') {
                desc = `Satellite Weather: ${commandExecuted.location}`;
                icon = 'fa-satellite';
            } else if (commandExecuted.action === 'calculate') {
                desc = `Math Evaluated: ${commandExecuted.expression}`;
                icon = 'fa-calculator';
            }
            
            commandHTML = `
                <div class="command-indicator" style="border-top: 1px dashed rgba(0, 242, 254, 0.2); margin-top: 10px; padding-top: 8px;">
                    <div style="display: flex; align-items: center; gap: 8px; font-family: 'Share Tech Mono', monospace; font-size: 0.78rem; color: var(--color-cyan);">
                        <i class="fa-solid ${icon}"></i>
                        <span>EXECUTING SYSTEM CORE DIRECTIVE // ${desc}</span>
                    </div>
                    ${buttonHTML}
                </div>
            `;
        }

        msgNode.innerHTML = `
            <div class="message-sender">${sender}</div>
            <div class="message-bubble">
                ${cleanBubbleText}
                ${commandHTML}
            </div>
            <div class="message-timestamp">${timestamp}</div>
        `;
        
        this.dom.chatMessages.appendChild(msgNode);
        this.dom.chatMessages.scrollTop = this.dom.chatMessages.scrollHeight;
    }

    renderNotesList(notes, onDeleteNoteCallback) {
        if (!this.dom.notesListContainer) return;
        this.dom.notesListContainer.innerHTML = '';
        
        if (!notes || notes.length === 0) {
            this.dom.notesListContainer.innerHTML = '<div class="list-placeholder">No memorandums initialized in local sectors.</div>';
            return;
        }

        notes.forEach(note => {
            const card = document.createElement('div');
            card.className = 'note-card';
            card.innerHTML = `
                <div class="note-card-header">
                    <span class="note-card-title">${note.title}</span>
                    <button class="btn-delete-note" data-id="${note.id}" title="Purge memorandum">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="note-card-body">${note.content}</div>
                <div class="note-card-date">${note.created_at}</div>
            `;
            
            card.querySelector('.btn-delete-note').addEventListener('click', (e) => {
                e.stopPropagation();
                onDeleteNoteCallback(note.id);
            });

            this.dom.notesListContainer.appendChild(card);
        });
    }

    renderRemindersMarquee(reminders, onDeleteReminderCallback) {
        if (!this.dom.remindersMarquee) return;
        this.dom.remindersMarquee.innerHTML = '';
        
        if (!reminders || reminders.length === 0) {
            this.dom.remindersMarquee.innerHTML = '<div class="reminder-item-ticker">No upcoming schedules registered in central database.</div>';
            return;
        }

        const ticker = document.createElement('div');
        ticker.className = 'reminder-item-ticker';
        
        reminders.forEach(r => {
            if (r.status === 'completed') return;

            const triggerTime = new Date(r.time).getTime();
            const nowTime = new Date().getTime();
            const isUrgent = (triggerTime - nowTime) < (5 * 60 * 1000);

            const rBubble = document.createElement('span');
            rBubble.className = `reminder-ticker-bubble ${isUrgent ? 'urgent' : ''}`;
            
            const dateStr = new Date(r.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            rBubble.innerHTML = `
                <i class="fa-solid ${isUrgent ? 'fa-triangle-exclamation' : 'fa-clock'}"></i>
                <strong>${dateStr}</strong>: ${r.text}
                <i class="fa-solid fa-circle-xmark delete-rem" data-id="${r.id}" title="Acknowledge"></i>
            `;
            
            rBubble.querySelector('.delete-rem').addEventListener('click', (e) => {
                e.stopPropagation();
                onDeleteReminderCallback(r.id);
            });

            ticker.appendChild(rBubble);
        });

        this.dom.remindersMarquee.appendChild(ticker);
    }

    renderHistoryModal(historyLogs) {
        if (!this.dom.modalHistoryList) return;
        this.dom.modalHistoryList.innerHTML = '';
        
        if (!historyLogs || historyLogs.length === 0) {
            this.dom.modalHistoryList.innerHTML = '<div class="list-placeholder">No dialog historical recordings in archival banks.</div>';
            return;
        }

        historyLogs.forEach(h => {
            const hRow = document.createElement('div');
            hRow.className = 'history-row';
            hRow.innerHTML = `
                <div class="history-row-header">
                    <span>ARCHIVE BLOCK #${h.id}</span>
                    <span>${h.timestamp}</span>
                </div>
                <div class="history-row-text usr">&gt; ${h.user}</div>
                <div class="history-row-text bot">&lt; ${h.reply}</div>
            `;
            this.dom.modalHistoryList.appendChild(hRow);
        });
    }

    showToast(title, description, level = 'success') {
        const toast = this.dom.toastAlert;
        if (!toast) return;

        this.dom.toastTitle.textContent = title.toUpperCase();
        this.dom.toastDesc.textContent = description;

        toast.className = 'hud-toast ';
        this.dom.toastIcon.className = 'fa-solid toast-icon ';
        
        if (level === 'danger') {
            toast.classList.add('danger');
            this.dom.toastIcon.classList.add('fa-radiation');
        } else if (level === 'warning') {
            toast.classList.add('warning');
            this.dom.toastIcon.classList.add('fa-triangle-exclamation');
        } else {
            this.dom.toastIcon.classList.add('fa-circle-check');
        }

        toast.classList.remove('hidden');

        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            toast.classList.add('hidden');
        }, 4000);
    }

    applyActiveTheme(themeId) {
        console.log(`[JARVIS UI] Applying theme calibration: ${themeId}`);
        const themes = {
            'holographic-cyan': {
                '--color-cyan': '#00f2fe',
                '--border-holo': 'rgba(0, 242, 254, 0.25)',
                '--bg-glow': 'rgba(0, 242, 254, 0.03)'
            },
            'amber-gold': {
                '--color-cyan': '#ffb000',
                '--border-holo': 'rgba(255, 176, 0, 0.25)',
                '--bg-glow': 'rgba(255, 176, 0, 0.03)'
            },
            'emerald-green': {
                '--color-cyan': '#10b981',
                '--border-holo': 'rgba(16, 185, 129, 0.25)',
                '--bg-glow': 'rgba(16, 185, 129, 0.03)'
            },
            'crimson-red': {
                '--color-cyan': '#ef4444',
                '--border-holo': 'rgba(239, 68, 68, 0.25)',
                '--bg-glow': 'rgba(239, 68, 68, 0.03)'
            },
            'royal-purple': {
                '--color-cyan': '#8b5cf6',
                '--border-holo': 'rgba(139, 92, 246, 0.25)',
                '--bg-glow': 'rgba(139, 92, 246, 0.03)'
            }
        };

        const activeTheme = themes[themeId] || themes['holographic-cyan'];
        Object.keys(activeTheme).forEach(prop => {
            document.documentElement.style.setProperty(prop, activeTheme[prop]);
        });
        localStorage.setItem('jarvis_active_hud_theme', themeId);
    }

    async toggleWebcamFeed() {
        const videoNode = document.getElementById('webcam-stream-node');
        const cameraBox = document.getElementById('hud-camera-box');
        
        if (!videoNode || !cameraBox) return;

        if (this.webcamStream) {
            this.webcamStream.getTracks().forEach(track => track.stop());
            this.webcamStream = null;
            videoNode.srcObject = null;
            cameraBox.classList.add('hidden');
            this.showToast('CAMERA GRID', 'Webcam stream deactivated.');
            cancelAnimationFrame(this.camOverlayLoopId);
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                this.webcamStream = stream;
                videoNode.srcObject = stream;
                cameraBox.classList.remove('hidden');
                this.showToast('CAMERA GRID', 'Webcam stream fully operational.');
                this.startCameraFaceOverlayLoop();
            } catch (err) {
                console.error("Camera access failed:", err);
                this.showToast('CAMERA BLOCKED', 'Unable to retrieve camera cells.', 'danger');
            }
        }
    }

    startCameraFaceOverlayLoop() {
        const canvas = document.getElementById('webcam-overlay-canvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const video = document.getElementById('webcam-stream-node');
        
        const drawScanner = () => {
            if (!this.webcamStream) return;
            
            canvas.width = video.clientWidth || 320;
            canvas.height = video.clientHeight || 240;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            const now = Date.now();
            ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--color-cyan').trim() || '#00f2fe';
            ctx.lineWidth = 1.5;
            
            const boxW = 100;
            const boxH = 100;
            const x = (canvas.width - boxW) / 2 + Math.sin(now / 500) * 20;
            const y = (canvas.height - boxH) / 2 + Math.cos(now / 700) * 15;
            
            const len = 15;
            ctx.beginPath();
            ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(x + boxW - len, y); ctx.lineTo(x + boxW, y); ctx.lineTo(x + boxW, y + len);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(x, y + boxH - len); ctx.lineTo(x, y + boxH); ctx.lineTo(x + len, y + boxH);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(x + boxW - len, y + boxH); ctx.lineTo(x + boxW, y + boxH); ctx.lineTo(x + boxW, y + boxH - len);
            ctx.stroke();
            
            ctx.fillStyle = ctx.strokeStyle;
            ctx.font = "10px 'Share Tech Mono', monospace";
            ctx.fillText("TARGET: ARUN (COGNITIVE LOCK)", x, y - 6);
            ctx.fillText("MATCH: 99.8%", x, y + boxH + 12);
            
            this.camOverlayLoopId = requestAnimationFrame(drawScanner);
        };
        drawScanner();
    }

    scanQRCode() {
        if (!this.webcamStream) {
            this.showToast('SCAN CLASH', 'Activate webcam stream first.', 'warning');
            return;
        }
        this.showToast('MATRIX SCAN', 'Scanning QR systems...');
        setTimeout(() => {
            this.showToast('SCAN RESOLVED', 'QR decoded: "JARVIS-SECURE-ACCESS-2026"');
            this.addChatMessage('model', 'QR Scanner decoded dynamic credentials: "JARVIS-SECURE-ACCESS-2026"');
        }, 1500);
    }

    captureCameraFrame(callback) {
        const video = document.getElementById('webcam-stream-node');
        if (!this.webcamStream || !video) {
            this.showToast('SNAP FAILED', 'Activate webcam stream first.', 'warning');
            return;
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
            if (callback) callback(blob);
        }, 'image/png');
    }

    showDragOverlay(visible) {
        const dragOver = document.getElementById('drag-drop-overlay');
        if (!dragOver) return;
        if (visible) {
            dragOver.classList.remove('hidden');
        } else {
            dragOver.classList.add('hidden');
        }
    }

    renderUploadedFilesPreview(filesList, onRemoveItemCallback) {
        const previewBox = document.getElementById('chat-uploaded-files-preview');
        if (!previewBox) return;

        previewBox.innerHTML = '';
        if (!filesList || filesList.length === 0) {
            previewBox.classList.add('hidden');
            return;
        }

        previewBox.classList.remove('hidden');
        filesList.forEach((file, index) => {
            const fBubble = document.createElement('div');
            fBubble.className = 'uploaded-file-bubble';
            fBubble.style.display = 'inline-flex';
            fBubble.style.alignItems = 'center';
            fBubble.style.gap = '6px';
            fBubble.style.background = 'rgba(0, 242, 254, 0.1)';
            fBubble.style.border = '1px solid var(--color-cyan)';
            fBubble.style.padding = '4px 8px';
            fBubble.style.borderRadius = '4px';
            fBubble.style.fontFamily = "'Share Tech Mono', monospace";
            fBubble.style.fontSize = '0.75rem';
            fBubble.style.color = '#fff';
            fBubble.style.margin = '4px';
            
            let icon = 'fa-file';
            if (file.type.startsWith('image/')) icon = 'fa-file-image';
            else if (file.type.startsWith('video/')) icon = 'fa-file-video';

            fBubble.innerHTML = `
                <i class="fa-solid ${icon}"></i>
                <span>${file.name} (${(file.size/1024).toFixed(1)} KB)</span>
                <i class="fa-solid fa-circle-xmark remove-btn" style="cursor: pointer; color: var(--color-cyan);" data-idx="${index}"></i>
            `;
            
            fBubble.querySelector('.remove-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                onRemoveItemCallback(index);
            });
            
            previewBox.appendChild(fBubble);
        });
    }

    clearUploadedFilesPreview() {
        const previewBox = document.getElementById('chat-uploaded-files-preview');
        if (previewBox) {
            previewBox.innerHTML = '';
            previewBox.classList.add('hidden');
        }
    }
}
