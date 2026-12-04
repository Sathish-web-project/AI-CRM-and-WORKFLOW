import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import ModalPortal from './ModalPortal';

interface DatePickerFieldProps {
  value?: string;
  onChange: (isoDate: string) => void;
  mode?: 'date' | 'month';
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  className?: string;
  style?: React.CSSProperties;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISODate(iso?: string, mode: 'date' | 'month' = 'date'): Date | null {
  if (!iso) return null;
  if (mode === 'month' && /^\d{4}-\d{2}$/.test(iso)) {
    const [y, m] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, 1);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

export default function DatePickerField({
  value = '',
  onChange,
  mode = 'date',
  placeholder,
  required = false,
  disabled = false,
  min,
  max,
  className = '',
  style,
}: DatePickerFieldProps) {
  const effectivePlaceholder = placeholder ?? (mode === 'month' ? 'Select month...' : 'Select date...');
  const defaultPanelMode = mode === 'month' ? 'months' : 'days';
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const selectedDate = useMemo(() => parseISODate(value, mode), [value, mode]);
  const todayISO = useMemo(() => {
    const now = toISODate(new Date());
    return mode === 'month' ? now.slice(0, 7) : now;
  }, [mode]);

  const [open, setOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<'days' | 'months' | 'years'>(defaultPanelMode);
  const [viewYear, setViewYear] = useState<number>(() => (selectedDate || new Date()).getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => (selectedDate || new Date()).getMonth());
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({ top: 0, left: 0, openUp: false });

  useEffect(() => {
    if (selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [selectedDate]);

  useEffect(() => {
    setPanelMode(defaultPanelMode);
  }, [defaultPanelMode]);

  const computePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = Math.min(316, window.innerWidth - 20);
    const popHeight = 385;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popHeight && rect.top > popHeight;
    const top = openUp ? Math.max(10, rect.top - popHeight - 6) : Math.min(window.innerHeight - popHeight - 10, rect.bottom + 6);
    const left = Math.max(10, Math.min(rect.left, window.innerWidth - popWidth - 10));
    setCoords({ top, left, openUp });
  };

  useEffect(() => {
    if (!open) return;
    computePosition();
    const onResizeOrScroll = () => computePosition();
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
      setPanelMode(defaultPanelMode);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setPanelMode(defaultPanelMode);
      }
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const cells: Array<{ iso: string; day: number; inMonth: boolean; isWeekend: boolean }> = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      cells.push({ iso: toISODate(d), day: d.getDate(), inMonth: false, isWeekend: d.getDay() === 0 || d.getDay() === 6 });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ iso: toISODate(d), day, inMonth: true, isWeekend: d.getDay() === 0 || d.getDay() === 6 });
    }
    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(viewYear, viewMonth + 1, day);
      cells.push({ iso: toISODate(d), day, inMonth: false, isWeekend: d.getDay() === 0 || d.getDay() === 6 });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const isDisabledDay = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const selectDate = (iso: string) => {
    if (isDisabledDay(iso)) return;
    onChange(iso);
    setOpen(false);
    setPanelMode(defaultPanelMode);
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const formattedDisplay = useMemo(() => {
    if (!selectedDate) return '';
    if (mode === 'month') {
      return `${MONTHS_SHORT[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
    }
    const dayStr = String(selectedDate.getDate()).padStart(2, '0');
    return `${dayStr} ${MONTHS_SHORT[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
  }, [selectedDate, mode]);

  const weekdayTag = useMemo(() => {
    if (!selectedDate) return '';
    if (mode === 'month') return 'MONTH';
    return selectedDate.toLocaleDateString('en-US', { weekday: 'short' });
  }, [selectedDate, mode]);

  const yearStart = Math.floor(viewYear / 12) * 12;

  return (
    <div className="relative inline-flex w-full items-center">
      {required && (
        <input
          type="text"
          tabIndex={-1}
          required
          value={value}
          onChange={() => {}}
          aria-hidden="true"
          className="sr-only pointer-events-none"
        />
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          if (!open) computePosition();
          setOpen((p) => !p);
        }}
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          textAlign: 'left',
          cursor: disabled ? 'not-allowed' : 'pointer',
          borderColor: open ? 'var(--color-primary)' : style?.borderColor,
          boxShadow: open ? '0 0 0 3px var(--color-primary-soft)' : undefined,
        }}
        className={`flex items-center justify-between gap-2 text-left transition-all ${
          className || 'w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {formattedDisplay ? (
            <>
              <span className="font-numbers font-semibold text-[var(--text-primary)] truncate">
                {formattedDisplay}
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] shrink-0">
                {weekdayTag}
              </span>
            </>
          ) : (
            <span className="text-[var(--text-tertiary)] truncate">{effectivePlaceholder}</span>
          )}
        </div>
        <span
          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors"
          style={{
            background: open ? 'var(--color-primary)' : 'var(--color-primary-soft)',
            color: open ? 'var(--text-on-primary)' : 'var(--color-primary)',
          }}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
        </span>
      </button>

      {open && (
        <ModalPortal>
          <div
            ref={popoverRef}
            className="fixed z-[10050] w-[316px] max-w-[calc(100vw-20px)] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)] overflow-hidden animate-slide-up select-none"
            style={{ top: coords.top, left: coords.left }}
          >
            {/* Top Signature Champagne Gold + Forest Accent Bar */}
            <div
              className="h-1 w-full"
              style={{
                background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary), var(--color-highlight))'
              }}
            />

            {/* Calendar Header */}
            <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/65">
              <div className="flex items-center gap-1.5">
                {mode !== 'month' && (
                  <button
                    type="button"
                    onClick={() => setPanelMode((m) => (m === 'months' ? 'days' : 'months'))}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--color-primary)] cursor-pointer transition-colors"
                  >
                    {MONTHS_FULL[viewMonth]}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPanelMode((m) => (m === 'years' ? defaultPanelMode : 'years'))}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold font-numbers bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)] hover:border-[var(--color-primary)] cursor-pointer transition-colors"
                >
                  {mode === 'month' ? `Year ${viewYear}` : viewYear}
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (panelMode === 'years') setViewYear((y) => y - 12);
                    else if (mode === 'month') setViewYear((y) => y - 1);
                    else shiftMonth(-1);
                  }}
                  aria-label="Previous"
                  className="w-7 h-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (panelMode === 'years') setViewYear((y) => y + 12);
                    else if (mode === 'month') setViewYear((y) => y + 1);
                    else shiftMonth(1);
                  }}
                  aria-label="Next"
                  className="w-7 h-7 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Date / Month Presets */}
            <div className="px-3.5 py-2 flex items-center gap-1.5 border-b border-[var(--border-color)] bg-[var(--bg-main)]/55">
              {(mode === 'month'
                ? [
                    { label: 'This Month', offset: 0 },
                    { label: 'Last Month', offset: -1 },
                    { label: 'Next Month', offset: 1 },
                  ]
                : [
                    { label: 'Today', offset: 0 },
                    { label: 'Tomorrow', offset: 1 },
                    { label: '+7 Days', offset: 7 },
                  ]
              ).map((preset) => {
                const target = new Date();
                if (mode === 'month') {
                  target.setDate(1);
                  target.setMonth(target.getMonth() + preset.offset);
                } else {
                  target.setDate(target.getDate() + preset.offset);
                }
                const iso = mode === 'month' ? toISODate(target).slice(0, 7) : toISODate(target);
                const isSelectedPreset = value === iso;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isDisabledDay(iso)}
                    onClick={() => selectDate(iso)}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      isSelectedPreset
                        ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/40'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="p-3.5">
              {panelMode === 'months' ? (
                <div className="grid grid-cols-3 gap-2 py-1">
                  {MONTHS_SHORT.map((m, idx) => {
                    const ym = `${viewYear}-${String(idx + 1).padStart(2, '0')}`;
                    const active = mode === 'month' ? value === ym : idx === viewMonth;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          if (mode === 'month') {
                            selectDate(ym);
                          } else {
                            setViewMonth(idx);
                            setPanelMode('days');
                          }
                        }}
                        className={`py-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${
                          active
                            ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent shadow-sm'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-color)] hover:border-[var(--color-primary)]/45'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              ) : panelMode === 'years' ? (
                <div className="grid grid-cols-3 gap-2 py-1">
                  {Array.from({ length: 12 }).map((_, i) => {
                    const yr = yearStart + i;
                    const active = yr === viewYear;
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setViewYear(yr);
                          setPanelMode('months');
                        }}
                        className={`py-2.5 rounded-xl text-xs font-bold font-numbers border cursor-pointer transition-all ${
                          active
                            ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent shadow-sm'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-color)] hover:border-[var(--color-primary)]/45'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  {/* Weekday Labels */}
                  <div className="grid grid-cols-7 gap-1 mb-1.5">
                    {WEEKDAYS.map((wd, idx) => (
                      <div
                        key={wd}
                        className={`text-center text-[10.5px] font-bold uppercase tracking-wider py-1 ${
                          idx === 0 || idx === 6 ? 'text-[var(--color-highlight)]' : 'text-[var(--text-tertiary)]'
                        }`}
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Day Tiles */}
                  <div className="grid grid-cols-7 gap-1">
                    {calendarCells.map((cell) => {
                      const isSelected = value === cell.iso;
                      const isToday = cell.iso === todayISO;
                      const isBlocked = isDisabledDay(cell.iso);
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isBlocked}
                          onClick={() => selectDate(cell.iso)}
                          className={`relative h-9 rounded-xl text-xs font-numbers flex flex-col items-center justify-center border transition-all ${
                            isSelected
                              ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent font-extrabold shadow-[var(--shadow-sm)] scale-[1.03]'
                              : isToday
                                ? 'bg-[var(--color-highlight-soft)] text-[var(--text-primary)] border-[var(--color-highlight)] font-bold'
                                : cell.inMonth
                                  ? 'bg-transparent border-transparent text-[var(--text-primary)] font-medium hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]'
                                  : 'bg-transparent border-transparent text-[var(--text-tertiary)] opacity-45 hover:opacity-80 hover:bg-[var(--hover-bg)]'
                          } ${isBlocked ? 'opacity-25 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <span>{cell.day}</span>
                          {isToday && !isSelected && (
                            <span className="w-1 h-1 rounded-full bg-[var(--color-highlight)] mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-3.5 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-elevated)]/65 flex items-center justify-between">
              {!required ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                    setPanelMode(defaultPanelMode);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--color-danger)] bg-transparent border-none cursor-pointer px-2 py-1 rounded-lg"
                >
                  <X className="w-3.5 h-3.5" /> Clear
                </button>
              ) : (
                <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
                  {mode === 'month' ? 'Pick a month' : 'Pick a scheduled date'}
                </span>
              )}
              <button
                type="button"
                disabled={isDisabledDay(todayISO)}
                onClick={() => selectDate(todayISO)}
                className="px-3 py-1 rounded-lg text-xs font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25 hover:bg-[var(--color-primary)] hover:text-[var(--text-on-primary)] cursor-pointer transition-colors"
              >
                {mode === 'month' ? 'This Month' : 'Today'}
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
