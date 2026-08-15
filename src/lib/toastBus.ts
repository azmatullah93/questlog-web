type ToastData = Record<string, unknown>;
type ToastListener = (variant: string, data: ToastData) => void;

let listener: ToastListener | null = null;

/** Registers the single consumer of programmatic toasts (ToastProvider). */
export function setToastListener(next: ToastListener | null): void {
  listener = next;
}

/** Pushes a toast from outside React (e.g. the query client error handler). */
export function pushToast(variant: string, data: ToastData): void {
  listener?.(variant, data);
}
