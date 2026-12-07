import { useState } from 'react';
import { formatINR, getTodayISO, parseBankStatementCSV } from '../utils/finance';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icons';

export function SalaryAccountView({
  state,
  snapshot,
  accountsSnapshot,
  onUpdateAccount,
  onUpdateSalary,
  onUpdateSplit,
  onQuickSalarySplit,
  onAddBookAccount,
  onUpdateOpeningBalance,
  onDeleteBookAccount,
  onAddTransfer,
  onCreditSalaryToBank,
  onImportTransactions,
  onNotify,
}) {
  const [csvPreview, setCsvPreview] = useState([]);

  // Add new financial account form
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState('Bank');
  const [newAccOpening, setNewAccOpening] = useState('0');

  // Transfer form
  const [trFrom, setTrFrom] = useState(accountsSnapshot.accounts[0]?.id || 'acc-bank');
  const [trTo, setTrTo] = useState(accountsSnapshot.accounts[1]?.id || 'acc-cash');
  const [trAmount, setTrAmount] = useState('');
  const [trNote, setTrNote] = useState('');
  const [trDate, setTrDate] = useState(getTodayISO());

  const handleCreateAccount = (e) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    onAddBookAccount({
      name: newAccName.trim(),
      type: newAccType,
      openingBalance: Number(newAccOpening) || 0,
    });
    setNewAccName('');
    setNewAccOpening('0');
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    const val = Number(trAmount);
    if (!val || val <= 0 || trFrom === trTo) return;
    onAddTransfer({
      date: trDate || getTodayISO(),
      fromAccountId: trFrom,
      toAccountId: trTo,
      amount: val,
      note: trNote.trim() || 'Account Transfer',
    });
    setTrAmount('');
    setTrNote('');
  };

  const handleSyncBank = () => {
    onUpdateAccount({
      ...state.account,
      connected: true,
      lastSyncedAt: new Date().toISOString(),
    });
    onNotify(
      `Connected ${state.account.bankName || 'Salary'} A/C ••${state.account.accountLast4 || '0000'}.`,
      'success'
    );
  };

  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseBankStatementCSV(String(ev.target?.result || ''));
      setCsvPreview(parsed);
      if (parsed.length === 0) {
        onNotify('Could not detect transactions in CSV. Expected Date, Description, Debit/Credit.', 'warning');
      } else {
        onNotify(`Parsed ${parsed.length} transactions from ${file.name}.`, 'success');
      }
    };
    reader.readAsText(file);
  };

  const handleApplyImport = () => {
    if (csvPreview.length === 0) return;
    onImportTransactions(csvPreview);
    setCsvPreview([]);
  };

  const applyPreset = (needs, wants, savings) => {
    onUpdateSplit({ needs, wants, savings });
  };

  const handleSplitChange = (field, val) => {
    const num = Math.max(0, Math.min(100, Number(val) || 0));
    onUpdateSplit({ ...state.split, [field]: num });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Double-Entry Net Worth Strip */}
      <div className="grid-3">
        <div className="kpi-card highlight">
          <span className="kpi-label">Total Net Worth</span>
          <div className="kpi-value mono">{formatINR(accountsSnapshot.netWorth)}</div>
          <span className="kpi-meta">Live double-entry balance across all accounts</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Bank, Cash &amp; Savings</span>
          <div className="kpi-value mono">{formatINR(accountsSnapshot.totalAssets)}</div>
          <span className="kpi-meta">Available liquid &amp; saved funds</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Credit Card Balance</span>
          <div className="kpi-value mono">{formatINR(accountsSnapshot.totalCardBalance)}</div>
          <span className="kpi-meta">Tracks card spends &amp; repayments</span>
        </div>
      </div>

      {/* Double-Entry Accounts + Account Transfer */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Accounts (Double-Entry Balances)</h2>
              <p className="card-subtitle">
                Every income, expense &amp; transfer automatically updates your real account
                balances.
              </p>
            </div>
            {snapshot.netSalary > 0 && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onCreditSalaryToBank(snapshot.netSalary)}
              >
                + Credit {formatINR(snapshot.netSalary)} Salary
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {accountsSnapshot.accounts.map((acc) => (
              <div
                key={acc.id}
                className="mobile-item-card"
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.94rem' }}>{acc.name}</strong>
                    <span className="pill neutral">{acc.type}</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                    In: +{formatINR(acc.incomesTotal + acc.transfersIn)} • Out: -
                    {formatINR(acc.expensesTotal + acc.transfersOut)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div
                      className="mono"
                      style={{
                        fontWeight: 800,
                        fontSize: '1.05rem',
                        color: acc.balance < 0 ? 'var(--brand-red)' : 'var(--brand-primary)',
                      }}
                    >
                      {formatINR(acc.balance)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Open ₹</span>
                      <input
                        className="input mono"
                        type="number"
                        style={{ width: 88, padding: '3px 6px', fontSize: '0.76rem', minHeight: 28 }}
                        value={acc.openingBalance}
                        onChange={(e) =>
                          onUpdateOpeningBalance(acc.id, Number(e.target.value) || 0)
                        }
                      />
                    </div>
                  </div>
                  {accountsSnapshot.accounts.length > 2 && (
                    <button
                      className="icon-btn"
                      onClick={() => onDeleteBookAccount(acc.id)}
                      title="Delete account"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateAccount} className="form-grid">
            <input
              className="input"
              placeholder="New Account Name (e.g. SBI, Paytm)"
              value={newAccName}
              onChange={(e) => setNewAccName(e.target.value)}
              required
            />
            <CustomSelect
              value={newAccType}
              onChange={setNewAccType}
              options={[
                { value: 'Bank', label: 'Bank Account' },
                { value: 'Cash', label: 'Cash Wallet' },
                { value: 'Savings', label: 'Savings / Investment' },
                { value: 'Card', label: 'Credit Card' },
              ]}
            />
            <input
              className="input mono"
              type="number"
              placeholder="Opening Balance ₹"
              value={newAccOpening}
              onChange={(e) => setNewAccOpening(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              <Icon name="plus" size={15} />
              Add Account
            </button>
          </form>
        </div>

        {/* Account Transfer Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Account Transfer</h2>
              <p className="card-subtitle">
                Move money (e.g. Bank → Cash or Bank → Savings) without counting as an expense.
              </p>
            </div>
            <Icon name="transfer" size={20} />
          </div>

          <form onSubmit={handleTransfer} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div className="form-grid">
              <div className="field">
                <label>From Account</label>
                <CustomSelect
                  value={trFrom}
                  onChange={setTrFrom}
                  options={accountsSnapshot.accounts.map((a) => ({
                    value: a.id,
                    label: `${a.name} (${formatINR(a.balance)})`,
                  }))}
                />
              </div>
              <div className="field">
                <label>To Account</label>
                <CustomSelect
                  value={trTo}
                  onChange={setTrTo}
                  options={accountsSnapshot.accounts.map((a) => ({
                    value: a.id,
                    label: `${a.name} (${formatINR(a.balance)})`,
                  }))}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label>Amount (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="1"
                  placeholder="2000"
                  value={trAmount}
                  onChange={(e) => setTrAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Date</label>
                <input
                  className="input mono"
                  type="date"
                  value={trDate}
                  onChange={(e) => setTrDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label>Note</label>
              <input
                className="input"
                placeholder="e.g. ATM Withdrawal, Monthly Savings Transfer"
                value={trNote}
                onChange={(e) => setTrNote(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={trFrom === trTo}>
              <Icon name="transfer" size={15} />
              Complete Transfer
            </button>
          </form>
        </div>
      </div>

      {/* Connect Salary Bank A/C + Gross-to-Net Salary Calculator */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Salary Bank A/C Details</h2>
              <p className="card-subtitle">
                Link your salary A/C metadata &amp; payday schedule.
              </p>
            </div>
            <span className={`pill ${state.account.connected ? 'emerald' : 'neutral'}`}>
              {state.account.connected ? 'Connected' : 'Not Linked'}
            </span>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Bank Name</label>
              <CustomSelect
                value={state.account.bankName}
                onChange={(val) => onUpdateAccount({ ...state.account, bankName: val })}
                options={[
                  { value: 'HDFC Bank', label: 'HDFC Bank' },
                  { value: 'State Bank of India (SBI)', label: 'State Bank of India (SBI)' },
                  { value: 'ICICI Bank', label: 'ICICI Bank' },
                  { value: 'Axis Bank', label: 'Axis Bank' },
                  { value: 'Kotak Mahindra Bank', label: 'Kotak Mahindra Bank' },
                  { value: 'IDFC First Bank', label: 'IDFC First Bank' },
                  { value: 'Other Bank', label: 'Other Bank' },
                ]}
              />
            </div>

            <div className="field">
              <label>Account Holder Name</label>
              <input
                className="input"
                value={state.account.holderName}
                onChange={(e) =>
                  onUpdateAccount({ ...state.account, holderName: e.target.value })
                }
                placeholder="Your Name"
              />
            </div>

            <div className="field">
              <label>Last 4 Digits</label>
              <input
                className="input mono"
                maxLength={4}
                value={state.account.accountLast4}
                onChange={(e) =>
                  onUpdateAccount({
                    ...state.account,
                    accountLast4: e.target.value.replace(/\D/g, '').slice(0, 4),
                  })
                }
                placeholder="1234"
              />
            </div>

            <div className="field">
              <label>Payday of Month</label>
              <input
                className="input mono"
                type="number"
                min="1"
                max="31"
                value={state.account.paydayOfMonth}
                onChange={(e) =>
                  onUpdateAccount({
                    ...state.account,
                    paydayOfMonth: Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                  })
                }
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Stored 100% locally in your browser.
            </span>
            <button className="btn btn-primary btn-sm" onClick={handleSyncBank}>
              <Icon name="refresh" size={14} />
              {state.account.connected ? 'Update A/C' : 'Connect A/C'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Precision Salary Calculator</h2>
              <p className="card-subtitle">
                Gross minus PF/TDS/Tax or direct Net Take-Home Pay.
              </p>
            </div>
            <div className="tabs">
              <button
                className={`tab-btn ${state.salary.mode === 'net' ? 'active' : ''}`}
                onClick={() => onUpdateSalary({ ...state.salary, mode: 'net' })}
              >
                Direct Net
              </button>
              <button
                className={`tab-btn ${state.salary.mode === 'gross' ? 'active' : ''}`}
                onClick={() => onUpdateSalary({ ...state.salary, mode: 'gross' })}
              >
                Gross − Tax
              </button>
            </div>
          </div>

          {state.salary.mode === 'gross' ? (
            <div className="form-grid">
              <div className="field">
                <label>Gross Salary (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="0"
                  value={state.salary.grossSalary}
                  onChange={(e) =>
                    onUpdateSalary({ ...state.salary, grossSalary: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label>EPF / PF (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="0"
                  value={state.salary.pfDeduction}
                  onChange={(e) =>
                    onUpdateSalary({ ...state.salary, pfDeduction: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label>TDS / Income Tax (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="0"
                  value={state.salary.tdsDeduction}
                  onChange={(e) =>
                    onUpdateSalary({ ...state.salary, tdsDeduction: Number(e.target.value) || 0 })
                  }
                />
              </div>
              <div className="field">
                <label>Prof. Tax (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min="0"
                  value={state.salary.profTaxDeduction}
                  onChange={(e) =>
                    onUpdateSalary({
                      ...state.salary,
                      profTaxDeduction: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
          ) : (
            <div className="field">
              <label>Net Monthly Salary (₹)</label>
              <input
                className="input mono"
                type="number"
                min="0"
                style={{ fontSize: '1.1rem', fontWeight: 700 }}
                value={state.salary.netSalaryInput}
                onChange={(e) =>
                  onUpdateSalary({ ...state.salary, netSalaryInput: Number(e.target.value) || 0 })
                }
              />
            </div>
          )}

          <div
            style={{
              marginTop: 14,
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--brand-emerald-soft)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
              NET TAKE-HOME SALARY
            </span>
            <span className="mono" style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--brand-primary)' }}>
              {formatINR(snapshot.netSalary)}
            </span>
          </div>
        </div>
      </div>

      {/* Split Customizer + CSV Import */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Budget Allocation</h2>
              <p className="card-subtitle">Customize how your salary is allocated automatically.</p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => applyPreset(50, 30, 20)}>
                Standard
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => applyPreset(60, 20, 20)}>
                High-EMI
              </button>
            </div>
          </div>

          <div className="grid-3">
            {[
              { key: 'needs', label: 'EMI, Loan, Rent & Shop', val: state.split.needs, amt: snapshot.targets.needs },
              { key: 'wants', label: 'Food, Tea & Petrol', val: state.split.wants, amt: snapshot.targets.wants },
              { key: 'savings', label: 'Savings', val: state.split.savings, amt: snapshot.targets.savings },
            ].map((b) => (
              <div
                key={b.key}
                style={{
                  padding: 10,
                  borderRadius: 12,
                  background: 'var(--bg-surface-muted)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 700, marginBottom: 6 }}>{b.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    className="input mono"
                    type="number"
                    min="0"
                    max="100"
                    style={{ padding: '5px 8px', fontWeight: 700 }}
                    value={b.val}
                    onChange={(e) => handleSplitChange(b.key, e.target.value)}
                  />
                  <span>%</span>
                </div>
                <div className="mono" style={{ fontWeight: 800, marginTop: 6 }}>
                  {formatINR(b.amt)}
                </div>
              </div>
            ))}
          </div>

          {snapshot.netSalary > 0 && (
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Daily Limit: <strong className="mono">{formatINR(snapshot.fixedDailyLimit)}/day</strong>
              </span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => onQuickSalarySplit(snapshot.netSalary)}
              >
                Recalculate Split
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Import Bank Statement (CSV)</h2>
              <p className="card-subtitle">
                Import real bank CSV exports into Expenses &amp; Salary.
              </p>
            </div>
          </div>

          <label className="btn btn-primary" style={{ cursor: 'pointer', width: 'fit-content' }}>
            <Icon name="upload" size={15} />
            Upload Bank CSV
            <input type="file" accept=".csv,text/csv" hidden onChange={handleCSVUpload} />
          </label>

          {csvPreview.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>
                Detected {csvPreview.length} rows ready to import.
              </div>
              <button className="btn btn-primary btn-sm" onClick={handleApplyImport}>
                Apply Import
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
