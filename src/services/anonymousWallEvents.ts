import type { AnonymousCapsule } from '../types';
import {
  API_BASE_URL,
  clearStoredAuth,
  getStoredToken,
  UNAUTHORIZED_EVENT,
} from './api';

export type AnonymousWallEvent =
  | { type: 'post_created'; item: AnonymousCapsule }
  | { type: 'post_deleted'; id: number }
  | {
      type: 'like_changed';
      id: number;
      likes_count: number;
      is_liked?: boolean;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAnonymousCapsule(value: unknown): value is AnonymousCapsule {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.emoticons_id !== 'number' ||
    typeof value.content !== 'string' ||
    typeof value.likes_count !== 'number' ||
    (value.title !== undefined && typeof value.title !== 'string') ||
    (value.created_at !== undefined && typeof value.created_at !== 'string') ||
    (value.is_liked !== undefined && typeof value.is_liked !== 'boolean') ||
    (value.can_delete !== undefined && typeof value.can_delete !== 'boolean')
  ) {
    return false;
  }

  if (
    value.images !== undefined &&
    (!Array.isArray(value.images) ||
      !value.images.every(
        (image) =>
          isRecord(image) &&
          typeof image.id === 'number' &&
          typeof image.img_url === 'string'
      ))
  ) {
    return false;
  }

  return (
    value.emoticon === undefined ||
    (isRecord(value.emoticon) &&
      typeof value.emoticon.id === 'number' &&
      typeof value.emoticon.name === 'string')
  );
}

function parseEvent(raw: string): AnonymousWallEvent | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || typeof value.type !== 'string') return null;

    if (value.type === 'post_created' && isAnonymousCapsule(value.item)) {
      return { type: 'post_created', item: value.item };
    }

    if (value.type === 'post_deleted' && typeof value.id === 'number') {
      return { type: 'post_deleted', id: value.id };
    }

    if (
      value.type === 'like_changed' &&
      typeof value.id === 'number' &&
      typeof value.likes_count === 'number' &&
      (value.is_liked === undefined || typeof value.is_liked === 'boolean')
    ) {
      return {
        type: 'like_changed',
        id: value.id,
        likes_count: value.likes_count,
        ...(value.is_liked !== undefined
          ? { is_liked: value.is_liked }
          : {}),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function subscribeToAnonymousWallEvents(
  onEvent: (event: AnonymousWallEvent) => void,
  onReconnect?: () => void
): () => void {
  let active = true;
  let hasConnected = false;
  let retryDelay = 1000;
  let reconnectTimer: number | undefined;
  let controller: AbortController | undefined;

  const connect = async () => {
    const token = getStoredToken();
    if (!active || !token) return;

    controller = new AbortController();
    try {
      const response = await fetch(`${API_BASE_URL}/anonymous-capsule/events`, {
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });

      if (response.status === 401) {
        clearStoredAuth();
        window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
        return;
      }
      if (!response.ok || !response.body) {
        throw new Error(`Anonymous Wall stream failed (${response.status}).`);
      }

      if (hasConnected) onReconnect?.();
      hasConnected = true;
      retryDelay = 1000;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (active) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const data = frame
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trimStart())
            .join('\n');
          const event = data ? parseEvent(data) : null;
          if (event) onEvent(event);
        }

        if (done) break;
      }

      if (active) throw new Error('Anonymous Wall stream disconnected.');
    } catch (error) {
      if (!active || controller?.signal.aborted) return;
      console.error(error);
      reconnectTimer = window.setTimeout(() => {
        void connect();
      }, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 15000);
    }
  };

  void connect();
  return () => {
    active = false;
    if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
    controller?.abort();
  };
}
