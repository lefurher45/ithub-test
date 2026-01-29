// lib/types.ts
export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  role?: 'CLIENT' | 'TECHNICIEN' | 'ADMIN';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  user: any;
  token: string;
}