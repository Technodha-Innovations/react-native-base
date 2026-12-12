// created by Lakshit Desai
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from 'react';

export const KeyboardScreenContext = createContext(null);

// Marks a view as holding a form error, so the screen can scroll to the
// first one (see SafeAreaScreen's screenRef.revealFirstError).
export function useErrorAnchor(active) {
  const screen = useContext(KeyboardScreenContext);
  const node = useRef(null);
  useEffect(() => {
    if (!active || !screen?.registerError) return undefined;
    return screen.registerError(node);
  }, [active, screen]);
  return useCallback(value => {
    node.current = value;
  }, []);
}
