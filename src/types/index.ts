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

export interface Capsule {
  id: number;
  unique_id: string;
  name: string;
  description?: string | null;
  date_open: string;
  is_open: boolean;
  created_by?: number;
  total_members?: number;
  confirmed_members?: number;
  is_confirm_to_open?: boolean;
  creator?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface AnonymousCapsule {
  id: number;
  user_id: number;
  emoticons_id: number;
  title: string;
  content: string;
  emoticon?: Emoticon;
  images?: { id: number; img_url: string }[];
  likes_count: number;
}
