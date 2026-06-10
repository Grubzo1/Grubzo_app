import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { AppLanguage } from '@/i18n';

const LANGUAGE_STORAGE_KEY = 'app-language';

interface LanguageState {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  loadLanguage: () => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set) => ({
  language: (i18n.language as AppLanguage) || 'en',

  setLanguage: async (language: AppLanguage) => {
    await i18n.changeLanguage(language);
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    set({ language });
  },

  loadLanguage: async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (savedLanguage && ['en', 'hi'].includes(savedLanguage)) {
        await i18n.changeLanguage(savedLanguage);
        set({ language: savedLanguage as AppLanguage });
      }
    } catch {
      // ignore
    }
  },
}));