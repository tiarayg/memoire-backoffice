import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import id from './locales/id';
import en from './locales/en';

export type Language = 'id' | 'en';
type TranslationKey = keyof typeof id;
type TranslationParams = Record<string, string | number>;

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
}

type MessageSetter = React.Dispatch<React.SetStateAction<string | null>>;

const LANGUAGE_STORAGE_KEY = 'memoire_language';
const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  const storedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return storedLanguage === 'id' ? 'id' : 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = useCallback((nextLanguage: Language) => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    setLanguageState(nextLanguage);
  }, []);

  const t = useCallback((key: TranslationKey, params?: TranslationParams) => {
    const text = language === 'id' ? id[key] : en[key];
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      String(params[name] ?? placeholder)
    );
  }, [language]);

  useEffect(() => {
    document.documentElement.lang = language === 'id' ? 'id' : 'en';
    document.title = t('meta.title');
    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]'
    );
    if (description) {
      description.content = t('meta.description');
    }
  }, [language, t]);

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

// Hide transient text created in another language without a synchronous effect.
// eslint-disable-next-line react-refresh/only-export-components
export function useLanguageMessage(): [string | null, MessageSetter] {
  const { language } = useLanguage();
  const [storedMessage, setStoredMessage] = useState<{
    language: Language;
    value: string | null;
  }>({ language, value: null });

  const setMessage = useCallback<MessageSetter>((nextValue) => {
    setStoredMessage((previous) => ({
      language,
      value:
        typeof nextValue === 'function'
          ? nextValue(previous.language === language ? previous.value : null)
          : nextValue,
    }));
  }, [language]);

  return [
    storedMessage.language === language ? storedMessage.value : null,
    setMessage,
  ];
}
