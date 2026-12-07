import { useMemo } from 'react';
import { computeCategoryStats, formatINR } from '../utils/finance';
import { DailySpendBarChart, SalaryWaterfallBar, SplitDonutChart } from './Charts';
import { Icon } from './Icons';

export function DashboardView({
  state,
  snapshot,
  accountsSnapshot,
  onNavigate,
  onOpenQuickTransaction,
  onCelebrateSavings,
}) {
  const categoryStats = useMemo(
    () => computeCategoryStats(state, snapshot, snapshot.monthMeta.monthKey),
    [state, snapshot]
  );

  const foodTeaSpent = (snapshot.currentMonthExpenses || [])
    .filter((e) => e.category === 'Tea / Food')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const petrolSpent = (snapshot.currentMonthExpenses || [])
    .filter((e) => e.category === 'Petrol' || e.category === 'Travel')
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const accountsMap = useMemo(() => {
    const map = {};
    (state.accounts || []).forEach((a) => {
      map[a.id] = a.name;
    });
    return map;
  }, [state.accounts]);

  const recentTransactions = useMemo(() => {
    const all = [
      ...(state.incomes || []).map((i) => ({ ...i, txType: 'income' })),
      ...(state.dailyExpenses || []).map((e) => ({ ...e, txType: 'expense' })),
      ...(state.transfers || []).map((t) => ({ ...t, txType: 'transfer' })),
    ];
    return all
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 5);
  }, [state.incomes, state.dailyExpenses, state.transfers]);

  const upcomingRecharges = [...(snapshot.rechargesComputed || [])]
    .filter((r) => r.daysUntilRenewal !== null)
    .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal)
    .slice(0, 2);

  const upcomingAssets = [...(snapshot.assetsComputed || [])]
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 2);

  return (
    <>
      {/* Welcome Prompt if Salary Not Added Yet */}
      {snapshot.netSalary === 0 && (
        <div className="alert-banner warning">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Icon name="wallet" size={22} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                Add your Monthly Salary to unlock full Dashboard calculations
              </div>
              <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
                Enter your salary once and PayFlow will track Remaining Salary, Daily Limits, Bills,
                and Monthly Savings automatically.
              </div>
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => onNavigate('overview')}>
            Add Salary
          </button>
        </div>
      )}

      {/* Top 4 Executive KPI Cards */}
      <div className="grid-4">
        <div
          className="kpi-card highlight"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigate('overview')}
        >
          <div className="kpi-top">
            <span className="kpi-label">Spendable Left</span>
            <span className="pill emerald">
              {snapshot.pocketCashBalance > 0
                ? `+Cash ${formatINR(snapshot.pocketCashBalance)}`
                : `Salary ${formatINR(snapshot.netSalary)}`}
            </span>
          </div>
          <div className="kpi-value mono">{formatINR(snapshot.spendableRemaining)}</div>
          <div className="kpi-meta">
            After {formatINR(snapshot.lockedSalarySavings)} saved • Spent{' '}
            <strong className="mono">{formatINR(snapshot.totalExpensesThisMonth)}</strong>
          </div>
        </div>

        <div
          className={`kpi-card ${snapshot.isOverDailyLimit ? 'alert' : ''}`}
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigate('daily')}
        >
          <div className="kpi-top">
            <span className="kpi-label">Daily Safe Limit</span>
            <span
              className={`pill ${
                snapshot.isOverDailyLimit
                  ? 'red'
                  : snapshot.dailyUsagePct >= 80
                  ? 'amber'
                  : 'emerald'
              }`}
            >
              {snapshot.isOverDailyLimit
                ? `Over ${formatINR(snapshot.dailyOverage)}`
                : `${formatINR(Math.max(0, snapshot.todayRemaining))} left`}
            </span>
          </div>
          <div className="kpi-value mono">{formatINR(snapshot.activeDailyLimit)}/day</div>
          <div className="kpi-meta">
            Spent today: <strong className="mono">{formatINR(snapshot.todayPersonalSpent)}</strong> (
            {snapshot.dailyUsagePct}%)
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigate('expenses')}
        >
          <div className="kpi-top">
            <span className="kpi-label">Savings</span>
            <span className="pill blue mono">
              Fixed {formatINR(snapshot.lockedSalarySavings)}
            </span>
          </div>
          <div className="kpi-value mono">{formatINR(snapshot.totalSavingsWithExpenses)}</div>
          <div className="kpi-meta">
            From unspent expenses:{' '}
            <strong className="mono">{formatINR(snapshot.savedFromExpenses)}</strong>
          </div>
        </div>

        <div
          className="kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigate('salary')}
        >
          <div className="kpi-top">
            <span className="kpi-label">Accounts Net Worth</span>
            <span className="pill neutral">{accountsSnapshot.accounts.length} Accounts</span>
          </div>
          <div className="kpi-value mono">{formatINR(accountsSnapshot.netWorth)}</div>
          <div className="kpi-meta">
            Liquid {formatINR(accountsSnapshot.totalAssets)} • Card{' '}
            {formatINR(accountsSnapshot.totalCardBalance)}
          </div>
        </div>
      </div>

      {/* Dedicated Locked Urgency Savings Card */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, var(--brand-blue-soft) 0%, var(--bg-surface) 75%)',
          borderColor: 'rgba(37, 99, 235, 0.28)',
        }}
      >
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="card-title">Emergency Savings (Urgency Fund)</h2>
            <p className="card-subtitle">
              Reserved monthly from your {formatINR(snapshot.netSalary)} salary for emergencies.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {snapshot.netSalary > 0 && snapshot.savedFromExpenses > 0 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onCelebrateSavings}>
                Celebrate Month Savings
              </button>
            )}
            <span className="pill blue mono">Urgency Fund</span>
          </div>
        </div>

        <div className="grid-4">
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--brand-blue)' }}>
              MONTHLY LOCKED SAVINGS
            </div>
            <div
              className="mono"
              style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--brand-blue)', marginTop: 2 }}
            >
              {formatINR(snapshot.lockedSalarySavings)}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              SAVED FROM EXPENSES
            </div>
            <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 800, marginTop: 2 }}>
              {formatINR(snapshot.savedFromExpenses)}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--brand-primary)' }}>
              TOTAL MONTHLY SAVINGS
            </div>
            <div
              className="mono"
              style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--brand-primary)', marginTop: 2 }}
            >
              {formatINR(snapshot.totalSavingsWithExpenses)}
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              1-YEAR EMERGENCY RESERVE
            </div>
            <div className="mono" style={{ fontSize: '1.3rem', fontWeight: 800, marginTop: 2 }}>
              {formatINR(snapshot.lockedSalarySavings * 12)}
            </div>
          </div>
        </div>
      </div>

      {/* Salary Breakdown Flow & Allocation Ring */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Budget Allocation</h2>
              <p className="card-subtitle">
                Planned vs. actual spending across Bills/EMI/Rent, Personal Daily &amp; Savings.
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('overview')}>
              Salary Setup
            </button>
          </div>
          <SplitDonutChart snapshot={snapshot} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Use (Food, Tea &amp; Petrol)</h2>
              <p className="card-subtitle">
                Remaining personal balance:{' '}
                <strong className="mono">{formatINR(snapshot.remainingVariablePool)}</strong>
              </p>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onOpenQuickTransaction('expense')}
            >
              <Icon name="plus" size={14} />
              Add Expense
            </button>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--brand-amber-soft)',
                border: '1px solid rgba(217, 119, 6, 0.22)',
              }}
            >
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--brand-amber)' }}>
                FOOD &amp; TEA SPENT
              </div>
              <div className="mono" style={{ fontSize: '1.22rem', fontWeight: 800, marginTop: 2 }}>
                {formatINR(foodTeaSpent)}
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
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                PETROL &amp; TRAVEL SPENT
              </div>
              <div className="mono" style={{ fontSize: '1.22rem', fontWeight: 800, marginTop: 2 }}>
                {formatINR(petrolSpent)}
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'var(--bg-surface-muted)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.82rem',
            }}
          >
            <span>Bills, EMI, Rent &amp; Shopping Left</span>
            <strong className="mono" style={{ color: 'var(--brand-primary)' }}>
              {formatINR(snapshot.fiftyRemaining)}
            </strong>
          </div>
        </div>
      </div>

      {/* Complete Rupee Flow Bar */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Complete Salary Flow</h2>
            <p className="card-subtitle">
              Visual distribution across EMIs, House Rent, Bills, Recharges, Services, Savings &amp;
              Daily Spend.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('expenses')}>
            Bills &amp; Stats
          </button>
        </div>
        <SalaryWaterfallBar snapshot={snapshot} />
      </div>

      {/* 14-Day Daily Pace + Top Spending Categories */}
      <div className="grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">14-Day Daily Spending Pace</h2>
              <p className="card-subtitle">
                Bars show daily Food, Tea &amp; Petrol spend vs.{' '}
                {formatINR(snapshot.activeDailyLimit)} limit.
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('daily')}>
              Daily Limits
            </button>
          </div>
          <DailySpendBarChart
            dailyTrend={snapshot.dailyTrend}
            activeDailyLimit={snapshot.activeDailyLimit}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Top Spending Categories</h2>
              <p className="card-subtitle">{snapshot.monthMeta.monthLabel}</p>
            </div>
            <span className="pill neutral mono">{formatINR(categoryStats.grandTotal)}</span>
          </div>

          {categoryStats.items.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 18, fontSize: '0.84rem' }}>
              No expenses recorded this month yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {categoryStats.items.slice(0, 5).map((stat) => (
                <div key={stat.category}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>{stat.category}</span>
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

      {/* Recent Transactions + Upcoming Recharges & Vehicle Services */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Passbook Activity</h2>
              <p className="card-subtitle">Latest Income, Expenses &amp; Transfers</p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('calendar')}>
              Open Calendar
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16, fontSize: '0.84rem' }}>
              No transactions logged yet. Tap <strong>+</strong> to record an expense, income, or
              transfer.
            </div>
          ) : (
            <div className="mobile-item-list">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="mobile-item-card"
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {tx.title || tx.note || tx.category}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      <span className="mono">{tx.date}</span> •{' '}
                      {tx.txType === 'transfer'
                        ? `${accountsMap[tx.fromAccountId] || 'From'} → ${
                            accountsMap[tx.toAccountId] || 'To'
                          }`
                        : `${tx.category} • ${accountsMap[tx.accountId] || tx.paymentMode || 'Bank'}`}
                    </div>
                  </div>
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
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Upcoming Recharges &amp; Services</h2>
              <p className="card-subtitle">
                Recharges ({formatINR(snapshot.totalRechargesMonthly)}/mo) • Services (
                {formatINR(snapshot.totalAssetMonthlySave)}/mo)
              </p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('assets')}>
              Garage
            </button>
          </div>

          {upcomingRecharges.length === 0 && upcomingAssets.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 16, fontSize: '0.84rem' }}>
              No recharges or vehicle service dates added yet.
            </div>
          ) : (
            <div className="mobile-item-list">
              {upcomingRecharges.map((r) => (
                <div
                  key={r.id}
                  className="mobile-item-card"
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{r.title}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      Last Day: <span className="mono">{r.nextRenewalDate}</span>
                    </div>
                  </div>
                  <span
                    className={`pill ${
                      r.daysUntilRenewal <= 0
                        ? 'red'
                        : r.daysUntilRenewal <= 7
                        ? 'amber'
                        : 'purple'
                    }`}
                  >
                    {r.daysUntilRenewal < 0
                      ? `Expired ${Math.abs(r.daysUntilRenewal)}d`
                      : r.daysUntilRenewal === 0
                      ? 'Ends today!'
                      : `${r.daysUntilRenewal}d left`}
                  </span>
                </div>
              ))}

              {upcomingAssets.map((a) => (
                <div
                  key={a.id}
                  className="mobile-item-card"
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {a.name} ({a.type})
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      Service: <span className="mono">{a.nextServiceDate}</span> • Save{' '}
                      <strong className="mono">{formatINR(a.monthlySave)}/mo</strong>
                    </div>
                  </div>
                  <span
                    className={`pill ${
                      a.status === 'overdue' ? 'red' : a.status === 'soon' ? 'amber' : 'emerald'
                    }`}
                  >
                    {a.statusLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
