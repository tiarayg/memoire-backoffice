import { apiRequest } from './api';
import type { Emoticon } from '../types';

export const emoticonService = {
  list() {
    return apiRequest<Emoticon[]>('/emoticons');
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
