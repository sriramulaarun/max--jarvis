/* ==========================================================================
   JARVIS VOICE PACK & PERSONALITY MANAGER
   ========================================================================== */

const VOICE_PERSONALITIES = {
    'best_friend_bro': {
        id: 'best_friend_bro',
        name: 'Best Friend Bro 😎',
        gender: 'male',
        desc: 'Telangana slang, casual, funny, and supportive buddy.',
        greetings: {
            'en-US': "Yo Arun bro! 😎 What's the scene today? What can I do for you?",
            'te-IN': "Ayy Arun bro! 😎 Em chesthunav ra mama? Ee roju adhiripovali ra!",
            'hi-IN': "Aur Arun bro! 😎 Kya scene hai aaj ka? Kya chal raha hai, bhai?"
        }
    },
    'elder_brother': {
        id: 'elder_brother',
        name: 'Elder Brother 👨',
        gender: 'male',
        desc: 'Caring, highly protective, and gives brotherly advice.',
        greetings: {
            'en-US': "Hey Arun. 😊 Hope you're not stressing yourself out today. How can I help you, brother?",
            'te-IN': "Hey Arun tammudu. 😊 Ekkuva stress teeskokunda prashanthanga cheyyi ra. Em sahayam kavali?",
            'hi-IN': "Hey Arun. 😊 Jyada stress mat lo bhai, aaram se kaam karo. Mein kis cheez mein help karu?"
        }
    },
    'college_friend': {
        id: 'college_friend',
        name: 'College Friend 🎓',
        gender: 'male',
        desc: 'Youthful, fun, and casual Tenglish college friend.',
        greetings: {
            'en-US': "Yo Arun! 🎓 Up for some coding or just chilling? Let's get things done, buddy!",
            'te-IN': "Ayy Arun! 🎓 Em chesthunnav mama? Coding ah, chilling ah? Ee roju kummeddam ra!",
            'hi-IN': "Yo Arun! 🎓 Aaj coding karni hai ya bas chill? Chalo kaam shuru karte hain!"
        }
    },
    'professional_mentor': {
        id: 'professional_mentor',
        name: 'Professional Mentor 💼',
        gender: 'male',
        desc: 'Career-focused guidance, smart, and motivational boss style.',
        greetings: {
            'en-US': "Good day, Arun. 💼 Let's focus on today's goals and achieve maximum productivity. Ready?",
            'te-IN': "Namaste Arun. 💼 Today's goals achieve cheddam, let's focus. Ready ah?",
            'hi-IN': "Namaste Arun. 💼 Aaj ke targets par focus karte hain aur maximum output nikalte hain. Shuru karein?"
        }
    },
    'gamer_boy': {
        id: 'gamer_boy',
        name: 'Gamer Boy 🎮',
        gender: 'male',
        desc: 'Energetic gaming companion, excited reactions, and game buff lingo.',
        greetings: {
            'en-US': "Yo Arun! 🎮 GG! Ready to co-op today's mission? Let's carry this win!",
            'te-IN': "Yo Arun! 🎮 GG! Ready ah dynamic gameplay ki? Ee roju rampage ee mama!",
            'hi-IN': "Yo Arun! 🎮 GG! Aaj ka mission saath mein clear karte hain. Chalo shuru karein!"
        }
    },
    'best_friend_girl': {
        id: 'best_friend_girl',
        name: 'Best Friend Girl 😊',
        gender: 'female',
        desc: 'Bubbly, warm, cheerful, and highly supportive girl best friend.',
        greetings: {
            'en-US': "Hey Arun! 😊 Hope your day is super bright! What are we working on today?",
            'te-IN': "Hey Arun! 😊 Ee roju super bright ga undali ra! Em chesthunnav, nenu helper ga ఉంటా!",
            'hi-IN': "Hey Arun! 😊 Aaj ka din bahut badhiya hona chahiye! Batao kya kaam karna hai aaj?"
        }
    },
    'caring_sister': {
        id: 'caring_sister',
        name: 'Caring Sister ❤️',
        gender: 'female',
        desc: 'Sweet, protective,kind, encouraging, and family-like care.',
        greetings: {
            'en-US': "Hey Arun. ❤️ Take it easy today, ok? Don't stress. What can I do for you?",
            'te-IN': "Hey Arun tammudu. ❤️ Konchem stress teeskokunda baga cheyyi. Em help cheyyali cheppu.",
            'hi-IN': "Hey Arun bhai. ❤️ Thoda aaram se kaam karo, tension mat lo. Mein kya help karu aapki?"
        }
    },
    'teacher_madam': {
        id: 'teacher_madam',
        name: 'Teacher Madam 📚',
        gender: 'female',
        desc: 'Academic, educational, patient explanation, and polite posture.',
        greetings: {
            'en-US': "Hello Arun. 📚 I am ready to assist you in learning and managing your tasks. Shall we begin?",
            'te-IN': "Namaste Arun. 📚 Dynamics of learning and tasks coordinate cheddam. Shall we begin?",
            'hi-IN': "Namaste Arun. 📚 Aaj ke learning schedule aur tasks ko manage karte hain. Shuru karein?"
        }
    },
    'motivator_queen': {
        id: 'motivator_queen',
        name: 'Motivator Queen 🔥',
        gender: 'female',
        desc: 'Highly positive, confidence booster, and action focused queen.',
        greetings: {
            'en-US': "Hey Arun! 🔥 You've got this! Let's crush today's goals. What's our first target?",
            'te-IN': "Hey Arun! 🔥 Nuvvu thopu mama! Nuvvu cheyగలవు! Target crush cheddam ra!",
            'hi-IN': "Hey Arun! 🔥 Aaj ka din tumhara hai! Aag laga denge aaj ke tasks mein. Shuru karein?"
        }
    },
    'telugu_friend': {
        id: 'telugu_friend',
        name: 'Telugu Friend 🌸',
        gender: 'female',
        desc: 'Pleasant Telugu + English mix neighbor friend style.',
        greetings: {
            'en-US': "Hi Arun! 🌸 Ela unnavu ra? Let's complete our daily checklist together, buddy!",
            'te-IN': "Hi Arun! 🌸 Ela unnavu ra? Bagunnava? Today's checklist complete cheddam ra!",
            'hi-IN': "Hi Arun! 🌸 Kaise ho bhai? Aaj ke saare kam saath mein milkar complete karte hain!"
        }
    },
    'jarvis': {
        id: 'jarvis',
        name: 'JARVIS 🤖',
        gender: 'male',
        desc: 'Professional, futuristic, Marvel-inspired holographic assistant.',
        greetings: {
            'en-US': "Good evening, Arun. 🤖 System grids online. All holographic ports stand on standby. How may I assist you?",
            'te-IN': "Namaskaram Arun. 🤖 System grids fully active, boss. Telemetry registers functional. How may I assist you?",
            'hi-IN': "Namaskar Arun. 🤖 System registers active, boss Arun. Sabhi telemetry functional hain. Mein kis tarah madad karu?"
        }
    },
    'max_2': {
        id: 'max_2',
        name: 'MAX 2.0 ⚡',
        gender: 'male',
        desc: 'Advanced robotic AI, quantum processors, highly intelligent and funny.',
        greetings: {
            'en-US': "Yo Arun! ⚡ MAX 2.0 online. Quantum co-processors calibrated. Ready for deployment. What's the mission?",
            'te-IN': "Yo Arun! ⚡ MAX 2.0 online ra! Dynamic reactor grids online, speed 1 Terahertz! Ready for deployment!",
            'hi-IN': "Yo Arun! ⚡ MAX 2.0 active. Sabhi processor grids operational. Batao kya mission hai aaj ka?"
        }
    }
};

