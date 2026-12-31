import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Feather } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { subscribeToAnonymousWallEvents } from '../../services/anonymousWallEvents';
import { useAuth } from '../../context/AuthContext';
import { AnonymousCard } from '../../components/dashboard/AnonymousCard';
import type { AnonymousCapsule } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

export const AnonymousDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const [item, setItem] = useState<AnonymousCapsule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadItem = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<AnonymousCapsule>(
          `/anonymous-capsule/${id}`
        );
        if (active) {
          setItem(res.data || null);
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : t('anonymous.unavailable')
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadItem();
    return () => {
      active = false;
    };
  }, [id, t]);

  useEffect(() => {
    if (!id || !isAuthenticated) return;
    const capsuleId = Number(id);
    return subscribeToAnonymousWallEvents((event) => {
      if (event.type === 'post_deleted' && event.id === capsuleId) {
        setItem(null);
        setError(t('anonymous.unavailable'));
      } else if (event.type === 'like_changed' && event.id === capsuleId) {
        setItem((current) =>
          current
            ? {
                ...current,
                likes_count: event.likes_count,
                ...(event.is_liked !== undefined
                  ? { is_liked: event.is_liked }
                  : {}),
              }
            : current
        );
      }
    });
  }, [id, isAuthenticated, t]);

  return (
    <div className="min-h-screen bg-[#F6F0E7] text-[#292747] flex flex-col items-center py-8 px-4">
      <div className="w-full max-w-[620px] space-y-4">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Link
            to={isAuthenticated ? '/dashboard' : '/login'}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#64617E] hover:text-[#292747] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {isAuthenticated
                ? t('anonymous.backWall')
                : t('anonymous.signIn')}
            </span>
          </Link>

          <div className="flex items-center gap-1.5 text-xs font-serif text-[#292747]">
            <Feather className="w-4 h-4 text-[#7967AA]" />
            <span>memoire</span>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-3xl border border-[#E8DFD3] bg-[#FDFBF7] shadow-lg overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-xs text-[#64617E] space-y-2">
              <div className="w-7 h-7 rounded-full border-2 border-[#5E7A63] border-t-transparent animate-spin mx-auto" />
              <p>{t('anonymous.loading')}</p>
            </div>
          ) : error || !item ? (
            <div className="py-16 px-6 text-center space-y-3">
              <div className="text-3xl">🍃</div>
              <h2 className="font-serif text-lg font-medium text-[#292747]">
                {t('anonymous.notFound')}
              </h2>
              <p className="text-xs text-[#64617E]">
                {error || t('anonymous.unavailable')}
              </p>
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="inline-block mt-2 px-4 py-2 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] text-white text-xs font-medium transition-colors"
              >
                {isAuthenticated ? t('anonymous.backDashboard') : t('anonymous.openMemoire')}
              </Link>
            </div>
          ) : (
            <AnonymousCard
              item={item}
              onDeleted={() => navigate('/dashboard')}
              onRequireAuth={() => navigate('/login')}
            />
          )}
        </div>

        {!isAuthenticated && item && (
          <div className="p-4 rounded-2xl bg-[#FDFBF7] border border-[#E8DFD3] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <p className="text-[#64617E] text-center sm:text-left">
              {t('anonymous.invite')}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full border border-[#E8DFD3] bg-[#FAF6F0] hover:bg-[#E8DFD3]/60 font-medium text-[#292747]"
              >
                {t('auth.login')}
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-full bg-[#5E7A63] hover:bg-[#4E6752] font-medium text-white"
              >
                {t('auth.signup')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
