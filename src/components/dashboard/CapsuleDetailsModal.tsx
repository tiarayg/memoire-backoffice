import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Lock,
  Unlock,
  Key,
  Plus,
  Image as ImageIcon,
  Calendar,
  Send,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { ImageLightbox, type LightboxImageItem } from '../common/ImageLightbox';
import type { CapsuleDetailsResponse, Emoticon } from '../../types';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

interface CapsuleDetailsModalProps {
  capsuleId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  emoticons: Emoticon[];
}

export const CapsuleDetailsModal: React.FC<CapsuleDetailsModalProps> = ({
  capsuleId,
  isOpen,
  onClose,
  onUpdate,
  emoticons,
}) => {
  const { language, t } = useLanguage();
  const [data, setData] = useState<CapsuleDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useLanguageMessage();
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    index: number;
  } | null>(null);

  // New Content form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedEmoticon, setSelectedEmoticon] = useState<number | null>(
    emoticons[0]?.id ?? null
  );
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [submittingContent, setSubmittingContent] = useState(false);

  // Confirm Open form state
  const [secretKey, setSecretKey] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmMessage, setConfirmMessage] = useLanguageMessage();

  const previewsRef = useRef<string[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    previewsRef.current = imagePreviews;
  }, [imagePreviews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const activeEmoticonId =
    selectedEmoticon !== null &&
    emoticons.some((e) => e.id === selectedEmoticon)
      ? selectedEmoticon
      : (emoticons[0]?.id ?? null);

  const fetchDetails = useCallback(async () => {
    if (!capsuleId) return;
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<CapsuleDetailsResponse>(
        `/capsules/${capsuleId}/contents`
      );
      setData(res.data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('details.loadFailed')
      );
    } finally {
      setLoading(false);
    }
  }, [capsuleId, setError, t]);

  useEffect(() => {
    if (isOpen && capsuleId) {
      void Promise.resolve().then(() => {
        setShowAddForm(false);
        setConfirmMessage(null);
        setSecretKey('');
        setLightboxState(null);
        void fetchDetails();
      });
    }
  }, [isOpen, capsuleId, fetchDetails, setConfirmMessage]);

  if (!isOpen) return null;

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
      setError(t('details.maxPhotos', { max: MAX_FILES }));
      return;
    }

    const accepted = validSize.slice(0, remainingSlots);
    const messages: string[] = [];

    if (oversized.length > 0) {
      messages.push(
        t('details.skippedFiles', { count: oversized.length })
      );
    }
    if (validSize.length > remainingSlots) {
      messages.push(
        t('details.photoLimit', { max: MAX_FILES, remaining: remainingSlots })
      );
    }
    if (messages.length > 0) {
      setError(messages.join(' '));
    }

    if (accepted.length > 0) {
      const urls = accepted.map((f) => URL.createObjectURL(f));
      setImages((prev) => [...prev, ...accepted]);
      setImagePreviews((prev) => [...prev, ...urls]);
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

  const handleAddContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsuleId) return;
    if (activeEmoticonId === null) {
      setError(t('details.moodsUnavailable'));
      return;
    }
    setError(null);
    setSubmittingContent(true);

    try {
      const formData = new FormData();
      formData.append('emoticon_id', String(activeEmoticonId));
      formData.append('title', title.trim());
      formData.append('content', content.trim());
      images.forEach((img) => formData.append('images', img));

      await apiRequest(`/capsules/${capsuleId}/contents`, {
        method: 'POST',
        body: formData,
      });

      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      setTitle('');
      setContent('');
      setImages([]);
      setImagePreviews([]);
      setShowAddForm(false);
      await fetchDetails();
      onUpdate();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('details.addFailed')
      );
    } finally {
      setSubmittingContent(false);
    }
  };

  const handleConfirmOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsuleId || !secretKey.trim()) return;
    setError(null);
    setConfirming(true);

    try {
      const res = await apiRequest(`/capsules/${capsuleId}/confirm-open`, {
        method: 'POST',
        body: JSON.stringify({ secret_key: secretKey.trim() }),
      });

      setConfirmMessage(res.message);
      setSecretKey('');
      await fetchDetails();
      onUpdate();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('details.confirmFailed')
      );
    } finally {
      setConfirming(false);
    }
  };

  const isReadyToOpen =
    data?.capsule &&
    !data.capsule.is_open &&
    new Date() >= new Date(data.capsule.date_open);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292747]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FDFBF7] border border-[#E8DFD3] rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF6F0]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">
                {data?.capsule?.is_open ? '✨' : '⏳'}
              </span>
              <h2 className="font-serif text-xl font-medium text-[#292747]">
                {data?.capsule?.name || t('details.title')}
              </h2>
            </div>
            {data?.capsule?.unique_id && (
              <span className="font-mono text-xs text-[#7967AA] bg-[#DCD0E9]/30 px-2 py-0.5 rounded-md mt-1 inline-block">
                {data.capsule.unique_id}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#E8DFD3]/60 text-[#64617E] hover:text-[#292747] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Scroll Area */}
        <div className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
              {error}
            </div>
          )}

          {confirmMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{confirmMessage}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-[#64617E] text-xs">
              {t('details.loading')}
            </div>
          ) : data ? (
            <>
              {/* Capsule Info Card */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E8DFD3] space-y-2">
                {data.capsule.description && (
                  <p className="text-xs sm:text-sm text-[#292747] italic">
                    "{data.capsule.description}"
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#64617E]">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#7967AA]" />
                    {t('details.targetDate')}{' '}
                    {new Date(data.capsule.date_open).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      data.capsule.is_open
                        ? 'bg-emerald-100 text-emerald-800'
                        : isReadyToOpen && data.membership.is_confirm_to_open
                        ? 'bg-[#DCD0E9] text-[#292747]'
                        : isReadyToOpen
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-[#DCD0E9] text-[#292747]'
                    }`}
                  >
                    {data.capsule.is_open ? (
                      <>
                        <Unlock className="w-3 h-3" /> {t('capsule.open')}
                      </>
                    ) : isReadyToOpen && data.membership.is_confirm_to_open ? (
                      <>
                        <Clock className="w-3 h-3" /> {t('details.waitingOthers')}
                      </>
                    ) : isReadyToOpen ? (
                      <>
                        <Key className="w-3 h-3" /> {t('capsule.ready')}
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" /> {t('details.stillSealed')}
                      </>
                    )}
                  </span>
                </div>
              </div>

              {/* Status Sealed Warning or Open Celebration */}
              {!data.capsule.is_open ? (
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs leading-relaxed flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">{t('details.sealedTitle')}</p>
                    <p className="text-amber-800/80 mt-0.5">
                      {t('details.sealedBody')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-xs leading-relaxed flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <p>
                    {t('details.openCelebration')}
                  </p>
                </div>
              )}

              {/* Confirm Open Section or Waiting Banner */}
              {isReadyToOpen && !data.membership.is_confirm_to_open && (
                <div className="p-4 rounded-2xl bg-[#DCD0E9]/30 border border-[#7967AA]/40 space-y-3">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-[#7967AA]" />
                    <h4 className="text-xs font-semibold text-[#292747]">
                      {t('details.confirmTitle')}
                    </h4>
                  </div>
                  <p className="text-[11px] text-[#64617E]">
                    {t('details.confirmBody')}
                  </p>
                  <form onSubmit={handleConfirmOpen} className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder={t('details.secretPlaceholder')}
                      value={secretKey}
                      onChange={(e) => setSecretKey(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] focus:outline-none focus:border-[#7967AA]"
                    />
                    <button
                      type="submit"
                      disabled={confirming}
                      className="px-4 py-2 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {confirming ? t('details.processing') : t('details.confirmOpen')}
                    </button>
                  </form>
                </div>
              )}

              {isReadyToOpen && data.membership.is_confirm_to_open && (
                <div className="p-3.5 rounded-2xl bg-[#DCD0E9]/30 border border-[#7967AA]/40 text-[#292747] text-xs leading-relaxed flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#7967AA] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">{t('details.confirmRecorded')}</p>
                    <p className="text-[#64617E] mt-0.5">
                      {t('details.waitingMembers')}
                    </p>
                  </div>
                </div>
              )}

              {/* Action Button: Add Memory */}
              <div className="flex items-center justify-between pt-2">
                <h3 className="font-serif text-base font-medium text-[#292747] flex items-center gap-1.5">
                  <span>{t('details.memoriesInside')}</span>
                  <span className="text-xs font-sans text-[#64617E]">
                    ({data.contents.length})
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="px-3 py-1.5 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAddForm ? t('details.closeForm') : t('details.depositMemory')}
                </button>
              </div>

              {/* Form Add Memory */}
              {showAddForm && (
                <form
                  onSubmit={handleAddContent}
                  className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E8DFD3] space-y-3.5 animate-in fade-in duration-200"
                >
                  <h4 className="text-xs font-semibold text-[#292747]">
                    {t('details.saveToCapsule')}
                  </h4>

                  {/* Mood Selector */}
                  <div>
                    <label className="block text-[11px] font-medium text-[#64617E] mb-1.5">
                      {t('details.chooseMood')}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {emoticons.map((em) => (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => setSelectedEmoticon(em.id)}
                          className={`px-2.5 py-1 rounded-full text-xs transition-colors cursor-pointer ${
                            activeEmoticonId === em.id
                              ? 'bg-[#7967AA] text-white'
                              : 'bg-white border border-[#E8DFD3] text-[#292747] hover:bg-[#FAF6F0]'
                          }`}
                        >
                          {em.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      required
                      maxLength={255}
                      placeholder={t('details.titlePlaceholder')}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
                    />
                  </div>

                  <div>
                    <textarea
                      required
                      rows={3}
                      placeholder={t('details.contentPlaceholder')}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] resize-none"
                    />
                  </div>

                  {/* Image Attachment */}
                  <div>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleImageChange}
                    />
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      disabled={submittingContent || images.length >= MAX_FILES}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E8DFD3] bg-white text-xs text-[#64617E] hover:text-[#292747] cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>
                        {t('details.attachPhotos', { max: MAX_FILES, count: images.length })}
                      </span>
                    </button>

                    {imagePreviews.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {imagePreviews.map((src, i) => (
                          <div key={src} className="relative">
                            <img
                              src={src}
                              alt={t('composer.preview')}
                              className="w-14 h-14 object-cover rounded-lg border border-[#E8DFD3]"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(i)}
                              className="absolute -top-1.5 -right-1.5 bg-black/70 hover:bg-black text-white p-0.5 rounded-full transition-colors cursor-pointer"
                              title={t('details.removeAttachment')}
                              aria-label={t('details.removeAttachment')}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1.5 rounded-xl text-xs text-[#64617E] hover:bg-[#E8DFD3]/60 cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={submittingContent || activeEmoticonId === null}
                      className="px-4 py-1.5 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3 h-3" />
                      {submittingContent ? t('details.saving') : t('details.saveMemory')}
                    </button>
                  </div>
                </form>
              )}

              {/* Contents List */}
              {data.contents.length === 0 ? (
                <div className="py-8 text-center text-[#64617E] text-xs bg-[#FAF6F0]/60 rounded-2xl border border-dashed border-[#E8DFD3]">
                  {t('details.emptyMemories')}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {data.contents.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-white border border-[#E8DFD3] shadow-2xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#292747]">
                          {item.author?.name || t('details.member')}
                        </span>
                        {item.emoticon && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] text-[#64617E]">
                            {item.emoticon.name}
                          </span>
                        )}
                      </div>
                      <h4 className="font-serif text-sm sm:text-base font-medium text-[#292747]">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#4E4B66] whitespace-pre-line leading-relaxed">
                        {item.content}
                      </p>

                      {item.images && item.images.length > 0 && (
                        <div className="pt-2">
                          {item.images.length === 1 ? (
                            <img
                              src={item.images[0].img_url}
                              alt={t('details.memoryAttachment')}
                              onClick={() =>
                                setLightboxState({
                                  images: item.images!,
                                  index: 0,
                                })
                              }
                              className="block w-auto max-w-full h-auto max-h-[420px] object-cover rounded-xl border border-[#E8DFD3] hover:opacity-95 transition-opacity cursor-pointer"
                            />
                          ) : (
                            <div className="flex gap-2 overflow-x-auto pb-1">
                              {item.images.map((img, idx) => (
                                <img
                                  key={img.id}
                                  src={img.img_url}
                                  alt={t('details.memoryAttachment')}
                                  onClick={() =>
                                    setLightboxState({
                                      images: item.images!,
                                      index: idx,
                                    })
                                  }
                                  className="w-[calc(50%-0.25rem)] h-56 shrink-0 object-cover rounded-xl border border-[#E8DFD3] hover:opacity-95 transition-opacity cursor-pointer"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxState && (
        <ImageLightbox
          images={lightboxState.images}
          initialIndex={lightboxState.index}
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
};
