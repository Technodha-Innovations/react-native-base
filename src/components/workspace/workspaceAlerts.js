// created by Lakshit Desai
import { create } from 'zustand';

let nextId = 0;
export const useWorkspaceAlertStore = create((set, get) => ({
  queue: [],
  show(title, message, buttons, options) {
    const alert = {
      id: ++nextId,
      title,
      message,
      buttons: buttons?.length ? buttons : [{ text: 'OK' }],
      options: options || {},
    };
    set(state => ({ queue: [...state.queue, alert] }));
  },
  respond(id, index) {
    const alert = get().queue[0];
    if (alert?.id !== id) return;
    set(state => ({ queue: state.queue.slice(1) }));
    alert.buttons[index]?.onPress?.();
  },
  dismiss(id) {
    const alert = get().queue[0];
    if (alert?.id !== id || alert.options.cancelable === false) return;
    set(state => ({ queue: state.queue.slice(1) }));
    alert.options.onDismiss?.();
  },
  reset: () => set({ queue: [] }),
}));

export const workspaceAlert = {
  alert: (title, message, buttons, options) =>
    useWorkspaceAlertStore.getState().show(title, message, buttons, options),
};
