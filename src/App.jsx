import { useEffect, useMemo, useRef, useState } from 'react';
import { AssetsGarageView } from './components/AssetsGarageView';
import { CalendarLedgerView } from './components/CalendarLedgerView';
import { CongratsModal } from './components/CongratsModal';
import { DailySpendView } from './components/DailySpendView';
import { DashboardView } from './components/DashboardView';
import { ExpensesRechargesView } from './components/ExpensesRechargesView';
import { Icon } from './components/Icons';
import { OverviewView } from './components/OverviewView';
import { SalaryAccountView } from './components/SalaryAccountView';
import { TransactionModal } from './components/TransactionModal';
import { createInitialState } from './data/defaultState';
import {
  computeAccountsSnapshot,
  computeFinancialSnapshot,
  formatINR,
  getTodayISO,
} from './utils/finance';

const STORAGE_KEY = 'payflow_salary_state_v3';
const THEME_KEY = 'payflow_theme_v1';
const READ_ALERTS_KEY = 'payflow_read_alerts_v1';
const LAST_CELEBRATED_MONTH_KEY = 'payflow_last_month_v1';

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function playAlertChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(520, now + 0.12);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  } catch {
    // Audio playback may be restricted by browser autoplay rules
  }
}

export function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && parsed.salary) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return createInitialState();
  });

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'light';
    } catch {
      return 'light';
    }
  });

  const [activeNav, setActiveNav] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showAlertsPanel, setShowAlertsPanel] = useState(false);
  const [modalConfig, setModalConfig] = useState(null); // { date, tab } | null
  const [congratsData, setCongratsData] = useState(() => {
    try {
      const nowSnap = computeFinancialSnapshot(state);
      const currentMonth = nowSnap.monthMeta.monthKey;
      const prevMonth = localStorage.getItem(LAST_CELEBRATED_MONTH_KEY);
      if (prevMonth && prevMonth !== currentMonth && nowSnap.netSalary > 0) {
        const prevDate = new Date(nowSnap.monthMeta.year, nowSnap.monthMeta.month - 1, 15);
        const prevSnap = computeFinancialSnapshot(state, prevDate);
        if (prevSnap.savedFromExpenses > 0) {
          return {
            extraDelta: prevSnap.savedFromExpenses,
            lockedSavings: prevSnap.lockedSalarySavings,
            savedFromExpenses: prevSnap.savedFromExpenses,
            totalMonthlySaved: prevSnap.totalSavingsWithExpenses,
            subtitle: `Great job in ${prevSnap.monthMeta.monthLabel}! You stayed under budget and saved extra money.`,
          };
        }
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [toasts, setToasts] = useState([]);
  const [readAlertKeys, setReadAlertKeys] = useState(() => {
    try {
      const saved = localStorage.getItem(READ_ALERTS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(READ_ALERTS_KEY, JSON.stringify(readAlertKeys));
    } catch {
      // ignore
    }
  }, [readAlertKeys]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeNav]);

  useEffect(() => {
    const container = document.querySelector('.content-container');
    if (!container) return;

    const targets = Array.from(container.querySelectorAll('.card, .kpi-card'));
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -10px 0px' }
    );

    targets.forEach((el, idx) => {
      if (!el.classList.contains('in-view')) {
        el.classList.add('scroll-reveal');
        el.style.transitionDelay = `${Math.min(idx * 45, 180)}ms`;
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [activeNav, state]);

  const snapshot = useMemo(() => computeFinancialSnapshot(state), [state]);
  const accountsSnapshot = useMemo(() => computeAccountsSnapshot(state), [state]);

  // Persist current month marker for rollover celebration
  useEffect(() => {
    try {
      localStorage.setItem(LAST_CELEBRATED_MONTH_KEY, snapshot.monthMeta.monthKey);
    } catch {
      // ignore storage errors
    }
  }, [snapshot.monthMeta.monthKey]);

  const celebrateIfExtraSaved = (nextState, subtitle) => {
    const nextSnap = computeFinancialSnapshot(nextState);
    const extraDelta = Math.round(nextSnap.savedFromExpenses - snapshot.savedFromExpenses);
    if (nextSnap.netSalary > 0 && extraDelta > 0) {
      setCongratsData({
        extraDelta,
        lockedSavings: nextSnap.lockedSalarySavings,
        savedFromExpenses: nextSnap.savedFromExpenses,
        totalMonthlySaved: nextSnap.totalSavingsWithExpenses,
        subtitle:
          subtitle ||
          `You decreased your expenses by ${formatINR(extraDelta)} and boosted this month's savings!`,
      });
    }
  };

  const notify = (message, tone = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  };

  const triggerOverspendAlert = (spentToday, limit, overage) => {
    const msg = `Daily Limit Reminder: Today's food/tea spend (${formatINR(
      spentToday
    )}) exceeded your ${formatINR(limit)} daily limit by ${formatINR(overage)}!`;
    notify(msg, 'danger');

    if (state.dailySettings?.soundAlert !== false) {
      playAlertChime();
    }

    if (
      state.dailySettings?.browserNotifications &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      new Notification('PayFlow Daily Limit Reminder', {
        body: msg,
      });
    }
  };

  const handleToggleNotifications = async () => {
    if (typeof Notification === 'undefined') {
      notify(
        'Browser notifications are not supported in this browser; in-app alerts remain active.',
        'warning'
      );
      return;
    }
    if (!state.dailySettings.browserNotifications) {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setState((prev) => ({
          ...prev,
          dailySettings: { ...prev.dailySettings, browserNotifications: true },
        }));
        notify('Browser overspend reminders enabled!', 'success');
      } else {
        notify('Notification permission denied. In-app & sound alerts remain active.', 'warning');
      }
    } else {
      setState((prev) => ({
        ...prev,
        dailySettings: { ...prev.dailySettings, browserNotifications: false },
      }));
      notify('Browser desktop notifications turned off.', 'success');
    }
  };

  // Instant Salary Setup & 50/30/20 Split
  const handleQuickSalarySplit = (netSalaryValue) => {
    const cleanSal = Math.max(0, Number(netSalaryValue) || 0);
    if (cleanSal <= 0) return;

    setState((prev) => ({
      ...prev,
      salary: {
        ...prev.salary,
        mode: 'net',
        netSalaryInput: cleanSal,
        remainingAdjustment: 0,
        remainingPlan: null,
        trackingStartDate:
          prev.salary?.trackingStartDate &&
          prev.salary.trackingStartDate.startsWith(snapshot.monthMeta.monthKey)
            ? prev.salary.trackingStartDate
            : getTodayISO(),
      },
    }));

    const fifty = Math.round(cleanSal * 0.5);
    const thirty = Math.round(cleanSal * 0.3);
    const twenty = Math.round(cleanSal * 0.2);
    const dailyCap = Math.round(thirty / snapshot.monthMeta.totalDays);
    notify(
      `Salary ${formatINR(cleanSal)} allocated: Bills & EMIs ${formatINR(
        fifty
      )} • Personal & Daily ${formatINR(thirty)} (${formatINR(
        dailyCap
      )}/day) • Savings ${formatINR(twenty)}.`,
      'success'
    );
  };

  const handleSetRemainingSalary = (targetSpendableValue) => {
    const target = Math.max(0, Math.round(Number(targetSpendableValue) || 0));
    const today = getTodayISO();
    const bankAccId = state.accounts?.[0]?.id || 'acc-bank';

    const monthKey = snapshot.monthMeta.monthKey;
    const cleanedDailyExpenses = (state.dailyExpenses || []).filter(
      (e) => !(e.isSalaryAdjustment && (e.date || '').startsWith(monthKey))
    );

    const baseSnapWithoutAdj = computeFinancialSnapshot({
      ...state,
      dailyExpenses: cleanedDailyExpenses,
      salary: {
        ...state.salary,
        remainingAdjustment: 0,
        remainingPlan: null,
      },
    });

    const naturalSpendable = baseSnapWithoutAdj.rawSpendableRemaining;
    const diffSpent = Math.round(naturalSpendable - target);

    let nextDailyExpenses = cleanedDailyExpenses;
    let extraAdjustment = 0;

    if (diffSpent > 0) {
      nextDailyExpenses = [
        {
          id: uid('adj'),
          date: today,
          title: 'Salary Balance Expense',
          category: 'Personal',
          bucket: 'needs',
          isSalaryAdjustment: true,
          accountId: bankAccId,
          paymentMode: 'Bank',
          amount: diffSpent,
        },
        ...cleanedDailyExpenses,
      ];
    } else if (diffSpent < 0) {
      extraAdjustment = Math.abs(diffSpent);
    }

    setState((prev) => ({
      ...prev,
      dailyExpenses: nextDailyExpenses,
      salary: {
        ...prev.salary,
        remainingAdjustment: extraAdjustment,
        remainingPlan: null,
      },
    }));

    if (diffSpent > 0) {
      notify(
        `Added ${formatINR(diffSpent)} to monthly expenses. Spendable balance left is ${formatINR(
          target
        )}.`,
        'success'
      );
    } else {
      notify(`Spendable balance updated to ${formatINR(target)}.`, 'success');
    }
  };

  const handleClearRemainingPlan = () => {
    setState((prev) => ({
      ...prev,
      salary: {
        ...prev.salary,
        remainingAdjustment: 0,
        remainingPlan: null,
      },
    }));
    notify(`Switched split back to full salary (${formatINR(snapshot.netSalary)}).`, 'success');
  };

  const handleSetPocketCash = (targetCashValue) => {
    const target = Math.max(0, Math.round(Number(targetCashValue) || 0));
    const currentCash = snapshot.pocketCashBalance || 0;
    const delta = target - currentCash;

    setState((prev) => {
      const nextAccounts = (prev.accounts || []).map((a) =>
        a.id === 'acc-cash'
          ? { ...a, openingBalance: (Number(a.openingBalance) || 0) + delta }
          : a
      );
      return {
        ...prev,
        accounts: nextAccounts,
      };
    });
    notify(`Pocket cash updated to ${formatINR(target)}.`, 'success');
  };

  const handleToggleIncludePocketCash = () => {
    const nextVal = !state.salary?.includePocketCashInSplit;
    setState((prev) => ({
      ...prev,
      salary: {
        ...prev.salary,
        includePocketCashInSplit: nextVal,
      },
    }));
    notify(
      nextVal
        ? 'Pocket cash added into your salary budget & daily limit.'
        : 'Pocket cash kept separate from your salary budget.',
      'success'
    );
  };

  // Double-entry bookkeeping account handlers
  const handleAddBookAccount = (acc) => {
    setState((prev) => ({
      ...prev,
      accounts: [...(prev.accounts || []), { ...acc, id: uid('acc') }],
    }));
    notify(`Added account: ${acc.name}`, 'success');
  };

  const handleUpdateOpeningBalance = (id, openingBalance) => {
    setState((prev) => ({
      ...prev,
      accounts: (prev.accounts || []).map((a) =>
        a.id === id ? { ...a, openingBalance } : a
      ),
    }));
  };

  const handleDeleteBookAccount = (id) => {
    setState((prev) => ({
      ...prev,
      accounts: (prev.accounts || []).filter((a) => a.id !== id),
    }));
  };

  const handleAddIncome = (income) => {
    setState((prev) => ({
      ...prev,
      incomes: [{ ...income, id: uid('inc') }, ...(prev.incomes || [])],
    }));
    notify(`Recorded income: ${income.title} (+${formatINR(income.amount)})`, 'success');
  };

  const handleDeleteIncome = (id) => {
    setState((prev) => ({
      ...prev,
      incomes: (prev.incomes || []).filter((i) => i.id !== id),
    }));
  };

  const handleAddTransfer = (transfer) => {
    setState((prev) => ({
      ...prev,
      transfers: [{ ...transfer, id: uid('tr') }, ...(prev.transfers || [])],
    }));
    notify(`Transferred ${formatINR(transfer.amount)} cleanly between accounts.`, 'success');
  };

  const handleDeleteTransfer = (id) => {
    setState((prev) => ({
      ...prev,
      transfers: (prev.transfers || []).filter((t) => t.id !== id),
    }));
  };

  const handleCreditSalaryToBank = (amount) => {
    const bankAcc = (state.accounts || [])[0]?.id || 'acc-bank';
    handleAddIncome({
      date: getTodayISO(),
      title: 'Monthly Salary Credit',
      category: 'Salary',
      accountId: bankAcc,
      amount,
    });
  };

  // Daily expense handlers
  const handleAddDailyExpense = (expense) => {
    const newItem = {
      ...expense,
      accountId: expense.accountId || state.accounts?.[0]?.id || 'acc-bank',
      id: uid('de'),
    };
    const nextState = {
      ...state,
      dailyExpenses: [newItem, ...(state.dailyExpenses || [])],
    };
    const nextSnap = computeFinancialSnapshot(nextState);
    setState(nextState);

    if (expense.date === getTodayISO() && nextSnap.isOverDailyLimit) {
      triggerOverspendAlert(
        nextSnap.todayPersonalSpent,
        nextSnap.activeDailyLimit,
        nextSnap.dailyOverage
      );
    } else {
      notify(
        `Logged ${expense.title} (${formatINR(expense.amount)}). ${formatINR(
          Math.max(0, nextSnap.todayRemaining)
        )} left in today's daily limit.`,
        'success'
      );
    }
  };

  const handleDeleteDailyExpense = (id) => {
    const nextState = {
      ...state,
      dailyExpenses: state.dailyExpenses.filter((e) => e.id !== id),
    };
    setState(nextState);
    celebrateIfExtraSaved(nextState, 'You removed an expense and saved extra money this month!');
  };

  // Fixed expenses handlers
  const handleAddFixedExpense = (item) => {
    setState((prev) => ({
      ...prev,
      fixedExpenses: [{ ...item, id: uid('fx') }, ...prev.fixedExpenses],
    }));
    notify(`Added ${item.title} (${formatINR(item.amount)}/mo).`, 'success');
  };

  const handleToggleFixedExpense = (id) => {
    const nextState = {
      ...state,
      fixedExpenses: state.fixedExpenses.map((i) =>
        i.id === id ? { ...i, enabled: i.enabled === false } : i
      ),
    };
    setState(nextState);
    celebrateIfExtraSaved(nextState, 'You paused a monthly bill and saved extra money this month!');
  };

  const handleUpdateFixedAmount = (id, amount) => {
    setState((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map((i) => (i.id === id ? { ...i, amount } : i)),
    }));
  };

  const handleDeleteFixedExpense = (id) => {
    const nextState = {
      ...state,
      fixedExpenses: state.fixedExpenses.filter((i) => i.id !== id),
    };
    setState(nextState);
    celebrateIfExtraSaved(nextState, 'You removed a monthly bill and saved extra money this month!');
  };

  // Recharges handlers
  const handleAddRecharge = (item) => {
    setState((prev) => ({
      ...prev,
      recharges: [{ ...item, id: uid('rc') }, ...prev.recharges],
    }));
    notify(`Added recharge plan: ${item.title}.`, 'success');
  };

  const handleToggleRecharge = (id) => {
    const nextState = {
      ...state,
      recharges: state.recharges.map((r) =>
        r.id === id ? { ...r, enabled: r.enabled === false } : r
      ),
    };
    setState(nextState);
    celebrateIfExtraSaved(nextState, 'You paused a recharge plan and saved extra money this month!');
  };

  const handleRenewRecharge = (id, nextDate) => {
    setState((prev) => ({
      ...prev,
      recharges: prev.recharges.map((r) =>
        r.id === id ? { ...r, nextRenewalDate: nextDate } : r
      ),
    }));
    notify(`Recharge marked renewed. Last day updated to ${nextDate}.`, 'success');
  };

  const handleUpdateRecharge = (id, updated) => {
    const nextState = {
      ...state,
      recharges: state.recharges.map((r) => (r.id === id ? { ...r, ...updated } : r)),
    };
    setState(nextState);
    notify('Recharge updated.', 'success');
    celebrateIfExtraSaved(nextState, 'You lowered your recharge cost and saved extra money this month!');
  };

  const handleDeleteRecharge = (id) => {
    const nextState = {
      ...state,
      recharges: state.recharges.filter((r) => r.id !== id),
    };
    setState(nextState);
    celebrateIfExtraSaved(nextState, 'You removed a recharge and saved extra money this month!');
  };

  // Savings plans handlers
  const handleAddSavingsPlan = (item) => {
    setState((prev) => ({
      ...prev,
      savingsPlans: [{ ...item, id: uid('sv') }, ...prev.savingsPlans],
    }));
    notify(`Added saving allocation: ${item.title}.`, 'success');
  };

  const handleToggleSavingsPlan = (id) => {
    setState((prev) => ({
      ...prev,
      savingsPlans: prev.savingsPlans.map((s) =>
        s.id === id ? { ...s, enabled: s.enabled === false } : s
      ),
    }));
  };

  const handleDeleteSavingsPlan = (id) => {
    setState((prev) => ({
      ...prev,
      savingsPlans: prev.savingsPlans.filter((s) => s.id !== id),
    }));
  };

  // Assets / Vehicles handlers
  const handleAddAsset = (asset) => {
    setState((prev) => ({
      ...prev,
      assets: [{ ...asset, id: uid('as') }, ...prev.assets],
    }));
    notify(`Added ${asset.name} to Garage & Sinking Funds.`, 'success');
  };

  const handleToggleAssetBudget = (id) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === id ? { ...a, includeInBudget: a.includeInBudget === false } : a
      ),
    }));
  };

  const handleContributeAsset = (id, addAmt) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === id
          ? {
              ...a,
              savedSoFar: Math.min(a.estimatedCost, (Number(a.savedSoFar) || 0) + addAmt),
            }
          : a
      ),
    }));
    notify(`Added ${formatINR(addAmt)} toward asset service fund!`, 'success');
  };

  const handleCompleteService = (id, nextServiceDate) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === id ? { ...a, savedSoFar: 0, nextServiceDate } : a
      ),
    }));
    notify(`Service marked complete! Next service scheduled for ${nextServiceDate}.`, 'success');
  };

  const handleDeleteAsset = (id) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== id),
    }));
  };

  // CSV Transaction Import
  const handleImportTransactions = (rows) => {
    const credits = rows.filter((r) => r.type === 'credit');
    const debits = rows.filter((r) => r.type === 'debit');
    const bankAcc = state.accounts?.[0]?.id || 'acc-bank';

    setState((prev) => {
      let nextSalary = prev.salary;
      if (credits.length > 0) {
        const biggestCredit = Math.max(...credits.map((c) => c.amount));
        nextSalary = {
          ...prev.salary,
          mode: 'net',
          netSalaryInput: biggestCredit,
        };
      }
      const newIncomes = credits.map((c) => ({
        id: uid('csv-in'),
        date: c.date,
        title: c.description,
        category: c.category || 'Salary',
        accountId: bankAcc,
        amount: c.amount,
      }));
      const newExpenses = debits.map((d) => ({
        id: uid('csv'),
        date: d.date,
        title: d.description,
        category: d.category,
        bucket: d.bucket,
        accountId: bankAcc,
        paymentMode: 'Bank',
        amount: d.amount,
      }));
      return {
        ...prev,
        salary: nextSalary,
        incomes: [...newIncomes, ...(prev.incomes || [])],
        dailyExpenses: [...newExpenses, ...prev.dailyExpenses],
      };
    });
    notify(
      `Imported ${debits.length} expenses${credits.length ? ` & ${credits.length} credits` : ''}.`,
      'success'
    );
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payflow-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported full financial backup JSON.', 'success');
  };

  const alertsList = [];
  if (snapshot.isOverDailyLimit) {
    alertsList.push({
      id: `al-daily-${snapshot.todayISO}-${snapshot.todayPersonalSpent}`,
      kind: 'daily',
      tone: 'danger',
      title: `Daily limit exceeded by ${formatINR(snapshot.dailyOverage)}`,
      detail: `Spent ${formatINR(snapshot.todayPersonalSpent)} vs ${formatINR(
        snapshot.activeDailyLimit
      )} limit today.`,
      nav: 'daily',
    });
  }
  if (snapshot.isFiftyOverBudget) {
    alertsList.push({
      id: `al-fifty-${snapshot.bucketTotals.needs}`,
      kind: 'fifty',
      tone: 'warning',
      title: `Bills & EMIs over budget by ${formatINR(Math.abs(snapshot.fiftyRemaining))}`,
      detail: `Allocated ${formatINR(snapshot.bucketTotals.needs)} vs budget ${formatINR(
        snapshot.targets.needs
      )}.`,
      nav: 'expenses',
    });
  }
  snapshot.dueSoonAssets.forEach((a) => {
    alertsList.push({
      id: `al-as-${a.id}-${a.statusLabel}`,
      kind: 'asset',
      tone: a.status === 'overdue' ? 'danger' : 'warning',
      title: `${a.name} service ${a.statusLabel}`,
      detail: `Target ${formatINR(a.estimatedCost)} (${formatINR(a.monthlySave)}/mo).`,
      nav: 'assets',
    });
  });
  snapshot.dueSoonRecharges.forEach((r) => {
    const d = r.daysUntilRenewal;
    const title =
      d < 0
        ? `Recharge Expired: ${r.title} (${Math.abs(d)}d ago)`
        : d === 0
        ? `Recharge Ending Today: ${r.title} expires today!`
        : `Recharge Ending in ${d}d: ${r.title}`;
    alertsList.push({
      id: `al-rc-${r.id}-${r.nextRenewalDate}-${d}`,
      kind: 'recharge',
      tone: d <= 0 ? 'danger' : 'warning',
      title,
      detail: `Ends on ${r.nextRenewalDate} • Pack amount: ${formatINR(r.amount)}.`,
      nav: 'expenses',
    });
  });

  const unreadAlerts = alertsList.filter((al) => !readAlertKeys.includes(al.id));
  const readAlerts = alertsList.filter((al) => readAlertKeys.includes(al.id));
  const isDailyAlertUnread = unreadAlerts.some((al) => al.kind === 'daily');
  const unreadRechargeAlerts = unreadAlerts.filter((al) => al.kind === 'recharge');

  const markAlertRead = (id) => {
    setReadAlertKeys((prev) => (prev.includes(id) ? prev : [...prev.slice(-40), id]));
  };

  const markAllAlertsRead = () => {
    setReadAlertKeys((prev) => {
      const merged = new Set([...prev, ...alertsList.map((a) => a.id)]);
      return Array.from(merged).slice(-50);
    });
  };

  const notifiedRechargeIdsRef = useRef(new Set());
  useEffect(() => {
    unreadRechargeAlerts.forEach((rc) => {
      if (!notifiedRechargeIdsRef.current.has(rc.id)) {
        notifiedRechargeIdsRef.current.add(rc.id);
        if (
          state.dailySettings?.browserNotifications &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          new Notification('PayFlow Recharge Reminder', { body: rc.title });
        }
      }
    });
  }, [unreadRechargeAlerts, state.dailySettings?.browserNotifications]);

  const navItems = [
    { id: 'overview', label: 'Monthly Salary & Split', shortLabel: 'Salary', icon: 'wallet', mobile: true },
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: 'dashboard', mobile: true },
    { id: 'calendar', label: 'Calendar & Passbook', shortLabel: 'Calendar', icon: 'calendar', mobile: true },
    { id: 'salary', label: 'Accounts & Transfers', shortLabel: 'Accounts', icon: 'bank', mobile: false },
    {
      id: 'expenses',
      label: 'Bills, EMI & Stats',
      shortLabel: 'Bills/Stats',
      icon: 'chart',
      badge: snapshot.dueSoonRecharges.length || null,
      mobile: true,
    },
    {
      id: 'daily',
      label: 'Daily Limits',
      shortLabel: 'Daily',
      icon: 'daily',
      badge: snapshot.isOverDailyLimit ? 'OVER' : null,
      mobile: false,
    },
    {
      id: 'assets',
      label: 'Bike, Car & Services',
      shortLabel: 'Garage',
      icon: 'car',
      badge: snapshot.dueSoonAssets.length || null,
      mobile: true,
    },
  ];

  const pageMeta = {
    overview: {
      title: 'Monthly Salary & Split Expenses',
      subtitle: snapshot.monthMeta.monthLabel,
    },
    dashboard: {
      title: 'Financial Dashboard',
      subtitle: `${snapshot.monthMeta.monthLabel} • Complete Overview`,
    },
    calendar: {
      title: 'Calendar & Passbook',
      subtitle: 'Tap any date for Income, Expense, Transfer, Daily Limit & Service markers',
    },
    salary: {
      title: 'Accounts, Transfers & Salary A/C',
      subtitle: 'Double-entry Bank/Cash/Savings/Card balances, Transfers & CSV import',
    },
    expenses: {
      title: 'Bills, Recharges & Category Stats',
      subtitle: 'EMIs, House Loan, Rent, Shopping, Recharges, Savings & Category breakdown',
    },
    daily: {
      title: 'Personal Daily Spend & Limit',
      subtitle: 'Food, Tea, Petrol & Daily Expenses against your daily allowance',
    },
    assets: {
      title: 'Bike, Car & Service Micro-Savings',
      subtitle: 'Track service dates & auto-save monthly small amounts',
    },
  }[activeNav];

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Left Sidebar (Desktop + Slide-out Drawer on Mobile) */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand-row">
          <div className="brand-mark">₹</div>
          <div>
            <div className="brand-name">PayFlow</div>
            <div className="brand-sub">Salary &amp; Money Manager</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveNav(item.id);
                setSidebarOpen(false);
              }}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.badge ? (
                <span className={`nav-badge ${item.badge === 'OVER' ? '' : 'emerald'}`}>
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="sidebar-account-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-sidebar-muted)', fontWeight: 700 }}>
              NET WORTH • SALARY
            </span>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 99,
                background: snapshot.netSalary > 0 ? '#10b981' : '#94a3b8',
              }}
            />
          </div>
          <div className="mono" style={{ fontSize: '1.05rem', fontWeight: 800, color: '#6ee7b7', marginTop: 4 }}>
            {formatINR(accountsSnapshot.netWorth)}
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-sidebar-muted)', marginTop: 2 }}>
            Salary: <strong style={{ color: '#fff' }}>{formatINR(snapshot.netSalary)}/mo</strong>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-sidebar-muted)', marginTop: 2 }}>
            Daily Limit:{' '}
            <strong style={{ color: '#fff' }}>{formatINR(snapshot.activeDailyLimit)}/day</strong>
          </div>

          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            <button
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
              onClick={handleExportJSON}
            >
              Export
            </button>
            <button
              className="btn btn-danger btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                setState(createInitialState());
                setSidebarOpen(false);
                notify('Workspace cleared to ₹0. Enter your salary to begin.', 'success');
              }}
            >
              Reset All
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <Icon name="menu" size={18} />
            </button>
            <div>
              <h1 className="page-title">{pageMeta.title}</h1>
              <p className="page-subtitle">{pageMeta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions">
            <span
              className={`pill ${snapshot.isOverDailyLimit ? 'red' : 'emerald'} mono`}
              style={{ cursor: 'pointer' }}
              onClick={() => setActiveNav('daily')}
              title="Today's personal spend vs daily limit"
            >
              {formatINR(snapshot.todayPersonalSpent)} / {formatINR(snapshot.activeDailyLimit)}
            </span>

            <div style={{ position: 'relative' }}>
              <button
                className="icon-btn"
                onClick={() => setShowAlertsPanel((v) => !v)}
                title="Notifications"
              >
                <Icon name="bell" size={17} />
                {unreadAlerts.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -4,
                      width: 17,
                      height: 17,
                      borderRadius: 99,
                      background: '#ef4444',
                      color: '#fff',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {unreadAlerts.length}
                  </span>
                )}
              </button>

              {showAlertsPanel && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 44,
                    width: 330,
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: 420,
                    overflowY: 'auto',
                    zIndex: 60,
                    padding: 14,
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 10,
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: '0.88rem' }}>
                      Notifications ({unreadAlerts.length} unread)
                    </strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {unreadAlerts.length > 0 && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={markAllAlertsRead}
                        >
                          Mark all read
                        </button>
                      )}
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowAlertsPanel(false)}
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  {alertsList.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      All clear! No notifications right now.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {unreadAlerts.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            New Alerts
                          </span>
                          {unreadAlerts.map((al) => (
                            <div
                              key={al.id}
                              style={{
                                padding: '9px 10px',
                                borderRadius: 10,
                                background:
                                  al.tone === 'danger'
                                    ? 'var(--brand-red-soft)'
                                    : 'var(--brand-amber-soft)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                              }}
                            >
                              <div
                                onClick={() => {
                                  markAlertRead(al.id);
                                  setActiveNav(al.nav);
                                  setShowAlertsPanel(false);
                                }}
                                style={{ cursor: 'pointer' }}
                              >
                                <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>{al.title}</div>
                                <div style={{ fontSize: '0.74rem', opacity: 0.88 }}>{al.detail}</div>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '2px 8px', minHeight: 24, fontSize: '0.7rem' }}
                                  onClick={() => markAlertRead(al.id)}
                                >
                                  Mark as Read
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {readAlerts.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                            Read ({readAlerts.length})
                          </span>
                          {readAlerts.map((al) => (
                            <div
                              key={al.id}
                              onClick={() => {
                                setActiveNav(al.nav);
                                setShowAlertsPanel(false);
                              }}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 10,
                                cursor: 'pointer',
                                background: 'var(--bg-surface-muted)',
                                border: '1px solid var(--border-subtle)',
                                opacity: 0.72,
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                                <span style={{ fontWeight: 600, fontSize: '0.78rem' }}>{al.title}</span>
                                <span className="pill neutral" style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                                  Read
                                </span>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {al.detail}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle light/dark theme"
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
            </button>

            <button
              className="btn btn-secondary btn-sm topbar-hide-xs"
              onClick={handleExportJSON}
              title="Download JSON backup"
            >
              <Icon name="download" size={14} />
              Export
            </button>

            <button
              className="btn btn-secondary btn-sm topbar-hide-xs"
              onClick={() => {
                setState(createInitialState());
                notify('Workspace cleared to ₹0. Enter your monthly salary to start.', 'success');
              }}
            >
              Reset
            </button>
          </div>
        </header>

        <main className="content-container">
          <div key={activeNav} className="view-stage">
          {activeNav === 'overview' && (
            <OverviewView
              state={state}
              snapshot={snapshot}
              showDailyAlertBanner={isDailyAlertUnread}
              onDismissDailyAlert={() => {
                const dailyAl = unreadAlerts.find((a) => a.kind === 'daily');
                if (dailyAl) markAlertRead(dailyAl.id);
              }}
              unreadRechargeAlerts={unreadRechargeAlerts}
              onDismissRechargeAlert={(id) => markAlertRead(id)}
              onNavigate={setActiveNav}
              onQuickSalarySplit={handleQuickSalarySplit}
              onSetRemainingSalary={handleSetRemainingSalary}
              onClearRemainingPlan={handleClearRemainingPlan}
              onSetPocketCash={handleSetPocketCash}
              onToggleIncludePocketCash={handleToggleIncludePocketCash}
              onAddDailyExpense={handleAddDailyExpense}
            />
          )}

          {activeNav === 'dashboard' && (
            <DashboardView
              state={state}
              snapshot={snapshot}
              accountsSnapshot={accountsSnapshot}
              onNavigate={setActiveNav}
              onOpenQuickTransaction={(tab) => setModalConfig({ date: getTodayISO(), tab })}
              onCelebrateSavings={() =>
                setCongratsData({
                  extraDelta: snapshot.savedFromExpenses,
                  lockedSavings: snapshot.lockedSalarySavings,
                  savedFromExpenses: snapshot.savedFromExpenses,
                  totalMonthlySaved: snapshot.totalSavingsWithExpenses,
                  subtitle: `Here is your ${snapshot.monthMeta.monthLabel} extra savings summary!`,
                })
              }
            />
          )}

          {activeNav === 'calendar' && (
            <CalendarLedgerView
              state={state}
              snapshot={snapshot}
              onOpenModalForDate={(date, tab) => setModalConfig({ date, tab })}
              onDeleteIncome={handleDeleteIncome}
              onDeleteExpense={handleDeleteDailyExpense}
              onDeleteTransfer={handleDeleteTransfer}
            />
          )}

          {activeNav === 'salary' && (
            <SalaryAccountView
              state={state}
              snapshot={snapshot}
              accountsSnapshot={accountsSnapshot}
              onUpdateAccount={(account) => setState((prev) => ({ ...prev, account }))}
              onUpdateSalary={(salary) => setState((prev) => ({ ...prev, salary }))}
              onUpdateSplit={(split) => setState((prev) => ({ ...prev, split }))}
              onQuickSalarySplit={handleQuickSalarySplit}
              onAddBookAccount={handleAddBookAccount}
              onUpdateOpeningBalance={handleUpdateOpeningBalance}
              onDeleteBookAccount={handleDeleteBookAccount}
              onAddTransfer={handleAddTransfer}
              onCreditSalaryToBank={handleCreditSalaryToBank}
              onImportTransactions={handleImportTransactions}
              onNotify={notify}
            />
          )}

          {activeNav === 'expenses' && (
            <ExpensesRechargesView
              state={state}
              snapshot={snapshot}
              onAddFixedExpense={handleAddFixedExpense}
              onToggleFixedExpense={handleToggleFixedExpense}
              onUpdateFixedAmount={handleUpdateFixedAmount}
              onDeleteFixedExpense={handleDeleteFixedExpense}
              onAddRecharge={handleAddRecharge}
              onToggleRecharge={handleToggleRecharge}
              onUpdateRecharge={handleUpdateRecharge}
              onRenewRecharge={handleRenewRecharge}
              onDeleteRecharge={handleDeleteRecharge}
              onAddSavingsPlan={handleAddSavingsPlan}
              onToggleSavingsPlan={handleToggleSavingsPlan}
              onDeleteSavingsPlan={handleDeleteSavingsPlan}
            />
          )}

          {activeNav === 'daily' && (
            <DailySpendView
              state={state}
              snapshot={snapshot}
              onAddDailyExpense={handleAddDailyExpense}
              onDeleteDailyExpense={handleDeleteDailyExpense}
              onUpdateDailySettings={(dailySettings) =>
                setState((prev) => ({ ...prev, dailySettings }))
              }
              onToggleNotifications={handleToggleNotifications}
              onTriggerTestReminder={() =>
                triggerOverspendAlert(
                  snapshot.todayPersonalSpent,
                  snapshot.activeDailyLimit,
                  snapshot.dailyOverage || 100
                )
              }
            />
          )}

          {activeNav === 'assets' && (
            <AssetsGarageView
              snapshot={snapshot}
              onAddAsset={handleAddAsset}
              onToggleAssetBudget={handleToggleAssetBudget}
              onContributeAsset={handleContributeAsset}
              onCompleteService={handleCompleteService}
              onDeleteAsset={handleDeleteAsset}
            />
          )}
          </div>
        </main>
      </div>

      {/* Floating Quick-Add Button (Realbyte style) */}
      <button
        className="fab-btn"
        onClick={() => setModalConfig({ date: getTodayISO(), tab: 'expense' })}
        title="Add Expense, Income or Transfer"
        aria-label="Record Transaction"
      >
        <Icon name="plus" size={24} />
      </button>

      {modalConfig && (
        <TransactionModal
          accounts={accountsSnapshot.accounts}
          initialDate={modalConfig.date}
          initialTab={modalConfig.tab}
          onClose={() => setModalConfig(null)}
          onAddExpense={handleAddDailyExpense}
          onAddIncome={handleAddIncome}
          onAddTransfer={handleAddTransfer}
        />
      )}

      <CongratsModal data={congratsData} onClose={() => setCongratsData(null)} />

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {navItems
          .filter((i) => i.mobile)
          .map((item) => (
            <button
              key={item.id}
              className={`mobile-nav-btn ${activeNav === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveNav(item.id);
                setSidebarOpen(false);
              }}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.shortLabel}</span>
              {item.badge ? <span className="mobile-nav-dot" /> : null}
            </button>
          ))}
      </nav>

      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.tone}`}>
              <Icon
                name={t.tone === 'danger' || t.tone === 'warning' ? 'alert' : 'check'}
                size={18}
              />
              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{t.message}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
