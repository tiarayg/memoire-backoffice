import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export const SettingsPanel: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <section className="p-4 sm:p-6">
      <div className="max-w-2xl rounded-3xl border border-[#E8DFD3] bg-[#FAF6F0]/60 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-[#DCD0E9]/50 p-2.5 text-[#7967AA]">
            <Languages className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-medium text-[#292747]">
              {t('settings.languageTitle')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64617E]">
              {t('settings.languageDescription')}
            </p>
          </div>
        </div>

        <label
          htmlFor="language"
          className="mt-5 block text-xs font-medium text-[#292747]"
        >
          {t('settings.languageLabel')}
        </label>
        <select
          id="language"
          value={language}
          onChange={(event) => {
            const nextLanguage = event.target.value;
            if (nextLanguage === 'id' || nextLanguage === 'en') {
              setLanguage(nextLanguage);
            }
          }}
          className="mt-1.5 w-full max-w-sm rounded-xl border border-[#E8DFD3] bg-white px-3.5 py-2.5 text-sm text-[#292747] focus:border-[#7967AA] focus:outline-none"
        >
          <option value="id">{t('settings.indonesian')}</option>
          <option value="en">{t('settings.english')}</option>
        </select>
      </div>
    </section>
  );
};
