import React, { useState } from 'react';
import { KeyRound, CheckCircle } from 'lucide-react';
import { capsuleService } from '../../services/capsuleService';
import { Alert } from '../common/Alert';
import { Button } from '../common/Button';
import { InputField } from '../common/InputField';
import { Modal } from '../common/Modal';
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
      await capsuleService.join({
        capsule_unique_id: uniqueId.trim(),
        capsule_password: password,
        capsule_user_secret_key: secretKey.trim(),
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon="🗝️"
      title={t('join.title')}
      subtitle={t('join.subtitle')}
      maxWidthClassName="max-w-md"
    >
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
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={loading}
              icon={<CheckCircle className="w-3.5 h-3.5" />}
            >
              {loading ? t('join.joining') : t('join.submit')}
            </Button>
          </div>
        </form>
    </Modal>
  );
};
