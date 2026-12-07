import { useState } from 'react';
import { getTodayISO } from '../utils/finance';
import { CustomSelect } from './CustomSelect';
import { Icon } from './Icons';

export function TransactionModal({
  accounts,
  initialDate,
  initialTab = 'expense',
  onClose,
  onAddExpense,
  onAddIncome,
  onAddTransfer,
}) {
  const [tab, setTab] = useState(initialTab);
  const [date, setDate] = useState(initialDate || getTodayISO());
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Tea / Food');
  const [incomeCat, setIncomeCat] = useState('Salary');
  const [accountId, setAccountId] = useState(accounts[0]?.id || 'acc-bank');
  const [fromAcc, setFromAcc] = useState(accounts[0]?.id || 'acc-bank');
  const [toAcc, setToAcc] = useState(accounts[1]?.id || 'acc-cash');

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!val || val <= 0) return;

    if (tab === 'expense') {
      if (!title.trim()) return;
      onAddExpense({
        date,
        title: title.trim(),
        category,
        bucket: category === 'Shopping / Bill' || category === 'Rent' ? 'needs' : 'wants',
        accountId,
        paymentMode: accounts.find((a) => a.id === accountId)?.type || 'Bank',
        amount: val,
      });
    } else if (tab === 'income') {
      onAddIncome({
        date,
        title: title.trim() || incomeCat,
        category: incomeCat,
        accountId,
        amount: val,
      });
    } else if (tab === 'transfer') {
      if (fromAcc === toAcc) return;
      onAddTransfer({
        date,
        fromAccountId: fromAcc,
        toAccountId: toAcc,
        amount: val,
        note: title.trim() || 'Account Transfer',
      });
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <strong style={{ fontSize: '1.05rem' }}>Record Transaction</strong>
          <button className="icon-btn" onClick={onClose} aria-label="Close modal">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="tabs" style={{ width: '100%', marginBottom: 14 }}>
          {[
            { id: 'expense', label: 'Expense' },
            { id: 'income', label: 'Income' },
            { id: 'transfer', label: 'Transfer' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              style={{ flex: 1 }}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-grid">
            <div className="field">
              <label>Date</label>
              <input
                className="input mono"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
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
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </div>
          </div>

          {tab === 'expense' && (
            <>
              <div className="field">
                <label>Description</label>
                <input
                  className="input"
                  placeholder="e.g. Tea, Lunch, Petrol, Shopping"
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
                      { value: 'Travel', label: 'Travel / Auto / Metro' },
                      { value: 'Personal', label: 'Personal Daily Use' },
                      { value: 'Rent', label: 'House Rent' },
                      { value: 'Shopping / Bill', label: 'Shopping / Recharge' },
                    ]}
                  />
                </div>
                <div className="field">
                  <label>Paid From Account</label>
                  <CustomSelect
                    value={accountId}
                    onChange={setAccountId}
                    options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'income' && (
            <>
              <div className="field">
                <label>Income Note</label>
                <input
                  className="input"
                  placeholder="e.g. Monthly Salary, Freelance, Bonus"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Category</label>
                  <CustomSelect
                    value={incomeCat}
                    onChange={setIncomeCat}
                    options={[
                      { value: 'Salary', label: 'Salary' },
                      { value: 'Bonus', label: 'Bonus' },
                      { value: 'Freelance', label: 'Freelance / Side Income' },
                      { value: 'Other', label: 'Other' },
                    ]}
                  />
                </div>
                <div className="field">
                  <label>Deposit To Account</label>
                  <CustomSelect
                    value={accountId}
                    onChange={setAccountId}
                    options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'transfer' && (
            <>
              <div className="form-grid">
                <div className="field">
                  <label>From Account</label>
                  <CustomSelect
                    value={fromAcc}
                    onChange={setFromAcc}
                    options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                  />
                </div>
                <div className="field">
                  <label>To Account</label>
                  <CustomSelect
                    value={toAcc}
                    onChange={setToAcc}
                    options={accounts.map((a) => ({ value: a.id, label: a.name }))}
                  />
                </div>
              </div>
              <div className="field">
                <label>Transfer Note</label>
                <input
                  className="input"
                  placeholder="e.g. ATM Cash Withdrawal, Transfer to Savings"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
            <Icon name="check" size={16} />
            Save {tab === 'expense' ? 'Expense' : tab === 'income' ? 'Income' : 'Transfer'}
          </button>
        </form>
      </div>
    </div>
  );
}
