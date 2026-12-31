import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  RotateCw,
  Plus,
  KeyRound,
  UsersRound,
  UserRound,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { subscribeToAnonymousWallEvents } from '../../services/anonymousWallEvents';
import { useAuth } from '../../context/AuthContext';
import { Sidebar, type DashboardTab } from '../../components/layout/Sidebar';
import { RightSidebar } from '../../components/layout/RightSidebar';
import { ComposerCard } from '../../components/dashboard/ComposerCard';
import { AnonymousCard } from '../../components/dashboard/AnonymousCard';
import { CapsuleCard } from '../../components/dashboard/CapsuleCard';
import { CreateCapsuleModal } from '../../components/dashboard/CreateCapsuleModal';
import { JoinCapsuleModal } from '../../components/dashboard/JoinCapsuleModal';
import { CapsuleDetailsModal } from '../../components/dashboard/CapsuleDetailsModal';
import { AdminEmoticonsPanel } from '../../components/dashboard/AdminEmoticonsPanel';
import { SettingsPanel } from '../../components/dashboard/SettingsPanel';
import { useLanguage } from '../../i18n/LanguageContext';
import type {
  AnonymousCapsule,
  CapsuleDraftItem,
  CapsuleItem,
  Emoticon,
  Pagination,
} from '../../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  // Anonymous Wall is the home feed; capsule type is selected within its page.
  const [activeTab, setActiveTab] = useState<DashboardTab>('wall');
  const [selectedCapsuleType, setSelectedCapsuleType] = useState<
    'group' | 'personal'
  >('group');

  // Search & Mood filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<number | null>(null);

  // Data states
  const [emoticons, setEmoticons] = useState<Emoticon[]>([]);
  const [anonymousItems, setAnonymousItems] = useState<AnonymousCapsule[]>([]);
  const [capsuleItems, setCapsuleItems] = useState<CapsuleItem[]>([]);
  const [capsuleDraftItems, setCapsuleDraftItems] = useState<CapsuleDraftItem[]>([]);
  const [wallLoading, setWallLoading] = useState(false);
  const [capsulesLoading, setCapsulesLoading] = useState(false);
  const [adminEmoticonsLoading, setAdminEmoticonsLoading] = useState(false);
  const [emoticonsRefreshKey, setEmoticonsRefreshKey] = useState(0);
  const [wallPagination, setWallPagination] = useState<Pagination | null>(null);
  const [capsulesPagination, setCapsulesPagination] = useState<Pagination | null>(null);
  const [wallVersion, setWallVersion] = useState(0);
  const wallRequestId = useRef(0);

  // Modals state
  const [isCreateCapsuleOpen, setIsCreateCapsuleOpen] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<number | null>(null);
  const [isJoinCapsuleOpen, setIsJoinCapsuleOpen] = useState(false);
  const [selectedCapsuleId, setSelectedCapsuleId] = useState<number | null>(null);
  const visibleDrafts = capsuleDraftItems.filter(
    (draft) => draft.capsule_type === selectedCapsuleType
  );

  // Debounce search query for server-side anonymous wall filtering
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 1. Fetch Emoticons
  const fetchEmoticons = useCallback(async () => {
    try {
      const res = await apiRequest<Emoticon[]>('/anonymous-capsule/list-emoticon');
      setEmoticons(res.data || []);
    } catch (err) {
      console.error('Failed to load emoticons:', err);
    }
  }, []);

  // 2. Fetch Anonymous Wall feed (latest-first, server-side search & mood filter)
  const fetchAnonymousWall = useCallback(
    async (
      page = 1,
      opts?: { search?: string; emoticonId?: number | null }
    ) => {
      await Promise.resolve();

      const activeSearch = opts?.search ?? debouncedSearch;
      const activeMood =
        opts?.emoticonId !== undefined ? opts.emoticonId : selectedMoodFilter;

      const requestId = ++wallRequestId.current;
      setWallLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
          sort: 'latest',
        });
        if (activeSearch) {
          params.set('search', activeSearch);
        }
        if (activeMood !== null) {
          params.set('emoticon_id', String(activeMood));
        }

        const res = await apiRequest<{
          items: AnonymousCapsule[];
          pagination: Pagination;
        }>(`/anonymous-capsule?${params.toString()}`);

        if (requestId !== wallRequestId.current) return;
        if (res.data) {
          const incoming = res.data.items || [];
          if (page === 1) {
            setAnonymousItems(incoming);
            setWallVersion((v) => v + 1);
          } else {
            setAnonymousItems((prev) => {
              const seen = new Set(prev.map((item) => item.id));
              const uniqueNext = incoming.filter((item) => !seen.has(item.id));
              return [...prev, ...uniqueNext];
            });
          }
          setWallPagination(res.data.pagination || null);
        }
      } catch (err) {
        if (requestId === wallRequestId.current) {
          console.error('Failed to load anonymous capsules:', err);
        }
      } finally {
        if (requestId === wallRequestId.current) setWallLoading(false);
      }
    },
    [debouncedSearch, selectedMoodFilter]
  );

  // 3. Fetch Time Capsules (server-side search & pagination)
  const fetchCapsules = useCallback(
    async (
      page = 1,
      capsuleType: 'group' | 'personal' | null =
        activeTab === 'capsules' ? selectedCapsuleType : null
    ) => {
      await Promise.resolve();
      setCapsulesLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
        });
        if (capsuleType) params.set('capsule_type', capsuleType);
        if (debouncedSearch) {
          params.set('search', debouncedSearch);
        }

        const res = await apiRequest<{
          items: CapsuleItem[];
          pagination: Pagination;
        }>(`/capsules?${params.toString()}`);

        if (res.data) {
          const incoming = res.data.items || [];
          if (page === 1) {
            setCapsuleItems(incoming);
          } else {
            setCapsuleItems((prev) => {
              const seen = new Set(prev.map((c) => c.capsule.id));
              return [...prev, ...incoming.filter((c) => !seen.has(c.capsule.id))];
            });
          }
          setCapsulesPagination(res.data.pagination || null);
        }
      } catch (err) {
        console.error('Failed to load capsules:', err);
      } finally {
        setCapsulesLoading(false);
      }
    },
    [activeTab, debouncedSearch, selectedCapsuleType]
  );

  const fetchCapsuleDrafts = useCallback(async () => {
    try {
      const res = await apiRequest<CapsuleDraftItem[]>('/capsules/drafts');
      setCapsuleDraftItems(res.data || []);
    } catch (err) {
      console.error('Failed to load capsule drafts:', err);
    }
  }, []);

  // Initial load for emoticons
  useEffect(() => {
    void Promise.resolve().then(() => {
      void fetchEmoticons();
    });
  }, [fetchEmoticons]);

  // Reload anonymous wall & capsules whenever search / mood filter changes
  useEffect(() => {
    void Promise.resolve().then(() => {
      void fetchAnonymousWall(1);
    });
  }, [fetchAnonymousWall]);

  useEffect(
    () =>
      subscribeToAnonymousWallEvents((event) => {
        if (event.type === 'post_created') {
          const query = debouncedSearch.toLowerCase();
          const matchesSearch =
            !query ||
            (event.item.title || '').toLowerCase().includes(query) ||
            event.item.content.toLowerCase().includes(query);
          const matchesMood =
            selectedMoodFilter === null ||
            event.item.emoticons_id === selectedMoodFilter;
          if (!matchesSearch || !matchesMood) return;

          wallRequestId.current += 1;
          setWallLoading(false);
          setWallPagination((prev) =>
            prev ? { ...prev, has_next: true } : prev
          );
          setAnonymousItems((prev) => {
            const existingIndex = prev.findIndex(
              (item) => item.id === event.item.id
            );
            if (existingIndex >= 0) {
              return prev.map((item) =>
                item.id === event.item.id ? { ...item, ...event.item } : item
              );
            }
            return [event.item, ...prev];
          });
          return;
        }

        wallRequestId.current += 1;
        setWallLoading(false);
        if (event.type === 'post_deleted') {
          setAnonymousItems((prev) =>
            prev.filter((item) => item.id !== event.id)
          );
          return;
        }

        setAnonymousItems((prev) =>
          prev.map((item) =>
            item.id === event.id
              ? {
                  ...item,
                  likes_count: event.likes_count,
                  ...(event.is_liked !== undefined
                    ? { is_liked: event.is_liked }
                    : {}),
                }
              : item
          )
        );
      }, () => void fetchAnonymousWall(1)),
    [debouncedSearch, fetchAnonymousWall, selectedMoodFilter]
  );

  useEffect(() => {
    void Promise.resolve().then(() => {
      if (activeTab === 'wall' || activeTab === 'capsules') {
        void fetchCapsules(1);
        if (activeTab === 'capsules') void fetchCapsuleDrafts();
      }
    });
  }, [activeTab, fetchCapsules, fetchCapsuleDrafts]);

  useEffect(() => {
    if (activeTab !== 'capsules') return;
    const nextOpeningTime = capsuleItems.reduce<number | null>((next, item) => {
      const openingTime = new Date(item.capsule.date_open).getTime();
      if (item.capsule.is_unlocked || openingTime <= Date.now()) return next;
      return next === null ? openingTime : Math.min(next, openingTime);
    }, null);
    if (nextOpeningTime === null) return;

    const timeoutId = window.setTimeout(
      () => void fetchCapsules(1, selectedCapsuleType),
      Math.max(0, nextOpeningTime - Date.now() + 250)
    );
    return () => window.clearTimeout(timeoutId);
  }, [activeTab, capsuleItems, fetchCapsules, selectedCapsuleType]);

  // Refresh handler
  const handleRefresh = () => {
    if (activeTab === 'wall') {
      void fetchAnonymousWall(1);
    } else if (activeTab === 'capsules') {
      void fetchCapsules();
      void fetchCapsuleDrafts();
    } else {
      setEmoticonsRefreshKey((k) => k + 1);
    }
  };

  const handleCapsuleTypeChange = (capsuleType: 'group' | 'personal') => {
    if (capsuleType === selectedCapsuleType) return;
    setSelectedCapsuleType(capsuleType);
    setCapsuleItems([]);
    setCapsulesPagination(null);
  };

  const openCreateCapsule = () => {
    setEditingDraftId(null);
    setIsCreateCapsuleOpen(true);
  };

  const handleAnonymousPostSuccess = (created?: AnonymousCapsule) => {
    if (!created) {
      void fetchAnonymousWall(1);
      return;
    }

    const q = debouncedSearch.toLowerCase();
    const matchesSearch =
      !q ||
      (created.title || '').toLowerCase().includes(q) ||
      created.content.toLowerCase().includes(q);
    const matchesMood =
      selectedMoodFilter === null || created.emoticons_id === selectedMoodFilter;

    if (matchesSearch && matchesMood) {
      setAnonymousItems((prev) => [
        created,
        ...prev.filter((item) => item.id !== created.id),
      ]);
      setWallPagination((prev) =>
        prev ? { ...prev, total: prev.total + 1 } : prev
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#292747]">
      {/* 3-Column Full-Width Container */}
      <div className="w-full flex min-h-screen">
        {/* Column 1: Left Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenCreateCapsule={openCreateCapsule}
          onOpenJoinCapsule={() => setIsJoinCapsuleOpen(true)}
        />

        {/* Column 2: Center Feed Stream */}
        <main className="flex-1 min-w-0 min-h-screen border-r border-[#E8DFD3] bg-[#FDFBF7] flex flex-col pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0">
          {/* Sticky Feed Header */}
          <header
            className="sticky top-0 z-20 pt-[calc(env(safe-area-inset-top)+1rem)] backdrop-blur-md bg-[#FDFBF7]/90 border-b border-[#E8DFD3] select-none lg:pt-0"
          >
            <div className="px-4 py-3.5 flex items-center justify-between">
              <div>
                <h1 className="font-serif text-xl sm:text-2xl font-medium tracking-wide text-[#292747]">
                  {activeTab === 'wall'
                    ? t('nav.anonymousWall')
                    : activeTab === 'capsules'
                      ? t('nav.timeCapsules')
                      : activeTab === 'emoticons'
                        ? t('nav.manageMoods')
                        : activeTab === 'settings'
                          ? t('settings.title')
                          : t('profile.title')}
                </h1>
                <p className="text-[11px] text-[#64617E]">
                  {activeTab === 'wall'
                    ? t('dashboard.wallSubtitle')
                    : activeTab === 'capsules'
                      ? t('dashboard.capsulesSubtitle')
                      : activeTab === 'emoticons'
                        ? t('dashboard.moodsSubtitle')
                        : activeTab === 'settings'
                          ? t('settings.subtitle')
                          : ''}
                </p>
              </div>

              {activeTab !== 'settings' && activeTab !== 'profile' && <button
                type="button"
                onClick={handleRefresh}
                title={t('dashboard.refresh')}
                className="p-2 rounded-full hover:bg-[#FAF6F0] text-[#64617E] hover:text-[#292747] transition-all cursor-pointer active:rotate-180"
              >
                <RotateCw
                  className={`w-4 h-4 ${
                    wallLoading || capsulesLoading || adminEmoticonsLoading
                      ? 'animate-spin'
                      : ''
                  }`}
                />
              </button>}
            </div>

          </header>

          {activeTab === 'capsules' && (
            <div
              role="tablist"
              aria-label={t('nav.timeCapsules')}
              className="grid grid-cols-2 border-b border-[#E8DFD3] bg-[#FDFBF7]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCapsuleType === 'group'}
                onClick={() => handleCapsuleTypeChange('group')}
                className={`flex items-center justify-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                  selectedCapsuleType === 'group'
                    ? 'border-[#5E7A63] bg-[#FAF6F0] text-[#292747]'
                    : 'border-transparent text-[#64617E] hover:bg-[#FAF6F0]/70'
                }`}
              >
                <UsersRound className="h-4 w-4" />
                {t('capsule.group')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCapsuleType === 'personal'}
                onClick={() => handleCapsuleTypeChange('personal')}
                className={`flex items-center justify-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                  selectedCapsuleType === 'personal'
                    ? 'border-[#5E7A63] bg-[#FAF6F0] text-[#292747]'
                    : 'border-transparent text-[#64617E] hover:bg-[#FAF6F0]/70'
                }`}
              >
                <UserRound className="h-4 w-4" />
                {t('capsule.personal')}
              </button>
            </div>
          )}

          {/* Active Filter Bar (if searching or filtering mood) */}
          {(activeTab === 'wall' || activeTab === 'capsules') && (searchQuery.trim() || (activeTab === 'wall' && selectedMoodFilter !== null)) && (
            <div className="px-4 py-2 bg-[#FAF6F0] border-b border-[#E8DFD3] flex items-center justify-between text-xs text-[#64617E]">
              <div className="flex items-center gap-2 truncate">
                <span className="font-medium text-[#292747]">{t('dashboard.activeFilter')}</span>
                {searchQuery && (
                  <span className="bg-white border border-[#E8DFD3] px-2 py-0.5 rounded-md truncate">
                    {t('dashboard.search')} "{searchQuery}"
                  </span>
                )}
                {activeTab === 'wall' && selectedMoodFilter && (
                  <span className="bg-[#DCD0E9]/40 border border-[#DCD0E9] px-2 py-0.5 rounded-md">
                    {t('composer.mood')} {emoticons.find((e) => e.id === selectedMoodFilter)?.name}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  if (activeTab === 'wall') setSelectedMoodFilter(null);
                }}
                className="text-[11px] text-[#7967AA] hover:underline shrink-0 ml-2 cursor-pointer"
              >
                {t('common.reset')}
              </button>
            </div>
          )}

          {/* Tab 1: Anonymous Wall */}
          {activeTab === 'wall' && (
            <div>
              {/* Composer Box (Twitter "What's happening?" box) */}
              <ComposerCard
                emoticons={emoticons}
                onPostSuccess={handleAnonymousPostSuccess}
                onRequestCreateCapsule={openCreateCapsule}
              />

              {/* Feed Items */}
              {wallLoading && anonymousItems.length === 0 ? (
                <div className="py-16 text-center text-[#64617E] text-xs space-y-2">
                  <div className="w-8 h-8 rounded-full border-2 border-[#5E7A63] border-t-transparent animate-spin mx-auto" />
                  <p>{t('dashboard.loadingWhispers')}</p>
                </div>
              ) : anonymousItems.length === 0 ? (
                <div className="py-20 px-6 text-center space-y-3">
                  <div className="text-3xl select-none">🍃</div>
                  <h3 className="font-serif text-lg font-medium text-[#292747]">
                    {t('dashboard.emptyWallTitle')}
                  </h3>
                  <p className="text-xs text-[#64617E] max-w-sm mx-auto leading-relaxed">
                    {t('dashboard.emptyWallBody')}
                  </p>
                </div>
              ) : (
                <div>
                  {anonymousItems.map((item) => (
                    <AnonymousCard
                      key={`${item.id}-${wallVersion}`}
                      item={item}
                      onDeleted={(deletedId) =>
                        setAnonymousItems((prev) =>
                          prev.filter((entry) => entry.id !== deletedId)
                        )
                      }
                    />
                  ))}

                  {/* Load more if has next page */}
                  {wallPagination?.has_next && (
                    <div className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          fetchAnonymousWall((wallPagination?.current_page || 1) + 1)
                        }
                        disabled={wallLoading}
                        className="px-4 py-2 rounded-full border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 text-xs text-[#292747] font-medium transition-colors cursor-pointer"
                      >
                        {wallLoading ? t('dashboard.loading') : t('dashboard.loadMoreStories')}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: My Time Capsules */}
          {activeTab === 'capsules' && (
            <div>
              {/* Action Banner for Capsules */}
              <div className="p-4 sm:p-5 border-b border-[#E8DFD3] bg-[#FAF6F0]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-base font-medium text-[#292747]">
                    {selectedCapsuleType === 'personal'
                      ? t('dashboard.personalCapsulesTitle')
                      : t('dashboard.groupCapsulesTitle')}
                  </h3>
                  <p className="text-xs text-[#64617E] mt-0.5">
                    {selectedCapsuleType === 'personal'
                      ? t('dashboard.personalCapsulesIntro')
                      : t('dashboard.groupCapsulesIntro')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedCapsuleType === 'group' && <button
                    type="button"
                    onClick={() => setIsJoinCapsuleOpen(true)}
                    className="px-3.5 py-2 rounded-xl border border-[#E8DFD3] bg-white hover:bg-[#FAF6F0] text-xs font-medium text-[#292747] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#7967AA]" />
                    <span>{t('dashboard.join')}</span>
                  </button>}
                  <button
                    type="button"
                    onClick={openCreateCapsule}
                    className="px-3.5 py-2 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('dashboard.createCapsule')}</span>
                  </button>
                </div>
              </div>

              {visibleDrafts.length > 0 && (
                <section className="border-b border-[#E8DFD3] bg-[#DCD0E9]/10 p-4 sm:p-5">
                  <div className="mb-3">
                    <h3 className="font-serif text-base font-medium text-[#292747]">
                      {t(
                        selectedCapsuleType === 'personal'
                          ? 'drafts.personalTitle'
                          : 'drafts.groupTitle'
                      )}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64617E]">
                      {t('drafts.subtitle')}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {visibleDrafts.map((draft) => (
                      <button
                        key={draft.id}
                        type="button"
                        onClick={() => {
                          setEditingDraftId(draft.id);
                          setIsCreateCapsuleOpen(true);
                        }}
                        className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-[#DCD0E9] bg-white/80 p-3 text-left transition-colors hover:bg-white"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-serif text-sm font-medium text-[#292747]">
                            {draft.name || t('drafts.untitled')}
                          </span>
                          <span className="mt-1 block text-[10px] text-[#64617E]">
                            {t(
                              draft.capsule_type === 'personal'
                                ? 'capsule.personal'
                                : 'capsule.group'
                            )}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full bg-[#DCD0E9]/40 px-2.5 py-1 text-[10px] font-medium text-[#5B4C87]">
                          {t('drafts.continue')}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Capsules List */}
              {capsulesLoading && capsuleItems.length === 0 ? (
                <div className="py-16 text-center text-[#64617E] text-xs space-y-2">
                  <div className="w-8 h-8 rounded-full border-2 border-[#5E7A63] border-t-transparent animate-spin mx-auto" />
                  <p>{t('dashboard.checkingCapsules')}</p>
                </div>
              ) : capsuleItems.length === 0 ? (
                <div className="py-20 px-6 text-center space-y-3">
                  <div className="text-3xl select-none">⏳</div>
                  <h3 className="font-serif text-lg font-medium text-[#292747]">
                    {t('dashboard.emptyCapsulesTitle')}
                  </h3>
                  <p className="text-xs text-[#64617E] max-w-sm mx-auto leading-relaxed">
                    {t('dashboard.emptyCapsulesBody')}
                  </p>
                  <button
                    type="button"
                    onClick={openCreateCapsule}
                    className="mt-2 px-4 py-2 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('dashboard.createFirstCapsule')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:gap-4 sm:p-5 xl:grid-cols-3">
                  {capsuleItems.map((item) => (
                    <CapsuleCard
                      key={item.capsule.id}
                      item={item}
                      onOpenDetails={(id) => setSelectedCapsuleId(id)}
                    />
                  ))}

                  {capsulesPagination?.has_next && (
                    <div className="col-span-full p-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          fetchCapsules(
                            (capsulesPagination?.current_page || 1) + 1
                          )
                        }
                        disabled={capsulesLoading}
                        className="px-4 py-2 rounded-full border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 text-xs text-[#292747] font-medium transition-colors cursor-pointer"
                      >
                        {capsulesLoading
                          ? t('dashboard.loading')
                          : t('dashboard.loadMoreCapsules')}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {/* Tab 3: Admin Emoticons CRUD */}
          {activeTab === 'emoticons' && user?.is_admin && (
            <AdminEmoticonsPanel
              onEmoticonsChanged={fetchEmoticons}
              refreshKey={emoticonsRefreshKey}
              onLoadingChange={setAdminEmoticonsLoading}
            />
          )}
          {activeTab === 'settings' && <SettingsPanel />}
          {activeTab === 'profile' && <div className="flex-1" />}
        </main>

        {/* Column 3: Right Sidebar (Widgets & Trends) */}
        {activeTab !== 'settings' && activeTab !== 'profile' && <RightSidebar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          emoticons={emoticons}
          selectedMoodFilter={selectedMoodFilter}
          onSelectMoodFilter={setSelectedMoodFilter}
          capsules={capsuleItems}
          onOpenCapsuleDetails={(id) => setSelectedCapsuleId(id)}
          onOpenCreateCapsule={openCreateCapsule}
        />}
      </div>

      {/* Modals */}
      <CreateCapsuleModal
        isOpen={isCreateCapsuleOpen}
        draftId={editingDraftId}
        onClose={() => {
          setIsCreateCapsuleOpen(false);
          setEditingDraftId(null);
        }}
        defaultEmoticonId={emoticons[0]?.id ?? null}
        onSuccess={(capsuleType) => {
          setActiveTab('capsules');
          handleCapsuleTypeChange(capsuleType);
          void fetchCapsuleDrafts();
          if (activeTab === 'capsules' && selectedCapsuleType === capsuleType) {
            void fetchCapsules(1, capsuleType);
          }
        }}
      />

      <JoinCapsuleModal
        isOpen={isJoinCapsuleOpen}
        onClose={() => setIsJoinCapsuleOpen(false)}
        onSuccess={() => {
          setActiveTab('capsules');
          handleCapsuleTypeChange('group');
          if (activeTab === 'capsules' && selectedCapsuleType === 'group') {
            void fetchCapsules(1, 'group');
          }
        }}
      />

      <CapsuleDetailsModal
        capsuleId={selectedCapsuleId}
        isOpen={selectedCapsuleId !== null}
        onClose={() => setSelectedCapsuleId(null)}
        onUpdate={() => fetchCapsules()}
      />
    </div>
  );
};
