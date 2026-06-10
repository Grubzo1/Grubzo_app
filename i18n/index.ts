import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';

export const resources = {
  en: { translation: en },
  hi: { translation: hi },
};

export type AppLanguage = 'en' | 'hi';

export const SUPPORTED_LANGUAGES: { code: AppLanguage; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

function getDeviceLanguage(): AppLanguage {
  try {
    const locale =
      (typeof navigator !== 'undefined' && navigator.language) ||
      (typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().locale) ||
      'en';
    const code = locale.split('-')[0];
    return ['en', 'hi'].includes(code) ? (code as AppLanguage) : 'en';
  } catch {
    return 'en';
  }
}

i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;