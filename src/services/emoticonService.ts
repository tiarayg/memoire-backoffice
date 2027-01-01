import { apiRequest } from './api';
import type { Emoticon, Pagination } from '../types';

export interface EmoticonListQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export const emoticonService = {
  list({ page = 1, limit = 10, search = '' }: EmoticonListQuery = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search.trim()) {
      params.set('search', search.trim());
    }
    return apiRequest<{
      items: Emoticon[];
      pagination: Pagination;
    }>(`/emoticons?${params.toString()}`);
  },

  create(name: string) {
    return apiRequest<Emoticon>('/emoticons', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() }),
    });
  },

  update(id: number, name: string) {
    return apiRequest<Emoticon>(`/emoticons/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: name.trim() }),
    });
  },

  delete(id: number) {
    return apiRequest(`/emoticons/${id}`, {
      method: 'DELETE',
    });
  },
};
