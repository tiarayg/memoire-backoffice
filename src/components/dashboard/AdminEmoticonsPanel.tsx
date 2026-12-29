import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Smile,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import type { Emoticon, Pagination } from '../../types';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

interface AdminEmoticonsPanelProps {
  onEmoticonsChanged?: () => void;
  refreshKey?: number;
  onLoadingChange?: (loading: boolean) => void;
}

export const AdminEmoticonsPanel: React.FC<AdminEmoticonsPanelProps> = ({
  onEmoticonsChanged,
  refreshKey = 0,
  onLoadingChange,
}) => {
  const { t } = useLanguage();
  const [items, setItems] = useState<Emoticon[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useLanguageMessage();
  const [feedback, setFeedback] = useLanguageMessage();

  // Create state
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchEmoticons = useCallback(
    async (targetPage: number, searchTerm: string) => {
      await Promise.resolve();
      setLoading(true);
      onLoadingChange?.(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: '10',
        });
        if (searchTerm.trim()) {
          params.set('search', searchTerm.trim());
        }
        const res = await apiRequest<{
          items: Emoticon[];
          pagination: Pagination;
        }>(`/emoticons?${params.toString()}`);
        setItems(res.data?.items || []);
        setPagination(res.data?.pagination || null);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : t('admin.loadFailed')
        );
      } finally {
        setLoading(false);
        onLoadingChange?.(false);
      }
    },
    [onLoadingChange, setError, t]
  );

  useEffect(() => {
    void Promise.resolve().then(() => {
      void fetchEmoticons(page, appliedSearch);
    });
  }, [page, appliedSearch, refreshKey, fetchEmoticons]);

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (page === 1 && trimmed === appliedSearch) {
      void fetchEmoticons(1, trimmed);
      return;
    }
    setPage(1);
    setAppliedSearch(trimmed);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setPage(1);
    setAppliedSearch('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setError(null);
    setCreating(true);
    try {
      await apiRequest<Emoticon>('/emoticons', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim() }),
      });
      setNewName('');
      showTempFeedback(t('admin.addSuccess'));
      if (page !== 1) {
        setPage(1);
      } else {
        await fetchEmoticons(1, appliedSearch);
      }
      onEmoticonsChanged?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('admin.addFailed')
      );
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (em: Emoticon) => {
    setEditingId(em.id);
    setEditingName(em.name);
    setConfirmDeleteId(null);
    setError(null);
  };

  const handleSaveEdit = async (id: number) => {
    if (!editingName.trim() || savingEdit) return;
    setError(null);
    setSavingEdit(true);
    try {
      await apiRequest<Emoticon>(`/emoticons/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editingName.trim() }),
      });
      setEditingId(null);
      setEditingName('');
      showTempFeedback(t('admin.updateSuccess'));
      await fetchEmoticons(page, appliedSearch);
      onEmoticonsChanged?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('admin.updateFailed')
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (deletingId !== null) return;
    setError(null);
    setDeletingId(id);
    try {
      await apiRequest(`/emoticons/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      showTempFeedback(t('admin.deleteSuccess'));
      if (items.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await fetchEmoticons(page, appliedSearch);
      }
      onEmoticonsChanged?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('admin.deleteFailed')
      );
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="divide-y divide-[#E8DFD3]">
      {/* Add Emoticon Form */}
      <div className="p-4 sm:p-5 bg-[#FAF6F0]/60 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-base font-medium text-[#292747] flex items-center gap-1.5">
              <Smile className="w-4 h-4 text-[#7967AA]" />
              <span>{t('admin.addMood')}</span>
            </h3>
            <p className="text-xs text-[#64617E] mt-0.5">
              {t('admin.description')}
            </p>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#DCD0E9]/50 text-[#292747]">
            {t('admin.only')}
          </span>
        </div>

        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            type="text"
            required
            placeholder={t('admin.example')}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
          />
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? t('admin.adding') : t('common.add')}</span>
          </button>
        </form>

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
            {error}
          </div>
        )}
        {feedback && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
            {feedback}
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="p-4 sm:px-5 bg-[#FDFBF7]">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64617E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={t('admin.searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
            />
            {(searchInput || appliedSearch) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64617E] hover:text-[#292747] cursor-pointer"
                title={t('admin.resetSearch')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/50 text-xs font-medium text-[#292747] cursor-pointer"
          >
            {t('common.search')}
          </button>
        </form>
      </div>

      {/* List */}
      {loading && items.length === 0 ? (
        <div className="py-16 text-center text-[#64617E] text-xs space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#5E7A63] border-t-transparent animate-spin mx-auto" />
          <p>{t('admin.loading')}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center text-[#64617E] text-xs">
          {t('admin.empty')}
        </div>
      ) : (
        <div className="divide-y divide-[#E8DFD3]/70">
          {items.map((em) => (
            <div
              key={em.id}
              className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF6F0]/40 transition-colors"
            >
              {editingId === em.id ? (
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#7967AA] text-xs sm:text-sm text-[#292747] focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(em.id)}
                    disabled={savingEdit || !editingName.trim()}
                    className="p-2 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white cursor-pointer disabled:opacity-50"
                    title={t('common.save')}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setEditingName('');
                    }}
                    className="p-2 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] text-[#64617E] hover:text-[#292747] cursor-pointer"
                    title={t('common.cancel')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-mono text-[#64617E] bg-[#FAF6F0] border border-[#E8DFD3] px-2 py-0.5 rounded-md">
                      #{em.id}
                    </span>
                    <span className="text-sm font-medium text-[#292747] truncate">
                      {em.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {confirmDeleteId === em.id ? (
                      <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
                        <span className="text-[11px] text-rose-700 font-medium">
                          {t('admin.deletePrompt')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(em.id)}
                          disabled={deletingId === em.id}
                          className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === em.id ? '...' : t('common.yes')}
                        </button>
                        <span className="text-rose-300">|</span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[11px] text-[#64617E] hover:text-[#292747] cursor-pointer"
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(em)}
                          className="p-1.5 rounded-full text-[#64617E] hover:text-[#7967AA] hover:bg-[#DCD0E9]/30 transition-colors cursor-pointer"
                          title={t('admin.editTitle')}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(em.id);
                            setEditingId(null);
                          }}
                          className="p-1.5 rounded-full text-[#64617E] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title={t('admin.deleteTitle')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.total_pages > 1 && (
        <div className="px-4 sm:px-5 py-3 bg-[#FAF6F0]/40 flex items-center justify-between text-xs text-[#64617E]">
          <span>
            {t('admin.page', { current: pagination.current_page, total: pagination.total_pages, count: pagination.total })}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!pagination.has_prev}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[#E8DFD3] bg-white hover:bg-[#FAF6F0] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!pagination.has_next}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-[#E8DFD3] bg-white hover:bg-[#FAF6F0] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
