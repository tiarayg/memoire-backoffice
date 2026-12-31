import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Lock,
  Key,
  Calendar,
  Sparkles,
  Feather,
  ArrowLeft,
  Eye,
  EyeOff,
  Image as ImageIcon,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

interface CreateCapsuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (capsuleType: CapsuleType) => void;
  defaultEmoticonId: number | null;
  draftId?: number | null;
}

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
type CapsuleType = 'personal' | 'group';

export const CreateCapsuleModal: React.FC<CreateCapsuleModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultEmoticonId,
  draftId = null,
}) => {
  const { language, t } = useLanguage();
  const [capsuleType, setCapsuleType] = useState<CapsuleType | null>(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [description, setDescription] = useState('');
  const [signature, setSignature] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImageCount, setExistingImageCount] = useState(0);
  const [dateOpen, setDateOpen] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useLanguageMessage();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef<string[]>([]);

  useEffect(() => {
    previewsRef.current = imagePreviews;
  }, [imagePreviews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !draftId) return;
    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setLoading(true);
      setError(null);
      try {
        const { data } = await apiRequest<{
          capsule: {
            capsule_type: CapsuleType;
            name: string;
            description: string | null;
            date_open: string | null;
          };
          contents: Array<{ images?: Array<{ id: number }> }>;
        }>(`/capsules/drafts/${draftId}`);
        if (!active) return;
        setCapsuleType(data.capsule.capsule_type);
        setName(data.capsule.name || '');
        setDescription(data.capsule.description || '');
        const openingDate = data.capsule.date_open
          ? new Date(data.capsule.date_open)
          : null;
        setDateOpen(
          !openingDate || Number.isNaN(openingDate.getTime())
            ? ''
            : new Date(
                openingDate.getTime() -
                  openingDate.getTimezoneOffset() * 60_000
              )
                .toISOString()
                .slice(0, 16)
        );
        setExistingImageCount(
          data.contents.reduce(
            (total, content) => total + (content.images?.length || 0),
            0
          )
        );
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : t('create.failed'));
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [draftId, isOpen, setError, t]);

  const previewDate = dateOpen ? new Date(dateOpen) : null;
  const hasValidPreviewDate = previewDate && !Number.isNaN(previewDate.getTime());
  const dateLocale = language === 'id' ? 'id-ID' : 'en-US';
  const previewDateLabel = hasValidPreviewDate
    ? previewDate.toLocaleDateString(dateLocale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : t('create.previewDateUnset');
  const previewTimeLabel = hasValidPreviewDate
    ? previewDate.toLocaleTimeString(dateLocale, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;
  const isFormValid =
    capsuleType !== null &&
    name.trim().length > 0 &&
    (capsuleType === 'personal' || password.trim().length >= 4) &&
    Boolean(hasValidPreviewDate) &&
    (capsuleType === 'personal' || secretKey.trim().length > 0) &&
    (images.length + existingImageCount === 0 ||
      (description.trim().length > 0 && defaultEmoticonId !== null));

  if (!isOpen) return null;

  const closeModal = () => {
    imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    previewsRef.current = [];
    setCapsuleType(null);
    setName('');
    setPassword('');
    setDescription('');
    setSignature('');
    setImages([]);
    setImagePreviews([]);
    setExistingImageCount(0);
    setDateOpen('');
    setSecretKey('');
    setShowPassword(false);
    setError(null);
    onClose();
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.currentTarget.files;
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    e.currentTarget.value = '';
    setError(null);

    const oversized = incoming.filter((file) => file.size > MAX_FILE_SIZE_BYTES);
    const validSize = incoming.filter((file) => file.size <= MAX_FILE_SIZE_BYTES);
    const remainingSlots = MAX_FILES - images.length - existingImageCount;

    if (remainingSlots <= 0) {
      setError(t('details.maxPhotos', { max: MAX_FILES }));
      return;
    }

    const accepted = validSize.slice(0, remainingSlots);
    const messages: string[] = [];

    if (oversized.length > 0) {
      messages.push(t('details.skippedFiles', { count: oversized.length }));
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
      const urls = accepted.map((file) => URL.createObjectURL(file));
      setImages((previous) => [...previous, ...accepted]);
      setImagePreviews((previous) => [...previous, ...urls]);
    }
  };

  const removeImage = (index: number) => {
    const targetUrl = imagePreviews[index];
    if (targetUrl) URL.revokeObjectURL(targetUrl);
    setImages((previous) => previous.filter((_, currentIndex) => currentIndex !== index));
    setImagePreviews((previous) =>
      previous.filter((_, currentIndex) => currentIndex !== index)
    );
  };

  const buildFormData = () => {
    const formData = new FormData();
    formData.append('capsule_type', capsuleType || '');
    formData.append('name', name.trim());
    formData.append('description', description.trim());
    if (dateOpen) {
      formData.append('date_open', new Date(dateOpen).toISOString());
    } else if (draftId) {
      formData.append('date_open', '');
    }
    if (capsuleType === 'group') {
      formData.append('password', password.trim());
      formData.append('capsule_user_secret_key', secretKey.trim());
    }
    if (images.length > 0) {
      formData.append('emoticon_id', String(defaultEmoticonId));
      images.forEach((image) => formData.append('images', image));
    }
    return formData;
  };

  const saveDraft = async () => {
    setError(null);
    if (!capsuleType) return;
    if (images.length + existingImageCount > 0 && !description.trim()) {
      setError(t('create.imageDescriptionRequired'));
      return;
    }
    if (images.length > 0 && defaultEmoticonId === null) {
      setError(t('details.moodsUnavailable'));
      return;
    }
    setLoading(true);
    try {
      const formData = buildFormData();
      await apiRequest<{ id: number }>(
        draftId ? `/capsules/drafts/${draftId}` : '/capsules/drafts',
        {
          method: draftId ? 'PATCH' : 'POST',
          body: formData,
        }
      );
      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      previewsRef.current = [];
      onSuccess(capsuleType);
      closeModal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('create.failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!capsuleType) return;

    if (capsuleType === 'group' && password.trim().length < 4) {
      setError(t('create.passwordMin'));
      return;
    }

    if (!dateOpen) {
      setError(t('create.dateRequired'));
      return;
    }

    const parsedDate = new Date(dateOpen);
    if (Number.isNaN(parsedDate.getTime())) {
      setError(t('create.dateInvalid'));
      return;
    }

    if (capsuleType === 'group' && !secretKey.trim()) {
      setError(t('create.secretRequired'));
      return;
    }

    if (images.length + existingImageCount > 0 && !description.trim()) {
      setError(t('create.imageDescriptionRequired'));
      return;
    }

    if (images.length > 0 && defaultEmoticonId === null) {
      setError(t('details.moodsUnavailable'));
      return;
    }

    setLoading(true);

    try {
      const formData = buildFormData();
      await apiRequest(
        draftId ? `/capsules/drafts/${draftId}/seal` : '/capsules',
        {
        method: 'POST',
        body: formData,
        }
      );

      imagePreviews.forEach((url) => URL.revokeObjectURL(url));
      previewsRef.current = [];
      onSuccess(capsuleType);
      closeModal();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('create.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292747]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FDFBF7] border border-[#E8DFD3] rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden h-[92vh] max-h-[calc(100vh-2rem)] min-h-0 flex flex-col">
        <div className="shrink-0 px-6 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF6F0]">
          <div className="flex items-center gap-2">
            <span className="text-xl">⏳</span>
            <div>
              <h2 className="font-serif text-lg font-medium text-[#292747]">
                {t('create.title')}
              </h2>
              <p className="text-[11px] text-[#64617E]">
                {t('create.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="p-1.5 rounded-full hover:bg-[#E8DFD3]/60 text-[#64617E] hover:text-[#292747] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {draftId && !capsuleType ? (
          <div className="min-h-0 flex-1 p-8 text-center text-sm text-[#64617E]">
            {error || t('drafts.loading')}
          </div>
        ) : !capsuleType ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
            <div className="mx-auto max-w-3xl">
              <div className="mb-6 text-center">
                <h3 className="font-serif text-xl font-medium text-[#292747]">
                  {t('create.chooseTypeTitle')}
                </h3>
                <p className="mt-1 text-sm text-[#64617E]">
                  {t('create.chooseTypeSubtitle')}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setPassword('');
                    setSecretKey('');
                    setCapsuleType('personal');
                  }}
                  className="group rounded-3xl border border-[#E8DFD3] bg-gradient-to-br from-white to-[#FAF6F0] p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#DCD0E9] hover:shadow-md sm:p-6"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DCD0E9] bg-[#DCD0E9]/35 text-[#7967AA] transition-colors group-hover:bg-[#DCD0E9]/60">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <h4 className="mt-4 font-serif text-lg font-medium text-[#292747]">
                    {t('create.personalType')}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#64617E]">
                    {t('create.personalTypeDescription')}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#7967AA]">
                    {t('create.chooseTypeAction')}
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setCapsuleType('group');
                  }}
                  className="group rounded-3xl border border-[#E8DFD3] bg-gradient-to-br from-white to-[#F1E7D8] p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#DCD0E9] hover:shadow-md sm:p-6"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D8CDBC] bg-[#E8D7C2]/50 text-[#5E7A63] transition-colors group-hover:bg-[#E8D7C2]/80">
                    <UsersRound className="h-5 w-5" />
                  </span>
                  <h4 className="mt-4 font-serif text-lg font-medium text-[#292747]">
                    {t('create.groupType')}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-[#64617E]">
                    {t('create.groupTypeDescription')}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#5E7A63]">
                    {t('create.chooseTypeAction')}
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:overflow-hidden">
          <div className="grid min-h-full grid-cols-1 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:grid-rows-[minmax(0,1fr)]">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setCapsuleType(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7967AA] transition-colors hover:text-[#5E7A63]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t('create.changeType')}
              </button>
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#292747] mb-1">
                  {t('create.name')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  placeholder={t('create.namePlaceholder')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#292747] mb-1">
                  {t('create.description')}
                </label>
                <textarea
                  rows={2}
                  placeholder={t('create.descriptionPlaceholder')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] resize-none"
                />
              </div>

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
                  disabled={
                    loading || images.length + existingImageCount >= MAX_FILES
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8DFD3] bg-white text-xs text-[#64617E] hover:text-[#292747] cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                >
                  <ImageIcon className="w-4 h-4 text-[#7967AA]" />
                  {t('create.uploadImages', {
                    count: images.length,
                    max: MAX_FILES,
                  })}
                </button>
                <p className="mt-1.5 text-[10px] leading-relaxed text-[#64617E]">
                  {t('create.imageHint')}
                </p>
                {existingImageCount > 0 && (
                  <p className="mt-2 text-[10px] text-[#64617E]">
                    {t('create.existingImages', { count: existingImageCount })}
                  </p>
                )}
                {imagePreviews.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {imagePreviews.map((src, index) => (
                      <div key={src} className="relative">
                        <img
                          src={src}
                          alt={t('image.preview', { number: index + 1 })}
                          className="h-16 w-16 rounded-xl border border-[#E8DFD3] object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          title={t('details.removeAttachment')}
                          aria-label={t('details.removeAttachment')}
                          className="absolute -right-1.5 -top-1.5 rounded-full bg-black/70 p-1 text-white transition-colors hover:bg-black"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#292747] mb-1">
                  {t('create.signature')}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  placeholder={t('create.signaturePlaceholder')}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
                />
              </div>

              <div className={`grid grid-cols-1 gap-3.5 ${capsuleType === 'group' ? 'sm:grid-cols-2' : ''}`}>
                <div>
                  <label className="block text-xs font-medium text-[#292747] mb-1">
                    {t('create.openingDate')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-[#64617E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="datetime-local"
                      required
                      value={dateOpen}
                      onChange={(e) => setDateOpen(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] focus:outline-none focus:border-[#7967AA]"
                    />
                  </div>
                </div>

                {capsuleType === 'group' && (
                  <div>
                    <label className="block text-xs font-medium text-[#292747] mb-1">
                      {t('create.password')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64617E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={4}
                        placeholder={t('create.passwordPlaceholder')}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={t(
                          showPassword
                            ? 'create.hidePassword'
                            : 'create.showPassword'
                        )}
                        aria-pressed={showPassword}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64617E] hover:text-[#292747] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7967AA] rounded-sm"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <span className="text-[10px] text-[#64617E]">
                      {t('create.passwordHint')}
                    </span>
                  </div>
                )}
              </div>

              {capsuleType === 'group' && (
                <div className="p-3.5 rounded-2xl bg-[#DCD0E9]/20 border border-[#DCD0E9]">
                  <label className="block text-xs font-medium text-[#292747] mb-1 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[#7967AA]" />
                    {t('create.secretKey')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t('create.secretPlaceholder')}
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
                  />
                  <p className="text-[11px] text-[#64617E] mt-1.5 leading-relaxed">
                    {t('create.secretHint')}
                  </p>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => void saveDraft()}
                  disabled={loading || !capsuleType}
                  className="px-4 py-2.5 rounded-xl border border-[#DCD0E9] bg-white hover:bg-[#DCD0E9]/30 text-xs font-medium text-[#64617E] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? t('create.savingDraft') : t('create.saveDraft')}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="px-4 py-2.5 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 text-xs font-medium text-[#64617E] transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading || !isFormValid}
                  className="px-5 py-2.5 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-xs font-medium text-white flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-40 disabled:pointer-events-none cursor-pointer active:scale-98"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loading
                    ? draftId
                      ? t('create.sealing')
                      : t('create.sealing')
                    : t('create.submit')}
                </button>
              </div>
            </form>

            <aside className="border-t border-[#E8DFD3] bg-gradient-to-br from-[#F6F0E7] via-[#FAF6F0] to-[#E8D7C2]/50 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
              <div className="mx-auto max-w-xl">
                <div className="mb-4">
                  <div className="flex items-center gap-2 text-[#7967AA]">
                    <Feather className="h-4 w-4" />
                    <h3 className="font-serif text-base font-semibold text-[#292747]">
                      {t('create.previewTitle')}
                    </h3>
                  </div>
                  <p className="mt-1 text-[11px] text-[#64617E]">
                    {t('create.previewDescription')}
                  </p>
                </div>

                <article className="relative overflow-hidden rounded-[26px] border border-[#D8CDBC] bg-[#FFFCF6] px-5 py-6 shadow-[0_16px_40px_rgba(74,61,46,0.12)] sm:px-7 sm:py-8">
                  <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#DCD0E9]/25 blur-2xl" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CDBC] bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-medium text-[#64617E]">
                        <Lock className="h-3 w-3 text-[#7967AA]" />
                        {t('create.previewStatus')}
                      </span>
                      <Sparkles className="h-5 w-5 shrink-0 text-[#B59A72]" />
                    </div>

                    <div className="my-6 border-y border-dashed border-[#D8CDBC] py-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7967AA]">
                        {t('create.previewDateLabel')}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E4B66]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#7967AA]" />
                          {previewDateLabel}
                        </span>
                        {previewTimeLabel && (
                          <span className="font-mono text-[11px] text-[#64617E]">
                            {previewTimeLabel}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="min-h-44">
                      <p className="font-serif text-xs italic text-[#8A806F]">
                        {t('create.previewTitle')}
                      </p>
                      <h4 className="mt-2 break-words font-serif text-2xl font-medium leading-tight text-[#292747] sm:text-3xl">
                        {name.trim() || t('create.previewTitlePlaceholder')}
                      </h4>
                      <p className={`mt-4 whitespace-pre-wrap break-words font-serif text-sm leading-7 ${description.trim() ? 'text-[#4E4B66]' : 'italic text-[#969080]'}`}>
                        {description.trim() || t('create.previewMessagePlaceholder')}
                      </p>
                      {imagePreviews.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {imagePreviews.map((src, index) => (
                            <img
                              key={src}
                              src={src}
                              alt={t('image.preview', { number: index + 1 })}
                              className="aspect-square w-full rounded-xl border border-[#E8DFD3] object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-7 flex items-end justify-between gap-3 border-t border-[#E8DFD3] pt-4">
                      <div>
                        <p className={`font-serif text-sm ${signature.trim() ? 'font-medium text-[#292747]' : 'italic text-[#969080]'}`}>
                          {signature.trim() || t('create.signaturePreviewPlaceholder')}
                        </p>
                      </div>
                      <Feather className="mb-1 h-5 w-5 rotate-12 text-[#7967AA]/70" />
                    </div>
                  </div>
                </article>
              </div>
            </aside>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
