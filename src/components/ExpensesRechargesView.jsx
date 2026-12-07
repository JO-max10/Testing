import { useState } from 'react';
import {
  addDaysISO,
  computeCategoryStats,
  formatINR,
  getCycleDays,
  getTodayISO,
  RECHARGE_CYCLES,
} from '../utils/finance';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icons';

const GROUP_META = {
  emi: { label: 'EMI & House Loan', pill: 'red', defaultBucket: 'needs' },
  rent: { label: 'House Rent', pill: 'emerald', defaultBucket: 'needs' },
  house: { label: 'House & Bills', pill: 'emerald', defaultBucket: 'needs' },
  shopping: { label: 'Shopping', pill: 'purple', defaultBucket: 'needs' },
  travel: { label: 'Monthly Travel', pill: 'blue', defaultBucket: 'needs' },
  food: { label: 'Monthly Food', pill: 'amber', defaultBucket: 'wants' },
  other: { label: 'Other Expenses', pill: 'neutral', defaultBucket: 'needs' },
};

export function ExpensesRechargesView({
  state,
  snapshot,
  onAddFixedExpense,
  onToggleFixedExpense,
  onUpdateFixedAmount,
  onDeleteFixedExpense,
  onAddRecharge,
  onToggleRecharge,
  onUpdateRecharge,
  onRenewRecharge,
  onDeleteRecharge,
  onAddSavingsPlan,
  onToggleSavingsPlan,
  onDeleteSavingsPlan,
}) {
  const [activeTab, setActiveTab] = useState('all');

  const [fxTitle, setFxTitle] = useState('');
  const [fxGroup, setFxGroup] = useState('emi');
  const [fxAmount, setFxAmount] = useState('');
  const [fxDueDay, setFxDueDay] = useState(5);

  const [rcTitle, setRcTitle] = useState('');
  const [rcCategory, setRcCategory] = useState('Mobile');
  const [rcAmount, setRcAmount] = useState('');
  const [rcCycle, setRcCycle] = useState('28days');
  const [rcStartDate, setRcStartDate] = useState(getTodayISO());
  const [rcNextDate, setRcNextDate] = useState(addDaysISO(getTodayISO(), 27));

  const [editingRcId, setEditingRcId] = useState(null);
  const [editRc, setEditRc] = useState({
    title: '',
    category: 'Mobile',
    amount: '',
    cycle: '28days',
    startDate: getTodayISO(),
    nextRenewalDate: '',
  });

  const [svTitle, setSvTitle] = useState('');
  const [svType, setSvType] = useState('Savings');
  const [svAmount, setSvAmount] = useState('');

  const handleAddFixed = (e) => {
    e.preventDefault();
    const amt = Number(fxAmount);
    if (!fxTitle.trim() || !amt || amt <= 0) return;
    onAddFixedExpense({
      title: fxTitle.trim(),
      group: fxGroup,
      bucket: GROUP_META[fxGroup]?.defaultBucket || 'needs',
      amount: amt,
      dueDay: Math.min(31, Math.max(1, Number(fxDueDay) || 1)),
      enabled: true,
    });
    setFxTitle('');
    setFxAmount('');
  };

  const handleAddRc = (e) => {
    e.preventDefault();
    const amt = Number(rcAmount);
    if (!rcTitle.trim() || !amt || amt <= 0) return;
    onAddRecharge({
      title: rcTitle.trim(),
      category: rcCategory,
      amount: amt,
      cycle: rcCycle,
      bucket: 'needs',
      startDate: rcStartDate,
      nextRenewalDate: rcNextDate,
      enabled: true,
    });
    setRcTitle('');
    setRcAmount('');
  };

  const handleRcStartChange = (newStart) => {
    setRcStartDate(newStart);
    if (newStart) {
      setRcNextDate(addDaysISO(newStart, Math.max(1, getCycleDays(rcCycle) - 1)));
    }
  };

  const handleRcCycleChange = (newCycle) => {
    setRcCycle(newCycle);
    if (rcStartDate) {
      setRcNextDate(addDaysISO(rcStartDate, Math.max(1, getCycleDays(newCycle) - 1)));
    }
  };

  const startEditRc = (r) => {
    setEditingRcId(r.id);
    setEditRc({
      title: r.title,
      category: r.category || 'Mobile',
      amount: String(r.amount),
      cycle: r.cycle || '28days',
      startDate: r.startDate || getTodayISO(),
      nextRenewalDate: r.nextRenewalDate || '',
    });
  };

  const saveEditRc = (e) => {
    e.preventDefault();
    const amt = Number(editRc.amount);
    if (!editRc.title.trim() || !amt || amt <= 0) return;
    onUpdateRecharge(editingRcId, {
      title: editRc.title.trim(),
      category: editRc.category,
      amount: amt,
      cycle: editRc.cycle,
      startDate: editRc.startDate,
      nextRenewalDate: editRc.nextRenewalDate,
    });
    setEditingRcId(null);
  };

  const handleAddSv = (e) => {
    e.preventDefault();
    const amt = Number(svAmount);
    if (!svTitle.trim() || !amt || amt <= 0) return;
    onAddSavingsPlan({
      title: svTitle.trim(),
      type: svType,
      amount: amt,
      enabled: true,
    });
    setSvTitle('');
    setSvAmount('');
  };

  const filteredFixed =
    activeTab === 'all'
      ? state.fixedExpenses
      : state.fixedExpenses.filter((i) => i.group === activeTab);

  const categoryStats = computeCategoryStats(state, snapshot, snapshot.monthMeta.monthKey);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* No-EMI Auto-Sweep to Savings Callout */}
      {snapshot.netSalary > 0 && snapshot.unusedFiftyToSavings > 0 && (
        <div className="alert-banner success">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="check" size={20} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>
                No-EMI / Unused Bills Auto-Sweep: {formatINR(snapshot.unusedFiftyToSavings)} goes
                straight to Savings!
              </div>
              <div style={{ fontSize: '0.78rem' }}>
                Your Bills &amp; EMI budget is {formatINR(snapshot.targets.needs)} and you are using{' '}
                {formatINR(snapshot.bucketTotals.needs)}. Total Monthly Savings ={' '}
                <strong className="mono">{formatINR(snapshot.effectiveMonthlySavings)}</strong>.
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Group Summary Strip */}
      <div className="grid-4">
        <div className="kpi-card">
          <span className="kpi-label">EMI &amp; House Loan</span>
          <div className="kpi-value mono">{formatINR(snapshot.groupTotals.emi)}</div>
          <span className="kpi-meta">Bills &amp; EMI budget ({formatINR(snapshot.targets.needs)})</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Rent, House &amp; Shopping</span>
          <div className="kpi-value mono">
            {formatINR(
              (snapshot.groupTotals.rent || 0) +
                snapshot.groupTotals.house +
                snapshot.groupTotals.shopping
            )}
          </div>
          <span className="kpi-meta">Rent, bills, groceries &amp; shopping</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Recharges (Monthly)</span>
          <div className="kpi-value mono">{formatINR(snapshot.totalRechargesMonthly)}</div>
          <span className="kpi-meta">Mobile, Wi-Fi, OTT, FASTag</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Saved Monthly</span>
          <div className="kpi-value mono">{formatINR(snapshot.totalSavingsWithExpenses)}</div>
          <span className="kpi-meta">
            Fixed {formatINR(snapshot.targets.savings)} + From Expenses{' '}
            {formatINR(snapshot.savedFromExpenses)}
          </span>
        </div>
      </div>

      {/* Fixed Expenses: EMI, House Loan, Shopping, Travel, Food */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Monthly Bills &amp; Fixed Expenses (EMI, Loan, Rent, Shopping)
            </h2>
            <p className="card-subtitle">
              Budget: <strong className="mono">{formatINR(snapshot.targets.needs)}</strong> •
              Allocated: <strong className="mono">{formatINR(snapshot.bucketTotals.needs)}</strong> •
              Remaining: <strong className="mono">{formatINR(snapshot.fiftyRemaining)}</strong>
            </p>
          </div>
          <div className="tabs">
            {[
              { id: 'all', label: 'All' },
              { id: 'emi', label: 'EMI / Loan' },
              { id: 'rent', label: 'Rent' },
              { id: 'house', label: 'House' },
              { id: 'shopping', label: 'Shopping' },
              { id: 'other', label: 'Other' },
            ].map((t) => (
              <button
                key={t.id}
                className={`tab-btn ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleAddFixed}
          style={{
            padding: 14,
            borderRadius: 14,
            background: 'var(--bg-surface-muted)',
            border: '1px solid var(--border-subtle)',
            marginBottom: 16,
          }}
        >
          <div className="form-grid">
            <div className="field">
              <label>Expense / Loan Name</label>
              <input
                className="input"
                placeholder="e.g. House Loan EMI, Shopping, Rent"
                value={fxTitle}
                onChange={(e) => setFxTitle(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Category</label>
              <CustomSelect
                value={fxGroup}
                onChange={setFxGroup}
                options={[
                  { value: 'emi', label: 'EMI / House Loan' },
                  { value: 'rent', label: 'House Rent' },
                  { value: 'house', label: 'House Expense / Bills' },
                  { value: 'shopping', label: 'Shopping' },
                  { value: 'travel', label: 'Monthly Travel' },
                  { value: 'food', label: 'Monthly Food' },
                  { value: 'other', label: 'Other Expense' },
                ]}
              />
            </div>
            <div className="field">
              <label>Monthly Amount (₹)</label>
              <input
                className="input mono"
                type="number"
                min="1"
                placeholder="5000"
                value={fxAmount}
                onChange={(e) => setFxAmount(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Due Day</label>
              <input
                className="input mono"
                type="number"
                min="1"
                max="31"
                value={fxDueDay}
                onChange={(e) => setFxDueDay(e.target.value)}
              />
            </div>
            <div className="field" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                <Icon name="plus" size={15} />
                Add Expense
              </button>
            </div>
          </div>
        </form>

        {/* Desktop Table */}
        <div className="desktop-only table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Active</th>
                <th>Item</th>
                <th>Category</th>
                <th>Bucket</th>
                <th>Due Day</th>
                <th>Amount (₹/mo)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredFixed.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                    No monthly expenses added yet. Add your EMI, House Loan, Shopping, or Bills above.
                  </td>
                </tr>
              ) : (
                filteredFixed.map((item) => {
                  const meta = GROUP_META[item.group] || GROUP_META.other;
                  return (
                    <tr key={item.id} style={{ opacity: item.enabled === false ? 0.5 : 1 }}>
                      <td>
                        <input
                          type="checkbox"
                          checked={item.enabled !== false}
                          onChange={() => onToggleFixedExpense(item.id)}
                        />
                      </td>
                      <td style={{ fontWeight: 600 }}>{item.title}</td>
                      <td>
                        <span className={`pill ${meta.pill}`}>{meta.label}</span>
                      </td>
                      <td>
                        <span className="pill neutral">
                          {item.bucket === 'wants' ? 'Personal' : 'Bills & EMI'}
                        </span>
                      </td>
                      <td className="mono">Day {item.dueDay || 1}</td>
                      <td>
                        <input
                          className="input mono"
                          type="number"
                          min="0"
                          style={{ width: 112, padding: '5px 8px', fontWeight: 700 }}
                          value={item.amount}
                          onChange={(e) =>
                            onUpdateFixedAmount(item.id, Number(e.target.value) || 0)
                          }
                        />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="icon-btn"
                          onClick={() => onDeleteFixedExpense(item.id)}
                          title="Delete item"
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="mobile-only">
          {filteredFixed.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16, fontSize: '0.84rem' }}>
              No monthly expenses added yet. Add your EMI, House Loan, Shopping, or Bills above.
            </div>
          ) : (
            <div className="mobile-item-list">
              {filteredFixed.map((item) => {
                const meta = GROUP_META[item.group] || GROUP_META.other;
                return (
                  <div
                    key={item.id}
                    className="mobile-item-card"
                    style={{ opacity: item.enabled === false ? 0.55 : 1 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                        <input
                          type="checkbox"
                          checked={item.enabled !== false}
                          onChange={() => onToggleFixedExpense(item.id)}
                        />
                        {item.title}
                      </label>
                      <button
                        className="icon-btn"
                        onClick={() => onDeleteFixedExpense(item.id)}
                        title="Delete"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`pill ${meta.pill}`}>{meta.label}</span>
                      <span className="pill neutral">Day {item.dueDay || 1}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Monthly ₹</span>
                      <input
                        className="input mono"
                        type="number"
                        min="0"
                        style={{ maxWidth: 140, fontWeight: 700 }}
                        value={item.amount}
                        onChange={(e) =>
                          onUpdateFixedAmount(item.id, Number(e.target.value) || 0)
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recharges & Subscriptions + 20% Core Savings Plans */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recharges &amp; Subscriptions</h2>
              <p className="card-subtitle">
                Mobile, Wi-Fi, OTT &amp; FASTag normalized to monthly cost.
              </p>
            </div>
            <span className="pill purple mono">{formatINR(snapshot.totalRechargesMonthly)}/mo</span>
          </div>

          <form
            onSubmit={handleAddRc}
            style={{
              padding: 12,
              borderRadius: 12,
              background: 'var(--bg-surface-muted)',
              border: '1px solid var(--border-subtle)',
              marginBottom: 14,
            }}
          >
            <div className="form-grid">
              <div className="field">
                <label>Recharge / Plan</label>
                <input
                  className="input"
                  placeholder="e.g. Jio 84d, Wi-Fi"
                  value={rcTitle}
                  onChange={(e) => setRcTitle(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Type</label>
                <CustomSelect
                  value={rcCategory}
                  onChange={setRcCategory}
                  options={[
                    { value: 'Mobile', label: 'Mobile' },
                    { value: 'Broadband', label: 'Broadband / Wi-Fi' },
                    { value: 'Entertainment', label: 'OTT / DTH' },
                    { value: 'Travel', label: 'FASTag / Metro' },
                  ]}
                />
              </div>
              <div className="field">
                <label>Pack Price (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="399"
                  value={rcAmount}
                  onChange={(e) => setRcAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Validity Cycle</label>
                <CustomSelect
                  value={rcCycle}
                  onChange={handleRcCycleChange}
                  options={RECHARGE_CYCLES.map((c) => ({ value: c.id, label: c.label }))}
                />
              </div>
              <div className="field">
                <label>Recharged Date</label>
                <input
                  className="input mono"
                  type="date"
                  value={rcStartDate}
                  onChange={(e) => handleRcStartChange(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Last Day (Auto-Calculated)</label>
                <input
                  className="input mono"
                  type="date"
                  value={rcNextDate}
                  onChange={(e) => setRcNextDate(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 10, width: '100%' }}>
              <Icon name="plus" size={15} />
              Add Recharge
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {state.recharges.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 14, fontSize: '0.84rem' }}>
                No recharges added yet.
              </div>
            ) : (
              state.recharges.map((r) => {
                const comp = snapshot.rechargesComputed.find((c) => c.id === r.id);
                const monthly = comp ? comp.monthlyCost : 0;
                const daysLeft = comp ? comp.daysUntilRenewal : null;
                const isEditing = editingRcId === r.id;

                if (isEditing) {
                  return (
                    <form
                      key={r.id}
                      onSubmit={saveEditRc}
                      className="mobile-item-card"
                      style={{ background: 'var(--bg-surface)' }}
                    >
                      <div className="form-grid">
                        <div className="field">
                          <label>Plan Name</label>
                          <input
                            className="input"
                            value={editRc.title}
                            onChange={(e) => setEditRc({ ...editRc, title: e.target.value })}
                            required
                          />
                        </div>
                        <div className="field">
                          <label>Price (₹)</label>
                          <input
                            className="input mono"
                            type="number"
                            min="1"
                            step="1"
                            value={editRc.amount}
                            onChange={(e) => setEditRc({ ...editRc, amount: e.target.value })}
                            required
                          />
                        </div>
                        <div className="field">
                          <label>Validity</label>
                          <CustomSelect
                            value={editRc.cycle}
                            onChange={(c) =>
                              setEditRc((prev) => ({
                                ...prev,
                                cycle: c,
                                nextRenewalDate: prev.startDate
                                  ? addDaysISO(prev.startDate, Math.max(1, getCycleDays(c) - 1))
                                  : prev.nextRenewalDate,
                              }))
                            }
                            options={RECHARGE_CYCLES.map((c) => ({ value: c.id, label: c.label }))}
                          />
                        </div>
                        <div className="field">
                          <label>Start Date</label>
                          <input
                            className="input mono"
                            type="date"
                            value={editRc.startDate}
                            onChange={(e) => {
                              const sd = e.target.value;
                              setEditRc((prev) => ({
                                ...prev,
                                startDate: sd,
                                nextRenewalDate: sd
                                  ? addDaysISO(sd, Math.max(1, getCycleDays(prev.cycle) - 1))
                                  : prev.nextRenewalDate,
                              }));
                            }}
                          />
                        </div>
                        <div className="field">
                          <label>Last Day</label>
                          <input
                            className="input mono"
                            type="date"
                            value={editRc.nextRenewalDate}
                            onChange={(e) =>
                              setEditRc({ ...editRc, nextRenewalDate: e.target.value })
                            }
                          />
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingRcId(null)}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-primary btn-sm">
                          Save
                        </button>
                      </div>
                    </form>
                  );
                }

                const daysBadgeText =
                  daysLeft === null
                    ? null
                    : daysLeft < 0
                    ? `Expired ${Math.abs(daysLeft)}d ago`
                    : daysLeft === 0
                    ? 'Last day today!'
                    : `${daysLeft}d left`;

                return (
                  <div
                    key={r.id}
                    className="mobile-item-card"
                    style={{ opacity: r.enabled === false ? 0.5 : 1 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                        <input
                          type="checkbox"
                          checked={r.enabled !== false}
                          onChange={() => onToggleRecharge(r.id)}
                        />
                        {r.title}
                      </label>
                      <span className="mono" style={{ fontWeight: 800 }}>
                        {formatINR(monthly)}/mo
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {formatINR(r.amount)} ({r.cycle}) • Last Day:{' '}
                        <strong className="mono">{r.nextRenewalDate || '—'}</strong>
                        {daysBadgeText && (
                          <span
                            className={`pill ${
                              daysLeft <= 0 ? 'red' : daysLeft <= 7 ? 'amber' : 'neutral'
                            }`}
                            style={{ marginLeft: 6 }}
                          >
                            {daysBadgeText}
                          </span>
                        )}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEditRc(r)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            onRenewRecharge(
                              r.id,
                              addDaysISO(getTodayISO(), Math.max(1, getCycleDays(r.cycle) - 1))
                            )
                          }
                        >
                          Renewed
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => onDeleteRecharge(r.id)}
                          title="Delete recharge"
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 20% Core Savings & Investments */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Savings &amp; SIP Allocations</h2>
              <p className="card-subtitle">
                Target Savings: {formatINR(snapshot.targets.savings)}/mo
              </p>
            </div>
            <span className="pill blue mono">{formatINR(snapshot.totalPlannedSavings)}/mo</span>
          </div>

          <form
            onSubmit={handleAddSv}
            style={{
              padding: 12,
              borderRadius: 12,
              background: 'var(--bg-surface-muted)',
              border: '1px solid var(--border-subtle)',
              marginBottom: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div className="field">
              <label>Saving / Investment Name</label>
              <input
                className="input"
                placeholder="e.g. Mutual Fund SIP, Emergency Fund"
                value={svTitle}
                onChange={(e) => setSvTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-grid">
              <CustomSelect
                value={svType}
                onChange={setSvType}
                options={[
                  { value: 'Savings', label: 'Monthly Savings' },
                  { value: 'Investment', label: 'SIP / Mutual Fund' },
                  { value: 'Emergency', label: 'Emergency Fund' },
                  { value: 'Goal', label: 'RD / Goal' },
                ]}
              />
              <input
                className="input mono"
                type="number"
                min="1"
                placeholder="5000"
                value={svAmount}
                onChange={(e) => setSvAmount(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary">
                <Icon name="plus" size={15} />
                Add
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {state.savingsPlans.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 14, fontSize: '0.84rem' }}>
                No savings plans added yet.
              </div>
            ) : (
              state.savingsPlans.map((s) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--border-subtle)',
                    opacity: s.enabled === false ? 0.5 : 1,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <input
                      type="checkbox"
                      checked={s.enabled !== false}
                      onChange={() => onToggleSavingsPlan(s.id)}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{s.title}</div>
                      <span className="pill blue">{s.type}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="mono" style={{ fontWeight: 800 }}>
                      {formatINR(s.amount)}
                    </span>
                    <button
                      className="icon-btn"
                      onClick={() => onDeleteSavingsPlan(s.id)}
                      title="Remove saving plan"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Category Spending Statistics (Realbyte Stats style) */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Monthly Expense Statistics by Category</h2>
            <p className="card-subtitle">
              Combined breakdown of Bills, EMI, Rent, Shopping, Recharges, Food, Tea &amp; Petrol.
            </p>
          </div>
          <span className="pill neutral mono">Total: {formatINR(categoryStats.grandTotal)}</span>
        </div>

        {categoryStats.items.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16, fontSize: '0.84rem' }}>
            Add monthly EMIs, shopping, recharges, or daily expenses to view category statistics.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {categoryStats.items.map((stat) => (
              <div key={stat.category}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.84rem',
                    marginBottom: 4,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        background: stat.color,
                      }}
                    />
                    {stat.category}
                  </span>
                  <span className="mono" style={{ fontWeight: 700 }}>
                    {formatINR(stat.amount)} ({stat.percent}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${stat.percent}%`, background: stat.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
