/* ==========================================================================
   JARVIS MULTILINGUAL LANGUAGE CONTROLLER & DICTIONARY
   ========================================================================== */

const SUPPORTED_LANGUAGES = {
    'auto': { name: 'Auto Detect', code: 'auto', flag: '🌐', nativeName: 'Auto Detect' },
    'en-US': { name: 'English (US)', code: 'en-US', flag: '🇺🇸', nativeName: 'English (US)' },
    'en-GB': { name: 'English (UK)', code: 'en-GB', flag: '🇬🇧', nativeName: 'English (UK)' },
    'te-IN': { name: 'Telugu', code: 'te-IN', flag: '🇮🇳', nativeName: 'తెలుగు' },
    'hi-IN': { name: 'Hindi', code: 'hi-IN', flag: '🇮🇳', nativeName: 'हिन्दी' },
    'ta-IN': { name: 'Tamil', code: 'ta-IN', flag: '🇮🇳', nativeName: 'தமிழ்' },
    'kn-IN': { name: 'Kannada', code: 'kn-IN', flag: '🇮🇳', nativeName: 'ಕನ್ನಡ' },
    'ml-IN': { name: 'Malayalam', code: 'ml-IN', flag: '🇮🇳', nativeName: 'മലയാളം' },
    'mr-IN': { name: 'Marathi', code: 'mr-IN', flag: '🇮🇳', nativeName: 'मराठी' },
    'bn-IN': { name: 'Bengali', code: 'bn-IN', flag: '🇮🇳', nativeName: 'বাংলা' },
    'ur-PK': { name: 'Urdu', code: 'ur-PK', flag: '🇵🇰', nativeName: 'اردو' },
    'pa-IN': { name: 'Punjabi', code: 'pa-IN', flag: '🇮🇳', nativeName: 'ਪੰਜਾਬੀ' },
    'gu-IN': { name: 'Gujarati', code: 'gu-IN', flag: '🇮🇳', nativeName: 'ગુજરાતી' },
    'es-ES': { name: 'Spanish', code: 'es-ES', flag: '🇪🇸', nativeName: 'Español' },
    'fr-FR': { name: 'French', code: 'fr-FR', flag: '🇫🇷', nativeName: 'Français' },
    'de-DE': { name: 'German', code: 'de-DE', flag: '🇩🇪', nativeName: 'Deutsch' },
    'ja-JP': { name: 'Japanese', code: 'ja-JP', flag: '🇯🇵', nativeName: '日本語' },
    'ko-KR': { name: 'Korean', code: 'ko-KR', flag: '🇰🇷', nativeName: '한국어' },
    'zh-CN': { name: 'Chinese', code: 'zh-CN', flag: '🇨🇳', nativeName: '简体中文' },
    'ar-SA': { name: 'Arabic', code: 'ar-SA', flag: '🇸🇦', nativeName: 'العربية' }
};

const LanguageManager = {
    storageKey: 'jarvis_language_pref',
    voiceGenderKey: 'jarvis_voice_gender',
    
    getSelectedLanguage() {
        return localStorage.getItem(this.storageKey) || 'auto';
    },
    
    setSelectedLanguage(langCode) {
        if (SUPPORTED_LANGUAGES[langCode]) {
            localStorage.setItem(this.storageKey, langCode);
            console.log(`[LanguageManager] Saved language preference: ${langCode}`);
        }
    },
    
    getVoiceGender() {
        return localStorage.getItem(this.voiceGenderKey) || 'female'; // Female by default matching Friday/JARVIS style
    },
    
    setVoiceGender(gender) {
        if (gender === 'male' || gender === 'female') {
            localStorage.setItem(this.voiceGenderKey, gender);
            console.log(`[LanguageManager] Saved voice gender: ${gender}`);
        }
    }
};
