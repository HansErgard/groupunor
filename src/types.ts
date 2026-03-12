export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  subCategory?: string;
  brand: string;
  imageUrl: string;
  stock: number;
  compatibility: string[];
  rating: number;
  reviewsCount: number;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  order?: number;
  featured?: boolean;
  isFeatured?: boolean;
  parentId?: string | null;
}

export interface Task {
  id: string;
  name: string;
  order?: number;
  categoryId?: string;
  uid?: string;
  createdAt?: any;
}

export interface Meeting {
  id: string;
  name: string;
  meeting_link?: string;
  event_link?: string;
  google_calendar?: string;
  notes?: string;
  uid?: string;
  isCompleted?: boolean;
  external_id?: string | null;
  attendees?: string;
  isStarred?: boolean;
  color?: string;
  syncStatus?: string;
  start_time?: any;
  end_time?: any;
}

export interface StatusOption {
  id: string;
  name: string;
  uid?: string;
}

export interface Email {
  id: string;
  uid: string;
  createdAt: any;
  subject?: string;
  body?: string;
  from?: string;
  to?: string;
}

export interface UserQuery {
  id: string;
  uid: string;
  query: string;
  timestamp: any;
}
