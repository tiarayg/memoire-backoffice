import React, { useState } from 'react';
import { X, KeyRound, Lock, Key, CheckCircle } from 'lucide-react';
import { apiRequest } from '../../services/api';

interface JoinCapsuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const JoinCapsuleModal: React.FC<JoinCapsuleModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [uniqueId, setUniqueId] = useState('');
  const [password, setPassword] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!uniqueId.trim()) {
      setError('Capsule Unique ID wajib diisi.');
      return;
    }
    if (!password) {
      setError('Password kapsul wajib diisi.');
      return;
    }
    if (!secretKey.trim()) {
      setError('Secret key pribadi Anda wajib diisi.');
      return;
    }

    setLoading(true);

    try {
      await apiRequest('/capsules/join', {
        method: 'POST',
        body: JSON.stringify({
          capsule_unique_id: uniqueId.trim(),
          capsule_password: password,
          capsule_user_secret_key: secretKey.trim(),
        }),
      });

      onSuccess();
      onClose();
      setUniqueId('');
      setPassword('');
      setSecretKey('');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Gagal bergabung dengan kapsul.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292747]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FDFBF7] border border-[#E8DFD3] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF6F0]">
          <div className="flex items-center gap-2">
            <span className="text-xl">🗝️</span>
            <div>
              <h2 className="font-serif text-lg font-medium text-[#292747]">
                Join a Time Capsule
              </h2>
              <p className="text-[11px] text-[#64617E]">
                Enter the unique code and password provided by the creator.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#E8DFD3]/60 text-[#64617E] hover:text-[#292747] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#292747] mb-1">
              Capsule Unique ID <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#64617E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                placeholder="e.g. CAPS-A1B2C3D4"
                value={uniqueId}
                onChange={(e) => setUniqueId(e.target.value.toUpperCase())}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] font-mono placeholder:font-sans placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#292747] mb-1">
              Capsule Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64617E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                placeholder="Password kapsul"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#DCD0E9]/20 border border-[#DCD0E9]">
            <label className="block text-xs font-medium text-[#292747] mb-1 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-[#7967AA]" />
              Your Personal Secret Key <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. KunciRahasiaku"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
            />
            <p className="text-[11px] text-[#64617E] mt-1.5 leading-relaxed">
              Kunci rahasia pribadi ini akan Anda gunakan untuk menyetujui pembukaan kapsul ketika tanggal target sudah terlampaui.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 text-xs font-medium text-[#64617E] transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-xs font-medium text-white flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer active:scale-98"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              {loading ? 'Bergabung...' : 'Gabung ke Kapsul'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
