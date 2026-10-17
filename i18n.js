// Internationalization (i18n) module
// Provides t('key') function for translating UI text
// Loads translations from JSON files

let currentLanguage = 'en';
let translations = {};
let fallbackLanguage = 'en';

// Available languages
const AVAILABLE_LANGUAGES = ['en', 'de'];

// Load translations for a specific language
async function loadTranslations(lang) {
  try {
    const response = await fetch(`data/translations/${lang}.json`);
    if (!response.ok) throw new Error(`Failed to load ${lang} translations`);
    const data = await response.json();
    translations[lang] = data;
    return true;
  } catch (error) {
    console.warn(`Failed to load translations for ${lang}:`, error.message);
    return false;
  }
}

// Initialize i18n system
export async function initI18n(language) {
  const lang = AVAILABLE_LANGUAGES.includes(language) ? language : 'en';
  
  // Load fallback language first
  if (lang !== fallbackLanguage) {
    await loadTranslations(fallbackLanguage);
  }
  
  // Load requested language
  await loadTranslations(lang);
  currentLanguage = lang;
}

// Get current language
export function getLanguage() {
  return currentLanguage;
}

// Set language and reload translations
export async function setLanguage(lang) {
  if (!AVAILABLE_LANGUAGES.includes(lang)) {
    console.warn(`Language ${lang} not available, falling back to en`);
    lang = 'en';
  }
  
  await loadTranslations(lang);
  currentLanguage = lang;
}

// Translate a key
// Falls back to fallback language, then to key name
export function t(key, replacements = {}) {
  let value = translations[currentLanguage]?.[key];
  
  // Fallback to fallback language
  if (value === undefined || value === null && currentLanguage !== fallbackLanguage) {
    value = translations[fallbackLanguage]?.[key];
  }
  
  // Fallback to key name
  if (value === undefined || value === null) {
    value = key;
  }
  
  // Apply replacements {name} -> value
  if (typeof value === 'string' && Object.keys(replacements).length > 0) {
    Object.entries(replacements).forEach(([k, v]) => {
      value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
    });
  }
  
  return value;
}

// Get available languages
export function getAvailableLanguages() {
  return [...AVAILABLE_LANGUAGES];
}

// Get language display name
export function getLanguageName(lang) {
  const names = {
    en: 'English',
    de: 'Deutsch'
  };
  return names[lang] || lang;
}

// Check if a language is loaded
export function isLanguageLoaded(lang) {
  return !!translations[lang];
}

// Preload all languages
export async function preloadAllLanguages() {
  const promises = AVAILABLE_LANGUAGES.map((lang) => loadTranslations(lang));
  await Promise.all(promises);
}

// Get raw translations object (for debugging)
export function getTranslations() {
  return { ...translations };
}
