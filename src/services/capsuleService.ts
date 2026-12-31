import { apiRequest } from './api';
import type {
  CapsuleDetailsResponse,
  CapsuleDraftItem,
  CapsuleItem,
  Pagination,
} from '../types';

export type CapsuleType = 'personal' | 'group';

export interface CapsuleListQuery {
  page?: number;
  limit?: number;
  capsuleType?: CapsuleType;
  search?: string;
}

export interface CapsuleDraftDetail {
  capsule: {
    capsule_type: CapsuleType;
    name: string;
    description: string | null;
    date_open: string | null;
  };
  contents: Array<{ images?: Array<{ id: number; img_url?: string }> }>;
}

export const capsuleService = {
  list({ page = 1, limit = 10, capsuleType, search = '' }: CapsuleListQuery = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (capsuleType) params.set('capsule_type', capsuleType);
    if (search.trim()) params.set('search', search.trim());

    return apiRequest<{
      items: CapsuleItem[];
      pagination: Pagination;
    }>(`/capsules?${params.toString()}`);
  },

  create(formData: FormData) {
    return apiRequest<{ id: number; unique_id: string; capsule_type: CapsuleType }>(
      '/capsules',
      {
        method: 'POST',
        body: formData,
      }
    );
  },

  getContents(capsuleId: number) {
    return apiRequest<CapsuleDetailsResponse>(`/capsules/${capsuleId}/contents`);
  },

  join(payload: {
    capsule_unique_id: string;
    capsule_password: string;
    capsule_user_secret_key: string;
  }) {
    return apiRequest('/capsules/join', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  delete(capsuleId: number) {
    return apiRequest(`/capsules/${capsuleId}`, {
      method: 'DELETE',
    });
  },

  leave(capsuleId: number) {
    return apiRequest(`/capsules/${capsuleId}/membership`, {
      method: 'DELETE',
    });
  },

  listDrafts() {
    return apiRequest<CapsuleDraftItem[]>('/capsules/drafts');
  },

  getDraft(draftId: number) {
    return apiRequest<CapsuleDraftDetail>(`/capsules/drafts/${draftId}`);
  },

  createDraft(formData: FormData) {
    return apiRequest<{ id: number; capsule_type: CapsuleType }>('/capsules/drafts', {
      method: 'POST',
      body: formData,
    });
  },

  updateDraft(draftId: number, formData: FormData) {
    return apiRequest<CapsuleDraftDetail>(`/capsules/drafts/${draftId}`, {
      method: 'PATCH',
      body: formData,
    });
  },

  sealDraft(draftId: number, formData: FormData) {
    return apiRequest<{ id: number; capsule_type: CapsuleType; is_draft: boolean }>(
      `/capsules/drafts/${draftId}/seal`,
      {
        method: 'POST',
        body: formData,
      }
    );
  },
};
