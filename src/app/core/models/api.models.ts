export interface ApiResponse<T> {
  data: T;
  message: string;
  status: number;
  code: string;
  errors?: Record<string, string>;
  path: string;
  timestamp: string;
}

export interface PageResponse<T> {
  totalPages: number;
  totalElements: number;
  size: number;
  content: T[];
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface JwtResponse {
  token: string;
  type: string;
  refreshToken: string;
  id: string;
  username: string;
  email: string;
  nom: string;
  prenom: string;
  roles: string[];
  permissions: string[];
}