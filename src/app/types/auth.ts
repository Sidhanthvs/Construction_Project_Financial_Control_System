export interface AuthUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  role: string;
  is_staff: boolean;
  is_superuser: boolean;
}

export interface AuthNotification {
  id: string;
  type: 'info' | 'warning' | 'danger' | 'success';
  message: string;
}
