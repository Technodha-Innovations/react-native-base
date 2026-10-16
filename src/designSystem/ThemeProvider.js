// created by Lakshit Desai
import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import tokens from './tokens/themeTokens';
import { useThemeStore } from '../store/stores';
import { preferences } from '../core/storage/nativeStorage';
const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
  const mode = useThemeStore(s => s.mode);
  const system = useColorScheme();
  const dark = (mode === 'system' ? system : mode) === 'dark';
  const value = useMemo(
    () => ({
      ...tokens,
      ...(dark ? tokens.dark : tokens.light),
      dark,
      mode,
      async setMode(next) {
        if (!['system', 'light', 'dark'].includes(next))
          throw new Error('Invalid theme mode');
        await preferences.save('theme', next);
        useThemeStore.getState().setMode(next);
      },
    }),
    [dark, mode],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
export const useTheme = () => useContext(ThemeContext);
