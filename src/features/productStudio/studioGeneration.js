// created by Lakshit Desai
import { create } from 'zustand';

// Product Studio jobs keep running on the server after submission, so the
// app follows every accepted job here instead of holding the Studio form.
// `draft` keeps the submitted form so a failed job can be edited and retried.
export const useStudioGeneration = create(set => ({
  tasks: [],
  restore: null,
  monitorMounted: false,
  start: task =>
    set(state => ({
      tasks: [
        { ...task, startedAt: task.startedAt || Date.now() },
        ...state.tasks.filter(item => item.id !== task.id),
      ],
    })),
  finish: (id, outcome) =>
    set(state => ({
      tasks: state.tasks.map(item =>
        item.id === id ? { ...item, finished: outcome } : item,
      ),
    })),
  dismiss: id =>
    set(state => ({ tasks: state.tasks.filter(item => item.id !== id) })),
  requestRestore: id =>
    set(state => {
      const task = state.tasks.find(item => item.id === id);
      return {
        restore: task?.draft || null,
        tasks: state.tasks.filter(item => item.id !== id),
      };
    }),
  clearRestore: () => set({ restore: null }),
  reset: () => set({ tasks: [], restore: null }),
}));
