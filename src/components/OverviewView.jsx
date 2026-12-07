import { useState } from 'react';
import { formatINR, getTodayISO } from '../utils/finance';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icons';

export function OverviewView({
  state,
  snapshot,
  showDailyAlertBanner,
  onDismissDailyAlert,
  unreadRechargeAlerts,
  onDismissRechargeAlert,
  onNavigate,
  onQuickSalarySplit,
  onSetRemainingSalary,
  onClearRemainingPlan,
  onSetPocketCash,
  onToggleIncludePocketCash,
  onAddDailyExpense,
}) {
  const [salaryInput, setSalaryInput] = useState(
    snapshot.netSalary > 0 ? String(snapshot.netSalary) : ''
  );
  const [editingSalary, setEditingSalary] = useState(snapshot.netSalary === 0);
  const [editingRemaining, setEditingRemaining] = useState(false);
  const [remainingInput, setRemainingInput] = useState('');
  const [editingCash, setEditingCash] = useState(false);
  const [cashInput, setCashInput] = useState('');

  // Quick Front-Page Expense Form (Food, Tea, Petrol, Bills)
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Tea / Food');
  const [expPaidBy, setExpPaidBy] = useState('acc-bank');

  const handleSalarySubmit = (e) => {
    e.preventDefault();
    const val = Math.round(Number(salaryInput));
    if (!val || val <= 0) return;
    onQuickSalarySplit(val);
    setEditingSalary(false);
    setEditingRemaining(false);
  };

  const handleRemainingSubmit = (e) => {
    e.preventDefault();
    const val = Number(remainingInput);
    if (Number.isNaN(val) || val < 0) return;
    onSetRemainingSalary(val);
    setEditingRemaining(false);
  };

  const handleCashSubmit = (e) => {
    e.preventDefault();
    const val = Number(cashInput);
    if (Number.isNaN(val) || val < 0) return;
    onSetPocketCash(val);
    setEditingCash(false);
  };

  const defaultLabelFor = (cat) => {
    if (cat === 'Petrol') return 'Petrol';
    if (cat === 'Travel') return 'Travel';
    if (cat === 'Tea / Food') return 'Food & Tea';
    if (cat === 'Rent') return 'House Rent';
    if (cat === 'Manual') return 'Manual Expense';
    return cat;
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    const val = Number(expAmount);
    if (!val || val <= 0) return;
    onAddDailyExpense({
      date: getTodayISO(),
      title: expTitle.trim() || defaultLabelFor(expCategory),
      category: expCategory,
      bucket: expCategory === 'Shopping / Bill' || expCategory === 'Rent' ? 'needs' : 'wants',
      accountId: expPaidBy,
      paymentMode: expPaidBy === 'acc-cash' ? 'Cash' : 'UPI',
      amount: val,
    });
    setExpTitle('');
    setExpAmount('');
  };

  const typedVal = Math.max(0, Number(salaryInput) || 0);
  const displaySal =
    snapshot.netSalary > 0 && !editingSalary
      ? snapshot.splitBase
      : typedVal || snapshot.splitBase;

  const fiftyAmt =
    snapshot.netSalary > 0 && !editingSalary
      ? snapshot.targets.needs
      : Math.round((displaySal * snapshot.ratios.needs) / 100);
  const thirtyAmt =
    snapshot.netSalary > 0 && !editingSalary
      ? snapshot.targets.wants
      : Math.round((displaySal * snapshot.ratios.wants) / 100);
  const twentyBaseAmt =
    snapshot.netSalary > 0 && !editingSalary
      ? snapshot.lockedSalarySavings
      : Math.round((displaySal * snapshot.ratios.savings) / 100);
  const dailyAmt =
    snapshot.netSalary > 0 && !editingSalary
      ? snapshot.activeDailyLimit
      : Math.round(thirtyAmt / snapshot.monthMeta.totalDays);

  const personalBalanceLeft =
    snapshot.netSalary > 0 && !editingSalary
      ? snapshot.remainingVariablePool
      : thirtyAmt;

  // Separate Food/Tea, Petrol, and Travel totals for the current month
  const foodTeaSpent = (snapshot.currentMonthExpenses || [])
    .filter((e) => e.category === 'Tea / Food')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const petrolSpent = (snapshot.currentMonthExpenses || [])
    .filter((e) => e.category === 'Petrol')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const travelSpent = (snapshot.currentMonthExpenses || [])
    .filter((e) => e.category === 'Travel')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const showEditForm = snapshot.netSalary === 0 || editingSalary;

  const quickButtons = [
    { label: '+ Tea ₹20', title: 'Tea', category: 'Tea / Food', amount: 20 },
    { label: '+ Food ₹100', title: 'Food', category: 'Tea / Food', amount: 100 },
    { label: '+ Petrol ₹200', title: 'Petrol', category: 'Petrol', amount: 200 },
    { label: '+ Travel ₹50', title: 'Travel', category: 'Travel', amount: 50 },
  ];

  return (
    <>
      {/* Saved Monthly Salary & Live Remaining Balances */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 className="card-title">Monthly Salary</h2>
            {snapshot.netSalary > 0 && !editingSalary && (
              <span className="pill blue mono">
                Locked Urgency Savings: {formatINR(twentyBaseAmt)}
              </span>
            )}
          </div>
          {snapshot.netSalary > 0 && !editingSalary && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {snapshot.usingRemainingPlan && (
                <button className="btn btn-secondary btn-sm" onClick={onClearRemainingPlan}>
                  Use Full Salary
                </button>
              )}
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSalaryInput(String(snapshot.netSalary));
                  setEditingSalary(true);
                }}
              >
                Change Salary
              </button>
            </div>
          )}
        </div>

        {showEditForm ? (
          <form
            onSubmit={handleSalarySubmit}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <div style={{ flex: '1 1 220px' }}>
              <input
                className="input mono"
                type="number"
                min="1"
                step="1"
                placeholder="Enter Monthly Salary (e.g. 25000)"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                style={{ fontWeight: 700, fontSize: '1.05rem' }}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary">
              <Icon name="split" size={16} />
              Save &amp; Split Salary
            </button>

            {snapshot.netSalary > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingSalary(false)}
              >
                Cancel
              </button>
            )}
          </form>
        ) : (
          <>
            <div className="grid-4">
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--bg-surface-muted)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  MONTHLY SALARY
                </div>
                <div className="mono" style={{ fontSize: '1.28rem', fontWeight: 800, marginTop: 2 }}>
                  {formatINR(snapshot.netSalary)}
                </div>
              </div>

              <div
                onClick={() => onNavigate('dashboard')}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--brand-blue-soft)',
                  border: '1px solid rgba(37, 99, 235, 0.22)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--brand-blue)' }}>
                  AMOUNT TO SAVE (FIRST)
                </div>
                <div
                  className="mono"
                  style={{ fontSize: '1.28rem', fontWeight: 800, color: 'var(--brand-blue)', marginTop: 2 }}
                >
                  {formatINR(snapshot.lockedSalarySavings)}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background:
                    snapshot.spendableRemaining < 0
                      ? 'var(--brand-red-soft)'
                      : 'var(--brand-emerald-soft)',
                  border: '1px solid rgba(16, 185, 129, 0.28)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color:
                        snapshot.spendableRemaining < 0
                          ? 'var(--brand-red)'
                          : 'var(--brand-primary)',
                    }}
                  >
                    SPENDABLE LEFT
                  </span>
                  {!editingRemaining && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '2px 8px', minHeight: 24, fontSize: '0.7rem' }}
                      onClick={() => {
                        setRemainingInput(String(Math.max(0, Math.round(snapshot.spendableRemaining))));
                        setEditingRemaining(true);
                      }}
                    >
                      Edit
                    </button>
                  )}
                </div>

                {editingRemaining ? (
                  <form
                    onSubmit={handleRemainingSubmit}
                    style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}
                  >
                    <input
                      className="input mono"
                      type="number"
                      min="0"
                      step="1"
                      value={remainingInput}
                      onChange={(e) => setRemainingInput(e.target.value)}
                      style={{ padding: '5px 8px', minHeight: 32, flex: '1 1 90px', fontWeight: 700 }}
                      autoFocus
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      style={{ padding: '4px 9px', minHeight: 32 }}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 9px', minHeight: 32 }}
                      onClick={() => setEditingRemaining(false)}
                    >
                      ×
                    </button>
                  </form>
                ) : (
                  <div
                    className="mono"
                    style={{
                      fontSize: '1.28rem',
                      fontWeight: 800,
                      color:
                        snapshot.spendableRemaining < 0
                          ? 'var(--brand-red)'
                          : 'var(--brand-primary)',
                      marginTop: 2,
                    }}
                  >
                    {formatINR(snapshot.spendableRemaining)}
                  </div>
                )}
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--brand-red-soft)',
                  border: '1px solid rgba(220, 38, 38, 0.2)',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--brand-red)' }}>
                  SPENT THIS MONTH
                </div>
                <div
                  className="mono"
                  style={{ fontSize: '1.28rem', fontWeight: 800, color: 'var(--brand-red)', marginTop: 2 }}
                >
                  -{formatINR(snapshot.totalExpensesThisMonth)}
                </div>
              </div>
            </div>

            {/* Personal Use & Daily Limit Summary Strip */}
            <div
              onClick={() => onNavigate('daily')}
              style={{
                marginTop: 12,
                padding: '11px 14px',
                borderRadius: 12,
                background: 'var(--brand-amber-soft)',
                border: '1px solid rgba(217, 119, 6, 0.28)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--brand-amber)' }}>
                  PERSONAL USE BALANCE (FOOD, TEA, PETROL &amp; TRAVEL)
                </div>
                <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 2 }}>
                  {formatINR(personalBalanceLeft)}{' '}
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    / {formatINR(thirtyAmt)} monthly
                  </span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--brand-amber)' }}>
                  DAILY LIMIT
                </div>
                <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                  {formatINR(dailyAmt)}/day{' '}
                  <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    ({formatINR(Math.max(0, snapshot.todayRemaining))} left today)
                  </span>
                </div>
                {snapshot.rolloverAdjustEnabled && snapshot.rolloverBalance !== 0 && (
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)', marginTop: 1 }}>
                    {snapshot.rolloverBalance > 0
                      ? `Includes +${formatINR(snapshot.rolloverBalance)} from unused days`
                      : `Adjusting ${formatINR(Math.abs(snapshot.rolloverBalance))} prior extra spend`}
                  </div>
                )}
              </div>
            </div>

            {/* Optional Pocket Cash (Cash in Hand, Not in Bank) */}
            <div
              style={{
                marginTop: 12,
                padding: '11px 14px',
                borderRadius: 12,
                background: 'var(--bg-surface-muted)',
                border: '1px dashed var(--border-strong)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  POCKET CASH (NOT IN BANK • OPTIONAL)
                </span>
                {editingCash ? (
                  <form
                    onSubmit={handleCashSubmit}
                    style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}
                  >
                    <input
                      className="input mono"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="e.g. 1500"
                      value={cashInput}
                      onChange={(e) => setCashInput(e.target.value)}
                      style={{ padding: '5px 8px', minHeight: 32, width: 120, fontWeight: 700 }}
                      autoFocus
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      style={{ padding: '4px 10px', minHeight: 32 }}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 9px', minHeight: 32 }}
                      onClick={() => setEditingCash(false)}
                    >
                      ×
                    </button>
                  </form>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2, flexWrap: 'wrap' }}>
                    <strong className="mono" style={{ fontSize: '1.08rem' }}>
                      {formatINR(snapshot.pocketCashBalance)}
                    </strong>
                    {snapshot.pocketCashBalance > 0 && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        • Total Bank + Cash:{' '}
                        <strong className="mono">{formatINR(snapshot.totalCombinedBalance)}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={snapshot.includePocketCashInSplit}
                    onChange={onToggleIncludePocketCash}
                  />
                  Add Pocket Cash to Budget Split
                </label>

                {!editingCash && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setCashInput(String(Math.max(0, Math.round(snapshot.pocketCashBalance))));
                      setEditingCash(true);
                    }}
                  >
                    {snapshot.pocketCashBalance > 0 ? 'Edit Cash' : '+ Add Pocket Cash'}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Overspend Daily Limit Reminder (only when unread & exceeded) */}
      {snapshot.isOverDailyLimit && showDailyAlertBanner && (
        <div className="alert-banner danger" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="alert" size={22} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                Daily Limit Reminder: Today&apos;s spend ({formatINR(snapshot.todayPersonalSpent)})
                exceeded {formatINR(snapshot.activeDailyLimit)} by{' '}
                {formatINR(snapshot.dailyOverage)}!
              </div>
              <div style={{ fontSize: '0.8rem', opacity: 0.92 }}>
                Remaining pace: <strong className="mono">{formatINR(snapshot.tomorrowProjectedLimit)}/day</strong>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={onDismissDailyAlert}>
              Mark Read
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => onNavigate('daily')}>
              Daily Log
            </button>
          </div>
        </div>
      )}

      {/* Recharge Ending Day Notification (only unread) */}
      {(unreadRechargeAlerts || []).map((rc) => (
        <div
          key={rc.id}
          className={`alert-banner ${rc.tone === 'danger' ? 'danger' : 'warning'}`}
          role="alert"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="smartphone" size={20} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{rc.title}</div>
              <div style={{ fontSize: '0.78rem', opacity: 0.92 }}>{rc.detail}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onDismissRechargeAlert(rc.id)}
            >
              Mark Read
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('expenses')}>
              Renew
            </button>
          </div>
        </div>
      ))}

      {/* Save Daily Expense Right on Front Page (Food, Tea, Petrol) */}
      {snapshot.netSalary > 0 && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="card-title">Add Expense (Food, Tea, Petrol, Travel or Manual)</h2>
              <p className="card-subtitle">
                Daily Limit: <strong className="mono">{formatINR(dailyAmt)}/day</strong> • Left
                today:{' '}
                <strong className="mono">{formatINR(Math.max(0, snapshot.todayRemaining))}</strong>
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {quickButtons.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    onAddDailyExpense({
                      date: getTodayISO(),
                      title: b.title,
                      category: b.category,
                      bucket: 'wants',
                      accountId: state.accounts?.[0]?.id || 'acc-bank',
                      paymentMode: 'UPI',
                      amount: b.amount,
                    })
                  }
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="form-grid">
            <div className="field">
              <label>Category</label>
              <CustomSelect
                value={expCategory}
                onChange={setExpCategory}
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
              <label>Expense Name</label>
              <input
                className="input"
                placeholder="e.g. Bus Ticket, Tea, Petrol, Medical"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                required={expCategory === 'Manual'}
              />
            </div>

            <div className="field">
              <label>Paid From</label>
              <CustomSelect
                value={expPaidBy}
                onChange={setExpPaidBy}
                options={[
                  { value: state.accounts?.[0]?.id || 'acc-bank', label: 'Bank / UPI' },
                  { value: 'acc-cash', label: 'Pocket Cash' },
                ]}
              />
            </div>

            <div className="field">
              <label>Amount (₹)</label>
              <input
                className="input mono"
                type="number"
                min="1"
                step="1"
                placeholder="100"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                required
              />
            </div>

            <div className="field" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                <Icon name="plus" size={16} />
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Split Expenses Result */}
      {displaySal > 0 && (
        <div className="card">
          <div className="card-header" style={{ marginBottom: 14 }}>
            <div>
              <h2 className="card-title">
                Split Expenses ({formatINR(displaySal)})
              </h2>
              {snapshot.usingRemainingPlan && !editingSalary && (
                <p className="card-subtitle">
                  Calculated on your edited Remaining Salary across{' '}
                  {snapshot.daysDivisor} remaining days
                </p>
              )}
            </div>
          </div>

          <div className="grid-3">
            {/* 50% EMI, Loan, Shopping & Recharge */}
            <div
              onClick={() => snapshot.netSalary > 0 && onNavigate('expenses')}
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'var(--brand-emerald-soft)',
                border: '1px solid rgba(16, 185, 129, 0.28)',
                cursor: snapshot.netSalary > 0 ? 'pointer' : 'default',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--brand-primary)' }}>
                EMI, LOAN, RENT, SHOPPING &amp; RECHARGE
              </div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                {formatINR(fiftyAmt)}
              </div>
              {snapshot.netSalary > 0 && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Used: <strong className="mono">{formatINR(snapshot.bucketTotals.needs)}</strong> •
                  Left: <strong className="mono">{formatINR(snapshot.fiftyRemaining)}</strong>
                </div>
              )}
            </div>

            {/* 30% Personal Use Balance + Food, Tea & Petrol */}
            <div
              onClick={() => snapshot.netSalary > 0 && onNavigate('daily')}
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'var(--brand-amber-soft)',
                border: '1px solid rgba(217, 119, 6, 0.28)',
                cursor: snapshot.netSalary > 0 ? 'pointer' : 'default',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--brand-amber)' }}>
                PERSONAL USE (FOOD, TEA, PETROL &amp; TRAVEL)
              </div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                {formatINR(personalBalanceLeft)}
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}> balance</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Budget: <strong className="mono">{formatINR(thirtyAmt)}</strong> • Food &amp; Tea:{' '}
                <strong className="mono">{formatINR(foodTeaSpent)}</strong> • Petrol:{' '}
                <strong className="mono">{formatINR(petrolSpent)}</strong> • Travel:{' '}
                <strong className="mono">{formatINR(travelSpent)}</strong>
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                Daily Limit:{' '}
                <span className="mono" style={{ color: 'var(--brand-amber)' }}>
                  {formatINR(dailyAmt)}/day
                </span>
                {snapshot.netSalary > 0 && (
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {' '}
                    • Left today:{' '}
                    <strong className="mono">{formatINR(Math.max(0, snapshot.todayRemaining))}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Fixed Monthly Savings + Saved From Expenses */}
            <div
              onClick={() => snapshot.netSalary > 0 && onNavigate('assets')}
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'var(--brand-blue-soft)',
                border: '1px solid rgba(37, 99, 235, 0.25)',
                cursor: snapshot.netSalary > 0 ? 'pointer' : 'default',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--brand-blue)' }}>
                EMERGENCY SAVINGS (URGENCY FUND)
              </div>
              <div className="mono" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                {formatINR(twentyBaseAmt)}
              </div>
              {snapshot.netSalary > 0 ? (
                <>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Reserved for emergencies
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    + Saved From Expenses:{' '}
                    <strong className="mono">{formatINR(snapshot.savedFromExpenses)}</strong>
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--brand-blue)' }}>
                    = Total Monthly Saved:{' '}
                    <span className="mono">{formatINR(snapshot.totalSavingsWithExpenses)}</span>
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Locked urgency reserve &amp; unspent expense savings
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
