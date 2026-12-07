export function createInitialState() {
  return {
    version: 3,
    account: {
      connected: false,
      bankName: 'HDFC Bank',
      accountLabel: 'Salary Bank A/C',
      accountLast4: '',
      holderName: '',
      paydayOfMonth: 1,
      lastSyncedAt: null,
      autoSplitOnPayday: true,
    },
    salary: {
      mode: 'net', // 'net' | 'gross'
      grossSalary: 0,
      pfDeduction: 0,
      tdsDeduction: 0,
      profTaxDeduction: 0,
      otherDeduction: 0,
      netSalaryInput: 0,
      remainingAdjustment: 0,
      remainingPlan: null,
      includePocketCashInSplit: false,
      trackingStartDate: null,
    },
    split: {
      needs: 50,   // 50%: EMI, Loan, Shopping & Recharge
      wants: 30,   // 30%: Monthly Food, Tea & Daily Expenses
      savings: 20, // 20%: Savings & Bike/Car Service
    },
    // Double-entry bookkeeping accounts (all starting at ₹0, zero dummy balances)
    accounts: [
      { id: 'acc-bank', name: 'Salary Bank A/C', type: 'Bank', openingBalance: 0 },
      { id: 'acc-cash', name: 'Cash Wallet', type: 'Cash', openingBalance: 0 },
      { id: 'acc-savings', name: 'Savings / SIP A/C', type: 'Savings', openingBalance: 0 },
      { id: 'acc-card', name: 'Credit Card', type: 'Card', openingBalance: 0 },
    ],
    incomes: [],
    transfers: [],
    fixedExpenses: [],
    recharges: [],
    assets: [],
    savingsPlans: [],
    dailySettings: {
      mode: 'fixed', // 'fixed' | 'smart' | 'custom'
      customDailyLimit: 0,
      rolloverAdjust: true,
      browserNotifications: false,
      soundAlert: true,
    },
    dailyExpenses: [],
  };
}
