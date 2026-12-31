import { useState, useEffect, useCallback, useRef } from 'react';
import { anonymousService } from '../services/anonymousService';
import { subscribeToAnonymousWallEvents } from '../services/anonymousWallEvents';
import type { AnonymousCapsule, Emoticon, Pagination } from '../types';

export function useAnonymousWall(
  debouncedSearch: string,
  selectedMoodFilter: number | null
) {
  const [emoticons, setEmoticons] = useState<Emoticon[]>([]);
  const [anonymousItems, setAnonymousItems] = useState<AnonymousCapsule[]>([]);
  const [wallLoading, setWallLoading] = useState(false);
  const [wallPagination, setWallPagination] = useState<Pagination | null>(null);
  const [wallVersion, setWallVersion] = useState(0);
  const wallRequestId = useRef(0);

  const fetchEmoticons = useCallback(async () => {
    try {
      const res = await anonymousService.listEmoticons();
      setEmoticons(res.data || []);
    } catch (err) {
      console.error('Failed to load emoticons:', err);
    }
  }, []);

  const fetchAnonymousWall = useCallback(
    async (
      page = 1,
      opts?: { search?: string; emoticonId?: number | null }
    ) => {
      await Promise.resolve();

      const activeSearch = opts?.search ?? debouncedSearch;
      const activeMood =
        opts?.emoticonId !== undefined ? opts.emoticonId : selectedMoodFilter;

      const requestId = ++wallRequestId.current;
      setWallLoading(true);
      try {
        const res = await anonymousService.listFeed({
          page,
          limit: 10,
          search: activeSearch,
          emoticonId: activeMood,
        });

        if (requestId !== wallRequestId.current) return;
        if (res.data) {
          const incoming = res.data.items || [];
          if (page === 1) {
            setAnonymousItems(incoming);
          } else {
            setAnonymousItems((prev) => {
              const seen = new Set(prev.map((item) => item.id));
              return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
            });
          }
          setWallPagination(res.data.pagination || null);
          setWallVersion((v) => v + 1);
        }
      } catch (err) {
        if (requestId === wallRequestId.current) {
          console.error('Failed to load anonymous wall:', err);
        }
      } finally {
        if (requestId === wallRequestId.current) {
          setWallLoading(false);
        }
      }
    },
    [debouncedSearch, selectedMoodFilter]
  );

  useEffect(() => {
    void Promise.resolve().then(() => {
      void fetchEmoticons();
    });
  }, [fetchEmoticons]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      void fetchAnonymousWall(1);
    });
  }, [fetchAnonymousWall]);

  useEffect(
    () =>
      subscribeToAnonymousWallEvents(
        (event) => {
          if (event.type === 'post_created') {
            const query = debouncedSearch.toLowerCase();
            const matchesSearch =
              !query ||
              (event.item.title || '').toLowerCase().includes(query) ||
              event.item.content.toLowerCase().includes(query);
            const matchesMood =
              selectedMoodFilter === null ||
              event.item.emoticons_id === selectedMoodFilter;
            if (!matchesSearch || !matchesMood) return;

            wallRequestId.current += 1;
            setWallLoading(false);
            setAnonymousItems((prev) => {
              const existingIndex = prev.findIndex(
                (item) => item.id === event.item.id
              );
              if (existingIndex >= 0) {
                return prev.map((item) =>
                  item.id === event.item.id ? { ...item, ...event.item } : item
                );
              }
              return [event.item, ...prev];
            });
            setWallPagination((prev) =>
              prev
                ? {
                    ...prev,
                    total: prev.total + 1,
                    has_next: prev.total + 1 > prev.per_page * prev.current_page,
                  }
                : prev
            );
            return;
          }

          wallRequestId.current += 1;
          setWallLoading(false);
          if (event.type === 'post_deleted') {
            setAnonymousItems((prev) =>
              prev.filter((item) => item.id !== event.id)
            );
            setWallPagination((prev) =>
              prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev
            );
            return;
          }

          setAnonymousItems((prev) =>
            prev.map((item) =>
              item.id === event.id
                ? {
                    ...item,
                    likes_count: event.likes_count,
                    ...(event.is_liked !== undefined
                      ? { is_liked: event.is_liked }
                      : {}),
                  }
                : item
            )
          );
        },
        () => void fetchAnonymousWall(1)
      ),
    [debouncedSearch, fetchAnonymousWall, selectedMoodFilter]
  );

  const handleAnonymousPostSuccess = useCallback(
    (created?: AnonymousCapsule) => {
      if (!created) {
        void fetchAnonymousWall(1);
        return;
      }

      const q = debouncedSearch.toLowerCase();
      const matchesSearch =
        !q ||
        (created.title || '').toLowerCase().includes(q) ||
        created.content.toLowerCase().includes(q);
      const matchesMood =
        selectedMoodFilter === null ||
        created.emoticons_id === selectedMoodFilter;

      if (matchesSearch && matchesMood) {
        setAnonymousItems((prev) => {
          const exists = prev.some((item) => item.id === created.id);
          return exists ? prev : [created, ...prev];
        });
      }
    },
    [debouncedSearch, fetchAnonymousWall, selectedMoodFilter]
  );

  const handleAnonymousDeleteSuccess = useCallback((deletedId: number) => {
    setAnonymousItems((prev) => prev.filter((item) => item.id !== deletedId));
    setWallPagination((prev) =>
      prev ? { ...prev, total: Math.max(0, prev.total - 1) } : prev
    );
  }, []);

  return {
    emoticons,
    anonymousItems,
    wallLoading,
    wallPagination,
    wallVersion,
    fetchEmoticons,
    fetchAnonymousWall,
    handleAnonymousPostSuccess,
    handleAnonymousDeleteSuccess,
  };
}
