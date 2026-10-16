// created by Lakshit Desai
import axios from 'axios';
import { AppError } from '../errors/AppError';
// Firebase API keys identify a project; they are public mobile configuration.
// Tokens live only in the OS credential adapter, not a second JS persistence layer.
export function firebaseRestAdapter(apiKey) {
  if (!apiKey)
    throw new AppError('FIREBASE_CONFIG', 'Firebase public API key missing');
  const http = axios.create({ timeout: 15000 });
  return {
    async login({ email, password }) {
      const { data } = await http.post(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
        { email, password, returnSecureToken: true },
      );
      return {
        accessToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + Number(data.expiresIn) * 1000,
        user: { id: data.localId, email: data.email },
        roles: [],
      };
    },
    async refresh(refreshToken) {
      const { data } = await http.post(
        `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`,
        `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
      );
      return {
        accessToken: data.id_token,
        refreshToken: data.refresh_token,
        expiresAt: Date.now() + Number(data.expires_in) * 1000,
        user: { id: data.user_id },
        roles: [],
      };
    },
  };
}
