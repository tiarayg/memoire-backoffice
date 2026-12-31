import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { Alert } from '../../components/common/Alert';
import { InputField } from '../../components/common/InputField';
import { PasswordInput } from '../../components/common/PasswordInput';
import { useLanguage, useLanguageMessage } from '../../i18n/LanguageContext';

type Step = 'email' | 'otp' | 'reset' | 'done';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useLanguageMessage();
  const [infoMessage, setInfoMessage] = useLanguageMessage();

  // Step 1: Send OTP to email
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const res = await apiRequest('/auth/forgot-password/email', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setInfoMessage(res.message || t('auth.otpSent'));
      setStep('otp');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('auth.sendOtpFailed')
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify 6-digit OTP
  const handleSubmitOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!/^\d{6}$/.test(otp.trim())) {
      setError(t('auth.otpInvalidLength'));
      return;
    }

    setLoading(true);

    try {
      const res = await apiRequest<{ reset_token: string }>(
        '/auth/forgot-password/submit-otp',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim() }),
        }
      );
      setResetToken(res.data.reset_token);
      setInfoMessage(t('auth.otpVerified'));
      setStep('reset');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('auth.otpInvalid')
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (newPassword.length < 8) {
      setError(t('auth.newPasswordTooShort'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setLoading(true);

    try {
      const res = await apiRequest('/auth/forgot-password/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          reset_token: resetToken,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setInfoMessage(res.message || t('auth.resetSuccess'));
      setStep('done');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t('auth.resetFailed')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full bg-[#FFFFFF] flex items-center justify-center p-4 sm:p-6 overflow-hidden selection:bg-[#DCD0E9] selection:text-[#292747]">
      <div className="w-full max-w-[1040px] h-[min(670px,92vh)] rounded-[30px] overflow-hidden shadow-2xl border border-[#E8DFD3] grid grid-cols-1 md:grid-cols-2 bg-[#FDFBF7]">
        <div
          className="hidden md:block h-full w-full bg-cover bg-left relative border-r border-[#E8DFD3]/80 select-none"
          style={{ backgroundImage: "url('/images/login-bg.jpg')" }}
        >
          <div className="absolute inset-0 pointer-events-none shadow-[inset_-6px_0_12px_rgba(0,0,0,0.03)]" />
        </div>

        <div className="h-full w-full bg-[#FDFBF7] p-8 sm:p-10 flex flex-col justify-between overflow-y-auto">
          <div className="my-auto py-2 max-w-sm mx-auto w-full">
            <div className="text-center mb-6">
              <div className="flex justify-center mb-2">
                <img
                  src="/images/login-flower.png"
                  alt={t('brand.logoAlt')}
                  className="w-9 h-11 object-contain drop-shadow-xs"
                />
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-wide text-[#292747]">
                memoire
              </h1>
              <h2 className="font-serif text-xl font-medium text-[#292747] mt-2">
                {step === 'email' && t('auth.resetTitle')}
                {step === 'otp' && t('auth.verifyOtpTitle')}
                {step === 'reset' && t('auth.newPasswordTitle')}
                {step === 'done' && t('auth.passwordUpdated')}
              </h2>
              <p className="text-xs text-[#64617E] mt-1 font-sans">
                {step === 'email' &&
                  t('auth.resetDescription')}
                {step === 'otp' &&
                  t('auth.otpDescription', { email })}
                {step === 'reset' &&
                  t('auth.newPasswordDescription')}
                {step === 'done' &&
                  t('auth.doneDescription')}
              </p>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center justify-center gap-2 mb-5">
              {(['email', 'otp', 'reset'] as const).map((s, idx) => {
                const stepOrder = { email: 0, otp: 1, reset: 2, done: 3 };
                const active = stepOrder[step] >= idx;
                return (
                  <div
                    key={s}
                    className={`h-1.5 rounded-full transition-all ${
                      active ? 'w-10 bg-[#5E7A63]' : 'w-6 bg-[#E8DFD3]'
                    }`}
                  />
                );
              })}
            </div>

            {error && <Alert className="mb-4">{error}</Alert>}

            {infoMessage && step !== 'done' && (
              <Alert variant="success" className="mb-4">
                {infoMessage}
              </Alert>
            )}

            {/* Step 1: Email */}
            {step === 'email' && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <InputField
                  type="email"
                  required
                  icon={<Mail className="w-4 h-4" />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.email')}
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5E7A63] hover:bg-[#506954] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-60 active:scale-[0.99]"
                >
                  <span>{loading ? t('auth.sendingOtp') : t('auth.sendOtp')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Step 2: Submit OTP */}
            {step === 'otp' && (
              <form onSubmit={handleSubmitOtp} className="space-y-4">
                <InputField
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  icon={<KeyRound className="w-4 h-4" />}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder={t('auth.otpPlaceholder')}
                  className="tracking-widest font-mono placeholder:font-sans placeholder:tracking-normal"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5E7A63] hover:bg-[#506954] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-60 active:scale-[0.99]"
                >
                  <span>{loading ? t('auth.verifying') : t('auth.verifyOtp')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className="w-full text-center text-xs text-[#64617E] hover:text-[#292747] cursor-pointer"
                >
                  {t('auth.resendOtp')}
                </button>
              </form>
            )}

            {/* Step 3: Reset Password */}
            {step === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <PasswordInput
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('auth.newPasswordPlaceholder')}
                  visible={showPassword}
                  onToggleVisible={() => setShowPassword((prev) => !prev)}
                />

                <PasswordInput
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('auth.confirmNewPassword')}
                  visible={showPassword}
                  hideToggle
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5E7A63] hover:bg-[#506954] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-60 active:scale-[0.99] mt-1"
                >
                  <span>{loading ? t('auth.updating') : t('auth.saveNewPassword')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Step 4: Success */}
            {step === 'done' && (
              <div className="text-center space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                  <p>{infoMessage || t('auth.resetSuccessFallback')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5E7A63] hover:bg-[#506954] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <span>{t('auth.backToLogin')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Back to Login Link */}
            <div className="text-center mt-6 text-xs text-[#64617E]">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-[#292747] font-semibold hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('auth.backToLogin')}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
