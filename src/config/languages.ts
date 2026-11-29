/**
 * Language configuration.
 * Shared between backend and frontend. Contains no secrets.
 */

export type SarvamSttMode =
  | 'transcribe'
  | 'translate'
  | 'indic-en'
  | 'verbatim'
  | 'translit'
  | 'codemix';

export interface LanguageDef {
  code: string;
  label: string;
  nativeLabel: string;
  script: string;
  fontFamily: string;
  stt: boolean;
  sttMode?: SarvamSttMode;
  tts: boolean;
  ttsVoice?: string;
  translate: boolean;
  llm: boolean;
  registerRules?: string;
}

export const languages = [
  {
    code: 'en-IN',
    label: 'English (India)',
    nativeLabel: 'English',
    script: 'Latin',
    fontFamily: "'Noto Sans', sans-serif",
    stt: true,
    sttMode: 'transcribe',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    script: 'Devanagari',
    fontFamily: "'Noto Sans Devanagari', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'आप' (aap) forms for formal/polite/firm tones; informal 'तुम' (tum) or 'तू' (tu) only for friendly/warm creative tones.",
  },
  {
    code: 'bn-IN',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    script: 'Bengali',
    fontFamily: "'Noto Sans Bengali', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'আপনি' (apni) for formal/polite tones; 'তুমি' (tumi) or 'তুই' (tui) for informal/friendly tones.",
  },
  {
    code: 'gu-IN',
    label: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    script: 'Gujarati',
    fontFamily: "'Noto Sans Gujarati', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'તમે' (tamé) for formal/polite tones; 'તું' (tu) for friendly/creative tones.",
  },
  {
    code: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    script: 'Kannada',
    fontFamily: "'Noto Sans Kannada', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'kavitha',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'ನೀವು' (neevu) for formal/polite tones; 'ನೀನು' (neenu) for friendly/creative tones.",
  },
  {
    code: 'ml-IN',
    label: 'Malayalam',
    nativeLabel: 'മലയാളം',
    script: 'Malayalam',
    fontFamily: "'Noto Sans Malayalam', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'kavitha',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'താങ്കൾ' (thaangal) or 'നിങ്ങൾ' (ningal) for formal/polite tones; 'നീ' (nee) for familiar tones.",
  },
  {
    code: 'mr-IN',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    script: 'Devanagari',
    fontFamily: "'Noto Sans Devanagari', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'तुम्ही' (tumhi) or 'आपण' (aapan) for formal/polite tones; 'तू' (tu) for familiar/friendly tones.",
  },
  {
    code: 'or-IN',
    label: 'Odia',
    nativeLabel: 'ଓଡ଼ିଆ',
    script: 'Odia',
    fontFamily: "'Noto Sans Oriya', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'ଆପଣ' (aapana) for formal/polite tones; 'ତୁମେ' (tume) for friendly tones.",
  },
  {
    code: 'pa-IN',
    label: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ',
    script: 'Gurmukhi',
    fontFamily: "'Noto Sans Gurmukhi', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'ritu',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'ਤੁਸੀਂ' (tussi) for formal/polite tones; 'ਤੂੰ' (tu) for familiar/friendly tones.",
  },
  {
    code: 'ta-IN',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    script: 'Tamil',
    fontFamily: "'Noto Sans Tamil', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'kavitha',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'நீங்கள்' (neengal) for formal/polite tones; 'நீ' (nee) for familiar/friendly tones.",
  },
  {
    code: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    script: 'Telugu',
    fontFamily: "'Noto Sans Telugu', sans-serif",
    stt: true,
    sttMode: 'codemix',
    tts: true,
    ttsVoice: 'kavitha',
    translate: true,
    llm: true,
    registerRules:
      "Use formal 'మీరు' (meeru) for formal/polite tones; 'నువ్వు' (nuvvu) for familiar/friendly tones.",
  },
] as const satisfies readonly LanguageDef[];

export type LangCode = (typeof languages)[number]['code'];

export const languageMap: Record<string, LanguageDef> = Object.fromEntries(
  languages.map((l) => [l.code, l]),
);

export function getLanguage(code: string): LanguageDef | undefined {
  return languageMap[code];
}

export function isValidLang(code: string): boolean {
  return Boolean(languageMap[code]);
}

export function isSttSupported(code: string): boolean {
  if (code === 'auto') return true;
  return Boolean(languageMap[code]?.stt);
}

export function isTtsSupported(code: string): boolean {
  return Boolean(languageMap[code]?.tts);
}

export function isTranslateSupported(code: string): boolean {
  return Boolean(languageMap[code]?.translate);
}

export function isLlmSupported(code: string): boolean {
  return Boolean(languageMap[code]?.llm);
}

export const LANGUAGES = languages;
export const getLanguageByCode = getLanguage;
export function getDictationLanguages(): LanguageDef[] {
  return languages.filter((l) => l.stt);
}
export function getDocumentLanguages(): LanguageDef[] {
  return languages.filter((l) => l.llm);
}
export function getTranslationLanguages(): LanguageDef[] {
  return languages.filter((l) => l.translate);
}
export function getTTSLanguages(): LanguageDef[] {
  return languages.filter((l) => l.tts);
}

/**
 * Resolves the output selector value so Home faithfully reflects prefs.letterLang
 * (including 'same') while the Editor reflects the active draft's language.
 */
export function resolveDisplayedOutputLang(
  activeView: string,
  draftLang: string | undefined,
  letterLangPref: string,
): string {
  if (activeView === 'editor' && draftLang) {
    return draftLang;
  }
  return letterLangPref;
}

export function computeSwappedLanguagePair(
  currentInput: string,
  currentOutput: string,
  uiLang: string,
): { nextInput: string; nextOutput: string } {
  const safeOutput = currentOutput === 'same' ? 'en-IN' : currentOutput;
  const nextInput = safeOutput;
  let nextOutput: string;

  if (currentInput === 'auto' || currentInput === safeOutput) {
    if (safeOutput.startsWith('en')) {
      const uiCode = uiLang && uiLang !== 'en' ? `${uiLang}-IN` : 'hi-IN';
      nextOutput = isValidLang(uiCode) ? uiCode : 'hi-IN';
    } else {
      nextOutput = 'en-IN';
    }
  } else {
    nextOutput = currentInput;
  }

  return { nextInput, nextOutput };
}

/**
 * Detects predominant script/language of a text based on Unicode character blocks.
 */
export function detectScriptLanguage(text: string): string | null {
  if (!text) return null;
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN'; // Gujarati
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN'; // Devanagari (Hindi/Marathi)
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN'; // Bengali
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN'; // Gurmukhi (Punjabi)
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or-IN'; // Odia
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'; // Tamil
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'; // Telugu
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN'; // Kannada
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN'; // Malayalam
  if (/[a-zA-Z]/.test(text)) return 'en-IN'; // Latin / English
  return null;
}