const VoicePackManager = {
    personalityKey: 'jarvis_voice_personality_id',
    robotEffectKey: 'jarvis_robot_voice_effect_enabled',
    
    getSelectedPersonality() {
        return localStorage.getItem(this.personalityKey) || 'jarvis';
    },
    
    setSelectedPersonality(id) {
        if (VOICE_PERSONALITIES[id]) {
            localStorage.setItem(this.personalityKey, id);
            
            // Auto update preferred voice gender cache to align speech resolution
            const gender = VOICE_PERSONALITIES[id].gender;
            if (typeof LanguageManager !== 'undefined') {
                LanguageManager.setVoiceGender(gender);
            }
            console.log(`[VoicePackManager] Personality committed to: ${id} (gender matches ${gender})`);
        }
    },
    
    isRobotEffectEnabled() {
        return localStorage.getItem(this.robotEffectKey) === 'true'; // Off by default
    },
    
    setRobotEffectEnabled(enabled) {
        localStorage.setItem(this.robotEffectKey, enabled ? 'true' : 'false');
        console.log(`[VoicePackManager] Robot voice overlay committed to: ${enabled}`);
    },
    
    /**
     * Synthesizes a futuristic robotic detune modulation overlay using Web Audio API
     */
    triggerRobotSynthChime(audioCtx) {
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        
        try {
            // Re-initialize context if suspended
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            
            // Dual frequency detuned saw oscillators for premium sci-fi sound
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(140, now);
            osc1.frequency.linearRampToValueAtTime(70, now + 0.28);
            
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(280, now);
            osc2.frequency.linearRampToValueAtTime(110, now + 0.28);
            
            gainNode.gain.setValueAtTime(0.04, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            
            osc1.connect(gainNode);
            osc2.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + 0.3);
            osc2.stop(now + 0.3);
            
            console.log("[VoicePackManager] Robot synth audio modulation overlay played successfully.");
        } catch (e) {
            console.warn("[VoicePackManager] Sound synthesis block blocked:", e);
        }
    }
};
