import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  Lock,
  Unlock,
  Key,
  Calendar,
  CheckCircle2,
  Clock,
  LogOut,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { ImageLightbox, type LightboxImageItem } from '../common/ImageLightbox';
import type { CapsuleDetailsResponse } from '../../types';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

interface CapsuleDetailsModalProps {
  capsuleId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export const CapsuleDetailsModal: React.FC<CapsuleDetailsModalProps> = ({
  capsuleId,
  isOpen,
  onClose,
  onUpdate,
}) => {
  const { language, t } = useLanguage();
  const [data, setData] = useState<CapsuleDetailsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useLanguageMessage();
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    index: number;
  } | null>(null);

  // Confirm Open form state
  const [secretKey, setSecretKey] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmMessage, setConfirmMessage] = useLanguageMessage();
  const [actionConfirmOpen, setActionConfirmOpen] = useState(false);
  const [actionPending, setActionPending] = useState(false);

  const fetchRequestIdRef = useRef(0);
  const unlockRefreshAtRef = useRef(0);

  const fetchDetails = useCallback(async () => {
    if (!capsuleId) return;
    const requestId = ++fetchRequestIdRef.current;
    await Promise.resolve();
    setLoading(true);
    setData(null);
    setError(null);
    try {
      const res = await apiRequest<CapsuleDetailsResponse>(
        `/capsules/${capsuleId}/contents`
      );
      if (requestId === fetchRequestIdRef.current) {
        setData(res.data);
      }
    } catch (err: unknown) {
      if (requestId === fetchRequestIdRef.current) {
        setError(
          err instanceof Error ? err.message : t('details.loadFailed')
        );
      }
    } finally {
      if (requestId === fetchRequestIdRef.current) {
        setLoading(false);
      }
    }
  }, [capsuleId, setError, t]);

  useEffect(() => {
    if (isOpen && capsuleId) {
      void Promise.resolve().then(() => {
        setConfirmMessage(null);
        setSecretKey('');
        setLightboxState(null);
        setActionConfirmOpen(false);
        unlockRefreshAtRef.current = 0;
        void fetchDetails();
      });
    }
  }, [isOpen, capsuleId, fetchDetails, setConfirmMessage]);

  useEffect(() => {
    if (!isOpen || data?.capsule.is_unlocked) return;

    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [isOpen, data?.capsule.is_unlocked]);

  useEffect(() => {
    if (!isOpen || !data || data.capsule.is_unlocked) return;
    if (now < new Date(data.capsule.date_open).getTime()) return;
    if (now - unlockRefreshAtRef.current < 10_000) return;

    unlockRefreshAtRef.current = now;
    void fetchDetails();
  }, [isOpen, data, now, fetchDetails]);

  if (!isOpen) return null;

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

  const isCapsuleCreator = Boolean(
    data &&
      data.capsule.id === capsuleId &&
      data.membership.is_creator
  );

  const handleCapsuleAction = async () => {
    if (!capsuleId || actionPending || data?.capsule.id !== capsuleId) return;
    setError(null);
    setActionPending(true);

    try {
      await apiRequest(
        isCapsuleCreator
          ? `/capsules/${capsuleId}`
          : `/capsules/${capsuleId}/membership`,
        { method: 'DELETE' }
      );
      onUpdate();
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('details.actionFailed')
      );
    } finally {
      setActionPending(false);
    }
  };

  const canShowContents = Boolean(
    data?.capsule.is_unlocked &&
      (data.capsule.capsule_type === 'personal' || data.capsule.is_open)
  );
  const isCapsuleOpen = canShowContents;
  const isReadyToOpen = Boolean(
    data?.capsule.capsule_type === 'group' &&
      !isCapsuleOpen &&
      now >= new Date(data.capsule.date_open).getTime()
  );
  const countdownSeconds = data
    ? Math.max(
        0,
        Math.floor((new Date(data.capsule.date_open).getTime() - now) / 1000)
      )
    : 0;
  const countdown = {
    days: Math.floor(countdownSeconds / 86400),
    hours: Math.floor((countdownSeconds % 86400) / 3600),
    minutes: Math.floor((countdownSeconds % 3600) / 60),
    seconds: countdownSeconds % 60,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292747]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FDFBF7] border border-[#E8DFD3] rounded-3xl w-full max-w-6xl min-w-0 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF6F0]">
          <div className="min-w-0 flex-1">
            {canShowContents ? (
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-xl">✨</span>
                <h2 className="min-w-0 break-words [overflow-wrap:anywhere] font-serif text-xl font-medium text-[#292747]">
                  {data?.capsule.name || t('details.title')}
                </h2>
              </div>
            ) : (
              <img
                src="/images/memory-jar.png"
                alt={t('capsule.sealed')}
                className="h-12 w-auto object-contain"
              />
            )}
            {canShowContents &&
              data?.capsule.capsule_type === 'group' &&
              data?.capsule.unique_id && (
              <span className="max-w-full break-all font-mono text-xs text-[#7967AA] bg-[#DCD0E9]/30 px-2 py-0.5 rounded-md mt-1 inline-block">
                {data?.capsule.unique_id}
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
        <div className="min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-7 overflow-y-auto space-y-3">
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

          {loading || (data && data.capsule.id !== capsuleId) ? (
            <div className="py-12 text-center text-[#64617E] text-xs">
              {t('details.loading')}
            </div>
          ) : data?.capsule.id === capsuleId ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.9fr)] gap-5 lg:gap-6 items-start">
                <aside className="order-2 lg:order-2 space-y-4">
                  <section className="min-w-0 p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#FAF6F0] to-[#F1E7D8] border border-[#E8DFD3] shadow-sm space-y-4">
                    <div className="flex items-start justify-end gap-3">
                      {isCapsuleOpen && canShowContents ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-medium">
                          <Unlock className="w-3.5 h-3.5" />
                          {t('capsule.open')}
                        </span>
                      ) : isReadyToOpen && data.membership.is_confirm_to_open ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCD0E9] text-[#292747] text-[11px] font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {t('details.waitingOthers')}
                        </span>
                      ) : isReadyToOpen ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-medium">
                          <Key className="w-3.5 h-3.5" />
                          {t('capsule.ready')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 text-[#64617E] text-[11px] font-medium border border-[#E8DFD3]">
                          <Lock className="w-3.5 h-3.5" />
                          {t('details.stillSealed')}
                        </span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#DCCFBE] space-y-4">
                      <div className="flex items-start gap-3 text-xs text-[#64617E]">
                        {data.capsule.capsule_type === 'personal' ? (
                          <UserRound className="w-4 h-4 mt-0.5 text-[#7967AA] shrink-0" />
                        ) : (
                          <UsersRound className="w-4 h-4 mt-0.5 text-[#7967AA] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-wide text-[#817B8D]">
                            {t('details.capsuleType')}
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-[#292747]">
                            {t(
                              data.capsule.capsule_type === 'personal'
                                ? 'capsule.personal'
                                : 'capsule.group'
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 text-xs text-[#64617E]">
                        <Calendar className="w-4 h-4 mt-0.5 text-[#7967AA] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-wide text-[#817B8D]">
                            {t('details.createdAt')}
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-[#292747]">
                            {data.capsule.created_at
                              ? new Date(data.capsule.created_at).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')
                              : t('details.createdAtUnavailable')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 text-xs text-[#64617E]">
                        <Clock className="w-4 h-4 mt-0.5 text-[#7967AA] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-wide text-[#817B8D]">
                            {t('details.status')}
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-[#292747]">
                            {isCapsuleOpen && canShowContents
                              ? t('capsule.open')
                              : isReadyToOpen && data.membership.is_confirm_to_open
                                ? t('details.waitingOthers')
                                : isReadyToOpen
                                  ? t('capsule.ready')
                                  : t('details.stillSealed')}
                          </p>
                        </div>
                      </div>

                      {!isCapsuleOpen && (
                        <div className="flex items-start gap-3 text-xs text-[#64617E]">
                          <Calendar className="w-4 h-4 mt-0.5 text-[#7967AA] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] uppercase tracking-wide text-[#817B8D]">
                              {t('details.countdown')}
                            </p>
                            {isReadyToOpen ? (
                              <p className="mt-1 text-sm font-medium text-[#292747]">
                                {t('details.countdownComplete')}
                              </p>
                            ) : (
                              <>
                                <p className="mt-1 text-xs text-[#64617E]">
                                  {t('details.targetDate')}{' '}
                                  {new Date(data.capsule.date_open).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}
                                </p>
                                <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
                                  {([
                                    ['days', countdown.days],
                                    ['hours', countdown.hours],
                                    ['minutes', countdown.minutes],
                                    ['seconds', countdown.seconds],
                                  ] as const).map(([unit, value]) => (
                                    <div
                                      key={unit}
                                      className="min-w-0 rounded-xl bg-white/75 border border-[#E8DFD3] px-1.5 py-2 text-center"
                                    >
                                      <p className="font-serif text-lg font-semibold text-[#292747] tabular-nums">
                                        {String(value).padStart(2, '0')}
                                      </p>
                                      <p className="text-[9px] sm:text-[10px] text-[#64617E]">
                                        {t(`details.${unit}`)}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {isCapsuleOpen && canShowContents && (
                    <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-xs leading-relaxed flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <p>{t('details.openCelebration')}</p>
                    </div>
                  )}

                  {data.capsule.capsule_type === 'group' &&
                    isReadyToOpen &&
                    !data.membership.is_confirm_to_open && (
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
                      <form onSubmit={handleConfirmOpen} className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          required
                          placeholder={t('details.secretPlaceholder')}
                          value={secretKey}
                          onChange={(e) => setSecretKey(e.target.value)}
                          className="min-w-0 flex-1 px-3 py-2 rounded-xl bg-white border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] focus:outline-none focus:border-[#7967AA]"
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

                  {data.capsule.capsule_type === 'group' &&
                    isReadyToOpen &&
                    data.membership.is_confirm_to_open && (
                    <div className="p-4 rounded-2xl bg-[#DCD0E9]/30 border border-[#7967AA]/40 text-[#292747] text-xs leading-relaxed flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#7967AA] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">{t('details.confirmRecorded')}</p>
                        <p className="text-[#64617E] mt-1">
                          {t('details.waitingMembers')}
                        </p>
                      </div>
                    </div>
                  )}

                  <section className="p-4 rounded-2xl bg-white/75 border border-[#E8DFD3] space-y-3">
                    <h4 className="font-serif text-base font-medium text-[#292747]">
                      {t('details.actions')}
                    </h4>
                    {actionConfirmOpen ? (
                      <div className="space-y-3">
                        <p className="break-words text-xs leading-relaxed text-[#64617E]">
                          {t(
                            isCapsuleCreator
                              ? 'details.deleteCapsuleConfirm'
                              : 'details.leaveCapsuleConfirm'
                          )}
                        </p>
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActionConfirmOpen(false)}
                            disabled={actionPending}
                            className="px-3 py-2 rounded-xl text-xs text-[#64617E] hover:bg-[#FAF6F0] disabled:opacity-50"
                          >
                            {t('common.cancel')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCapsuleAction()}
                            disabled={actionPending}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-medium disabled:opacity-50"
                          >
                            {actionPending
                              ? t('details.actionProcessing')
                              : isCapsuleCreator
                                ? t('details.deleteCapsule')
                                : t('details.leaveCapsule')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActionConfirmOpen(true)}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-medium transition-colors"
                      >
                        {isCapsuleCreator ? (
                          <Trash2 className="w-4 h-4" />
                        ) : (
                          <LogOut className="w-4 h-4" />
                        )}
                        {isCapsuleCreator
                          ? t('details.deleteCapsule')
                          : t('details.leaveCapsule')}
                      </button>
                    )}
                  </section>
                </aside>

                <section className="order-1 lg:order-1 min-w-0 space-y-5">
                  {!canShowContents ? (
                    <div className="min-h-64 p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-[#FAF6F0] via-[#FDFBF7] to-[#E8D7C2]/40 border border-[#E8DFD3] flex flex-col items-center justify-center text-center">
                      <span className="w-14 h-14 rounded-full bg-[#DCD0E9]/40 flex items-center justify-center">
                        <Lock className="w-7 h-7 text-[#7967AA]" />
                      </span>
                      <h3 className="mt-5 font-serif text-xl font-medium text-[#292747]">
                        {t('details.sealedTitle')}
                      </h3>
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#64617E]">
                        {t('details.sealedBody')}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 pt-1">
                        <h3 className="font-serif text-base font-medium text-[#292747] flex items-center gap-1.5">
                          <span>{t('details.memoriesInside')}</span>
                          <span className="text-xs font-sans text-[#64617E]">
                            ({data.contents.length})
                          </span>
                        </h3>
                      </div>

                      {data.contents.length === 0 && data.capsule.description ? (
                        <article className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#FFFDF8] via-[#FAF6F0] to-[#F5EDDF] border border-[#E8DFD3] shadow-[0_8px_24px_rgba(66,54,37,0.07)]">
                          <p className="break-words text-sm sm:text-base text-[#4E4B66] whitespace-pre-line leading-[1.85]">
                            {data.capsule.description}
                          </p>
                        </article>
                      ) : data.contents.length === 0 ? (
                        <div className="py-8 text-center text-[#64617E] text-xs bg-[#FAF6F0]/60 rounded-2xl border border-dashed border-[#E8DFD3]">
                          {t('details.emptyMemories')}
                        </div>
                      ) : (
                        <div className="space-y-3.5">
                  {data.contents.map((item) => (
                    <div
                      key={item.id}
                      className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#FFFDF8] via-[#FAF6F0] to-[#F5EDDF] border border-[#E8DFD3] shadow-[0_8px_24px_rgba(66,54,37,0.07)] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="min-w-0 break-words [overflow-wrap:anywhere] text-xs font-medium text-[#292747]">
                          {item.author?.name || t('details.member')}
                        </span>
                        {item.emoticon && (
                          <span className="max-w-[55%] break-words [overflow-wrap:anywhere] text-[11px] px-2 py-0.5 rounded-full bg-[#FAF6F0] border border-[#E8DFD3] text-[#64617E]">
                            {item.emoticon.name}
                          </span>
                        )}
                      </div>
                      <h4 className="break-words [overflow-wrap:anywhere] font-serif text-sm sm:text-base font-medium text-[#292747]">
                        {item.title}
                      </h4>
                      <p className="break-words [overflow-wrap:anywhere] text-sm sm:text-base text-[#4E4B66] whitespace-pre-line leading-[1.85]">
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
                  )}
                </section>
              </div>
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
