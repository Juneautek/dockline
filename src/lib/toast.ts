// Tiny toast bus so any module (components or plain helper modules) can
// show a message without a provider. <Toaster /> in Layout renders them.

export type ToastKind = 'info' | 'error';
export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

type Listener = (items: ToastItem[]) => void;

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

const emit = () => listeners.forEach((l) => l(items));

export function subscribeToasts(listener: Listener) {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

// Drop-in replacement for alert(). Messages that read like failures render as errors.
export function toast(message: string, kind?: ToastKind) {
  const resolved = kind ?? (/fail|error|denied|permission|too large|unavailable/i.test(message) ? 'error' : 'info');
  const id = nextId++;
  items = [...items.slice(-3), { id, message, kind: resolved }];
  emit();
  setTimeout(() => dismissToast(id), resolved === 'error' ? 7000 : 4500);
}
