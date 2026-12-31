import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  Key,
  UserRound,
  UsersRound,
  Calendar,
  Clock,
  Users,
  Copy,
  Check,
  ChevronRight,
} from 'lucide-react';
import type { CapsuleItem } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface CapsuleCardProps {
  item: CapsuleItem;
  onOpenDetails: (capsuleId: number) => void;
}

export const CapsuleCard: React.FC<CapsuleCardProps> = ({
  item,
  onOpenDetails,
}) => {
  const [copied, setCopied] = useState(false);
  const { language, t } = useLanguage();
  const { capsule, creator, total_members, confirmed_members } = item;

  const isTimeReached = new Date() >= new Date(capsule.date_open);
  const isPersonal = capsule.capsule_type === 'personal';
  const canShowDetails =
    capsule.is_unlocked && (isPersonal || capsule.is_open);
  const isActuallyOpen = capsule.is_open && canShowDetails;

  const copyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!capsule.unique_id) return;
    navigator.clipboard.writeText(capsule.unique_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={() => onOpenDetails(capsule.id)}
      className="group relative flex h-full min-w-0 cursor-pointer flex-col gap-4 overflow-hidden rounded-3xl border border-[#E8DFD3] bg-gradient-to-br from-white via-[#FDFBF7] to-[#FAF6F0] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#DCD0E9] hover:shadow-md sm:p-5"
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#DCD0E9]/20 transition-transform group-hover:scale-110" />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#DCD0E9] bg-[#DCD0E9]/35 text-[#7967AA]">
            {isPersonal ? (
              <UserRound className="h-4 w-4" />
            ) : (
              <UsersRound className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0 space-y-1">
            <span className="block truncate text-[10px] font-medium text-[#64617E]">
              {t(isPersonal ? 'capsule.personal' : 'capsule.group')}
            </span>
            {!isPersonal && capsule.unique_id && (
              <button
                type="button"
                onClick={copyCode}
                title={t('capsule.copyJoinCode')}
                className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[#DCD0E9] bg-[#DCD0E9]/30 px-2 py-1 font-mono text-[10px] font-semibold text-[#292747] transition-colors hover:bg-[#DCD0E9]/60"
              >
                <span className="truncate">{capsule.unique_id}</span>
                {copied ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3 text-[#64617E]" />
                )}
              </button>
            )}
            {canShowDetails && creator && (
              <span className="block truncate text-[10px] text-[#64617E]">
                {t('capsule.createdBy')}{' '}
                <strong className="font-medium text-[#292747]">{creator.name}</strong>
              </span>
            )}
          </div>
        </div>

        <span
          className={`inline-flex max-w-[48%] shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium sm:text-xs ${isActuallyOpen
            ? 'border-emerald-200 bg-emerald-100 text-emerald-800'
            : isTimeReached && item.is_confirm_to_open
            ? 'border-[#7967AA]/30 bg-[#DCD0E9]/60 text-[#292747]'
            : isTimeReached
              ? 'border-amber-300 bg-amber-100 text-amber-900'
              : 'border-[#E8DFD3] bg-[#FAF6F0] text-[#7967AA]'
          }`}
        >
          {isActuallyOpen ? (
            <>
            <Unlock className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="truncate">{t('capsule.open')}</span>
            </>
          ) : isTimeReached && item.is_confirm_to_open ? (
            <>
            <Check className="h-3.5 w-3.5 shrink-0 text-[#7967AA]" />
            <span className="truncate">
              {t('capsule.waitingMembersCount', {
                confirmed: confirmed_members,
                total: total_members,
              })}
            </span>
            </>
          ) : isTimeReached ? (
            <>
            <Key className="h-3.5 w-3.5 shrink-0 animate-pulse text-amber-700" />
            <span className="truncate">{t('capsule.ready')}</span>
            </>
          ) : (
            <>
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{t('capsule.sealed')}</span>
            </>
          )}
        </span>
      </div>

      {canShowDetails ? (
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-serif text-lg font-medium leading-snug text-[#292747] transition-colors group-hover:text-[#7967AA] [overflow-wrap:anywhere]">
            {capsule.name}
          </h3>
          {capsule.description && (
            <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-[#4E4B66] [overflow-wrap:anywhere] sm:text-sm">
              {capsule.description}
            </p>
          )}
        </div>
      ) : (
        <div className="flex min-h-[76px] flex-1 items-center justify-center">
          <img
            src="/images/memory-jar.png"
            alt={t('capsule.sealed')}
            className="h-[72px] w-auto object-contain transition-transform group-hover:scale-105"
          />
        </div>
      )}

      <div className="space-y-2.5 border-t border-[#E8DFD3]/80 pt-3 text-[11px] text-[#64617E]">
        <div className="flex min-w-0 items-center gap-2">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#7967AA]" />
          <span className="truncate">
            {t('capsule.target')}{' '}
            {new Date(capsule.date_open).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US')}
          </span>
        </div>
        {capsule.created_at && (
          <div className="flex min-w-0 items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#7967AA]" />
            <span className="truncate">
              {t('capsule.created')}{' '}
              {new Date(capsule.created_at).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US')}
            </span>
          </div>
        )}
        {!isPersonal && (
          <div className="flex min-w-0 items-center gap-2">
            <Users className="h-3.5 w-3.5 shrink-0 text-[#7967AA]" />
            <span className="truncate">
              {t('capsule.members', { total: total_members, confirmed: confirmed_members })}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[#E8DFD3]/60 pt-3 text-xs font-medium text-[#7967AA]">
        <span>{t('capsule.view')}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DCD0E9]/35 transition-transform group-hover:translate-x-0.5">
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </div>
  );
};
