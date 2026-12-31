import React, { useState } from 'react';
import { X, KeyRound, CheckCircle } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Alert } from '../common/Alert';
import { InputField } from '../common/InputField';
import { PasswordInput } from '../common/PasswordInput';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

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
  const { t } = useLanguage();
  const [uniqueId, setUniqueId] = useState('');
  const [password, setPassword] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useLanguageMessage();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!uniqueId.trim()) {
      setError(t('join.idRequired'));
      return;
    }
    if (!password) {
      setError(t('join.passwordRequired'));
      return;
    }
    if (!secretKey.trim()) {
      setError(t('join.secretRequired'));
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
        err instanceof Error ? err.message : t('join.failed')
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
                {t('join.title')}
              </h2>
              <p className="text-[11px] text-[#64617E]">
                {t('join.subtitle')}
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
          {error && <Alert className="p-3">{error}</Alert>}

          <InputField
            label={t('join.id')}
            required
            type="text"
            icon={<KeyRound className="w-4 h-4" />}
            placeholder={t('join.idPlaceholder')}
            value={uniqueId}
            onChange={(e) => setUniqueId(e.target.value.toUpperCase())}
            className="font-mono placeholder:font-sans"
          />

          <PasswordInput
            label={t('create.password')}
            required
            placeholder={t('join.passwordPlaceholder')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            showLabel={t('create.showPassword')}
            hideLabel={t('create.hidePassword')}
          />

          <div className="p-3.5 rounded-2xl bg-[#DCD0E9]/20 border border-[#DCD0E9]">
            <InputField
              label={t('join.secretKey')}
              required
              type="text"
              placeholder={t('join.secretPlaceholder')}
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              className="bg-[#FFFFFF]"
            />
            <p className="text-[11px] text-[#64617E] mt-1.5 leading-relaxed">
              {t('join.secretHint')}
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 text-xs font-medium text-[#64617E] transition-colors cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#5E7A63] hover:bg-[#4E6752] text-xs font-medium text-white flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer active:scale-98"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              {loading ? t('join.joining') : t('join.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
