import { apiRequest } from './api';
import type { User } from '../types';

export interface AuthResponse {
  user: User;
  token: string;
}

export const authService = {
  login(email: string, password: string) {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
  },

  register(name: string, email: string, password: string) {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    });
  },

  googleLogin(token: string) {
    return apiRequest<AuthResponse>('/auth/login-google', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  sendForgotPasswordOtp(email: string) {
    return apiRequest('/auth/forgot-password/email', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  verifyForgotPasswordOtp(email: string, otp: string) {
    return apiRequest<{ reset_token: string }>(
      '/auth/forgot-password/submit-otp',
      {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      }
    );
  },

  resetPassword(payload: {
    reset_token: string;
    new_password: string;
    confirm_password: string;
  }) {
    return apiRequest('/auth/forgot-password/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
