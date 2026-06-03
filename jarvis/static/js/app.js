/* ==========================================================================
   JARVIS SYSTEM INTEGRATOR & COORDINATOR
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize core systems
    const ui = new MaxUIController();
    const audio = new MaxAudioEngine();
    const commandEngine = new ClientCommandEngine(ui, audio);

    // Timer handlers
    let telemetryTimer = null;
    let reminderScannerTimer = null;

    // Conversation history thresholds
    const MAX_CONVERSATION_HISTORY = 10;
    let sessionChatHistory = [];
    let uploadedFilesQueue = [];

    // ==========================================
    // MULTIMEDIA DRAG-AND-DROP FILE QUEUE HOOKS
    // ==========================================
    const dragZone = document.body;
    
    ['dragenter', 'dragover'].forEach(eventName => {
        dragZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            ui.showDragOverlay(true);
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dragZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (eventName === 'drop') {
                const dt = e.dataTransfer;
                const files = Array.from(dt.files);
                if (files.length > 0) {
                    uploadedFilesQueue = uploadedFilesQueue.concat(files);
                    ui.renderUploadedFilesPreview(uploadedFilesQueue, (indexToRemove) => {
                        uploadedFilesQueue.splice(indexToRemove, 1);
                        ui.renderUploadedFilesPreview(uploadedFilesQueue);
                    });
                    ui.showToast('MEDIA QUEUED', `Loaded ${files.length} file(s) for transmission.`);
                }
            }
            ui.showDragOverlay(false);
        }, false);
    });

    // ==========================================
    // CINEMATIC MARVEL STARTUP SEQUENCE
    // ==========================================
    const bootSequences = [
        { text: "INITIALIZING JARVIS OPERATIONAL KERNEL...", delay: 200, status: "ok" },
        { text: "ESTABLISHING CORE SECURE LOGISTICS GRID...", delay: 450, status: "ok" },
        { text: "CONNECTING HOLOGRAPHIC DISPLAY PORTALS...", delay: 700, status: "ok" },
        { text: "PARTITIONING COGNITIVE NETWORKS... COMPLETE", delay: 950, status: "ok" },
        { text: "LOADING WEB AUDIO SOUND GENERATORS... SYNTH ACTIVE", delay: 1200, status: "ok" },
        { text: "CALIBRATING ARC REACTOR CONVERTER SECTORS...", delay: 1450, status: "warn" },
        { text: "REACTOR TEMP: 450K // POWER RATIO: 100% // STABLE", delay: 1700, status: "ok" },
        { text: "SCANNING REGISTRIES FOR MEMORANDUMS...", delay: 1950, status: "ok" },
        { text: "SCANNING CRON DATABASES FOR ALARMS...", delay: 2200, status: "ok" },
        { text: "CONNECTING GOOGLE GEMINI AI SECURE GATEWAYS...", delay: 2450, status: "ok" },
        { text: "COMMUNICATIONS GRID: ONLINE ON HOT STANDBY", delay: 2700, status: "ok" },
        { text: "SYNCHRONIZING SYSTEM TELEMETRY GATES... COMPLETE", delay: 2900, status: "ok" }
    ];

    function runStartupAnimation() {
        if (!ui.dom.bootScreen || !ui.dom.bootLogs) {
            // Bypass sequence if DOM targets missing
            launchActiveDashboard();
            return;
        }

        // Clean boot layout logs
        ui.dom.bootLogs.innerHTML = '';

        let currentPct = 0;
        const totalDuration = 3100; // 3.1s loading sequences
        const stepTime = 30; // ms per tick
        const pctIncrement = 100 / (totalDuration / stepTime);

        // Play initialization chirp
        setTimeout(() => {
            audio._synthesizeSound('wake');
        }, 300);

        // 1. Progress Loader Tick
        const pctTimer = setInterval(() => {
            currentPct = Math.min(100, currentPct + pctIncrement);

            // Render text
            if (ui.dom.bootPercent) {
                ui.dom.bootPercent.textContent = `${Math.round(currentPct)}%`;
            }

            // Sync SVG progressive arc circle
            if (ui.dom.bootProgress) {
                const circ = 282.7; // 2 * PI * r (r=45)
                const offset = circ - (circ * currentPct) / 100;
                ui.dom.bootProgress.style.strokeDashoffset = offset;
            }

            if (currentPct >= 100) {
                clearInterval(pctTimer);
            }
        }, stepTime);

        // 2. High-Tech Log Writer prints line-by-line
        bootSequences.forEach(seq => {
            setTimeout(() => {
                const log = document.createElement('div');
                log.className = `log-row ${seq.status}`;
                log.textContent = `> ${seq.text}`;
                ui.dom.bootLogs.appendChild(log);

                // Keep scrolled bottom
                ui.dom.bootLogs.scrollTop = ui.dom.bootLogs.scrollHeight;
            }, seq.delay);
        });

        // 3. Sweep Boot overlay, open Cockpit panels
        setTimeout(() => {
            launchActiveDashboard();
        }, totalDuration + 700);
    }

    async function launchActiveDashboard() {
        if (ui.dom.bootScreen) {
            ui.dom.bootScreen.classList.add('fade-out');

            // Allow sweep transition animation timing
            setTimeout(() => {
                ui.dom.bootScreen.style.display = 'none';
            }, 800);
        }

        if (ui.dom.appLayout) {
            ui.dom.appLayout.classList.remove('hidden');
        }

        // Trigger welcome success sound chime
        audio._synthesizeSound('success');

        // Calibrate Speech models
        const settings = MaxAPI.getSettings();
        const voices = audio.getVoices();
        ui.populateSettings(settings, voices);
        audio.updateConfiguration(settings);

        if (settings.wakeWordEnabled) {
            audio.startWakeMonitor();
        }

        // Fetch telemetry datasets
        await refreshSystemTelemetry();
        await refreshWeather();
        await refreshNotes();
        await refreshReminders();

        // Start continuous background telemetry polling loops
        telemetryTimer = setInterval(refreshSystemTelemetry, 4000);
        reminderScannerTimer = setInterval(scanDueReminders, 10000);

        // JARVIS Vocal greeting welcome prompt
        setTimeout(() => {
            ui.setSystemState('SPEAKING');
            audio.speak("JARVIS operational core online, ARUN. Neural cockpit grids calibrated. All telemetry sectors functional.");
        }, 500);

        ui.showToast('REACTOR ACTIVE', 'JARVIS core link established successfully.');
    }

    // ==========================================
    // BACKEND HARDWARE TELEMETRY & SERVICES SYNCS
    // ==========================================
    async function refreshSystemTelemetry() {
        try {
            const res = await MaxAPI.getSystemStatus();
            if (res.status === 'success') {
                ui.updateServerTelemetry(res.data);
            }
        } catch (e) {
            console.warn("Unable to establish link to local hardware sectors.");
        }
    }

    async function refreshWeather(location = null) {
        try {
            const res = await MaxAPI.getWeather(location);
            if (res.status === 'success') {
                ui.updateWeatherUI(res.data);
            }
        } catch (e) {
            console.warn("Unable to establish satellite link to weather grids.");
        }
    }

    async function refreshNotes() {
        try {
            const res = await MaxAPI.getNotes();
            if (res.status === 'success') {
                ui.renderNotesList(res.data, handlePurgeNote);
            }
        } catch (e) {
            ui.showToast('SECTOR DISK ERROR', 'Unable to retrieve data memorandums.', 'danger');
        }
    }

    async function refreshReminders() {
        try {
            const res = await MaxAPI.getReminders();
            if (res.status === 'success') {
                ui.renderRemindersMarquee(res.data, handlePurgeReminder);
            }
        } catch (e) {
            console.warn("Unable to synchronize reminder parameters.");
        }
    }

    // ==========================================
    // DEDICATED COMMAND PROCESSOR & SAFE POPUP CONTROLLER
    // ==========================================
    function safeOpenURL(url) {
        console.log("[JARVIS COMMAND ENGINE] Attempting window.open for URL:", url);
        let newWindow = null;
        try {
            newWindow = window.open(url, '_blank');
        } catch (e) {
            console.error("[JARVIS] window.open exception:", e);
        }
        
        if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
            console.warn("[JARVIS COMMAND ENGINE] Popup blocked by browser. HUD action click required.");
            ui.showToast('POPUP BLOCKED', 'Allow popups for hands-free links, or click the log portal button.', 'warning');
            return false;
        }
        return true;
    }

    const CommandProcessor = {
        debug: true,

        log(...args) {
            if (this.debug) {
                console.log("[JARVIS COMMAND ENGINE]", ...args);
            }
        },

        error(...args) {
            console.error("[JARVIS COMMAND ENGINE ERROR]", ...args);
        },

        parseCommand(responseText) {
            this.log("Command received:", responseText);
            
            const regex = /:::\s*COMMAND\s*({[\s\S]*?})\s*:::/i;
            const match = responseText.match(regex);
            
            if (!match) {
                this.log("No command blocks parsed in dialog.");
                return null;
            }
            
            const rawJson = match[1].trim();
            this.log("Command parsed:", rawJson);
            
            try {
                const parsed = JSON.parse(rawJson);
                this.log("Successfully parsed JSON command struct:", parsed);
                return parsed;
            } catch (err) {
                this.error("Failed to parse command JSON:", err, "Raw block:", rawJson);
                ui.showToast('COMMAND INTENT ERROR', 'JARVIS telemetry detected malformed command structures.', 'danger');
                return null;
            }
        },

        validateCommand(command) {
            if (!command || typeof command !== 'object') {
                this.error("Validation failed: command is null or invalid.");
                return false;
            }
            if (!command.action) {
                this.error("Validation failed: missing action attribute.");
                return false;
            }
            
            const validActions = [
                'google_search', 'youtube_search', 'open_website', 'add_note', 'delete_note',
                'add_reminder', 'delete_reminder', 'show_system_stats', 'get_weather', 'calculate',
                'list_files', 'write_file', 'read_file', 'delete_file',
                'os_screenshot', 'os_open_app', 'os_close_app', 'os_keyboard_type',
                'os_keyboard_hotkey', 'os_mouse_move', 'os_mouse_click', 'os_scroll',
                'os_copy_paste', 'os_window_manage'
            ];
            
            if (!validActions.includes(command.action)) {
                this.error(`Validation failed: Action "${command.action}" is unsupported.`);
                return false;
            }
            return true;
        },

        async executeCommand(command) {
            if (!this.validateCommand(command)) {
                this.log("Command execution aborted due to validation failure.");
                return false;
            }
            
            this.log("Executing dynamic command:", command.action);
            audio._synthesizeSound('success');
            
            try {
                let result = false;
                switch (command.action) {
                    case 'google_search': {
                        const targetUrl = `https://www.google.com/search?q=${encodeURIComponent(command.query)}`;
                        ui.showToast('GRID SCAN', `Querying Google for "${command.query}"`);
                        result = safeOpenURL(targetUrl);
                        break;
                    }
                    case 'youtube_search': {
                        const targetUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(command.query)}`;
                        ui.showToast('MEDIA DIRECTIVE', `Querying YouTube for "${command.query}"`);
                        result = safeOpenURL(targetUrl);
                        break;
                    }
                    case 'open_website': {
                        let targetUrl = command.url.trim();
                        if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
                            targetUrl = 'https://' + targetUrl;
                        }
                        ui.showToast('COMMUNICATION PORT', `Opening web link: ${targetUrl}`);
                        result = safeOpenURL(targetUrl);
                        break;
                    }
                    case 'add_note': {
                        const nRes = await MaxAPI.addNote(command.title || 'QUICK MEMO', command.content);
                        if (nRes.status === 'success') {
                            ui.showToast('MEMORANDUM INITIALIZED', `Memo updated: "${nRes.data.title}"`);
                            await refreshNotes();
                            result = true;
                        }
                        break;
                    }
                    case 'delete_note': {
                        const notes = await MaxAPI.getNotes();
                        let noteId = command.id;
                        if (!noteId && command.title) {
                            const found = notes.data.find(n => n.title.toLowerCase().includes(command.title.toLowerCase()));
                            if (found) noteId = found.id;
                        }
                        if (noteId) {
                            await handlePurgeNote(noteId);
                            result = true;
                        }
                        break;
                    }
                    case 'add_reminder': {
                        const rRes = await MaxAPI.addReminder(command.text, command.time);
                        if (rRes.status === 'success') {
                            ui.showToast('SCHEDULE CONFIGURED', `Reminder set: "${command.text}"`);
                            await refreshReminders();
                            result = true;
                        }
                        break;
                    }
                    case 'delete_reminder': {
                        const rems = await MaxAPI.getReminders();
                        let remId = command.id;
                        if (!remId && command.text) {
                            const found = rems.data.find(r => r.text.toLowerCase().includes(command.text.toLowerCase()));
                            if (found) remId = found.id;
                        }
                        if (remId) {
                            await handlePurgeReminder(remId);
                            result = true;
                        }
                        break;
                    }
                    case 'show_system_stats': {
                        ui.showToast('CORE HARDWARE SCANS', 'Displaying mainframe processor telemetry.');
                        await refreshSystemTelemetry();
                        result = true;
                        break;
                    }
                    case 'get_weather': {
                        ui.showToast('SATELLITE GRIDS', `Updating weather conditions for ${command.location}`);
                        await refreshWeather(command.location);
                        result = true;
                        break;
                    }
                    case 'calculate': {
                        const mathExpression = command.expression;
                        const cleanMath = mathExpression.replace(/[^0-9+\-*/().\s]/g, '');
                        try {
                            const mathResult = Function(`"use strict"; return (${cleanMath})`)();
                            const resultString = `Computed results for ${mathExpression}: ${mathResult}`;
                            setTimeout(() => {
                                ui.addChatMessage('model', resultString);
                                audio.speak(`Reactor math calculated, boss. The result is ${mathResult}.`);
                            }, 500);
                            result = true;
                        } catch (calcErr) {
                            ui.addChatMessage('model', `Failed to evaluate mathematical boundaries for: ${mathExpression}`);
                        }
                        break;
                    }
                    case 'list_files': {
                        const fRes = await MaxAPI.getSandboxFiles();
                        if (fRes.status === 'success') {
                            const filesText = fRes.data.map(f => `- ${f.name} (${(f.size/1024).toFixed(1)} KB)`).join('\n');
                            ui.addChatMessage('model', `Sandbox Directory Files:\n${filesText || 'No files in sandbox.'}`);
                            audio.speak("Sandbox directory analyzed, boss.");
                            result = true;
                        }
                        break;
                    }
                    case 'write_file': {
                        const wRes = await MaxAPI.fileOperations('write', command.filename, command.content);
                        if (wRes.status === 'success') {
                            ui.showToast('FILE WRITTEN', `Successfully saved file: ${command.filename}`);
                            ui.addChatMessage('model', `File successfully written: ${command.filename}`);
                            audio.speak(`File ${command.filename} written in sandbox, boss.`);
                            result = true;
                        }
                        break;
                    }
                    case 'read_file': {
                        const rRes = await MaxAPI.fileOperations('read', command.filename);
                        if (rRes.status === 'success') {
                            ui.addChatMessage('model', `Content of ${command.filename}:\n\`\`\`\n${rRes.data}\n\`\`\``);
                            audio.speak(`File content of ${command.filename} read successfully.`);
                            result = true;
                        }
                        break;
                    }
                    case 'delete_file': {
                        const dRes = await MaxAPI.fileOperations('delete', command.filename);
                        if (dRes.status === 'success') {
                            ui.showToast('FILE ERASED', `Deleted sandbox file: ${command.filename}`);
                            ui.addChatMessage('model', `Deleted file: ${command.filename}`);
                            audio.speak(`File ${command.filename} erased from sandbox, boss.`);
                            result = true;
                        }
                        break;
                    }
                    case 'os_screenshot': {
                        ui.showToast('CAMERA DIRECTIVE', 'Capturing system screenshot...');
                        const sRes = await MaxAPI.triggerOSControl('screenshot');
                        if (sRes.status === 'success') {
                            // Display the screenshot image directly inside our chat bubble!
                            ui.addChatMessage('model', `System screenshot captured. Here is the active frame preview: <br><img src="${sRes.data.url}" class="hud-chat-image-preview" style="max-width: 100%; border: 1px solid var(--color-cyan); border-radius: 4px; margin-top: 8px; box-shadow: 0 0 10px rgba(0,242,254,0.15);">`, sRes.data);
                            audio.speak("System screenshot captured successfully, boss.");
                            result = true;
                        }
                        break;
                    }
                    case 'os_open_app': {
                        ui.showToast('PROCESS INITIALIZATION', `Launching application: ${command.app}`);
                        const aRes = await MaxAPI.triggerOSControl('open_app', { app: command.app });
                        if (aRes.status === 'success') {
                            ui.addChatMessage('model', `Successfully launched system application: ${command.app}`);
                            audio.speak(`Launched ${command.app}, boss.`);
                            result = true;
                        }
                        break;
                    }
                    case 'os_close_app': {
                        ui.showToast('PROCESS TERMINATION', `Closing application: ${command.app}`);
                        const cRes = await MaxAPI.triggerOSControl('close_app', { app: command.app });
                        if (cRes.status === 'success') {
                            ui.addChatMessage('model', `Terminated application: ${command.app}`);
                            audio.speak(`Terminated ${command.app}.`);
                            result = true;
                        }
                        break;
                    }
                    case 'os_keyboard_type': {
                        const tRes = await MaxAPI.triggerOSControl('keyboard_type', { text: command.text });
                        if (tRes.status === 'success') {
                            ui.addChatMessage('model', `Injected keyboard typing: "${command.text}"`);
                            result = true;
                        }
                        break;
                    }
                    case 'os_keyboard_hotkey': {
                        const hRes = await MaxAPI.triggerOSControl('keyboard_hotkey', { keys: command.keys });
                        if (hRes.status === 'success') {
                            ui.addChatMessage('model', `Triggered keyboard shortcuts: ${command.keys.join(' + ')}`);
                            result = true;
                        }
                        break;
                    }
                    case 'os_mouse_move': {
                        const mRes = await MaxAPI.triggerOSControl('mouse_move', { x: command.x, y: command.y });
                        if (mRes.status === 'success') {
                            result = true;
                        }
                        break;
                    }
                    case 'os_mouse_click': {
                        const cRes = await MaxAPI.triggerOSControl('mouse_click', { x: command.x, y: command.y });
                        if (cRes.status === 'success') {
                            result = true;
                        }
                        break;
                    }
                    case 'os_scroll': {
                        const sRes = await MaxAPI.triggerOSControl('scroll', { direction: command.direction, amount: command.amount });
                        if (sRes.status === 'success') {
                            result = true;
                        }
                        break;
                    }
                    case 'os_window_manage': {
                        const wRes = await MaxAPI.triggerOSControl('window_manage', { state: command.state });
                        if (wRes.status === 'success') {
                            result = true;
                        }
                        break;
                    }
                }
                
                this.log(`Command executed successfully: result=${result}`);
                return result;
            } catch (err) {
                this.error("Execution exception:", err);
                audio._synthesizeSound('error');
                ui.showToast('SYSTEM TELEMETRY FAULT', 'Unable to complete local command execution.', 'danger');
                return false;
            }
        }
    };

    // ==========================================
    // CHAT CONTEXT & SPEECH CO-ORDINATION
    // ==========================================
    async function transmitUserMessage(message) {
        const files = [...uploadedFilesQueue];
        if (!message.trim() && files.length === 0) return;

        let userDisplayMessage = message;
        if (files.length > 0) {
            userDisplayMessage += ` [Queued Media: ${files.map(f => f.name).join(', ')}]`;
        }

        ui.addChatMessage('user', userDisplayMessage);
        ui.dom.chatTextInput.value = '';

        // 1. Hybrid Client-Side Command Interception Pipeline: Instant Intent Recognition!
        const isLocalCommand = await commandEngine.matchAndExecuteLocalIntent(message);
        if (isLocalCommand) {
            console.log("[MAX ENGINE] Hybrid execution matched locally. Querying conversational LLM in parallel...");
            
            // Clear files queue
            uploadedFilesQueue = [];
            ui.clearUploadedFilesPreview();
            
            // Run in background without await
            MaxAPI.sendChat(message, sessionChatHistory, files)
                .then(res => {
                    if (res.status === 'success') {
                        const rawReply = res.reply;
                        sessionChatHistory.push({ role: 'user', text: message });
                        sessionChatHistory.push({ role: 'model', text: rawReply });
                        if (sessionChatHistory.length > MAX_CONVERSATION_HISTORY * 2) {
                            sessionChatHistory.splice(0, 2);
                        }
                        recordHistoryArchive(message, rawReply);
                    }
                })
                .catch(err => console.log("Background chat update skipped:", err));
            return;
        }

        ui.setSystemState('PROCESSING');

        // Clear files queue
        uploadedFilesQueue = [];
        ui.clearUploadedFilesPreview();

        const apiStart = performance.now();
        try {
            const res = await MaxAPI.sendChat(message, sessionChatHistory, files);
            const apiEnd = performance.now();
            window.PerformanceDiagnostics.apiRTT = Math.round(apiEnd - apiStart);

            if (res.status === 'success') {
                const rawReply = res.reply;

                sessionChatHistory.push({ role: 'user', text: message });
                sessionChatHistory.push({ role: 'model', text: rawReply });

                if (sessionChatHistory.length > MAX_CONVERSATION_HISTORY * 2) {
                    sessionChatHistory.splice(0, 2);
                }

                // Call core modern command parsing pipeline
                const activeCommand = CommandProcessor.parseCommand(rawReply);
                let commandStatus = null;

                if (activeCommand) {
                    const wasExecuted = await CommandProcessor.executeCommand(activeCommand);
                    if (wasExecuted) {
                        commandStatus = activeCommand;
                    }
                }

                ui.setSystemState('SPEAKING');
                ui.addChatMessage('model', rawReply, commandStatus);
                
                // Speak the response in the user's spoken language returned by backend
                audio.speak(rawReply, res.detected_language);

                // Log conversation history
                recordHistoryArchive(message, rawReply);
            } else if (res.status === 'error' && res.reply) {
                const rawReply = res.reply;
                ui.setSystemState('SPEAKING');
                ui.addChatMessage('model', rawReply);
                audio.speak(rawReply);
                ui.showToast('FALLBACK ROUTINE', "Gemini key error. Diagnostic offline mode loaded.", 'warning');
            } else {
                handleTelemetryFailure("API server failed to compile a reply.");
            }
        } catch (apiErr) {
            handleTelemetryFailure("Server link dropped. Diagnostic fallback routine loaded.");
            audio.speak("System link error. I am running offline diagnostic fallback routines, boss.");
        }
    }

    function handleTelemetryFailure(errorMsg) {
        audio._synthesizeSound('error');
        ui.setSystemState('STANDBY');
        ui.showToast('TELEMETRY FAILURE', errorMsg, 'danger');
    }

    // ==========================================
    // NOTES LOGISTICS HANDLERS
    // ==========================================
    ui.dom.btnAddNote.addEventListener('click', () => {
        ui.dom.noteComposer.classList.remove('hidden');
        ui.dom.noteTitleInput.focus();
    });

    ui.dom.btnCancelNote.addEventListener('click', () => {
        ui.dom.noteComposer.classList.add('hidden');
        ui.dom.noteTitleInput.value = '';
        ui.dom.noteContentInput.value = '';
    });

    ui.dom.btnSaveNote.addEventListener('click', async () => {
        const title = ui.dom.noteTitleInput.value.trim();
        const content = ui.dom.noteContentInput.value.trim();

        if (!content) {
            ui.showToast('INCOMPLETE DATA', 'Memo body text cannot be blank.', 'warning');
            return;
        }

        try {
            const res = await MaxAPI.addNote(title, content);
            if (res.status === 'success') {
                audio._synthesizeSound('success');
                ui.showToast('MEMORANDUM WRITTEN', 'Dynamic memo files synchronized to disk.');
                ui.dom.noteComposer.classList.add('hidden');
                ui.dom.noteTitleInput.value = '';
                ui.dom.noteContentInput.value = '';
                await refreshNotes();
            }
        } catch (e) {
            ui.showToast('SECTOR LOCK', 'Save action failed.', 'danger');
        }
    });

    async function handlePurgeNote(noteId) {
        try {
            const res = await MaxAPI.deleteNote(noteId);
            if (res.status === 'success') {
                audio._synthesizeSound('success');
                ui.showToast('MEMORANDUM PURGED', 'Data block erased from local sectors.');
                await refreshNotes();
            }
        } catch (e) {
            ui.showToast('SECTOR ACCESS DENIED', 'Failed to erase memorandum.', 'danger');
        }
    }

    // ==========================================
    // REMINDERS ALARM CHRON SCHEDULERS
    // ==========================================
    ui.dom.btnAddReminder.addEventListener('click', async () => {
        const text = ui.dom.remTextInput.value.trim();
        const timeVal = ui.dom.remTimeInput.value;

        if (!text || !timeVal) {
            ui.showToast('INCOMPLETE PARAMETERS', 'Reminder topic and date coordinates required.', 'warning');
            return;
        }

        try {
            const formattedTime = timeVal.replace('T', ' ') + ':00';
            const res = await MaxAPI.addReminder(text, formattedTime);
            if (res.status === 'success') {
                audio._synthesizeSound('success');
                ui.showToast('REMINDER LOGGED', 'Scheduled alarm saved in databases.');
                ui.dom.remTextInput.value = '';
                ui.dom.remTimeInput.value = '';
                await refreshReminders();
            }
        } catch (e) {
            ui.showToast('SCHEDULER BLOCK', 'Unable to write reminder logs.', 'danger');
        }
    });

    async function handlePurgeReminder(reminderId) {
        try {
            const res = await MaxAPI.deleteReminder(reminderId);
            if (res.status === 'success') {
                audio._synthesizeSound('success');
                ui.showToast('SCHEDULE DELETED', 'Alarm parameters wiped.');
                await refreshReminders();
            }
        } catch (e) {
            ui.showToast('SCHEDULER CLASH', 'Unable to complete clear action.', 'danger');
        }
    }

    async function scanDueReminders() {
        try {
            const res = await MaxAPI.getReminders();
            if (res.status !== 'success' || !res.data) return;

            const now = new Date();
            const nowTime = now.getTime();

            for (const r of res.data) {
                if (r.status === 'completed') continue;
                const targetTime = new Date(r.time.replace(' ', 'T')).getTime();

                if (nowTime >= targetTime && (nowTime - targetTime) < 45000) {
                    await MaxAPI.completeReminder(r.id);
                    audio._synthesizeSound('reminder');
                    ui.showToast('REACTOR RADAR WARNING', r.text, 'warning');
                    audio.speak(`Warning alert, boss! Incoming scheduled reminder: "${r.text}" is now due.`);
                    await refreshReminders();
                    break;
                }
            }
        } catch (scanErr) {
            console.warn("Scheduler check pass failed:", scanErr);
        }
    }

    // ==========================================
    // LOCAL STORAGE CONVERSATION ARCHIVES
    // ==========================================
    function recordHistoryArchive(userText, maxReply) {
        try {
            const localHist = JSON.parse(localStorage.getItem('max_conversational_archive') || '[]');
            const newArchive = {
                id: localHist.length + 1,
                timestamp: new Date().toLocaleString(),
                user: userText,
                reply: maxReply.replace(/:::COMMAND{[\s\S]*?}:::/g, '').trim()
            };

            localHist.unshift(newArchive);
            if (localHist.length > 100) localHist.pop();

            localStorage.setItem('max_conversational_archive', JSON.stringify(localHist));
            ui.renderHistoryModal(localHist);
        } catch (e) {
            console.warn("Archiving conversation failed:", e);
        }
    }

    ui.dom.btnClearHistory.addEventListener('click', () => {
        if (confirm("Confirm core purge: Wipe all conversational transcript archives?")) {
            localStorage.removeItem('max_conversational_archive');
            ui.renderHistoryModal([]);
            audio._synthesizeSound('success');
            ui.showToast('ARCHIVES PURGED', 'Holographic conversational databases erased.');
        }
    });

    ui.dom.btnDownloadHistory.addEventListener('click', () => {
        try {
            const localHist = localStorage.getItem('max_conversational_archive') || '[]';
            const blob = new Blob([localHist], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = url;
            link.download = `JARVIS_ARCHIVE_${Date.now()}.json`;
            link.click();

            audio._synthesizeSound('success');
            ui.showToast('DATA PACK SAVED', 'Conversational logs successfully written.');
        } catch (e) {
            ui.showToast('EXPORT BLOCKED', 'System prevented disk write access.', 'danger');
        }
    });

    try {
        const localHist = JSON.parse(localStorage.getItem('max_conversational_archive') || '[]');
        ui.renderHistoryModal(localHist);
    } catch (e) { }

    // ==========================================
    // SETTINGS SAVING & CALIBRATIONS
    // ==========================================
    ui.dom.btnResetSettings.addEventListener('click', () => {
        if (confirm("Reset calibration: Restore default system metrics?")) {
            localStorage.clear();
            audio._synthesizeSound('success');

            const defaults = MaxAPI.getSettings();
            const voices = audio.getVoices();
            ui.populateSettings(defaults, voices);
            audio.updateConfiguration(defaults);

            ui.showToast('CORE RE-CALIBRATED', 'Parameters restored to initial standby.');
        }
    });

    ui.dom.btnSaveSettings.addEventListener('click', () => {
        const settings = {
            geminiKey: ui.dom.cfgGeminiKey.value.trim(),
            weatherLocation: ui.dom.cfgWeatherLoc.value.trim() || 'Mumbai',
            ttsVoice: ui.dom.cfgTtsVoice.value,
            ttsRate: parseFloat(ui.dom.cfgTtsRate.value),
            wakeWordEnabled: ui.dom.cfgWakeWord.checked,
            sfxEnabled: ui.dom.cfgSfx.checked
        };
        
        MaxAPI.saveSettings(settings);
        
        // Multilingual Preference Calibration
        if (ui.dom.cfgJarvisLang) {
            LanguageManager.setSelectedLanguage(ui.dom.cfgJarvisLang.value);
        }
        if (ui.dom.cfgVoiceGender) {
            LanguageManager.setVoiceGender(ui.dom.cfgVoiceGender.value);
        }
        
        // Voice Pack Caching & Resolution
        if (ui.dom.cfgJarvisPersonality) {
            VoicePackManager.setSelectedPersonality(ui.dom.cfgJarvisPersonality.value);
        }
        if (ui.dom.cfgRobotVoiceEffect) {
            VoicePackManager.setRobotEffectEnabled(ui.dom.cfgRobotVoiceEffect.checked);
        }
        
        ui.updateHeaderLanguageIndicator();
        
        audio.updateConfiguration(settings);
        refreshWeather(settings.weatherLocation);

        ui.dom.modalSettings.classList.add('hidden');
        audio._synthesizeSound('success');
        ui.showToast('CALIBRATION SAVED', 'Core system properties committed.');
    });

    // ==========================================
    // CHAT TRIGGERS
    // ==========================================
    ui.dom.btnSendMessage.addEventListener('click', () => {
        const txt = ui.dom.chatTextInput.value.trim();
        transmitUserMessage(txt);
    });

    ui.dom.chatTextInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const txt = ui.dom.chatTextInput.value.trim();
            transmitUserMessage(txt);
        }
    });

    // ==========================================
    // SPEECH INTEGRATION EVENT HOOKS
    // ==========================================
    audio.onStateChange = (state) => {
        ui.setSystemState(state);

        if (state === 'LISTENING') {
            ui.dom.btnMicTrigger.classList.add('active');
            ui.dom.micIcon.className = 'fa-solid fa-microphone-lines pulse-cyan';
        } else {
            ui.dom.btnMicTrigger.classList.remove('active');
            ui.dom.micIcon.className = 'fa-solid fa-microphone';
        }
    };

    audio.onSpeechStart = () => {
        ui.setSystemState('SPEAKING');
    };

    audio.onSpeechEnd = () => {
        ui.setSystemState('STANDBY');
    };

    audio.onResult = (transcript, isFinal) => {
        ui.setLiveTranscription(transcript.toUpperCase(), true);
        if (isFinal) {
            transmitUserMessage(transcript);
        }
    };

    audio.onWakeWord = () => {
        ui.setSystemState('LISTENING');
        ui.showToast('WAKE GRID TRIGGERED', 'JARVIS listening...', 'success');

        setTimeout(() => {
            audio.startListening();
        }, 300);
    };

    ui.dom.btnMicTrigger.addEventListener('click', () => {
        if (audio.isListening) {
            audio.stopListening();
        } else {
            audio.startListening();
        }
    });

    ui.dom.maxOrb.addEventListener('click', () => {
        audio._synthesizeSound('wake');
        audio.startListening();
    });

    // Voice preview tester click triggers
    if (ui.dom.btnPreviewVoice) {
        ui.dom.btnPreviewVoice.addEventListener('click', () => {
            const selectedPersId = ui.dom.cfgJarvisPersonality.value;
            const profile = VOICE_PERSONALITIES[selectedPersId] || VOICE_PERSONALITIES['jarvis'];
            const langCode = ui.dom.cfgJarvisLang.value;
            
            let greetingText = profile.greetings[langCode] || profile.greetings['en-US'];
            
            ui.showToast('VOICE PREVIEW', `Testing: "${profile.name}"`);
            audio.speak(greetingText, langCode);
        });
    }

    // ==========================================
    // PWA & WEBCAM INITIATORS
    // ==========================================
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js')
                .then(reg => console.log('[PWA] Service Worker registered:', reg.scope))
                .catch(err => console.error('[PWA] Registration failed:', err));
        });
    }

    // Toggle camera triggers inside ui.js dynamically
    const camTriggerBtn = document.getElementById('btn-camera-toggle');
    if (camTriggerBtn) {
        camTriggerBtn.addEventListener('click', () => {
            ui.toggleWebcamFeed();
        });
    }

    const qrScanBtn = document.getElementById('btn-qr-scan');
    if (qrScanBtn) {
        qrScanBtn.addEventListener('click', () => {
            ui.scanQRCode();
        });
    }

    const snapPhotoBtn = document.getElementById('btn-snap-photo');
    if (snapPhotoBtn) {
        snapPhotoBtn.addEventListener('click', () => {
            ui.captureCameraFrame((blob) => {
                if (blob) {
                    const file = new File([blob], `snap_${Date.now()}.png`, { type: 'image/png' });
                    uploadedFilesQueue.push(file);
                    ui.renderUploadedFilesPreview(uploadedFilesQueue, (idx) => {
                        uploadedFilesQueue.splice(idx, 1);
                        ui.renderUploadedFilesPreview(uploadedFilesQueue);
                    });
                    ui.showToast('PHOTO CAPTURED', 'Frame saved in uploaded file queue.');
                }
            });
        });
    }

    // ==========================================
    // STARTUP TRIGGER KICKOFF
    // ==========================================
    runStartupAnimation();
});
