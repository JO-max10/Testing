/**
 * Pure financial calculation engine for PayFlow.
 * 50% = EMI, House Loan, Shopping, Recharges & Major Monthly Expenses
 * 30% = Personal Use (Tea, Food, Daily Travel & Daily Expenses) -> Daily Limit calculated here
 * 20% = Savings & Bike/Car Service Micro-Savings
 */

export function getTodayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getMonthMeta(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const dayOfMonth = date.getDate();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const remainingDaysIncludingToday = Math.max(1, totalDays - dayOfMonth + 1);
  const remainingDaysAfterToday = Math.max(0, totalDays - dayOfMonth);
  const monthLabel = date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  return {
    year,
    month,
    dayOfMonth,
    totalDays,
    remainingDaysIncludingToday,
    remainingDaysAfterToday,
    monthKey: getMonthKey(date),
    monthLabel,
  };
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  return sign + '₹' + Math.abs(Math.round(num)).toLocaleString('en-IN');
}

export function formatShortINR(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function daysBetween(startISO, endISO) {
  if (!startISO || !endISO) return 0;
  const [sy, sm, sd] = startISO.split('-').map(Number);
  const [ey, em, ed] = endISO.split('-').map(Number);
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  return Math.round((end - start) / 86400000);
}

export function addDaysISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function calculatePaycheck(salaryConfig) {
  if (!salaryConfig) return { gross: 0, deductions: 0, netSalary: 0 };
  if (salaryConfig.mode === 'net') {
    const net = Math.max(0, Number(salaryConfig.netSalaryInput) || 0);
    return {
      gross: net,
      deductions: 0,
      netSalary: net,
    };
  }
  const gross = Math.max(0, Number(salaryConfig.grossSalary) || 0);
  const pf = Math.max(0, Number(salaryConfig.pfDeduction) || 0);
  const tax = Math.max(0, Number(salaryConfig.tdsDeduction) || 0);
  const profTax = Math.max(0, Number(salaryConfig.profTaxDeduction) || 0);
  const other = Math.max(0, Number(salaryConfig.otherDeduction) || 0);
  const deductions = pf + tax + profTax + other;
  const netSalary = Math.max(0, gross - deductions);
  return { gross, deductions, netSalary };
}

export const RECHARGE_CYCLES = [
  { id: 'monthly', label: 'Monthly (30d)', divisorMonths: 1, days: 30 },
  { id: '28days', label: '28 Days (Monthly Pack)', divisorMonths: 1, days: 28 },
  { id: '56days', label: '56 Days (2M Pack)', divisorMonths: 2, days: 56 },
  { id: '84days', label: '84 Days (3M Pack)', divisorMonths: 3, days: 84 },
  { id: 'quarterly', label: 'Quarterly (3M / 90d)', divisorMonths: 3, days: 90 },
  { id: 'half-yearly', label: 'Half-Yearly (6M / 180d)', divisorMonths: 6, days: 180 },
  { id: 'annual', label: 'Annual (12M / 365d)', divisorMonths: 12, days: 365 },
];

export function normalizeRechargeMonthly(amount, cycleId) {
  const num = Math.max(0, Number(amount) || 0);
  const cycle = RECHARGE_CYCLES.find((c) => c.id === cycleId) || RECHARGE_CYCLES[0];
  return Math.round(num / cycle.divisorMonths);
}

export function getCycleDays(cycleId) {
  const cycle = RECHARGE_CYCLES.find((c) => c.id === cycleId) || RECHARGE_CYCLES[0];
  return cycle.days;
}

export function computeAssetMetrics(asset, referenceDate = new Date()) {
  const todayISO = getTodayISO(referenceDate);
  const estimatedCost = Math.max(0, Number(asset.estimatedCost) || 0);
  const savedSoFar = Math.max(0, Number(asset.savedSoFar) || 0);
  const remainingCost = Math.max(0, estimatedCost - savedSoFar);
  const daysLeft = daysBetween(todayISO, asset.nextServiceDate);

  const monthsForSaving = daysLeft <= 30 ? 1 : Math.max(1, Math.ceil(daysLeft / 30));
  const exactMonthsLeft = Math.max(0, +(daysLeft / 30).toFixed(1));
  const monthlySave = remainingCost > 0 ? Math.ceil(remainingCost / monthsForSaving) : 0;
  const dailySave = monthlySave > 0 ? Math.ceil(monthlySave / 30) : 0;
  const progressPct =
    estimatedCost > 0 ? Math.min(100, Math.round((savedSoFar / estimatedCost) * 100)) : 100;

  let status = 'healthy';
  let statusLabel = `${daysLeft}d left`;
  if (daysLeft < 0) {
    status = 'overdue';
    statusLabel = `${Math.abs(daysLeft)}d overdue`;
  } else if (daysLeft === 0) {
    status = 'overdue';
    statusLabel = 'Due today';
  } else if (daysLeft <= 15) {
    status = 'soon';
    statusLabel = `Due in ${daysLeft}d`;
  } else if (daysLeft <= 45) {
    status = 'upcoming';
    statusLabel = `Due in ${daysLeft}d`;
  }

  return {
    ...asset,
    estimatedCost,
    savedSoFar,
    remainingCost,
    daysLeft,
    monthsForSaving,
    exactMonthsLeft,
    monthlySave,
    dailySave,
    progressPct,
    status,
    statusLabel,
  };
}

export function computeFinancialSnapshot(state, referenceDate = new Date()) {
  const todayISO = getTodayISO(referenceDate);
  const monthMeta = getMonthMeta(referenceDate);
  const paycheck = calculatePaycheck(state.salary);
  const netSalary = paycheck.netSalary;

  const rawNeeds = Number(state.split?.needs ?? 50);
  const rawWants = Number(state.split?.wants ?? 30);
  const rawSavings = Number(state.split?.savings ?? 20);
  const totalRatio = rawNeeds + rawWants + rawSavings || 100;
  const ratios = {
    needs: Math.round((rawNeeds / totalRatio) * 100),
    wants: Math.round((rawWants / totalRatio) * 100),
    savings: Math.round((rawSavings / totalRatio) * 100),
  };

  // Pocket Cash (Cash Wallet 'acc-cash') computed via double-entry
  const cashAcc = (state.accounts || []).find((a) => a.id === 'acc-cash');
  const cashOpening = Number(cashAcc?.openingBalance) || 0;
  const cashIncomes = (state.incomes || [])
    .filter((i) => i.accountId === 'acc-cash')
    .reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const cashTransfersIn = (state.transfers || [])
    .filter((t) => t.toAccountId === 'acc-cash')
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const cashTransfersOut = (state.transfers || [])
    .filter((t) => t.fromAccountId === 'acc-cash')
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const allTimeCashExpenses = (state.dailyExpenses || [])
    .filter((e) => e.accountId === 'acc-cash')
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const pocketCashBalance =
    cashOpening + cashIncomes + cashTransfersIn - allTimeCashExpenses - cashTransfersOut;

  const includePocketCashInSplit = Boolean(state.salary?.includePocketCashInSplit);
  const cashBeforeExpenses = Math.max(
    0,
    cashOpening + cashIncomes + cashTransfersIn - cashTransfersOut
  );
  const pocketCashSplitAdd = includePocketCashInSplit ? cashBeforeExpenses : 0;
  const splitBase = netSalary + pocketCashSplitAdd;

  // Locked Savings (20% of Monthly Salary — set aside first before spending)
  const lockedSalarySavings = Math.round((netSalary * rawSavings) / totalRatio);
  const spendableBudget = Math.max(0, netSalary - lockedSalarySavings);

  // Automatic backend allocation from Salary (+ Optional Pocket Cash)
  const targets = {
    needs: Math.round((splitBase * rawNeeds) / totalRatio), // 50%: EMI, Loan, Rent, Shopping, Recharges
    wants: Math.round((splitBase * rawWants) / totalRatio), // 30%: Personal Use (Food, Tea, Petrol) -> Daily Limit
    savings: lockedSalarySavings, // 20%: Fixed Savings
  };

  const fixedItems = (state.fixedExpenses || []).filter((item) => item.enabled !== false);
  const sumByGroup = (group) =>
    fixedItems
      .filter((i) => i.group === group)
      .reduce((acc, i) => acc + Math.max(0, Number(i.amount) || 0), 0);

  const groupTotals = {
    emi: sumByGroup('emi'),
    rent: sumByGroup('rent'),
    house: sumByGroup('house'),
    shopping: sumByGroup('shopping'),
    travel: sumByGroup('travel'),
    food: sumByGroup('food'),
    other: sumByGroup('other'),
  };

  const rechargesComputed = (state.recharges || [])
    .filter((r) => r.enabled !== false)
    .map((r) => {
      const monthlyCost = normalizeRechargeMonthly(r.amount, r.cycle);
      const daysUntilRenewal = r.nextRenewalDate
        ? daysBetween(todayISO, r.nextRenewalDate)
        : null;
      return {
        ...r,
        monthlyCost,
        daysUntilRenewal,
      };
    });
  const totalRechargesMonthly = rechargesComputed.reduce((acc, r) => acc + r.monthlyCost, 0);

  const assetsComputed = (state.assets || []).map((a) => computeAssetMetrics(a, referenceDate));
  const totalAssetMonthlySave = assetsComputed
    .filter((a) => a.includeInBudget !== false)
    .reduce((acc, a) => acc + a.monthlySave, 0);

  const plannedSavingsItems = (state.savingsPlans || []).filter((s) => s.enabled !== false);
  const totalPlannedSavings = plannedSavingsItems.reduce(
    (acc, s) => acc + Math.max(0, Number(s.amount) || 0),
    0
  );

  // Sum fixed items by bucket (defaulting fixed items to 50% 'needs' unless marked 'wants')
  const fixedIn50 = fixedItems
    .filter((i) => i.bucket !== 'wants' && i.bucket !== 'savings')
    .reduce((acc, i) => acc + Math.max(0, Number(i.amount) || 0), 0);
  const fixedIn30 = fixedItems
    .filter((i) => i.bucket === 'wants')
    .reduce((acc, i) => acc + Math.max(0, Number(i.amount) || 0), 0);

  const rechargesIn50 = rechargesComputed
    .filter((r) => r.bucket !== 'wants')
    .reduce((acc, r) => acc + r.monthlyCost, 0);
  const rechargesIn30 = rechargesComputed
    .filter((r) => r.bucket === 'wants')
    .reduce((acc, r) => acc + r.monthlyCost, 0);

  // Daily expenses logged this month
  const currentMonthExpenses = (state.dailyExpenses || []).filter((e) =>
    (e.date || '').startsWith(monthMeta.monthKey)
  );
  const todayExpenses = currentMonthExpenses.filter((e) => e.date === todayISO);

  // Daily expenses inside 30% Personal Use vs 50% Bucket
  const dailyIn30Expenses = currentMonthExpenses.filter((e) => e.bucket !== 'needs');
  const dailyIn50Expenses = currentMonthExpenses.filter((e) => e.bucket === 'needs');

  const month30DailySpent = dailyIn30Expenses.reduce(
    (acc, e) => acc + Math.max(0, Number(e.amount) || 0),
    0
  );
  const month50DailySpent = dailyIn50Expenses.reduce(
    (acc, e) => acc + Math.max(0, Number(e.amount) || 0),
    0
  );
  const monthVariableSpent = currentMonthExpenses.reduce(
    (acc, e) => acc + Math.max(0, Number(e.amount) || 0),
    0
  );

  const todayPersonalSpent = todayExpenses
    .filter((e) => e.bucket !== 'needs')
    .reduce((acc, e) => acc + Math.max(0, Number(e.amount) || 0), 0);
  const todaySpent = todayExpenses.reduce(
    (acc, e) => acc + Math.max(0, Number(e.amount) || 0),
    0
  );

  const effectiveMonth30Spent = month30DailySpent;
  const effectiveMonth50Spent = month50DailySpent;
  const effectiveToday30Spent = todayPersonalSpent;

  // Personal Pool (30% of salary) for Daily Expenses (Food, Tea, Petrol)
  const thirtyFixedOutflow = fixedIn30 + rechargesIn30;
  const monthlyPersonalPool = Math.max(0, targets.wants - thirtyFixedOutflow);
  const remainingPersonalPool = monthlyPersonalPool - effectiveMonth30Spent;
  const spentBeforeToday30 = Math.max(0, effectiveMonth30Spent - effectiveToday30Spent);
  const pool30AtStartOfToday = monthlyPersonalPool - spentBeforeToday30;

  // Daily Limit calculated directly from the Personal Use (30% of salary) pool
  const daysDivisor = monthMeta.totalDays;
  const fixedDailyLimit = Math.round(monthlyPersonalPool / daysDivisor);
  const smartDailyLimit = Math.max(
    0,
    Math.round(pool30AtStartOfToday / monthMeta.remainingDaysIncludingToday)
  );

  // Rollover adjustment: unused daily limit from earlier active days cushions extra spend,
  // and skipping a day restores an overspent balance back to normal.
  const trackedStartDates = currentMonthExpenses
    .filter((e) => !e.isSalaryAdjustment && e.date && e.date <= todayISO)
    .map((e) => e.date);
  if (state.salary?.trackingStartDate && state.salary.trackingStartDate.startsWith(monthMeta.monthKey)) {
    trackedStartDates.push(state.salary.trackingStartDate);
  }
  const earliestTrackedISO =
    trackedStartDates.length > 0
      ? trackedStartDates.reduce((min, d) => (d < min ? d : min), todayISO)
      : todayISO;
  const startDayOfMonth = Math.min(
    monthMeta.dayOfMonth,
    Math.max(1, Number(earliestTrackedISO.split('-')[2]) || monthMeta.dayOfMonth)
  );
  const trackedDaysBeforeToday = Math.max(0, monthMeta.dayOfMonth - startDayOfMonth);
  const rolloverBalance = fixedDailyLimit * trackedDaysBeforeToday - spentBeforeToday30;
  const rolloverTodayLimit = Math.max(0, fixedDailyLimit + rolloverBalance);
  const rolloverAdjustEnabled = state.dailySettings?.rolloverAdjust !== false;

  const limitMode = state.dailySettings?.mode || 'fixed';
  const customOverride = Number(state.dailySettings?.customDailyLimit) || 0;
  const activeDailyLimit =
    limitMode === 'custom' && customOverride > 0
      ? customOverride
      : limitMode === 'smart'
      ? smartDailyLimit
      : rolloverAdjustEnabled
      ? rolloverTodayLimit
      : fixedDailyLimit;

  const todayTrackedSpend = effectiveToday30Spent;
  const todayRemaining = activeDailyLimit - todayTrackedSpend;
  const isOverDailyLimit =
    splitBase > 0 && todayTrackedSpend > activeDailyLimit && (activeDailyLimit > 0 || todayTrackedSpend > 0);
  const dailyOverage = Math.max(0, todayTrackedSpend - activeDailyLimit);
  const dailyUsagePct =
    activeDailyLimit > 0
      ? Math.round((todayTrackedSpend / activeDailyLimit) * 100)
      : todayTrackedSpend > 0
      ? 100
      : 0;

  const tomorrowProjectedLimit =
    monthMeta.remainingDaysAfterToday > 0
      ? Math.max(0, Math.round(remainingPersonalPool / monthMeta.remainingDaysAfterToday))
      : Math.max(0, Math.round(remainingPersonalPool));

  // Bucket totals
  const bucketTotals = {
    needs: fixedIn50 + rechargesIn50 + effectiveMonth50Spent, // 50%
    wants: thirtyFixedOutflow + effectiveMonth30Spent, // 30%
    savings: totalPlannedSavings + totalAssetMonthlySave, // 20%
  };

  const fiftyRemaining = targets.needs - bucketTotals.needs;
  const isFiftyOverBudget = splitBase > 0 && bucketTotals.needs > targets.needs;

  // Unused 50% (e.g., when no EMI/loan is running) + unused 30% Personal = Saved From Expenses!
  const unusedFiftyToSavings = Math.max(0, fiftyRemaining);
  const unusedThirtyToSavings = Math.max(0, targets.wants - bucketTotals.wants);
  const savedFromExpenses = unusedFiftyToSavings + unusedThirtyToSavings;
  const effectiveMonthlySavings = lockedSalarySavings + unusedFiftyToSavings;
  const totalSavingsWithExpenses = lockedSalarySavings + savedFromExpenses;

  const totalFixedExpensesOnly =
    groupTotals.emi +
    groupTotals.rent +
    groupTotals.house +
    groupTotals.shopping +
    groupTotals.travel +
    groupTotals.food +
    groupTotals.other +
    totalRechargesMonthly;

  const totalCommittedSavings = totalPlannedSavings + totalAssetMonthlySave;
  const monthCashVariableSpent = currentMonthExpenses
    .filter((e) => e.accountId === 'acc-cash')
    .reduce((acc, e) => acc + Math.max(0, Number(e.amount) || 0), 0);
  const monthBankVariableSpent = monthVariableSpent - monthCashVariableSpent;

  const totalExpensesThisMonth = totalFixedExpensesOnly + monthVariableSpent;
  const bankExpensesThisMonth = totalFixedExpensesOnly + monthBankVariableSpent;
  const rawRemainingSalary = netSalary - bankExpensesThisMonth;
  const remainingAdjustment = Number(state.salary?.remainingAdjustment) || 0;
  const remainingSalaryBalance = rawRemainingSalary + remainingAdjustment;
  const rawSpendableRemaining = spendableBudget - bankExpensesThisMonth;
  const spendableRemaining = rawSpendableRemaining + remainingAdjustment;
  const totalCombinedBalance = spendableRemaining + pocketCashBalance;

  // Overall surplus / deficit relative to spendable budget
  const salaryDeficit = Math.max(0, totalExpensesThisMonth - spendableBudget);

  // Projected total savings
  const unspentBudgetSurplus = Math.max(0, splitBase - totalExpensesThisMonth - totalCommittedSavings);
  const totalProjectedMonthSavings = totalCommittedSavings + unspentBudgetSurplus;
  const savingsRatePct =
    splitBase > 0 ? Math.round((effectiveMonthlySavings / splitBase) * 100) : 0;
  const projectedSavingsRatePct =
    splitBase > 0 ? Math.round((totalProjectedMonthSavings / splitBase) * 100) : 0;

  const dueSoonAssets = assetsComputed.filter(
    (a) => a.status === 'overdue' || a.status === 'soon'
  );
  const dueSoonRecharges = rechargesComputed.filter(
    (r) => r.daysUntilRenewal !== null && r.daysUntilRenewal <= 7
  );

  // Last 14 days trend for 30% personal daily expenses
  const dailyTrend = [];
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(referenceDate);
    dt.setDate(dt.getDate() - i);
    const iso = getTodayISO(dt);
    const spent = (state.dailyExpenses || [])
      .filter((e) => e.date === iso && e.bucket !== 'needs')
      .reduce((acc, e) => acc + Math.max(0, Number(e.amount) || 0), 0);
    dailyTrend.push({
      date: iso,
      label: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      shortDay: dt.getDate(),
      spent,
      isToday: iso === todayISO,
      overLimit: activeDailyLimit > 0 && spent > activeDailyLimit,
    });
  }

  return {
    todayISO,
    monthMeta,
    paycheck,
    netSalary,
    splitBase,
    spendableBudget,
    rawSpendableRemaining,
    spendableRemaining,
    pocketCashBalance,
    includePocketCashInSplit,
    totalCombinedBalance,
    bankExpensesThisMonth,
    monthCashVariableSpent,
    usingRemainingPlan: false,
    daysDivisor,
    ratios,
    targets,
    lockedSalarySavings,
    bucketTotals,
    fiftyRemaining,
    isFiftyOverBudget,
    unusedFiftyToSavings,
    unusedThirtyToSavings,
    savedFromExpenses,
    effectiveMonthlySavings,
    totalSavingsWithExpenses,
    groupTotals,
    rechargesComputed,
    totalRechargesMonthly,
    assetsComputed,
    totalAssetMonthlySave,
    totalPlannedSavings,
    totalFixedExpensesOnly,
    monthlyVariablePool: monthlyPersonalPool,
    remainingVariablePool: remainingPersonalPool,
    salaryDeficit,
    currentMonthExpenses,
    todayExpenses,
    monthVariableSpent,
    month30DailySpent: effectiveMonth30Spent,
    todaySpent,
    todayPersonalSpent: todayTrackedSpend,
    fixedDailyLimit,
    smartDailyLimit,
    rolloverBalance,
    rolloverTodayLimit,
    rolloverAdjustEnabled,
    activeDailyLimit,
    todayRemaining,
    isOverDailyLimit,
    dailyOverage,
    dailyUsagePct,
    tomorrowProjectedLimit,
    totalCommittedSavings,
    unallocatedSurplus: unspentBudgetSurplus,
    totalProjectedMonthSavings,
    savingsRatePct,
    projectedSavingsRatePct,
    totalExpensesThisMonth,
    rawRemainingSalary,
    remainingSalaryBalance,
    dueSoonAssets,
    dueSoonRecharges,
    dailyTrend,
  };
}

