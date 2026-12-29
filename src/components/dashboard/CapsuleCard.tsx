import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  Key,
  Calendar,
  Users,
  Copy,
  Check,
  ChevronRight,
} from 'lucide-react';
import type { CapsuleItem } from '../../types';

interface CapsuleCardProps {
  item: CapsuleItem;
  onOpenDetails: (capsuleId: number) => void;
}

export const CapsuleCard: React.FC<CapsuleCardProps> = ({
  item,
  onOpenDetails,
}) => {
  const [copied, setCopied] = useState(false);
  const { capsule, creator, total_members, confirmed_members } = item;

  const isTimeReached = new Date() >= new Date(capsule.date_open);

  const copyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(capsule.unique_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={() => onOpenDetails(capsule.id)}
      className="p-5 border-b border-[#E8DFD3] hover:bg-[#FAF6F0]/50 transition-all cursor-pointer group space-y-3"
    >
      {/* Top Header: Unique Code Badge & Status */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyCode}
            title="Klik untuk menyalin kode join kapsul"
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#DCD0E9]/40 hover:bg-[#DCD0E9]/70 border border-[#DCD0E9] font-mono text-xs text-[#292747] font-semibold transition-colors cursor-pointer"
          >
            <span>{capsule.unique_id}</span>
            {copied ? (
              <Check className="w-3 h-3 text-emerald-600" />
            ) : (
              <Copy className="w-3 h-3 text-[#64617E]" />
            )}
          </button>
          <span className="text-[11px] text-[#64617E]">
            oleh <strong className="text-[#292747] font-medium">{creator.name}</strong>
          </span>
        </div>

        {/* Status Badge */}
        <span
          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${capsule.is_open
              ? 'bg-emerald-100 text-emerald-800'
              : isTimeReached && item.is_confirm_to_open
                ? 'bg-[#DCD0E9]/60 text-[#292747] border border-[#7967AA]/30'
                : isTimeReached
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-[#FAF6F0] text-[#7967AA] border border-[#E8DFD3]'
            }`}
        >
          {capsule.is_open ? (
            <>
              <Unlock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Terbuka</span>
            </>
          ) : isTimeReached && item.is_confirm_to_open ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#7967AA]" />
              <span>Menunggu Anggota ({confirmed_members}/{total_members})</span>
            </>
          ) : isTimeReached ? (
            <>
              <Key className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
              <span>Siap Dibuka</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5" />
              <span>Tersegel</span>
            </>
          )}
        </span>
      </div>

      {/* Name & Description */}
      <div>
        <h3 className="font-serif text-lg font-medium text-[#292747] group-hover:text-[#7967AA] transition-colors leading-snug">
          {capsule.name}
        </h3>
        {capsule.description && (
          <p className="text-xs sm:text-sm text-[#4E4B66] line-clamp-2 mt-1 leading-relaxed">
            {capsule.description}
          </p>
        )}
      </div>

      {/* Footer Info & Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-[#E8DFD3]/60 text-xs text-[#64617E]">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#7967AA]" />
            <span>Target: {new Date(capsule.date_open).toLocaleDateString()}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#7967AA]" />
            <span>
              {total_members} Anggota ({confirmed_members} konfirmasi)
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1 text-[#7967AA] font-medium group-hover:translate-x-0.5 transition-transform">
          <span>Lihat Kapsul</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
