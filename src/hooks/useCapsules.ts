import { useState, useEffect, useCallback, useRef } from 'react';
import { capsuleService, type CapsuleType } from '../services/capsuleService';
import type { CapsuleDraftItem, CapsuleItem, Pagination } from '../types';

export function useCapsules(
  activeTab: string,
  debouncedSearch: string,
  selectedCapsuleType: CapsuleType
) {
  const [capsuleItems, setCapsuleItems] = useState<CapsuleItem[]>([]);
  const [capsuleDraftItems, setCapsuleDraftItems] = useState<CapsuleDraftItem[]>([]);
  const [capsulesLoading, setCapsulesLoading] = useState(false);
  const [capsulesPagination, setCapsulesPagination] = useState<Pagination | null>(null);
  const capsulesRequestId = useRef(0);
  const draftsRequestId = useRef(0);

  const fetchCapsules = useCallback(
    async (page = 1, typeOverride?: CapsuleType) => {
      const requestId = ++capsulesRequestId.current;
      const capsuleType =
        typeOverride ?? (activeTab === 'capsules' ? selectedCapsuleType : undefined);
      setCapsulesLoading(true);
      try {
        const res = await capsuleService.list({
          page,
          limit: 10,
          capsuleType,
          search: debouncedSearch,
        });

        if (requestId !== capsulesRequestId.current) return;
        if (res.data) {
          const incoming = res.data.items || [];
          if (page === 1) {
            setCapsuleItems(incoming);
          } else {
            setCapsuleItems((prev) => {
              const seen = new Set(prev.map((c) => c.capsule.id));
              return [...prev, ...incoming.filter((c) => !seen.has(c.capsule.id))];
            });
          }
          setCapsulesPagination(res.data.pagination || null);
        }
      } catch (err) {
        if (requestId === capsulesRequestId.current) {
          console.error('Failed to load capsules:', err);
        }
      } finally {
        if (requestId === capsulesRequestId.current) {
          setCapsulesLoading(false);
        }
      }
    },
    [activeTab, debouncedSearch, selectedCapsuleType]
  );

  const fetchCapsuleDrafts = useCallback(async () => {
    const requestId = ++draftsRequestId.current;
    try {
      const res = await capsuleService.listDrafts();
      if (requestId === draftsRequestId.current) {
        setCapsuleDraftItems(res.data || []);
      }
    } catch (err) {
      if (requestId === draftsRequestId.current) {
        console.error('Failed to load capsule drafts:', err);
      }
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => {
      if (activeTab === 'wall' || activeTab === 'capsules') {
        void fetchCapsules(1);
        if (activeTab === 'capsules') void fetchCapsuleDrafts();
      }
    });
  }, [activeTab, fetchCapsules, fetchCapsuleDrafts]);

  useEffect(() => {
    if (activeTab !== 'capsules') return;
    const nextOpeningTime = capsuleItems.reduce<number | null>((next, item) => {
      const openingTime = new Date(item.capsule.date_open).getTime();
      if (item.capsule.is_unlocked || openingTime <= Date.now()) return next;
      return next === null ? openingTime : Math.min(next, openingTime);
    }, null);
    if (nextOpeningTime === null) return;

    const timeoutId = window.setTimeout(
      () => void fetchCapsules(1, selectedCapsuleType),
      Math.max(0, nextOpeningTime - Date.now() + 250)
    );
    return () => window.clearTimeout(timeoutId);
  }, [activeTab, capsuleItems, fetchCapsules, selectedCapsuleType]);

  const clearCapsuleList = useCallback(() => {
    setCapsuleItems([]);
    setCapsulesPagination(null);
  }, []);

  return {
    capsuleItems,
    capsuleDraftItems,
    capsulesLoading,
    capsulesPagination,
    fetchCapsules,
    fetchCapsuleDrafts,
    clearCapsuleList,
  };
}
