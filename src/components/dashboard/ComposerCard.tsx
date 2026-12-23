import React, { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon, Smile, X, Send } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { AnonymousCapsule, Emoticon } from '../../types';

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

interface ComposerCardProps {
  emoticons: Emoticon[];
  onPostSuccess: (created?: AnonymousCapsule) => void;
  onRequestCreateCapsule: () => void;
}

export const ComposerCard: React.FC<ComposerCardProps> = ({
  emoticons,
  onPostSuccess,
  onRequestCreateCapsule,
}) => {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedEmoticonId, setSelectedEmoticonId] = useState<number | null>(
    emoticons[0]?.id ?? null
  );
  const [showEmoticonPicker, setShowEmoticonPicker] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewsRef = useRef<string[]>([]);

  useEffect(() => {
    previewsRef.current = imagePreviews;
  }, [imagePreviews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Pastikan emoticon terpilih selalu valid terhadap daftar emoticon terbaru dari server
  const activeEmoticonId =
    selectedEmoticonId !== null &&
    emoticons.some((e) => e.id === selectedEmoticonId)
      ? selectedEmoticonId
      : (emoticons[0]?.id ?? null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    e.target.value = '';
    setError(null);

    const oversized = incoming.filter((f) => f.size > MAX_FILE_SIZE_BYTES);
    const validSize = incoming.filter((f) => f.size <= MAX_FILE_SIZE_BYTES);

    const remainingSlots = MAX_FILES - images.length;
    if (remainingSlots <= 0) {
      setError(`Maksimal ${MAX_FILES} foto per cerita.`);
      return;
    }

    const accepted = validSize.slice(0, remainingSlots);
    const messages: string[] = [];

    if (oversized.length > 0) {
      messages.push(
        `${oversized.length} file dilewati karena ukurannya melebihi 10 MB.`
      );
    }
    if (validSize.length > remainingSlots) {
      messages.push(
        `Maksimal ${MAX_FILES} foto per cerita; hanya ${remainingSlots} foto tambahan yang dilampirkan.`
      );
    }
    if (messages.length > 0) {
      setError(messages.join(' '));
    }

    if (accepted.length > 0) {
      const newUrls = accepted.map((file) => URL.createObjectURL(file));
      setImages((prev) => [...prev, ...accepted]);
      setImagePreviews((prev) => [...prev, ...newUrls]);
    }
  };

  const removeImage = (index: number) => {
    const targetUrl = imagePreviews[index];
    if (targetUrl) {
      URL.revokeObjectURL(targetUrl);
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !title.trim() || !user) return;
    if (activeEmoticonId === null) {
      setError('Daftar mood belum tersedia. Muat ulang halaman atau hubungi admin.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('user_id', String(user.id));
      formData.append('emoticon_id', String(activeEmoticonId));
      formData.append('title', title.trim());
      formData.append('content', content.trim());
      images.forEach((img) => formData.append('images', img));

      const res = await apiRequest<AnonymousCapsule>('/anonymous-capsule', {
        method: 'POST',
        body: formData,
      });

      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setTitle('');
      setContent('');
      setImages([]);
      setImagePreviews([]);
      setShowEmoticonPicker(false);
      onPostSuccess(
        res.data ? { ...res.data, is_liked: false } : undefined
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim cerita ke dinding anonim.'
      );
    } finally {
      setLoading(false);
    }
  };

  const currentEmoticon = emoticons.find((e) => e.id === activeEmoticonId);

  return (
    <div className="p-4 sm:p-5 border-b border-[#E8DFD3] bg-[#FDFBF7]">
      {error && (
        <div className="mb-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-3">
        {/* Avatar */}
        <div className="shrink-0">
          <div className="w-10 h-10 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] flex items-center justify-center text-[#7967AA] font-serif font-medium text-base shadow-2xs">
            {user?.name?.charAt(0).toUpperCase() || 'M'}
          </div>
        </div>

        {/* Input area */}
        <div className="flex-1 space-y-2.5">
          {/* Title Input */}
          <input
            type="text"
            required
            maxLength={255}
            placeholder="Judul unek-unek atau memori hari ini..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl bg-transparent border-b border-transparent hover:border-[#E8DFD3] focus:border-[#7967AA] text-sm sm:text-base font-serif font-medium text-[#292747] placeholder:font-sans placeholder:text-xs placeholder:text-[#64617E]/60 focus:outline-none transition-colors"
          />

          {/* Textarea */}
          <textarea
            required
            rows={3}
            placeholder="Bisikkan ceritamu ke dinding anonim... (identitasmu tetap rahasia)"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF6F0]/60 border border-[#E8DFD3]/70 focus:border-[#7967AA] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none resize-none transition-colors"
          />

          {/* Selected Mood Chip / Selector */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowEmoticonPicker(!showEmoticonPicker)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] hover:border-[#7967AA] text-xs text-[#292747] transition-colors cursor-pointer"
            >
              <Smile className="w-3.5 h-3.5 text-[#7967AA]" />
              <span>Mood: {currentEmoticon?.name || 'Pilih Mood'}</span>
            </button>

            {showEmoticonPicker && (
              <div className="w-full flex flex-wrap gap-1.5 p-2 rounded-2xl bg-[#FAF6F0] border border-[#E8DFD3] animate-in fade-in duration-150">
                {emoticons.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => {
                      setSelectedEmoticonId(em.id);
                      setShowEmoticonPicker(false);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                      activeEmoticonId === em.id
                        ? 'bg-[#7967AA] text-white font-medium'
                        : 'bg-white border border-[#E8DFD3] text-[#292747] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    {em.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Image Previews */}
          {imagePreviews.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {imagePreviews.map((url, i) => (
                <div key={url} className="relative group">
                  <img
                    src={url}
                    alt="preview"
                    className="w-16 h-16 object-cover rounded-xl border border-[#E8DFD3]"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -top-1.5 -right-1.5 bg-black/70 hover:bg-black text-white p-1 rounded-full transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Bar: Action Buttons & Post Button */}
          <div className="flex items-center justify-between pt-2 border-t border-[#E8DFD3]/60">
            <div className="flex items-center gap-1.5 text-[#64617E]">
              <label
                className="p-2 rounded-full hover:bg-[#FAF6F0] hover:text-[#292747] transition-colors cursor-pointer flex items-center gap-1"
                title="Lampirkan foto (maks. 5 file, 10MB/file)"
              >
                <ImageIcon className="w-4 h-4 text-[#7967AA]" />
                {images.length > 0 && (
                  <span className="text-[11px] font-medium text-[#7967AA]">
                    {images.length}/{MAX_FILES}
                  </span>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageChange}
                />
              </label>

              {/* Time Capsule Shortcut */}
              <button
                type="button"
                onClick={onRequestCreateCapsule}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] text-[#64617E] hover:text-[#292747] hover:bg-[#FAF6F0] border border-transparent hover:border-[#E8DFD3] transition-colors cursor-pointer"
                title="Atau buat Time Capsule tersegel bersama teman"
              >
                <span>⏳ Buat Time Capsule</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={
                loading || !title.trim() || !content.trim() || activeEmoticonId === null
              }
              className="px-4 py-2 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-40 disabled:pointer-events-none cursor-pointer active:scale-98"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? 'Mengirim...' : 'Bisikkan ke Wall'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
