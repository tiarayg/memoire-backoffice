import React, { useState, useEffect, useRef } from 'react';
import {
  Heart,
  Share2,
  Check,
  Trash2,
  Link2,
  ExternalLink,
  Copy,
  MoreHorizontal,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ImageLightbox } from '../common/ImageLightbox';
import type { AnonymousCapsule } from '../../types';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

interface AnonymousCardProps {
  item: AnonymousCapsule;
  onDeleted?: (id: number) => void;
  onRequireAuth?: () => void;
}

function formatShortDateTime(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}.${minutes}`;
}

export const AnonymousCard: React.FC<AnonymousCardProps> = ({
  item,
  onDeleted,
  onRequireAuth,
}) => {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [likeOverride, setLikeOverride] = useState<{
    baseCount: number;
    baseLiked: boolean;
    likesCount: number;
    isLiked: boolean;
  } | null>(null);
  const [likeLoading, setLikeLoading] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useLanguageMessage();

  const shareMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const canDelete = Boolean(user && item.can_delete);
  const itemLikesCount = item.likes_count || 0;
  const itemIsLiked = Boolean(item.is_liked);
  const likeOverrideApplies =
    likeOverride?.baseLiked === itemIsLiked;
  const countOverrideApplies =
    likeOverrideApplies && likeOverride?.baseCount === itemLikesCount;
  const likesCount = countOverrideApplies
    ? likeOverride.likesCount
    : itemLikesCount;
  const isLiked = likeOverrideApplies
    ? likeOverride.isLiked
    : itemIsLiked;

  const shareUrl = `${window.location.origin}/anonymous/${item.id}`;
  const shareExcerpt =
    item.content.length > 140
      ? `${item.content.slice(0, 140).trim()}...`
      : item.content;
  const shareText = `"${shareExcerpt}" — Memoire ${t('nav.anonymousWall')}`;

  useEffect(() => {
    if (!showShareMenu && !showMoreMenu) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        showShareMenu &&
        shareMenuRef.current &&
        !shareMenuRef.current.contains(target)
      ) {
        setShowShareMenu(false);
      }
      if (
        showMoreMenu &&
        moreMenuRef.current &&
        !moreMenuRef.current.contains(target)
      ) {
        setShowMoreMenu(false);
        setConfirmDelete(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showShareMenu, showMoreMenu]);

  const handleToggleLike = async () => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (likeLoading) return;
    setLikeLoading(true);

    // Optimistic UI
    const prevLiked = isLiked;
    const prevCount = likesCount;
    const optimisticLike = !prevLiked;
    const optimisticCount = prevLiked
      ? Math.max(0, prevCount - 1)
      : prevCount + 1;
    setLikeOverride({
      baseCount: itemLikesCount,
      baseLiked: itemIsLiked,
      likesCount: optimisticCount,
      isLiked: optimisticLike,
    });

    try {
      const res = await apiRequest<{ liked: boolean; likes_count: number }>('/anonymous-capsule/like', {
        method: 'POST',
        body: JSON.stringify({
          anonymous_capsule_id: item.id,
        }),
      });

      if (res.data?.liked !== undefined) {
        setLikeOverride({
          baseCount: itemLikesCount,
          baseLiked: itemIsLiked,
          likesCount: res.data.likes_count ?? optimisticCount,
          isLiked: res.data.liked,
        });
      }
    } catch {
      setLikeOverride(null);
    } finally {
      setLikeLoading(false);
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share !== 'function') return;
    try {
      await navigator.share({
        title: `Memoire ${t('nav.anonymousWall')}`,
        text: shareText,
        url: shareUrl,
      });
      setShowShareMenu(false);
    } catch {
      // User cancelled native share sheet
    }
  };

  const socialTargets = [
    {
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
    },
    {
      label: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
    },
    {
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
    },
    {
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    },
  ];

  const handleDelete = async () => {
    if (!canDelete || deleteLoading) return;
    setDeleteLoading(true);
    setDeleteError(null);

    try {
      await apiRequest(`/anonymous-capsule/${item.id}`, {
        method: 'DELETE',
      });
      onDeleted?.(item.id);
    } catch (err: unknown) {
      setDeleteError(
        err instanceof Error ? err.message : t('story.deleteFailed')
      );
      setConfirmDelete(false);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <article className="p-4 sm:p-5 border-b border-[#E8DFD3] hover:bg-[#FAF6F0]/40 transition-colors flex gap-3.5 group">
      {/* Avatar column */}
      <div className="shrink-0">
        <div className="w-10 h-10 rounded-full bg-[#DCD0E9]/40 border border-[#DCD0E9] flex items-center justify-center text-lg select-none">
          🍃
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-medium text-xs sm:text-sm text-[#292747]">
              {t('story.anonymous')}
            </span>
            {item.created_at && (
              <span
                className="text-[11px] text-[#64617E]"
                title={new Date(item.created_at).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}
              >
                · {formatShortDateTime(item.created_at)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {item.emoticon && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] text-[#7967AA] font-medium">
                {item.emoticon.name}
              </span>
            )}

            {canDelete && (
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu((prev) => !prev);
                    setConfirmDelete(false);
                  }}
                  aria-label={t('story.options')}
                  title={t('story.optionsTitle')}
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    showMoreMenu
                      ? 'bg-[#FAF6F0] text-[#292747]'
                      : 'text-[#64617E] hover:text-[#292747] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {showMoreMenu && (
                  <div className="absolute right-0 top-full mt-1.5 w-44 rounded-2xl bg-[#FDFBF7] border border-[#E8DFD3] shadow-lg p-1.5 z-30">
                    {confirmDelete ? (
                      <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                        <p className="text-[11px] text-rose-700 font-medium text-center">
                          {t('story.confirmDelete')}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleteLoading}
                            className="flex-1 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-medium cursor-pointer disabled:opacity-50"
                          >
                            {deleteLoading ? t('story.deleting') : t('common.yesDelete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDelete(false);
                              setShowMoreMenu(false);
                            }}
                            disabled={deleteLoading}
                            className="flex-1 py-1 rounded-lg bg-white border border-[#E8DFD3] text-[11px] text-[#64617E] hover:text-[#292747] cursor-pointer"
                          >
                            {t('common.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('common.delete')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#292747]/90 leading-relaxed whitespace-pre-line mb-3 font-sans">
          {item.content}
        </p>

        {item.images && item.images.length > 0 && (
          <div className="mb-3">
            {item.images.length === 1 ? (
              <img
                src={item.images[0].img_url}
                alt={t('story.photoAlt')}
                onClick={() => setLightboxIndex(0)}
                className="block w-auto max-w-full h-auto max-h-[520px] object-cover rounded-2xl border border-[#E8DFD3] hover:opacity-95 transition-opacity cursor-pointer"
              />
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {item.images.map((img, idx) => (
                  <img
                    key={img.id}
                    src={img.img_url}
                    alt={t('story.photoAlt')}
                    onClick={() => setLightboxIndex(idx)}
                    className="w-[calc(50%-0.25rem)] h-72 shrink-0 object-cover rounded-2xl border border-[#E8DFD3] hover:opacity-95 transition-opacity cursor-pointer"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {deleteError && (
          <div className="mb-2 p-2 rounded-lg bg-red-50 border border-red-200 text-red-600 text-[11px]">
            {deleteError}
          </div>
        )}

        {/* Action bar (Like, Share Link) */}
        <div className="flex items-center pt-1 text-xs text-[#64617E]">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={likeLoading}
              className={`flex items-center gap-1.5 transition-colors cursor-pointer group/like ${
                isLiked ? 'text-rose-600' : 'hover:text-rose-600'
              }`}
            >
              <div
                className={`p-1.5 rounded-full transition-colors ${
                  isLiked ? 'bg-rose-50' : 'group-hover/like:bg-rose-50'
                }`}
              >
                <Heart
                  className={`w-4 h-4 transition-transform active:scale-125 ${
                    isLiked ? 'fill-rose-500 text-rose-500' : ''
                  }`}
                />
              </div>
              <span className="font-medium text-xs">{likesCount}</span>
            </button>

            {/* Share Menu Trigger */}
            <div className="relative" ref={shareMenuRef}>
              <button
                type="button"
                onClick={() => setShowShareMenu((prev) => !prev)}
                className={`flex items-center gap-1.5 transition-colors cursor-pointer group/share ${
                  showShareMenu ? 'text-[#7967AA]' : 'hover:text-[#7967AA]'
                }`}
                title={t('story.shareTitle')}
              >
                <div
                  className={`p-1.5 rounded-full transition-colors ${
                    showShareMenu
                      ? 'bg-[#DCD0E9]/40'
                      : 'group-hover/share:bg-[#DCD0E9]/30'
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                </div>
                <span className="text-[11px]">{t('story.share')}</span>
              </button>

              {showShareMenu && (
                <div className="absolute left-0 bottom-full mb-2 w-72 rounded-2xl bg-[#FDFBF7] border border-[#E8DFD3] shadow-xl p-3 z-30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#292747] flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#7967AA]" />
                      {t('story.shareLink')}
                    </span>
                  </div>

                  {/* Link Box + Copy */}
                  <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3]">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      onClick={(e) => e.currentTarget.select()}
                      className="flex-1 min-w-0 bg-transparent text-[11px] font-mono text-[#292747] focus:outline-none px-1"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-[#5E7A63] hover:bg-[#4E6752] text-white text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{t('common.copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t('common.copy')}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Social Links */}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {socialTargets.map((target) => (
                      <a
                        key={target.label}
                        href={target.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setShowShareMenu(false)}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#FAF6F0] border border-[#E8DFD3] text-[11px] font-medium text-[#292747] flex items-center justify-between transition-colors"
                      >
                        <span>{target.label}</span>
                        <ExternalLink className="w-3 h-3 text-[#64617E]" />
                      </a>
                    ))}
                  </div>

                  {typeof navigator !== 'undefined' &&
                    typeof navigator.share === 'function' && (
                      <button
                        type="button"
                        onClick={handleNativeShare}
                        className="w-full py-1.5 rounded-xl border border-[#DCD0E9] bg-[#DCD0E9]/20 hover:bg-[#DCD0E9]/40 text-[11px] font-medium text-[#292747] transition-colors cursor-pointer"
                      >
                        {t('story.shareOtherApps')}
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {lightboxIndex !== null && item.images && item.images.length > 0 && (
        <ImageLightbox
          images={item.images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </article>
  );
};
