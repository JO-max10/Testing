import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getTodayISO } from '../utils/finance';
import { Icon } from './Icons';

function parseISO(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y, month: m - 1, day: d };
}

function formatDisplayDate(iso) {
  const p = parseISO(iso);
  if (!p) return 'Select date';
  const dt = new Date(p.year, p.month, p.day);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function toISO(year, monthIndex, day) {
  const dt = new Date(year, monthIndex, day);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CustomDatePicker({
  value,
  onChange,
  disabled = false,
  placeholder = 'Select date',
  style = {},
}) {
  const todayISO = getTodayISO();
  const parsedValue = parseISO(value);
  const parsedToday = parseISO(todayISO);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsedValue?.year ?? parsedToday.year);
  const [viewMonth, setViewMonth] = useState(parsedValue?.month ?? parsedToday.month);
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false, width: 292 });

  const wrapRef = useRef(null);
  const popRef = useRef(null);

  const updatePosition = useCallback(() => {
    if (!wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const popWidth = Math.min(300, window.innerWidth - 20);
    const estHeight = 328;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < estHeight && spaceAbove > spaceBelow;

    let left = rect.left;
    if (left + popWidth > window.innerWidth - 10) {
      left = Math.max(10, window.innerWidth - popWidth - 10);
    }

    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
      width: popWidth,
    });
  }, []);

  const handleOpenToggle = () => {
    if (!open) {
      const p = parseISO(value) || parsedToday;
      setViewYear(p.year);
      setViewMonth(p.month);
    }
    setOpen((v) => !v);
  };

  useLayoutEffect(() => {
    if (open) {
      updatePosition();
    }
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      const inTrigger = wrapRef.current && wrapRef.current.contains(e.target);
      const inPop = popRef.current && popRef.current.contains(e.target);
      if (!inTrigger && !inPop) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, updatePosition]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
    const cells = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = daysInPrev - i;
      const iso = toISO(viewYear, viewMonth - 1, d);
      cells.push({ day: new Date(viewYear, viewMonth - 1, d).getDate(), iso, outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toISO(viewYear, viewMonth, d), outside: false });
    }
    const trailing = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      const iso = toISO(viewYear, viewMonth + 1, d);
      cells.push({ day: d, iso, outside: true });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const popover = open
    ? createPortal(
        <div
          ref={popRef}
          className="custom-datepicker-pop"
          role="dialog"
          aria-label="Choose date"
          style={{
            position: 'fixed',
            top: coords.openUp ? 'auto' : coords.top,
            bottom: coords.openUp ? window.innerHeight - coords.top : 'auto',
            left: coords.left,
            width: coords.width,
            zIndex: 10000,
          }}
        >
          <div className="custom-datepicker-head">
            <button
              type="button"
              className="custom-datepicker-nav"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            <span className="custom-datepicker-title">{monthLabel}</span>
            <button
              type="button"
              className="custom-datepicker-nav"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>

          <div className="custom-datepicker-weekdays">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="custom-datepicker-grid">
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayISO;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  className={`custom-datepicker-day ${cell.outside ? 'outside' : ''} ${
                    isSelected ? 'selected' : ''
                  } ${isToday ? 'today' : ''}`}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="custom-datepicker-foot">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onChange(todayISO);
                setOpen(false);
              }}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <div ref={wrapRef} className={`custom-select-wrap ${open ? 'is-open' : ''}`} style={style}>
      <button
        type="button"
        disabled={disabled}
        className="custom-select-trigger mono"
        onClick={handleOpenToggle}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className="custom-select-label">
          {value ? formatDisplayDate(value) : placeholder}
        </span>
        <span
          style={{
            display: 'inline-flex',
            color: open ? 'var(--brand-primary)' : 'var(--text-muted)',
            flexShrink: 0,
          }}
        >
          <Icon name="calendar" size={16} />
        </span>
      </button>

      {popover}
    </div>
  );
}
