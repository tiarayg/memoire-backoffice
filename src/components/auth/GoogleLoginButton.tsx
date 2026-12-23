import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

interface GoogleLoginButtonProps {
  onError: (message: string) => void;
  disabled?: boolean;
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

function isGoogleConfigured(): boolean {
  return Boolean(
    GOOGLE_CLIENT_ID &&
      GOOGLE_CLIENT_ID.trim() !== '' &&
      !GOOGLE_CLIENT_ID.startsWith('your_')
  );
}

export const GoogleLoginButton: React.FC<GoogleLoginButtonProps> = ({
  onError,
  disabled = false,
}) => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const gsiOverlayRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);

  const configured = isGoogleConfigured();

  useEffect(() => {
    if (!configured || !GOOGLE_CLIENT_ID) return;

    const initGsi = () => {
      const idApi = window.google?.accounts?.id;
      if (!idApi || !gsiOverlayRef.current) return;

      idApi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response.credential) {
            onError('Gagal mendapatkan token Google. Silakan coba lagi.');
            return;
          }
          setLoading(true);
          try {
            const res = await apiRequest<{ user: User; token: string }>(
              '/auth/login-google',
              {
                method: 'POST',
                body: JSON.stringify({ token: response.credential }),
              }
            );
            login(res.data.token, res.data.user, true);
            navigate('/dashboard');
          } catch (err: unknown) {
            onError(
              err instanceof Error ? err.message : 'Login dengan Google gagal.'
            );
          } finally {
            setLoading(false);
          }
        },
      });

      gsiOverlayRef.current.innerHTML = '';
      idApi.renderButton(gsiOverlayRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        width: gsiOverlayRef.current.offsetWidth || 384,
      });
      setGsiReady(true);
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', initGsi);
      return () => existingScript.removeEventListener('load', initGsi);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    document.head.appendChild(script);
  }, [configured, login, navigate, onError]);

  const handleFallbackClick = () => {
    if (!configured) {
      onError(
        'Google Login belum dikonfigurasi. Isi VITE_GOOGLE_CLIENT_ID di frontend dan GOOGLE_CLIENT_ID di backend .env.'
      );
      return;
    }
    if (!gsiReady) {
      onError('Layanan Google Sign-In sedang dimuat, coba sebentar lagi.');
    }
  };

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={handleFallbackClick}
        disabled={disabled || loading}
        className="w-full py-2.5 px-4 rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#F6F0E7] flex items-center justify-center gap-2.5 transition-all shadow-2xs group cursor-pointer text-xs sm:text-sm font-medium text-[#292747] active:scale-[0.99] disabled:opacity-60"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        <span>{loading ? 'Connecting with Google...' : 'Continue with Google'}</span>
      </button>

      {configured && !disabled && !loading && (
        <div
          ref={gsiOverlayRef}
          className="absolute inset-0 overflow-hidden opacity-[0.01] cursor-pointer flex items-center justify-center"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