/**
 * Double-entry bookkeeping account balances (Realbyte Money Manager style).
 */
export function computeAccountsSnapshot(state) {
  const accounts = state.accounts || [];
  const incomes = state.incomes || [];
  const expenses = state.dailyExpenses || [];
  const transfers = state.transfers || [];

  const enriched = accounts.map((acc) => {
    const opening = Number(acc.openingBalance) || 0;
    const inc = incomes
      .filter((i) => i.accountId === acc.id)
      .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
    const exp = expenses
      .filter((e) => (e.accountId || 'acc-bank') === acc.id)
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const tIn = transfers
      .filter((t) => t.toAccountId === acc.id)
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const tOut = transfers
      .filter((t) => t.fromAccountId === acc.id)
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const balance = opening + inc + tIn - exp - tOut;
    return {
      ...acc,
      openingBalance: opening,
      incomesTotal: inc,
      expensesTotal: exp,
      transfersIn: tIn,
      transfersOut: tOut,
      balance,
    };
  });

  const totalAssets = enriched
    .filter((a) => a.type !== 'Card')
    .reduce((sum, a) => sum + a.balance, 0);
  const totalCardBalance = enriched
    .filter((a) => a.type === 'Card')
    .reduce((sum, a) => sum + a.balance, 0);
  const netWorth = totalAssets + totalCardBalance;

  return {
    accounts: enriched,
    totalAssets,
    totalCardBalance,
    netWorth,
  };
}

