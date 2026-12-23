import React, { useState } from 'react';
import { Heart, Share2, Check, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { AnonymousCapsule } from '../../types';

interface AnonymousCardProps {
  item: AnonymousCapsule;
  onDeleted?: (id: number) => void;
}

export const AnonymousCard: React.FC<AnonymousCardProps> = ({ item, onDeleted }) => {
  const { user } = useAuth();
  const [likesCount, setLikesCount] = useState(item.likes_count || 0);
  const [isLiked, setIsLiked] = useState(Boolean(item.is_liked));
  const [likeLoading, setLikeLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canDelete = Boolean(user && (item.user_id === user.id || user.is_admin));

  const handleToggleLike = async () => {
    if (!user || likeLoading) return;
    setLikeLoading(true);

    // Optimistic UI
    const prevLiked = isLiked;
    const prevCount = likesCount;
    setIsLiked(!prevLiked);
    setLikesCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);

    try {
      const res = await apiRequest<{ liked: boolean }>('/anonymous-capsule/like', {
        method: 'POST',
        body: JSON.stringify({
          user_id: user.id,
          anonymous_capsule_id: item.id,
        }),
      });

      if (res.data?.liked !== undefined) {
        setIsLiked(res.data.liked);
      }
    } catch {
      // Revert if error
      setIsLiked(prevLiked);
      setLikesCount(prevCount);
    } finally {
      setLikeLoading(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(
      `"${item.title}" - Sebuah pesan rahasia di Memoire: ${item.content}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
        err instanceof Error ? err.message : 'Gagal menghapus cerita.'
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
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-medium text-xs sm:text-sm text-[#292747]">
              An anonymous soul
            </span>
            <span className="text-[11px] text-[#64617E]">· whispered</span>
          </div>

          {item.emoticon && (
            <span className="shrink-0 text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] text-[#7967AA] font-medium">
              {item.emoticon.name}
            </span>
          )}
        </div>

        <h3 className="font-serif text-base sm:text-lg font-medium text-[#292747] leading-snug mb-1.5">
          {item.title}
        </h3>

        <p className="text-xs sm:text-sm text-[#4E4B66] leading-relaxed whitespace-pre-line mb-3 font-sans">
          {item.content}
        </p>

        {item.images && item.images.length > 0 && (
          <div
            className={`grid gap-2 mb-3 rounded-2xl overflow-hidden ${item.images.length === 1
                ? 'grid-cols-1'
                : item.images.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-2 sm:grid-cols-3'
              }`}
          >
            {item.images.map((img) => (
              <img
                key={img.id}
                src={img.img_url}
                alt="Story photo"
                onClick={() => setPreviewImage(img.img_url)}
                className="w-full h-44 object-cover rounded-xl border border-[#E8DFD3] hover:opacity-95 transition-opacity cursor-pointer"
              />
            ))}
          </div>
        )}

        {deleteError && (
          <div className="mb-2 p-2 rounded-lg bg-red-50 border border-red-200 text-red-600 text-[11px]">
            {deleteError}
          </div>
        )}

        {/* Action bar (Like, Share, Delete) */}
        <div className="flex items-center justify-between pt-1 text-xs text-[#64617E]">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={likeLoading}
              className={`flex items-center gap-1.5 transition-colors cursor-pointer group/like ${isLiked ? 'text-rose-600' : 'hover:text-rose-600'
                }`}
            >
              <div
                className={`p-1.5 rounded-full transition-colors ${isLiked ? 'bg-rose-50' : 'group-hover/like:bg-rose-50'
                  }`}
              >
                <Heart
                  className={`w-4 h-4 transition-transform active:scale-125 ${isLiked ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                />
              </div>
              <span className="font-medium text-xs">{likesCount}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex items-center gap-1.5 hover:text-[#7967AA] transition-colors cursor-pointer group/share"
              title="Salin kutipan cerita"
            >
              <div className="p-1.5 rounded-full group-hover/share:bg-[#DCD0E9]/30 transition-colors">
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </div>
              <span className="text-[11px]">{copied ? 'Tersalin' : 'Share'}</span>
            </button>
          </div>

          {canDelete && (
            <div className="flex items-center gap-1.5">
              {confirmDelete ? (
                <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
                  <span className="text-[11px] text-rose-700 font-medium">Hapus?</span>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleteLoading}
                    className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {deleteLoading ? 'Menghapus...' : 'Ya'}
                  </button>
                  <span className="text-rose-300">|</span>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleteLoading}
                    className="text-[11px] text-[#64617E] hover:text-[#292747] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="p-1.5 rounded-full text-[#64617E] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Hapus cerita anonim"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs cursor-zoom-out"
          onClick={() => setPreviewImage(null)}
        >
          <img
            src={previewImage}
            alt="Preview full"
            className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </article>
  );
};
