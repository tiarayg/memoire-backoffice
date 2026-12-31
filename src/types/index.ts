export interface User {
  id: number;
  name: string;
  email: string;
  is_admin?: boolean;
}

export interface Emoticon {
  id: number;
  name: string;
}

export interface CapsuleItem {
  capsule_user_id: number;
  capsule: {
    id: number;
    unique_id: string;
    capsule_type: 'personal' | 'group';
    name?: string;
    description?: string | null;
    created_at?: string | null;
    date_open: string;
    is_open: boolean;
    is_unlocked: boolean;
    created_by?: number;
  };
  creator?: {
    id: number;
    name: string;
    email: string;
  };
  total_members: number;
}

export interface CapsuleDraftItem {
  id: number;
  capsule_type: 'personal' | 'group';
  name: string;
  description: string | null;
  created_at: string | null;
  date_open: string | null;
}

export interface CapsuleContentImage {
  id: number;
  img_url: string;
}

export interface CapsuleContent {
  id: number;
  capsule_id: number;
  user_id: number;
  title: string;
  content: string;
  author?: {
    id: number;
    name: string;
  };
  emoticon?: Emoticon;
  images?: CapsuleContentImage[];
  created_at?: string;
}

export interface CapsuleDetailsResponse {
  capsule: {
    id: number;
    unique_id: string;
    capsule_type: 'personal' | 'group';
    name?: string;
    description?: string | null;
    created_at?: string | null;
    date_open: string;
    is_open: boolean;
    is_unlocked: boolean;
  };
  membership: {
    id: number;
    is_creator: boolean;
  };
  contents: CapsuleContent[];
}

export interface AnonymousCapsuleImage {
  id: number;
  img_url: string;
}

export interface AnonymousCapsule {
  id: number;
  emoticons_id: number;
  title?: string;
  content: string;
  emoticon?: Emoticon;
  images?: AnonymousCapsuleImage[];
  likes_count: number;
  is_liked?: boolean;
  can_delete?: boolean;
  created_at?: string;
}

export interface Pagination {
  total: number;
  total_pages: number;
  current_page: number;
  per_page: number;
  has_next: boolean;
  has_prev: boolean;
}
