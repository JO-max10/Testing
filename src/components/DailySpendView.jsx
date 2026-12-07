import { useState } from 'react';
import { formatINR, getTodayISO } from '../utils/finance';
import { DailySpendBarChart } from './Charts';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icons';

export function DailySpendView({
  state,
  snapshot,
  onAddDailyExpense,
  onDeleteDailyExpense,
  onUpdateDailySettings,
  onToggleNotifications,
  onTriggerTestReminder,
}) {
  const [date, setDate] = useState(getTodayISO());
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Tea / Food');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [filterCat, setFilterCat] = useState('All');

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!title.trim() || !val || val <= 0) return;
    onAddDailyExpense({
      date: date || getTodayISO(),
      title: title.trim(),
      category,
      bucket: category === 'Shopping / Bill' || category === 'Rent' ? 'needs' : 'wants',
      paymentMode,
      amount: val,
    });
    setTitle('');
    setAmount('');
  };

  const sortedExpenses = [...(state.dailyExpenses || [])]
    .filter((e) => filterCat === 'All' || e.category === filterCat)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Overspend Reminder Banner */}
      {snapshot.isOverDailyLimit ? (
        <div className="alert-banner danger" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="alert" size={22} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                Daily Limit Reminder: Today&apos;s personal spend (
                {formatINR(snapshot.todayPersonalSpent)}) exceeded your{' '}
                {formatINR(snapshot.activeDailyLimit)} daily limit by{' '}
                {formatINR(snapshot.dailyOverage)}!
              </div>
              <div style={{ fontSize: '0.8rem' }}>
                Remaining daily pace for {snapshot.monthMeta.remainingDaysAfterToday} days left:{' '}
                <strong className="mono">{formatINR(snapshot.tomorrowProjectedLimit)}/day</strong>.
              </div>
            </div>
          </div>
          <button className="btn btn-danger btn-sm" onClick={onTriggerTestReminder}>
            Test Alert
          </button>
        </div>
      ) : (
        <div className="alert-banner success">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="check" size={20} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>
                {snapshot.netSalary > 0
                  ? `Safe Today: ${formatINR(Math.max(0, snapshot.todayRemaining))} remaining out of ${formatINR(
                      snapshot.activeDailyLimit
                    )} daily limit.`
                  : 'Enter your monthly salary to calculate your daily expense limit.'}
              </div>
              <div style={{ fontSize: '0.78rem' }}>
                Spending above {formatINR(snapshot.activeDailyLimit)} in a day triggers an instant
                reminder.
              </div>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onToggleNotifications}>
            <Icon name="bell" size={14} />
            {state.dailySettings.browserNotifications ? 'Alerts On' : 'Enable Alert'}
          </button>
        </div>
      )}

      {/* 30% Daily Limit Formula & Mode Selector */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Daily Limit For Personal Expenses</h2>
              <p className="card-subtitle">
                Personal budget from {formatINR(snapshot.splitBase)} ={' '}
                <strong className="mono">{formatINR(snapshot.targets.wants)}</strong> for Food, Tea,
                Petrol &amp; Daily Use.
              </p>
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: 16 }}>
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-surface-muted)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                REMAINING SALARY
              </div>
              <div
                className="mono"
                style={{
                  fontSize: '1.18rem',
                  fontWeight: 800,
                  color:
                    snapshot.remainingSalaryBalance < 0
                      ? 'var(--brand-red)'
                      : 'var(--text-primary)',
                }}
              >
                {formatINR(snapshot.remainingSalaryBalance)}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Out of {formatINR(snapshot.netSalary)} saved salary
              </div>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--brand-emerald-soft)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--brand-primary)', fontWeight: 700 }}>
                TODAY&apos;S DAILY LIMIT
              </div>
              <div
                className="mono"
                style={{ fontSize: '1.18rem', fontWeight: 800, color: 'var(--brand-primary)' }}
              >
                {formatINR(snapshot.activeDailyLimit)}/day
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                Base {formatINR(snapshot.fixedDailyLimit)}/day
                {snapshot.rolloverAdjustEnabled && snapshot.rolloverBalance !== 0
                  ? ` (${snapshot.rolloverBalance > 0 ? '+' : ''}${formatINR(
                      snapshot.rolloverBalance
                    )} rollover)`
                  : ` (${formatINR(snapshot.monthlyVariablePool)} ÷ ${snapshot.monthMeta.totalDays}d)`}
              </div>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-surface-muted)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                SMART PACE LIMIT
              </div>
              <div className="mono" style={{ fontSize: '1.18rem', fontWeight: 800 }}>
                {formatINR(snapshot.smartDailyLimit)}/day
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Balance ({formatINR(snapshot.remainingVariablePool)}) ÷ {snapshot.monthMeta.remainingDaysIncludingToday}d
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div className="tabs">
              {[
                { id: 'fixed', label: 'Standard Daily' },
                { id: 'smart', label: 'Smart Remaining Pace' },
                { id: 'custom', label: 'Custom ₹ Limit' },
              ].map((m) => (
                <button
                  key={m.id}
                  className={`tab-btn ${state.dailySettings.mode === m.id ? 'active' : ''}`}
                  onClick={() =>
                    onUpdateDailySettings({ ...state.dailySettings, mode: m.id })
                  }
                >
                  {m.label}
                </button>
              ))}
            </div>

            {state.dailySettings.mode === 'custom' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Custom (₹/day):</label>
                <input
                  className="input mono"
                  type="number"
                  min="10"
                  style={{ width: 110, padding: '6px 9px' }}
                  value={state.dailySettings.customDailyLimit}
                  onChange={(e) =>
                    onUpdateDailySettings({
                      ...state.dailySettings,
                      customDailyLimit: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            )}

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={state.dailySettings.rolloverAdjust !== false}
                onChange={(e) =>
                  onUpdateDailySettings({
                    ...state.dailySettings,
                    rolloverAdjust: e.target.checked,
                  })
                }
              />
              Adjust extra spend from unused days
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={state.dailySettings.soundAlert !== false}
                onChange={(e) =>
                  onUpdateDailySettings({
                    ...state.dailySettings,
                    soundAlert: e.target.checked,
                  })
                }
              />
              Sound chime on overspend
            </label>
          </div>

          {snapshot.rolloverAdjustEnabled && snapshot.rolloverBalance !== 0 && (
            <div
              style={{
                marginTop: 12,
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: '0.8rem',
                fontWeight: 600,
                background:
                  snapshot.rolloverBalance >= 0
                    ? 'var(--brand-emerald-soft)'
                    : 'var(--brand-amber-soft)',
                color:
                  snapshot.rolloverBalance >= 0 ? 'var(--brand-primary)' : 'var(--brand-amber)',
              }}
            >
              {snapshot.rolloverBalance > 0
                ? `+${formatINR(
                    snapshot.rolloverBalance
                  )} unused daily limit carried over from earlier days — you can spend up to ${formatINR(
                    snapshot.activeDailyLimit
                  )} today normally.`
                : `Adjusting ${formatINR(
                    Math.abs(snapshot.rolloverBalance)
                  )} extra spent on prior days — stay under ${formatINR(
                    snapshot.activeDailyLimit
                  )} today (or skip a day) to return to normal ${formatINR(
                    snapshot.fixedDailyLimit
                  )}/day.`}
            </div>
          )}
        </div>

        {/* Log Daily Expense Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Log Daily Personal Expense</h2>
              <p className="card-subtitle">
                Tea, food, snacks, fuel &amp; everyday personal UPI/cash spend.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div className="form-grid">
              <div className="field">
                <label>Date</label>
                <CustomDatePicker value={date} onChange={setDate} />
              </div>
              <div className="field">
                <label>Amount (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="1"
                  placeholder="80"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>Description</label>
              <input
                className="input"
                placeholder="e.g. Tea & Snacks, Lunch, Petrol, Auto"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Category</label>
                <CustomSelect
                  value={category}
                  onChange={setCategory}
                  options={[
                    { value: 'Tea / Food', label: 'Food & Tea' },
                    { value: 'Petrol', label: 'Petrol / Fuel' },
                    { value: 'Travel', label: 'Travel (Bus / Train / Auto)' },
                    { value: 'Manual', label: 'Manual / Custom Expense' },
                    { value: 'Personal', label: 'Personal Daily Use' },
                    { value: 'Rent', label: 'House Rent' },
                    { value: 'Shopping / Bill', label: 'Shopping / Recharge' },
                  ]}
                />
              </div>
              <div className="field">
                <label>Payment</label>
                <CustomSelect
                  value={paymentMode}
                  onChange={setPaymentMode}
                  options={[
                    { value: 'UPI', label: 'UPI' },
                    { value: 'Cash', label: 'Cash' },
                    { value: 'Card', label: 'Card' },
                  ]}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
              <Icon name="plus" size={16} />
              Save Daily Expense
            </button>
          </form>
        </div>
      </div>

      {/* 14-Day Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Personal Daily Spend vs. {formatINR(snapshot.activeDailyLimit)} Limit
            </h2>
            <p className="card-subtitle">14-day rolling visual pace across your month.</p>
          </div>
        </div>
        <DailySpendBarChart
          dailyTrend={snapshot.dailyTrend}
          activeDailyLimit={snapshot.activeDailyLimit}
        />
      </div>

      {/* Daily Expense Ledger */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Daily Expense Ledger</h2>
            <p className="card-subtitle">
              Personal expenses spent in {snapshot.monthMeta.monthLabel}:{' '}
              <strong className="mono">{formatINR(snapshot.month30DailySpent)}</strong>
            </p>
          </div>
          <div className="tabs">
            {['All', 'Tea / Food', 'Petrol', 'Travel', 'Manual', 'Personal', 'Rent', 'Shopping / Bill'].map((c) => (
              <button
                key={c}
                className={`tab-btn ${filterCat === c ? 'active' : ''}`}
                onClick={() => setFilterCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="desktop-only table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Bucket</th>
                <th>Mode</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sortedExpenses.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                    No daily expenses logged yet. Add tea, food, or daily expenses above.
                  </td>
                </tr>
              ) : (
                sortedExpenses.map((e) => (
                  <tr key={e.id}>
                    <td className="mono">{e.date}</td>
                    <td style={{ fontWeight: 600 }}>{e.title}</td>
                    <td>
                      <span className="pill neutral">{e.category}</span>
                    </td>
                    <td>
                      <span className={`pill ${e.bucket === 'needs' ? 'emerald' : 'amber'}`}>
                        {e.bucket === 'needs' ? 'Bills / Rent' : 'Personal'}
                      </span>
                    </td>
                    <td>{e.paymentMode || 'UPI'}</td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {formatINR(e.amount)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="icon-btn"
                        onClick={() => onDeleteDailyExpense(e.id)}
                        title="Delete expense"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="mobile-only">
          {sortedExpenses.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16, fontSize: '0.84rem' }}>
              No daily expenses logged yet. Add tea, food, or daily expenses above.
            </div>
          ) : (
            <div className="mobile-item-list">
              {sortedExpenses.map((e) => (
                <div key={e.id} className="mobile-item-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.92rem' }}>{e.title}</strong>
                    <span className="mono" style={{ fontWeight: 800, fontSize: '0.98rem' }}>
                      {formatINR(e.amount)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="pill neutral mono">{e.date}</span>
                      <span className="pill neutral">{e.category}</span>
                      <span className={`pill ${e.bucket === 'needs' ? 'emerald' : 'amber'}`}>
                        {e.bucket === 'needs' ? 'Bills' : 'Personal'}
                      </span>
                    </div>
                    <button
                      className="icon-btn"
                      onClick={() => onDeleteDailyExpense(e.id)}
                      title="Delete expense"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
