import React from 'react';
import { X } from 'lucide-react';

export function ProgressBar({
  value,
  tone = 'accent',
  height = 'h-1.5',
}: {
  value: number;
  tone?: 'accent' | 'ok' | 'warn' | 'bad' | 'lab';
  height?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const bg =
    tone === 'ok'
      ? 'var(--status-ok)'
      : tone === 'warn'
        ? 'var(--status-warn)'
        : tone === 'bad'
          ? 'var(--status-bad)'
          : tone === 'lab'
            ? 'var(--lab)'
            : 'var(--accent)';
  return (
    <div
      className={`w-full overflow-hidden rounded-full ${height}`}
      style={{ background: 'var(--divider)' }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300 ease-out"
        style={{ width: `${clamped}%`, background: bg }}
      />
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'lab' | 'ok' | 'warn' | 'bad' | 'info';
  className?: string;
}) {
  const styles: Record<string, React.CSSProperties> = {
    neutral: {
      background: 'var(--glass-surface-subtle)',
      color: 'var(--text-secondary)',
      borderColor: 'var(--glass-border)',
    },
    accent: {
      background: 'var(--accent-soft)',
      color: 'var(--accent)',
      borderColor: 'var(--accent-border)',
    },
    lab: {
      background: 'var(--lab-soft)',
      color: 'var(--lab)',
      borderColor: 'var(--lab-border)',
    },
    ok: {
      background: 'var(--status-ok-soft)',
      color: 'var(--status-ok)',
      borderColor: 'var(--status-ok-border)',
    },
    warn: {
      background: 'var(--status-warn-soft)',
      color: 'var(--status-warn)',
      borderColor: 'var(--status-warn-border)',
    },
    bad: {
      background: 'var(--status-bad-soft)',
      color: 'var(--status-bad)',
      borderColor: 'var(--status-bad-border)',
    },
    info: {
      background: 'var(--status-info-soft)',
      color: 'var(--status-info)',
      borderColor: 'var(--status-info-border)',
    },
  };
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight ${className}`}
      style={styles[tone]}
    >
      {children}
    </span>
  );
}

export function SheetDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-slate-950/38 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="glass-strong animate-sheet relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-3xl md:h-full md:max-h-full md:max-w-lg md:rounded-l-3xl md:rounded-tr-none">
        <div className="flex items-start justify-between gap-3 border-b px-5 pt-4 pb-3.5" style={{ borderColor: 'var(--divider)' }}>
          <div className="min-w-0">
            <h2 className="font-display truncate text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors hover:opacity-80"
            style={{
              background: 'var(--glass-surface-subtle)',
              borderColor: 'var(--glass-border)',
              color: 'var(--text-secondary)',
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 pb-safe">{children}</div>
      </div>
    </div>
  );
}
