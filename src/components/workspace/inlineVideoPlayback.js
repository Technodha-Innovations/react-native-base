// created by Lakshit Desai
import { create } from 'zustand';

// One audible player across mounted tabs and detail screens.
export const useInlineVideoPlayback = create(set => ({
  activeId: null,
  play: id => set({ activeId: id }),
  pause: id =>
    set(state => (state.activeId === id ? { activeId: null } : state)),
}));