const STAT_COLORS = [
  '#0f765b',
  '#f59e0b',
  '#2563eb',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6',
  '#ec4899',
];

/**
 * Category breakdown statistics for a given YYYY-MM month.
 */
export function computeCategoryStats(state, snapshot, monthKey) {
  const totals = new Map();

  // Fixed monthly items (50% EMI/House/Shopping)
  (state.fixedExpenses || [])
    .filter((i) => i.enabled !== false)
    .forEach((i) => {
      const label =
        i.group === 'emi'
          ? 'EMI & House Loan'
          : i.group === 'rent'
          ? 'House Rent'
          : i.group === 'house'
          ? 'House & Bills'
          : i.group === 'shopping'
          ? 'Shopping'
          : i.group === 'travel'
          ? 'Monthly Travel'
          : i.group === 'food'
          ? 'Monthly Food'
          : 'Other Bills';
      totals.set(label, (totals.get(label) || 0) + (Number(i.amount) || 0));
    });

  if (snapshot.totalRechargesMonthly > 0) {
    totals.set('Recharges', (totals.get('Recharges') || 0) + snapshot.totalRechargesMonthly);
  }

  // Variable daily expenses in target month
  (state.dailyExpenses || [])
    .filter((e) => (e.date || '').startsWith(monthKey))
    .forEach((e) => {
      const cat = e.category || 'Personal';
      totals.set(cat, (totals.get(cat) || 0) + (Number(e.amount) || 0));
    });

  const grandTotal = Array.from(totals.values()).reduce((a, b) => a + b, 0);
  const items = Array.from(totals.entries())
    .map(([category, amount], idx) => ({
      category,
      amount,
      percent: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
      color: STAT_COLORS[idx % STAT_COLORS.length],
    }))
    .filter((x) => x.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return { grandTotal, items };
}

/**
 * Builds calendar grid cells & daily totals for a given year and 0-based month.
 */
export function computeCalendarMonth(state, year, monthIndex, activeDailyLimit) {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  const incomes = (state.incomes || []).filter((i) => (i.date || '').startsWith(monthKey));
  const expenses = (state.dailyExpenses || []).filter((e) => (e.date || '').startsWith(monthKey));
  const transfers = (state.transfers || []).filter((t) => (t.date || '').startsWith(monthKey));
  const assets = state.assets || [];
  const recharges = state.recharges || [];

  const cells = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push({ empty: true, key: `pad-pre-${i}` });
  }

  for (let day = 1; day <= totalDays; day++) {
    const dateISO = `${monthKey}-${String(day).padStart(2, '0')}`;
    const dayIncomes = incomes.filter((x) => x.date === dateISO);
    const dayExpenses = expenses.filter((x) => x.date === dateISO);
    const dayTransfers = transfers.filter((x) => x.date === dateISO);
    const dueAssets = assets.filter((a) => a.nextServiceDate === dateISO);
    const dueRecharges = recharges.filter((r) => r.nextRenewalDate === dateISO);

    const incomeTotal = dayIncomes.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const expenseTotal = dayExpenses.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const personalExpenseTotal = dayExpenses
      .filter((x) => x.bucket !== 'needs')
      .reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const transferTotal = dayTransfers.reduce((s, x) => s + (Number(x.amount) || 0), 0);

    cells.push({
      empty: false,
      key: dateISO,
      dateISO,
      day,
      incomeTotal,
      expenseTotal,
      personalExpenseTotal,
      transferTotal,
      overDailyLimit: activeDailyLimit > 0 && personalExpenseTotal > activeDailyLimit,
      dueAssets,
      dueRecharges,
      transactions: [
        ...dayIncomes.map((x) => ({ ...x, txType: 'income' })),
        ...dayExpenses.map((x) => ({ ...x, txType: 'expense' })),
        ...dayTransfers.map((x) => ({ ...x, txType: 'transfer' })),
      ],
    });
  }

  const monthSummary = {
    monthKey,
    monthLabel: firstDay.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    totalIncome: incomes.reduce((s, x) => s + (Number(x.amount) || 0), 0),
    totalExpense: expenses.reduce((s, x) => s + (Number(x.amount) || 0), 0),
    totalTransfer: transfers.reduce((s, x) => s + (Number(x.amount) || 0), 0),
  };

  return { cells, monthSummary };
}

