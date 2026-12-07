import { useMemo, useState } from 'react';
import {
  computeCalendarMonth,
  formatINR,
  formatShortINR,
  getTodayISO,
} from '../utils/finance';
import { Icon } from './Icons';

export function CalendarLedgerView({
  state,
  snapshot,
  onOpenModalForDate,
  onDeleteIncome,
  onDeleteExpense,
  onDeleteTransfer,
}) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [mode, setMode] = useState('calendar'); // 'calendar' | 'passbook'
  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'income' | 'expense' | 'transfer'

  const { cells, monthSummary } = useMemo(
    () => computeCalendarMonth(state, viewYear, viewMonth, snapshot.activeDailyLimit),
    [state, viewYear, viewMonth, snapshot.activeDailyLimit]
  );

  const selectedCell = cells.find((c) => !c.empty && c.dateISO === selectedDate);

  const shiftMonth = (delta) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const accountsMap = useMemo(() => {
    const map = {};
    (state.accounts || []).forEach((a) => {
      map[a.id] = a.name;
    });
    return map;
  }, [state.accounts]);

  // Unified passbook entries for selected month
  const passbookEntries = useMemo(() => {
    const mk = monthSummary.monthKey;
    const list = [
      ...(state.incomes || [])
        .filter((i) => (i.date || '').startsWith(mk))
        .map((i) => ({ ...i, txType: 'income' })),
      ...(state.dailyExpenses || [])
        .filter((e) => (e.date || '').startsWith(mk))
        .map((e) => ({ ...e, txType: 'expense' })),
      ...(state.transfers || [])
        .filter((t) => (t.date || '').startsWith(mk))
        .map((t) => ({ ...t, txType: 'transfer' })),
    ];
    return list
      .filter((x) => txFilter === 'all' || x.txType === txFilter)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [state.incomes, state.dailyExpenses, state.transfers, monthSummary.monthKey, txFilter]);

  const handleDelete = (tx) => {
    if (tx.txType === 'income') onDeleteIncome(tx.id);
    else if (tx.txType === 'expense') onDeleteExpense(tx.id);
    else if (tx.txType === 'transfer') onDeleteTransfer(tx.id);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Month Navigator & Mode Switch */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <Icon name="chevronLeft" size={17} />
            </button>
            <strong style={{ fontSize: '1.05rem', minWidth: 148, textAlign: 'center' }}>
              {monthSummary.monthLabel}
            </strong>
            <button className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month">
              <Icon name="chevronRight" size={17} />
            </button>
          </div>

          <div className="tabs">
            <button
              className={`tab-btn ${mode === 'calendar' ? 'active' : ''}`}
              onClick={() => setMode('calendar')}
            >
              Calendar View
            </button>
            <button
              className={`tab-btn ${mode === 'passbook' ? 'active' : ''}`}
              onClick={() => setMode('passbook')}
            >
              Passbook List
            </button>
          </div>
        </div>

        {/* Monthly Totals Bar */}
        <div className="grid-4" style={{ marginTop: 14 }}>
          <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-surface-muted)' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              INCOME
            </div>
            <div className="mono" style={{ fontWeight: 800, color: 'var(--brand-blue)' }}>
              {formatINR(monthSummary.totalIncome)}
            </div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-surface-muted)' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              EXPENSES
            </div>
            <div className="mono" style={{ fontWeight: 800, color: 'var(--brand-red)' }}>
              {formatINR(monthSummary.totalExpense)}
            </div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-surface-muted)' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              TRANSFERS
            </div>
            <div className="mono" style={{ fontWeight: 800 }}>
              {formatINR(monthSummary.totalTransfer)}
            </div>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-surface-muted)' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              NET FLOW
            </div>
            <div className="mono" style={{ fontWeight: 800, color: 'var(--brand-primary)' }}>
              {formatINR(monthSummary.totalIncome - monthSummary.totalExpense)}
            </div>
          </div>
        </div>
      </div>

      {mode === 'calendar' ? (
        <div className="grid-asymmetric">
          {/* Calendar Grid */}
          <div className="card">
            <div className="calendar-weekdays">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="calendar-weekday">
                  {d}
                </div>
              ))}
            </div>

            <div className="calendar-grid">
              {cells.map((cell) => {
                if (cell.empty) {
                  return <div key={cell.key} className="calendar-cell empty" />;
                }
                const isSelected = cell.dateISO === selectedDate;
                const isToday = cell.dateISO === snapshot.todayISO;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateISO)}
                    className={`calendar-cell ${isSelected ? 'selected' : ''} ${
                      isToday ? 'today' : ''
                    } ${cell.overDailyLimit ? 'over-limit' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        width: '100%',
                      }}
                    >
                      <span className="cal-day-num mono">{cell.day}</span>
                      <span className="cal-dot-row">
                        {cell.dueAssets.length > 0 && (
                          <span
                            className="cal-marker-dot"
                            style={{ background: '#f59e0b' }}
                            title="Vehicle/Asset Service Due"
                          />
                        )}
                        {cell.dueRecharges.length > 0 && (
                          <span
                            className="cal-marker-dot"
                            style={{ background: '#8b5cf6' }}
                            title="Recharge Due"
                          />
                        )}
                      </span>
                    </div>

                    <div className="cal-amounts mono">
                      {cell.incomeTotal > 0 && (
                        <span className="cal-inc">+{formatShortINR(cell.incomeTotal)}</span>
                      )}
                      {cell.expenseTotal > 0 && (
                        <span className="cal-exp">-{formatShortINR(cell.expenseTotal)}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                gap: 14,
                flexWrap: 'wrap',
                marginTop: 12,
                fontSize: '0.74rem',
                color: 'var(--text-muted)',
              }}
            >
              <span>Red shade = Exceeded Daily Limit</span>
              <span>• Amber dot = Service Due</span>
              <span>• Purple dot = Recharge Due</span>
            </div>
          </div>

          {/* Selected Day Inspector */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title mono">{selectedDate}</h2>
                <p className="card-subtitle">
                  {selectedCell
                    ? `Income ${formatINR(selectedCell.incomeTotal)} • Expense ${formatINR(
                        selectedCell.expenseTotal
                      )}`
                    : 'Tap any date to view or add entries'}
                </p>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onOpenModalForDate(selectedDate, 'expense')}
              >
                <Icon name="plus" size={14} />
                Add Entry
              </button>
            </div>

            {selectedCell?.overDailyLimit && (
              <div className="alert-banner danger" style={{ marginBottom: 12, padding: '10px 12px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                  Exceeded daily limit ({formatINR(snapshot.activeDailyLimit)}) on this day.
                </span>
              </div>
            )}

            {selectedCell?.dueAssets.map((a) => (
              <div
                key={a.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--brand-amber-soft)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                Service Due: {a.name} (Est. {formatINR(a.estimatedCost)})
              </div>
            ))}

            {selectedCell?.dueRecharges.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--brand-purple-soft)',
                  color: 'var(--brand-purple)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                Recharge Due: {r.title} ({formatINR(r.amount)})
              </div>
            ))}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {!selectedCell || selectedCell.transactions.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '0.84rem',
                    border: '1px dashed var(--border-strong)',
                    borderRadius: 12,
                  }}
                >
                  No transactions recorded on {selectedDate}.
                </div>
              ) : (
                selectedCell.transactions.map((tx) => (
                  <div key={tx.id} className="mobile-item-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                          {tx.title || tx.note || tx.category}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {tx.txType === 'transfer'
                            ? `${accountsMap[tx.fromAccountId] || 'From'} → ${
                                accountsMap[tx.toAccountId] || 'To'
                              }`
                            : `${tx.category} • ${accountsMap[tx.accountId] || tx.paymentMode || 'Account'}`}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className="mono"
                          style={{
                            fontWeight: 800,
                            color:
                              tx.txType === 'income'
                                ? 'var(--brand-blue)'
                                : tx.txType === 'expense'
                                ? 'var(--brand-red)'
                                : 'var(--text-primary)',
                          }}
                        >
                          {tx.txType === 'income' ? '+' : tx.txType === 'expense' ? '-' : ''}
                          {formatINR(tx.amount)}
                        </span>
                        <button
                          className="icon-btn"
                          onClick={() => handleDelete(tx)}
                          title="Delete entry"
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Passbook List Mode */
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Passbook</h2>
              <p className="card-subtitle">All Income, Expense &amp; Transfer entries</p>
            </div>
            <div className="tabs">
              {[
                { id: 'all', label: 'All' },
                { id: 'expense', label: 'Expenses' },
                { id: 'income', label: 'Income' },
                { id: 'transfer', label: 'Transfers' },
              ].map((t) => (
                <button
                  key={t.id}
                  className={`tab-btn ${txFilter === t.id ? 'active' : ''}`}
                  onClick={() => setTxFilter(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mobile-item-list">
            {passbookEntries.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                No transactions in {monthSummary.monthLabel}.
              </div>
            ) : (
              passbookEntries.map((tx) => (
                <div key={tx.id} className="mobile-item-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{tx.title || tx.note || tx.category}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span className="mono">{tx.date}</span> •{' '}
                        {tx.txType === 'transfer'
                          ? `${accountsMap[tx.fromAccountId] || 'From'} → ${
                              accountsMap[tx.toAccountId] || 'To'
                            }`
                          : `${tx.category} • ${accountsMap[tx.accountId] || tx.paymentMode || 'Account'}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="mono"
                        style={{
                          fontWeight: 800,
                          color:
                            tx.txType === 'income'
                              ? 'var(--brand-blue)'
                              : tx.txType === 'expense'
                              ? 'var(--brand-red)'
                              : 'var(--text-primary)',
                        }}
                      >
                        {tx.txType === 'income' ? '+' : tx.txType === 'expense' ? '-' : ''}
                        {formatINR(tx.amount)}
                      </span>
                      <button className="icon-btn" onClick={() => handleDelete(tx)}>
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
