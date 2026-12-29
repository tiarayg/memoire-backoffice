import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { GoogleLoginButton } from '../../components/auth/GoogleLoginButton';
import type { User } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiRequest<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      login(res.data.token, res.data.user, rememberMe);
      navigate('/dashboard');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t('auth.loginFailed');
      setError(message);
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
                {t('auth.welcome')}
              </h2>
              <p className="text-xs text-[#64617E] mt-1 font-sans">
                {t('auth.loginSubtitle')}
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs">
                {error}
              </div>
            )}

            {/* Form Login */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Input Email Address */}
              <div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64617E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('auth.email')}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] transition-colors"
                  />
                </div>
              </div>

              {/* Input Password */}
              <div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64617E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.password')}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E8DFD3] text-xs sm:text-sm text-[#292747] placeholder:text-[#64617E]/60 focus:outline-none focus:border-[#7967AA] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64617E] hover:text-[#292747] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember me & Forgot password */}
              <div className="flex items-center justify-between text-xs text-[#64617E] pt-0.5">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[#E8DFD3] text-[#5E7A63] focus:ring-0 cursor-pointer"
                  />
                  <span>{t('auth.remember')}</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[#64617E] hover:text-[#292747] transition-colors"
                >
                  {t('auth.forgotPassword')}
                </Link>
              </div>

              {/* Tombol Log In */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5E7A63] hover:bg-[#506954] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-60 active:scale-[0.99] mt-1"
              >
                <span>{loading ? t('auth.loggingIn') : t('auth.login')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Divider: or continue with */}
            <div className="relative my-4 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E8DFD3]/80"></div>
              </div>
              <span className="relative px-3 bg-[#FDFBF7] text-[11px] text-[#64617E]">
                {t('auth.orContinue')}
              </span>
            </div>

            {/* Tombol Login with Google (Sama bentuk dan ukurannya dengan tombol Log in) */}
            <GoogleLoginButton onError={setError} disabled={loading} />

            {/* Sign Up Link */}
            <div className="text-center mt-5 text-xs text-[#64617E]">
              {t('auth.noAccount')}{' '}
              <Link
                to="/register"
                className="text-[#292747] font-semibold hover:underline"
              >
                {t('auth.signup')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
