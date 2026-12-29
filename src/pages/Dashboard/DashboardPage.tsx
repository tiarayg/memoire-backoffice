import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  RotateCw,
  Plus,
  KeyRound,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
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
import type {
  AnonymousCapsule,
  CapsuleItem,
  Emoticon,
  Pagination,
} from '../../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  // Navigation tab: 'wall' (Anonymous Wall) | 'capsules' (Time Capsules) | 'emoticons' (Admin CRUD)
  const [activeTab, setActiveTab] = useState<DashboardTab>('wall');

  // Search & Mood filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<number | null>(null);

  // Data states
  const [emoticons, setEmoticons] = useState<Emoticon[]>([]);
  const [anonymousItems, setAnonymousItems] = useState<AnonymousCapsule[]>([]);
  const [capsuleItems, setCapsuleItems] = useState<CapsuleItem[]>([]);
  const [wallLoading, setWallLoading] = useState(false);
  const [capsulesLoading, setCapsulesLoading] = useState(false);
  const [adminEmoticonsLoading, setAdminEmoticonsLoading] = useState(false);
  const [emoticonsRefreshKey, setEmoticonsRefreshKey] = useState(0);
  const [wallPagination, setWallPagination] = useState<Pagination | null>(null);
  const [capsulesPagination, setCapsulesPagination] = useState<Pagination | null>(null);
  const [wallVersion, setWallVersion] = useState(0);
  const wallSeedRef = useRef<string>('');

  // Modals state
  const [isCreateCapsuleOpen, setIsCreateCapsuleOpen] = useState(false);
  const [isJoinCapsuleOpen, setIsJoinCapsuleOpen] = useState(false);
  const [selectedCapsuleId, setSelectedCapsuleId] = useState<number | null>(null);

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

  // 2. Fetch Anonymous Wall feed (server-side search, mood filter & seeded random pagination)
  const fetchAnonymousWall = useCallback(
    async (
      page = 1,
      opts?: { search?: string; emoticonId?: number | null; newSeed?: boolean }
    ) => {
      await Promise.resolve();
      if (!wallSeedRef.current || opts?.newSeed) {
        wallSeedRef.current = Math.random().toString(36).slice(2, 10);
      }

      const activeSearch = opts?.search ?? debouncedSearch;
      const activeMood =
        opts?.emoticonId !== undefined ? opts.emoticonId : selectedMoodFilter;

      setWallLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
          seed: wallSeedRef.current,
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
        console.error('Failed to load anonymous capsules:', err);
      } finally {
        setWallLoading(false);
      }
    },
    [debouncedSearch, selectedMoodFilter]
  );

  // 3. Fetch Time Capsules (server-side search & pagination)
  const fetchCapsules = useCallback(
    async (page = 1) => {
      await Promise.resolve();
      setCapsulesLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
        });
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
    [debouncedSearch]
  );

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

  useEffect(() => {
    void Promise.resolve().then(() => {
      void fetchCapsules(1);
    });
  }, [fetchCapsules]);

  // Refresh handler
  const handleRefresh = () => {
    if (activeTab === 'wall') {
      void fetchAnonymousWall(1, { newSeed: true });
    } else if (activeTab === 'capsules') {
      void fetchCapsules();
    } else {
      setEmoticonsRefreshKey((k) => k + 1);
    }
  };

  const handleAnonymousPostSuccess = (created?: AnonymousCapsule) => {
    if (!created) {
      void fetchAnonymousWall(1, { newSeed: true });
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
          onOpenCreateCapsule={() => setIsCreateCapsuleOpen(true)}
          onOpenJoinCapsule={() => setIsJoinCapsuleOpen(true)}
        />

        {/* Column 2: Center Feed Stream */}
        <main className="flex-1 min-w-0 min-h-screen border-r border-[#E8DFD3] bg-[#FDFBF7] flex flex-col">
          {/* Sticky Feed Header */}
          <header className="sticky top-0 z-20 backdrop-blur-md bg-[#FDFBF7]/90 border-b border-[#E8DFD3] select-none">
            <div className="px-4 py-3.5 flex items-center justify-between">
              <div>
                <h1 className="font-serif text-xl sm:text-2xl font-medium tracking-wide text-[#292747]">
                  {activeTab === 'wall'
                    ? 'Anonymous Wall'
                    : activeTab === 'capsules'
                    ? 'Time Capsules'
                    : 'Manage Moods'}
                </h1>
                <p className="text-[11px] text-[#64617E]">
                  {activeTab === 'wall'
                    ? 'Unsaid thoughts whispered to the world'
                    : activeTab === 'capsules'
                    ? 'Personal and shared sealed vaults'
                    : 'Admin panel for Memoire mood & emoticon options'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                title="Refresh Stream"
                className="p-2 rounded-full hover:bg-[#FAF6F0] text-[#64617E] hover:text-[#292747] transition-all cursor-pointer active:rotate-180"
              >
                <RotateCw
                  className={`w-4 h-4 ${
                    wallLoading || capsulesLoading || adminEmoticonsLoading
                      ? 'animate-spin'
                      : ''
                  }`}
                />
              </button>
            </div>

            {/* Segmented Tabs (Twitter "For you" / "Following" style) */}
            <div className="flex border-t border-[#E8DFD3]/60">
              <button
                type="button"
                onClick={() => setActiveTab('wall')}
                className={`flex-1 py-3 text-center text-xs sm:text-sm font-medium transition-colors relative cursor-pointer ${
                  activeTab === 'wall'
                    ? 'text-[#292747] font-semibold'
                    : 'text-[#64617E] hover:bg-[#FAF6F0]'
                }`}
              >
                <span>Anonymous Wall</span>
                {activeTab === 'wall' && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[#5E7A63] rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('capsules')}
                className={`flex-1 py-3 text-center text-xs sm:text-sm font-medium transition-colors relative cursor-pointer ${
                  activeTab === 'capsules'
                    ? 'text-[#292747] font-semibold'
                    : 'text-[#64617E] hover:bg-[#FAF6F0]'
                }`}
              >
                <span>
                  My Capsules ({capsulesPagination?.total ?? capsuleItems.length})
                </span>
                {activeTab === 'capsules' && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[#5E7A63] rounded-full" />
                )}
              </button>

              {user?.is_admin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('emoticons')}
                  className={`flex-1 py-3 text-center text-xs sm:text-sm font-medium transition-colors relative cursor-pointer ${
                    activeTab === 'emoticons'
                      ? 'text-[#292747] font-semibold'
                      : 'text-[#64617E] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <span>Manage Moods</span>
                  {activeTab === 'emoticons' && (
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[#5E7A63] rounded-full" />
                  )}
                </button>
              )}
            </div>
          </header>

          {/* Active Filter Bar (if searching or filtering mood) */}
          {(searchQuery.trim() || selectedMoodFilter !== null) && (
            <div className="px-4 py-2 bg-[#FAF6F0] border-b border-[#E8DFD3] flex items-center justify-between text-xs text-[#64617E]">
              <div className="flex items-center gap-2 truncate">
                <span className="font-medium text-[#292747]">Filter aktif:</span>
                {searchQuery && (
                  <span className="bg-white border border-[#E8DFD3] px-2 py-0.5 rounded-md truncate">
                    Pencarian: "{searchQuery}"
                  </span>
                )}
                {selectedMoodFilter && (
                  <span className="bg-[#DCD0E9]/40 border border-[#DCD0E9] px-2 py-0.5 rounded-md">
                    Mood: {emoticons.find((e) => e.id === selectedMoodFilter)?.name}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedMoodFilter(null);
                }}
                className="text-[11px] text-[#7967AA] hover:underline shrink-0 ml-2 cursor-pointer"
              >
                Reset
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
                onRequestCreateCapsule={() => setIsCreateCapsuleOpen(true)}
              />

              {/* Feed Items */}
              {wallLoading && anonymousItems.length === 0 ? (
                <div className="py-16 text-center text-[#64617E] text-xs space-y-2">
                  <div className="w-8 h-8 rounded-full border-2 border-[#5E7A63] border-t-transparent animate-spin mx-auto" />
                  <p>Memuat bisikan cerita...</p>
                </div>
              ) : anonymousItems.length === 0 ? (
                <div className="py-20 px-6 text-center space-y-3">
                  <div className="text-3xl select-none">🍃</div>
                  <h3 className="font-serif text-lg font-medium text-[#292747]">
                    Dinding Masih Sepi
                  </h3>
                  <p className="text-xs text-[#64617E] max-w-sm mx-auto leading-relaxed">
                    Belum ada bisikan memori untuk kategori ini. Tulis cerita atau refleksi pertamamu di kotak atas!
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
                        {wallLoading ? 'Memuat...' : 'Muat Lebih Banyak Cerita'}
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
                    Simpan Kenangan Bersama
                  </h3>
                  <p className="text-xs text-[#64617E] mt-0.5">
                    Buat kapsul waktu terkunci bersama sahabat, atau bergabung ke kapsul yang ada.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsJoinCapsuleOpen(true)}
                    className="px-3.5 py-2 rounded-xl border border-[#E8DFD3] bg-white hover:bg-[#FAF6F0] text-xs font-medium text-[#292747] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#7967AA]" />
                    <span>Join Kapsul</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateCapsuleOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat Kapsul</span>
                  </button>
                </div>
              </div>

              {/* Capsules List */}
              {capsulesLoading && capsuleItems.length === 0 ? (
                <div className="py-16 text-center text-[#64617E] text-xs space-y-2">
                  <div className="w-8 h-8 rounded-full border-2 border-[#5E7A63] border-t-transparent animate-spin mx-auto" />
                  <p>Memeriksa kapsul kenanganmu...</p>
                </div>
              ) : capsuleItems.length === 0 ? (
                <div className="py-20 px-6 text-center space-y-3">
                  <div className="text-3xl select-none">⏳</div>
                  <h3 className="font-serif text-lg font-medium text-[#292747]">
                    Belum Ada Time Capsule
                  </h3>
                  <p className="text-xs text-[#64617E] max-w-sm mx-auto leading-relaxed">
                    Kamu belum memiliki atau mengikuti kapsul waktu. Mulai buat kapsul kenangan untuk masa depan bersama orang terdekat!
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCreateCapsuleOpen(true)}
                    className="mt-2 px-4 py-2 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Buat Kapsul Pertama
                  </button>
                </div>
              ) : (
                <div>
                  {capsuleItems.map((item) => (
                    <CapsuleCard
                      key={item.capsule.id}
                      item={item}
                      onOpenDetails={(id) => setSelectedCapsuleId(id)}
                    />
                  ))}

                  {capsulesPagination?.has_next && (
                    <div className="p-4 text-center">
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
                          ? 'Memuat...'
                          : 'Muat Lebih Banyak Kapsul'}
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
        </main>

        {/* Column 3: Right Sidebar (Widgets & Trends) */}
        <RightSidebar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          emoticons={emoticons}
          selectedMoodFilter={selectedMoodFilter}
          onSelectMoodFilter={setSelectedMoodFilter}
          capsules={capsuleItems}
          onOpenCapsuleDetails={(id) => setSelectedCapsuleId(id)}
          onOpenCreateCapsule={() => setIsCreateCapsuleOpen(true)}
        />
      </div>

      {/* Modals */}
      <CreateCapsuleModal
        isOpen={isCreateCapsuleOpen}
        onClose={() => setIsCreateCapsuleOpen(false)}
        onSuccess={() => {
          fetchCapsules();
          setActiveTab('capsules');
        }}
      />

      <JoinCapsuleModal
        isOpen={isJoinCapsuleOpen}
        onClose={() => setIsJoinCapsuleOpen(false)}
        onSuccess={() => {
          fetchCapsules();
          setActiveTab('capsules');
        }}
      />

      <CapsuleDetailsModal
        capsuleId={selectedCapsuleId}
        isOpen={selectedCapsuleId !== null}
        onClose={() => setSelectedCapsuleId(null)}
        onUpdate={() => fetchCapsules()}
        emoticons={emoticons}
      />
    </div>
  );
};
