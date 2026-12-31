import { apiRequest } from './api';
import type { AnonymousCapsule, Emoticon, Pagination } from '../types';

export interface AnonymousFeedQuery {
  page?: number;
  limit?: number;
  search?: string;
  emoticonId?: number | null;
}

export const anonymousService = {
  listEmoticons() {
    return apiRequest<Emoticon[]>('/anonymous-capsule/list-emoticon');
  },

  listFeed({ page = 1, limit = 10, search = '', emoticonId = null }: AnonymousFeedQuery = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort: 'latest',
    });
    if (search.trim()) params.set('search', search.trim());
    if (emoticonId !== null) params.set('emoticon_id', String(emoticonId));

    return apiRequest<{
      items: AnonymousCapsule[];
      pagination: Pagination;
    }>(`/anonymous-capsule?${params.toString()}`);
  },

  getById(id: number | string) {
    return apiRequest<AnonymousCapsule>(`/anonymous-capsule/${id}`);
  },

  create(formData: FormData) {
    return apiRequest<AnonymousCapsule>('/anonymous-capsule', {
      method: 'POST',
      body: formData,
    });
  },

  toggleLike(anonymousCapsuleId: number) {
    return apiRequest<{
      id: number;
      liked: boolean;
      likes_count: number;
      message: string;
    }>('/anonymous-capsule/like', {
      method: 'POST',
      body: JSON.stringify({ anonymous_capsule_id: anonymousCapsuleId }),
    });
  },

  delete(id: number) {
    return apiRequest(`/anonymous-capsule/${id}`, {
      method: 'DELETE',
    });
  },
};
