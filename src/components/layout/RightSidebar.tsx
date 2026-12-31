import React from 'react';
import { Search, Sparkles, Hourglass, Lock, Heart } from 'lucide-react';
import type { Emoticon, CapsuleItem } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface RightSidebarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  emoticons: Emoticon[];
  selectedMoodFilter: number | null;
  onSelectMoodFilter: (moodId: number | null) => void;
  capsules: CapsuleItem[];
  onOpenCapsuleDetails: (capsuleId: number) => void;
  onOpenCreateCapsule: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  searchQuery,
  onSearchChange,
  emoticons,
  selectedMoodFilter,
  onSelectMoodFilter,
  capsules,
  onOpenCapsuleDetails,
  onOpenCreateCapsule,
}) => {
  const { language, t } = useLanguage();
  const upcomingCapsules = capsules
    .filter((c) => !c.capsule.is_open)
    .slice(0, 3);

  return (
    <aside className="hidden lg:block w-[320px] xl:w-[360px] shrink-0 p-5 space-y-4 sticky top-0 h-screen overflow-y-auto select-none bg-[#FDFBF7]">
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#64617E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder={t('right.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-3.5 py-2.5 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] transition-colors"
        />
      </div>

      {/* Widget 1: Atmosphere & Moods */}
      <div className="p-4 rounded-3xl bg-[#FAF6F0] border border-[#E8DFD3] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-sm font-semibold text-[#292747] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#7967AA]" />
            <span>{t('right.moodAtmosphere')}</span>
          </h3>
          {selectedMoodFilter !== null && (
            <button
              type="button"
              onClick={() => onSelectMoodFilter(null)}
              className="text-[11px] text-[#7967AA] hover:underline cursor-pointer"
            >
              {t('common.reset')}
            </button>
          )}
        </div>
        <p className="text-[11px] text-[#64617E]">
          {t('right.filterMood')}
        </p>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectMoodFilter(null)}
            className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${selectedMoodFilter === null
                ? 'bg-[#7967AA] text-white font-medium'
                : 'bg-white border border-[#E8DFD3] text-[#64617E] hover:text-[#292747]'
              }`}
          >
            {t('right.allMoods')}
          </button>
          {emoticons.map((em) => (
            <button
              key={em.id}
              type="button"
              onClick={() =>
                onSelectMoodFilter(selectedMoodFilter === em.id ? null : em.id)
              }
              className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${selectedMoodFilter === em.id
                  ? 'bg-[#7967AA] text-white font-medium'
                  : 'bg-white border border-[#E8DFD3] text-[#64617E] hover:text-[#292747]'
                }`}
            >
              {em.name}
            </button>
          ))}
        </div>
      </div>

      {/* Widget 2: Upcoming Capsule Unlocks */}
      <div className="p-4 rounded-3xl bg-[#FAF6F0] border border-[#E8DFD3] space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-sm font-semibold text-[#292747] flex items-center gap-1.5">
            <Hourglass className="w-4 h-4 text-[#7967AA]" />
            <span>{t('right.upcomingUnlocks')}</span>
          </h3>
        </div>

        {upcomingCapsules.length === 0 ? (
          <div className="text-center py-4 space-y-2">
            <p className="text-xs text-[#64617E]">
              {t('right.noUpcomingCapsules')}
            </p>
            <button
              type="button"
              onClick={onOpenCreateCapsule}
              className="px-3 py-1.5 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] text-white text-[11px] font-medium transition-colors cursor-pointer"
            >
              + {t('right.firstCapsule')}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {upcomingCapsules.map((c) => {
              const isTimeReached = new Date() >= new Date(c.capsule.date_open);
              const canShowDetails =
                c.capsule.is_unlocked &&
                (c.capsule.capsule_type === 'personal' || c.capsule.is_open);
              return (
                <div
                  key={c.capsule.id}
                  onClick={() => onOpenCapsuleDetails(c.capsule.id)}
                  className="p-3 rounded-2xl bg-white border border-[#E8DFD3] hover:border-[#7967AA] transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    {canShowDetails ? (
                      <span className="min-w-0 truncate font-serif text-xs font-medium text-[#292747]">
                        {c.capsule.name}
                      </span>
                    ) : (
                      <img
                        src="/images/memory-jar.png"
                        alt={t('capsule.sealed')}
                        className="h-9 w-auto shrink-0 object-contain"
                      />
                    )}
                    {isTimeReached && c.is_confirm_to_open ? (
                      <span className="text-[10px] text-[#292747] bg-[#DCD0E9]/60 px-2 py-0.5 rounded-full font-medium shrink-0">
                        {t('right.waitingMembers')}
                      </span>
                    ) : isTimeReached ? (
                      <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium shrink-0">
                        {t('right.readyToOpen')}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#64617E] flex items-center gap-1 shrink-0">
                        <Lock className="w-3 h-3" />
                        {new Date(c.capsule.date_open).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US')}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-[#64617E] block">
                    {t(
                      c.capsule.capsule_type === 'personal'
                        ? 'capsule.personal'
                        : 'capsule.group'
                    )}
                  </span>
                  {c.capsule.capsule_type === 'group' && (
                    <span className="text-[10px] font-mono text-[#7967AA] block">
                      {c.capsule.unique_id}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Widget 3: Memoire Journal Whisper */}
      <div className="p-4 rounded-3xl bg-[#DCD0E9]/20 border border-[#DCD0E9] space-y-2 relative overflow-hidden">
        <div className="flex items-center gap-1.5 text-xs font-serif font-medium text-[#7967AA]">
          <Heart className="w-3.5 h-3.5 fill-[#7967AA]" />
          <span>{t('right.gentleReminder')}</span>
        </div>
        <p className="font-serif text-sm text-[#292747] italic leading-relaxed">
          {t('right.reminderQuote')}
        </p>
        <p className="text-[10px] text-[#64617E]">
          {t('right.reminderBody')}
        </p>
      </div>

      {/* Footer */}
      <div className="px-2 pt-2 text-[10px] text-[#64617E]/70 space-y-1">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <span className="hover:underline cursor-pointer">{t('right.about')}</span>
          <span className="hover:underline cursor-pointer">{t('right.timeGuide')}</span>
          <span className="hover:underline cursor-pointer">{t('right.privacy')}</span>
          <span className="hover:underline cursor-pointer">{t('right.help')}</span>
        </div>
        <p>{t('right.footer')}</p>
      </div>
    </aside>
  );
};
