import { useEffect, useRef, type ReactNode } from "react";

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ open, title, onClose, children }: SheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40" aria-label={title}>
      <button
        type="button"
        aria-label="Close panel"
        className="absolute inset-0 h-full w-full cursor-default bg-surface-950/75 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="absolute inset-y-0 end-0 flex w-full max-w-[480px] translate-x-0 flex-col border-s border-surface-700 bg-surface-900 shadow-2xl motion-safe:animate-sheet-in"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-surface-700 bg-surface-800/90 px-4 py-4 sm:px-6">
          <h2 id="sheet-title" className="font-display text-lg font-semibold text-white">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-xl text-slate-400 transition-colors hover:bg-surface-700 hover:text-white focus-visible:ring-2 focus-visible:ring-gold-400"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>
      </section>
    </div>
  );
}
