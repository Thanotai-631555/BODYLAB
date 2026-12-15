import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  meta?: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, meta, action }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 pb-6 border-b border-[#454545] sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        {meta && (
          <p className="text-xs font-mono text-[#A0A0A5] tracking-wide">
            {meta}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F5]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-[#A0A0A5] max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
