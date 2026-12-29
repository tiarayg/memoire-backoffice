import React, { useState } from 'react';
import { X, Lock, Key, Calendar, Sparkles } from 'lucide-react';
import { apiRequest } from '../../services/api';

interface CreateCapsuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateCapsuleModal: React.FC<CreateCapsuleModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [description, setDescription] = useState('');
  const [dateOpen, setDateOpen] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 4) {
      setError('Password kapsul minimal 4 karakter.');
      return;
    }

    if (!dateOpen) {
      setError('Tentukan tanggal kapsul dibuka.');
      return;
    }

    const parsedDate = new Date(dateOpen);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Format tanggal buka tidak valid.');
      return;
    }

    if (!secretKey.trim()) {
      setError('Secret key pribadi wajib diisi.');
      return;
    }

    setLoading(true);

    try {
      await apiRequest('/capsules', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          password,
          description: description.trim() || undefined,
          date_open: parsedDate.toISOString(),
          capsule_user_secret_key: secretKey.trim(),
        }),
      });

      onSuccess();
      onClose();
      setName('');
      setPassword('');
      setDescription('');
      setDateOpen('');
      setSecretKey('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat kapsul waktu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292747]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FDFBF7] border border-[#E8DFD3] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E8DFD3] flex items-center justify-between bg-[#FAF6F0]">
          <div className="flex items-center gap-2">
            <span className="text-xl">⏳</span>
            <div>
              <h2 className="font-serif text-lg font-medium text-[#292747]">
                Create a Time Capsule
              </h2>
              <p className="text-[11px] text-[#64617E]">
                Seal your shared memories until the right time arrives.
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

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#292747] mb-1">
              Capsule Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={255}
              placeholder="e.g. Kenangan Sahabat 2026, Surat untuk Diri Sendiri"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#292747] mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Catatan kecil tentang tujuan kapsul ini..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#292747] mb-1">
                Target Opening Date <span className="text-red-500">*</span>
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

            <div>
              <label className="block text-xs font-medium text-[#292747] mb-1">
                Capsule Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64617E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required
                  placeholder="Min. 4 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
                />
              </div>
              <span className="text-[10px] text-[#64617E]">
                Dibagikan ke teman yang diajak join
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#DCD0E9]/20 border border-[#DCD0E9]">
            <label className="block text-xs font-medium text-[#292747] mb-1 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-[#7967AA]" />
              Personal Secret Key (Kunci Pribadi Anda) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. RahasiaPribadiku123"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA]"
            />
            <p className="text-[11px] text-[#64617E] mt-1.5 leading-relaxed">
              Kunci ini adalah rahasia pribadi Anda yang digunakan untuk menyetujui pembukaan kapsul saat tanggal buka tiba. Jangan dibagikan ke anggota lain.
            </p>
          </div>

          {/* Modal Actions */}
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
              <Sparkles className="w-3.5 h-3.5" />
              {loading ? 'Menyegel Kapsul...' : 'Segel & Buat Kapsul'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
