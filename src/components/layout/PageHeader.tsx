import type { ReactNode } from "react";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

interface PageHeaderProps {
  title: string;
  description: string;
  actions?: ReactNode;
  titleKey?: string;
}

export function PageHeader({ title, description, actions, titleKey }: PageHeaderProps) {
  useDocumentTitle(titleKey ?? title);
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-surface-700 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-400">Operation: Hired</p>
        <h1 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{description}</p>
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  );
}
