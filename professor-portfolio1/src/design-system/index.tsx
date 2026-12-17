import React, { useEffect, useState } from 'react';
import {
  Loader2,
  X,
  Search,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Calendar
} from 'lucide-react';
import { getInitials, isValidCustomPhoto } from '../components/UserAvatar';

// ============================================================================
// BUTTON (40px height, primary / secondary / outline / ghost / danger)
// ============================================================================
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  loading = false,
  disabled,
  icon,
  children,
  className = '',
  type = 'button',
  ...rest
}) => {
  const variantClasses: Record<ButtonVariant, string> = {
    primary: 'bg-[#52268A] hover:bg-[#43206F] text-white border border-transparent',
    secondary: 'bg-[#F3EDFB] hover:bg-[#E7DBF8] text-[#52268A] border border-[#E4DAF2]',
    outline: 'bg-white hover:bg-[#F7F5FB] text-[#2B1F3D] border border-[#E4DAF2]',
    ghost: 'bg-transparent hover:bg-[#F3EDFB] text-[#5B5570] hover:text-[#2B1F3D] border border-transparent',
    danger: 'bg-[#C0262D] hover:bg-[#9E1E24] text-white border border-transparent'
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`h-10 px-4 rounded-[12px] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52268A] whitespace-nowrap ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
};

// ============================================================================
// CARD & STAT CARD
// ============================================================================
interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ children, className = '', padding = 'md' }) => {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
      ? 'p-4'
      : padding === 'lg'
      ? 'p-6'
      : 'p-5';
  return (
    <div
      className={`bg-white rounded-[16px] border border-[#E4DAF2] shadow-[0_4px_16px_rgba(43,31,61,0.06)] ${padClass} ${className}`}
    >
      {children}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  numericTarget?: number;
  subtext?: string;
  deltaPercent?: number | null;
  icon?: React.ReactNode;
  highlight?: boolean;
  onClick?: () => void;
  badge?: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  numericTarget,
  subtext,
  deltaPercent,
  icon,
  highlight = false,
  onClick,
  badge
}) => {
  const [displayNum, setDisplayNum] = useState<number | null>(
    typeof numericTarget === 'number' ? numericTarget : null
  );

  useEffect(() => {
    if (typeof numericTarget !== 'number') {
      setDisplayNum(null);
      return;
    }
    const start = displayNum ?? numericTarget;
    if (start === numericTarget) return;
    const duration = 400;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setDisplayNum(Math.round(start + (numericTarget - start) * p));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [numericTarget]);

  const renderedValue =
    typeof numericTarget === 'number' && typeof value === 'string' && value.startsWith('₹')
      ? `₹${(displayNum ?? numericTarget).toLocaleString('en-IN')}`
      : typeof numericTarget === 'number' && typeof value === 'number'
      ? (displayNum ?? numericTarget).toLocaleString('en-IN')
      : value;

  const Wrapper: any = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full rounded-[16px] border border-[#E4DAF2] shadow-[0_4px_16px_rgba(43,31,61,0.06)] p-4 transition-colors duration-500 ${
        highlight ? 'bg-[#F3EDFB]' : 'bg-white'
      } ${onClick ? 'cursor-pointer hover:border-[#52268A] focus-visible:outline-2 focus-visible:outline-[#52268A]' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-semibold text-[#5B5570] uppercase tracking-wider">
          {label}
        </span>
        {icon && (
          <span className="w-8 h-8 rounded-[10px] bg-[#F3EDFB] text-[#52268A] flex items-center justify-center shrink-0">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-2 flex-wrap">
        <span className="text-2xl font-extrabold text-[#2B1F3D] tabular-nums">
          {renderedValue}
        </span>
        {typeof deltaPercent === 'number' && (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
              deltaPercent >= 0
                ? 'text-[#12805C] bg-[#ECFDF5]'
                : 'text-[#C0262D] bg-[#FEF2F2]'
            }`}
          >
            {deltaPercent >= 0 ? (
              <TrendingUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{deltaPercent >= 0 ? `+${deltaPercent}%` : `${deltaPercent}%`}</span>
          </span>
        )}
        {badge}
      </div>

      {subtext && <p className="mt-1 text-[12px] text-[#5B5570] truncate">{subtext}</p>}
    </Wrapper>
  );
};

// ============================================================================
// BADGE
// ============================================================================
export type BadgeTone = 'purple' | 'blue' | 'green' | 'amber' | 'red' | 'neutral';

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => {
  const tones: Record<BadgeTone, string> = {
    purple: 'bg-[#F3EDFB] text-[#52268A] border-[#E4DAF2]',
    blue: 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]',
    green: 'bg-[#ECFDF5] text-[#12805C] border-[#A7F3D0]',
    amber: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    red: 'bg-[#FEF2F2] text-[#C0262D] border-[#FECACA]',
    neutral: 'bg-[#F7F5FB] text-[#5B5570] border-[#E4DAF2]'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

// ============================================================================
// AVATAR (photo or initials, never another person's face)
// ============================================================================
export const Avatar: React.FC<{
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ src, name, size = 'md', className = '' }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const dims =
    size === 'sm' ? 'w-8 h-8 text-[11px]' : size === 'lg' ? 'w-12 h-12 text-sm' : 'w-9 h-9 text-xs';

  if (!failed && isValidCustomPhoto(src)) {
    return (
      <img
        src={src}
        alt={`Portrait of ${name}`}
        onError={() => setFailed(true)}
        className={`${dims} rounded-full object-cover object-top border border-[#E4DAF2] shrink-0 ${className}`}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={`Initials for ${name}`}
      className={`${dims} rounded-full bg-[#52268A] text-white font-bold inline-flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </span>
  );
};

// ============================================================================
// SEARCH INPUT
// ============================================================================
interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onClear,
  className = '',
  ...rest
}) => (
  <div className={`relative ${className}`}>
    <Search className="w-4 h-4 text-[#5B5570] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
    <input
      type="text"
      value={value}
      className="w-full h-10 pl-10 pr-8 rounded-[12px] bg-white border border-[#E4DAF2] focus:border-[#52268A] text-[13px] text-[#2B1F3D] placeholder-[#5B5570] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#52268A]"
      {...rest}
    />
    {value && onClear && (
      <button
        type="button"
        onClick={onClear}
        aria-label="Clear search"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5B5570] hover:text-[#2B1F3D] cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);

// ============================================================================
// DATE RANGE PICKER
// ============================================================================
export type DateRangePreset = 'today' | '7d' | '30d' | 'custom';

export interface DateRangeValue {
  preset: DateRangePreset;
  startDate?: string;
  endDate?: string;
}

export const DateRangePicker: React.FC<{
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
}> = ({ value, onChange }) => {
  const presets: Array<{ id: DateRangePreset; label: string }> = [
    { id: 'today', label: 'Today' },
    { id: '7d', label: '7 days' },
    { id: '30d', label: '30 days' },
    { id: 'custom', label: 'Custom' }
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center bg-[#F3EDFB] p-1 rounded-[12px] border border-[#E4DAF2]">
        <Calendar className="w-3.5 h-3.5 text-[#52268A] ml-2 mr-1.5" aria-hidden="true" />
        {presets.map((p) => {
          const active = value.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ ...value, preset: p.id })}
              className={`h-8 px-3 rounded-[9px] text-[12px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#52268A] text-white'
                  : 'text-[#2B1F3D] hover:bg-white/70'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      {value.preset === 'custom' && (
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="Start date"
            value={value.startDate || ''}
            onChange={(e) => onChange({ ...value, startDate: e.target.value })}
            className="h-10 px-2.5 rounded-[12px] bg-white border border-[#E4DAF2] text-[12px] text-[#2B1F3D]"
          />
          <span className="text-xs text-[#5B5570]">to</span>
          <input
            type="date"
            aria-label="End date"
            value={value.endDate || ''}
            onChange={(e) => onChange({ ...value, endDate: e.target.value })}
            className="h-10 px-2.5 rounded-[12px] bg-white border border-[#E4DAF2] text-[12px] text-[#2B1F3D]"
          />
        </div>
      )}
    </div>
  );
};

// ============================================================================
// TABS & DROPDOWN & TOOLTIP
// ============================================================================
export const Tabs: React.FC<{
  tabs: Array<{ id: string; label: string; count?: number }>;
  activeId: string;
  onChange: (id: string) => void;
}> = ({ tabs, activeId, onChange }) => (
  <div role="tablist" className="inline-flex flex-wrap gap-1 bg-[#F3EDFB] p-1 rounded-[12px] border border-[#E4DAF2]">
    {tabs.map((t) => {
      const active = t.id === activeId;
      return (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(t.id)}
          className={`h-9 px-3.5 rounded-[9px] text-[13px] font-semibold transition-colors cursor-pointer ${
            active ? 'bg-[#52268A] text-white' : 'text-[#2B1F3D] hover:bg-white/70'
          }`}
        >
          {t.label}
          {typeof t.count === 'number' ? ` (${t.count})` : ''}
        </button>
      );
    })}
  </div>
);

export const Tooltip: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <span className="relative group inline-flex items-center" title={label}>
    {children}
  </span>
);

export const Dropdown: React.FC<{
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right';
}> = ({ trigger, children, align = 'right' }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div
            onClick={() => setOpen(false)}
            className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-2 min-w-[180px] z-40 bg-white rounded-[12px] border border-[#E4DAF2] shadow-[0_12px_32px_rgba(43,31,61,0.14)] py-1`}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================================
// MODAL, DRAWER, CONFIRM DIALOG, TOAST
// ============================================================================
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${maxWidth} bg-white rounded-[16px] border border-[#E4DAF2] shadow-2xl overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-[#E4DAF2] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#2B1F3D]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#5B5570] hover:bg-[#F3EDFB] hover:text-[#2B1F3D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full sm:max-w-lg bg-white h-full border-l border-[#E4DAF2] shadow-2xl flex flex-col"
      >
        <div className="px-5 py-4 border-b border-[#E4DAF2] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#2B1F3D] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-[#5B5570] mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-[#5B5570] hover:bg-[#F3EDFB] hover:text-[#2B1F3D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
  onConfirm,
  onCancel
}) => (
  <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
    <p className="text-sm text-[#5B5570] leading-relaxed">{message}</p>
    <div className="mt-5 flex items-center justify-end gap-2.5">
      <Button variant="outline" onClick={onCancel} disabled={loading}>
        {cancelLabel}
      </Button>
      <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

export const Toast: React.FC<{
  message: string | null;
  tone?: 'success' | 'error' | 'warning' | 'info';
  onDismiss: () => void;
}> = ({ message, tone = 'info', onDismiss }) => {
  if (!message) return null;
  const styles: Record<string, string> = {
    success: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#12805C]',
    error: 'border-[#FECACA] bg-[#FEF2F2] text-[#C0262D]',
    warning: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
    info: 'border-[#E4DAF2] bg-[#F3EDFB] text-[#52268A]'
  };
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[12px] border shadow-lg text-[13px] font-semibold ${styles[tone]}`}
    >
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="p-0.5 cursor-pointer">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

// ============================================================================
// PAGE HEADER (title, subtitle, breadcrumb, action buttons)
// ============================================================================
export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  breadcrumbs: Array<{ label: string; onClick?: () => void }>;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}> = ({ title, subtitle, breadcrumbs, actions, badge }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
    <div className="space-y-1">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] font-medium text-[#5B5570]">
        {breadcrumbs.map((b, idx) => (
          <React.Fragment key={`${b.label}-${idx}`}>
            {idx > 0 && <span aria-hidden="true">/</span>}
            {b.onClick ? (
              <button
                type="button"
                onClick={b.onClick}
                className="hover:text-[#52268A] hover:underline cursor-pointer"
              >
                {b.label}
              </button>
            ) : (
              <span className={idx === breadcrumbs.length - 1 ? 'text-[#2B1F3D] font-semibold' : ''}>
                {b.label}
              </span>
            )}
          </React.Fragment>
        ))}
      </nav>
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1F3D] tracking-tight">
          {title}
        </h1>
        {badge}
      </div>
      {subtitle && <p className="text-[13px] text-[#5B5570]">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

// ============================================================================
// DATA TABLE (sticky header, sortable, pagination, skeleton, empty, error+Retry)
// ============================================================================
export interface DataColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyMessage = 'No records found.',
  sortBy,
  sortDir,
  onSort,
  page = 1,
  totalPages = 1,
  totalCount,
  onPageChange,
  onRowClick
}: {
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyMessage?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  page?: number;
  totalPages?: number;
  totalCount?: number;
  onPageChange?: (p: number) => void;
  onRowClick?: (row: T) => void;
}) {
  if (error) {
    return (
      <Card className="text-center py-10 space-y-3">
        <AlertCircle className="w-8 h-8 text-[#C0262D] mx-auto" aria-hidden="true" />
        <p className="text-sm font-semibold text-[#2B1F3D]">{error}</p>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        )}
      </Card>
    );
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="overflow-x-auto max-h-[600px]">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#F7F5FB] border-b border-[#E4DAF2]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#5B5570] whitespace-nowrap ${col.className || ''}`}
                >
                  {col.sortable && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#52268A] cursor-pointer"
                    >
                      <span>{col.header}</span>
                      {sortBy === col.key ? (
                        sortDir === 'asc' ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )
                      ) : null}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1ECF7] text-[13px] text-[#2B1F3D]">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5">
                      <div className="h-4 bg-[#F3EDFB] rounded animate-pulse w-3/4" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-[#5B5570]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`hover:bg-[#F7F5FB] transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3 align-middle ${col.className || ''}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {onPageChange && (totalPages > 1 || typeof totalCount === 'number') && (
        <div className="px-4 py-3 border-t border-[#E4DAF2] bg-[#FAF9FC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B5570]">
          <span>
            {typeof totalCount === 'number'
              ? `${totalCount} total records · Page ${page} of ${totalPages}`
              : `Page ${page} of ${totalPages}`}
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="h-8 px-2.5"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="h-8 px-2.5"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
