import React, { useState } from 'react';
import {
  Hourglass,
  KeyRound,
  LogOut,
  Plus,
  Feather,
  Smile,
  Settings,
  ChevronDown,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export type DashboardTab =
  | 'wall'
  | 'personalCapsules'
  | 'groupCapsules'
  | 'emoticons'
  | 'settings';

interface SidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onOpenCreateCapsule: () => void;
  onOpenJoinCapsule: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenCreateCapsule,
  onOpenJoinCapsule,
}) => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const isCapsuleTab =
    activeTab === 'personalCapsules' || activeTab === 'groupCapsules';
  const [capsulesExpandedOverride, setCapsulesExpandedOverride] = useState<
    boolean | null
  >(null);
  const capsulesExpanded = capsulesExpandedOverride ?? isCapsuleTab;

  return (
    <aside className="w-[68px] sm:w-[88px] xl:w-[275px] shrink-0 sticky top-0 h-screen flex flex-col justify-between py-4 sm:py-6 px-2 sm:px-5 border-r border-[#E8DFD3] select-none bg-[#FDFBF7]">
      <div className="space-y-6">
        <div className="flex items-center gap-2.5 px-2 xl:px-3">
          <img
            src="/images/login-flower.png"
            alt={t('brand.logoAlt')}
            className="w-8 h-10 object-contain drop-shadow-xs"
          />
          <div className="hidden xl:block">
            <h1 className="font-serif text-2xl font-medium tracking-wide text-[#292747]">
              memoire
            </h1>
            <p className="text-[10px] text-[#64617E] tracking-tight">
              {t('brand.tagline')}
            </p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1.5">
          {/* Feed / Anonymous Wall */}
          <button
            type="button"
            onClick={() => onSelectTab('wall')}
            className={`w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer ${activeTab === 'wall'
                ? 'bg-[#FAF6F0] text-[#292747] font-semibold shadow-2xs border border-[#E8DFD3]'
                : 'text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747]'
              }`}
          >
            <Feather
              className={`w-5 h-5 shrink-0 ${activeTab === 'wall' ? 'text-[#7967AA]' : ''
                }`}
            />
            <span className="hidden xl:inline">{t('nav.anonymousWall')}</span>
          </button>

          {/* Time Capsules */}
          <button
            type="button"
            onClick={() => setCapsulesExpandedOverride(!capsulesExpanded)}
            aria-expanded={capsulesExpanded}
            aria-label={t('nav.timeCapsules')}
            className={`w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer ${isCapsuleTab
                ? 'bg-[#FAF6F0] text-[#292747] font-semibold shadow-2xs border border-[#E8DFD3]'
                : 'text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747]'
              }`}
          >
            <Hourglass
              className={`w-5 h-5 shrink-0 ${isCapsuleTab ? 'text-[#7967AA]' : ''
                }`}
            />
            <span className="hidden xl:inline">{t('nav.timeCapsules')}</span>
            <ChevronDown
              className={`hidden xl:block ml-auto h-4 w-4 transition-transform ${capsulesExpanded ? 'rotate-180' : ''}`}
            />
          </button>
          {capsulesExpanded && (
            <div className="ml-1 space-y-1 border-l border-[#E8DFD3] pl-1 xl:ml-5 xl:pl-2">
              <button
                type="button"
                onClick={() => onSelectTab('personalCapsules')}
                title={t('capsule.personal')}
                aria-label={t('capsule.personal')}
                className={`w-full flex items-center justify-center xl:justify-start gap-2.5 rounded-full px-2.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${activeTab === 'personalCapsules'
                  ? 'bg-[#DCD0E9]/35 text-[#292747]'
                  : 'text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747]'
                }`}
              >
                <UserRound className="h-4 w-4 shrink-0 text-[#7967AA]" />
                <span className="hidden xl:inline">{t('capsule.personal')}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('groupCapsules')}
                title={t('capsule.group')}
                aria-label={t('capsule.group')}
                className={`w-full flex items-center justify-center xl:justify-start gap-2.5 rounded-full px-2.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${activeTab === 'groupCapsules'
                  ? 'bg-[#DCD0E9]/35 text-[#292747]'
                  : 'text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747]'
                }`}
              >
                <UsersRound className="h-4 w-4 shrink-0 text-[#7967AA]" />
                <span className="hidden xl:inline">{t('capsule.group')}</span>
              </button>
            </div>
          )}

          {/* Join Capsule Action */}
          <button
            type="button"
            onClick={onOpenJoinCapsule}
            className="w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-3 rounded-full text-sm font-medium text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747] transition-colors cursor-pointer"
          >
            <KeyRound className="w-5 h-5 shrink-0 text-[#7967AA]" />
            <span className="hidden xl:inline">{t('nav.joinCapsule')}</span>
          </button>

          {/* Admin Only: Emoticons Management */}
          {user?.is_admin && (
            <button
              type="button"
              onClick={() => onSelectTab('emoticons')}
              className={`w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer ${activeTab === 'emoticons'
                  ? 'bg-[#FAF6F0] text-[#292747] font-semibold shadow-2xs border border-[#E8DFD3]'
                  : 'text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747]'
                }`}
            >
              <Smile
                className={`w-5 h-5 shrink-0 ${activeTab === 'emoticons' ? 'text-[#7967AA]' : ''
                  }`}
              />
              <span className="hidden xl:inline">{t('nav.manageMoods')}</span>
              <span className="hidden xl:inline ml-auto text-[10px] px-2 py-0.5 rounded-full bg-[#DCD0E9]/60 text-[#292747] font-semibold">
                {t('nav.admin')}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            title={t('nav.settings')}
            aria-label={t('nav.settings')}
            className={`w-full flex items-center justify-center xl:justify-start gap-3.5 px-3 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer ${activeTab === 'settings'
                ? 'bg-[#FAF6F0] text-[#292747] font-semibold shadow-2xs border border-[#E8DFD3]'
                : 'text-[#64617E] hover:bg-[#FAF6F0] hover:text-[#292747]'
              }`}
          >
            <Settings
              className={`w-5 h-5 shrink-0 ${activeTab === 'settings' ? 'text-[#7967AA]' : ''}`}
            />
            <span className="hidden xl:inline">{t('nav.settings')}</span>
          </button>
        </nav>

        {/* Primary CTA */}
        <div className="pt-2">
          <button
            type="button"
            onClick={onOpenCreateCapsule}
            className="w-full py-3 px-4 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] text-white font-medium text-sm flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 cursor-pointer"
            title={t('nav.createCapsule')}
          >
            <Plus className="w-5 h-5" />
            <span className="hidden xl:inline">{t('nav.newCapsule')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Profile Bar */}
      <div className="pt-4 border-t border-[#E8DFD3]/80">
        <div className="flex items-center justify-between gap-2 p-1.5 rounded-2xl hover:bg-[#FAF6F0] transition-colors">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#DCD0E9] border border-[#E8DFD3] flex items-center justify-center font-serif text-sm font-semibold text-[#292747] shrink-0">
              {user?.name?.charAt(0).toUpperCase() || 'M'}
            </div>
            <div className="hidden xl:block min-w-0">
              <p className="text-xs font-semibold text-[#292747] truncate">
                {user?.name || t('nav.user')}
              </p>
              <p className="text-[11px] text-[#64617E] truncate">
                {user?.email || ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-full hover:bg-rose-50 text-[#64617E] hover:text-rose-600 transition-colors cursor-pointer"
            title={t('nav.logout')}
            aria-label={t('nav.logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