export function parseBankStatementCSV(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (row) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const descIdx = headers.findIndex(
    (h) => h.includes('desc') || h.includes('narr') || h.includes('remark') || h.includes('title')
  );
  const debitIdx = headers.findIndex((h) => h.includes('debit') || h.includes('withdraw'));
  const creditIdx = headers.findIndex((h) => h.includes('credit') || h.includes('deposit'));
  const amountIdx = headers.findIndex((h) => h.includes('amount'));

  const transactions = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    if (cols.length < 2) continue;
    const rawDate = dateIdx >= 0 ? cols[dateIdx] : getTodayISO();
    const desc = descIdx >= 0 ? cols[descIdx] : cols[1] || 'Bank Transaction';

    const cleanNum = (val) => {
      if (!val) return 0;
      const n = Number(String(val).replace(/[₹$,\s]/g, ''));
      return Number.isFinite(n) ? Math.abs(n) : 0;
    };

    const credit = creditIdx >= 0 ? cleanNum(cols[creditIdx]) : 0;
    const debit =
      debitIdx >= 0
        ? cleanNum(cols[debitIdx])
        : amountIdx >= 0
        ? cleanNum(cols[amountIdx])
        : 0;

    let isoDate = getTodayISO();
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      isoDate = rawDate;
    } else if (/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(rawDate)) {
      const [dd, mm, yyyy] = rawDate.split(/[/-]/);
      isoDate = `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
    }

    const lower = desc.toLowerCase();
    let category = 'Tea / Food';
    let bucket = 'wants';
    if (
      lower.includes('swiggy') ||
      lower.includes('zomato') ||
      lower.includes('food') ||
      lower.includes('cafe') ||
      lower.includes('chai') ||
      lower.includes('tea')
    ) {
      category = 'Tea / Food';
      bucket = 'wants';
    } else if (
      lower.includes('petrol') ||
      lower.includes('uber') ||
      lower.includes('ola') ||
      lower.includes('metro') ||
      lower.includes('fuel')
    ) {
      category = 'Travel';
      bucket = 'wants';
    } else if (
      lower.includes('amazon') ||
      lower.includes('flipkart') ||
      lower.includes('shopping') ||
      lower.includes('mall')
    ) {
      category = 'Shopping';
      bucket = 'needs';
    } else if (
      lower.includes('emi') ||
      lower.includes('loan') ||
      lower.includes('rent')
    ) {
      category = 'EMI / House';
      bucket = 'needs';
    } else if (lower.includes('salary') || credit > 15000) {
      category = 'Salary';
    }

    if (credit > 0 && debit === 0) {
      transactions.push({ type: 'credit', date: isoDate, description: desc, amount: credit, category, bucket });
    } else if (debit > 0) {
      transactions.push({ type: 'debit', date: isoDate, description: desc, amount: debit, category, bucket });
    }
  }
  return transactions;
}
