// created by Lakshit Desai
import React, { createContext, useContext, useMemo } from 'react';
import { session, login } from '../../services/runtime';
import { useAuthStore } from '../../store/stores';
import config from '../../config/runtimeConfig';
import { AppError } from '../errors/AppError';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const state = useAuthStore();
  const value = useMemo(
    () => ({
      ...state,
      enabled: config.features.auth,
      async login(input) {
        if (!config.features.auth)
          throw new AppError('AUTH_DISABLED', 'Authentication is disabled');
        return login(input);
      },
      logout: () => session.logout(),
      hasRole: role => state.roles.includes(role),
    }),
    [state],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
