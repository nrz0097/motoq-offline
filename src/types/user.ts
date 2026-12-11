export interface UserProfile {
  id: string; // Firebase UID
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  isAnonymous?: boolean;
  createdAt: string;
}

export interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  isGuest: boolean;
}

