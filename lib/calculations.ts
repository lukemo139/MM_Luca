import type { Income, Debt, FixedExpense } from './types';

export function toMonthly(amount: number, frequency: string): number {
  switch (frequency) {
    case 'weekly':
      return amount * 4.33;
    case 'biweekly':
      return amount * 2.17;
    case 'monthly':
      return amount;
    case 'quarterly':
      return amount / 3;
    case 'annual':
      return amount / 12;
    case 'one-time':
      return 0;
    default:
      return amount;
  }
}

export function getTotalMonthlyIncome(incomes: Income[]): number {
  return incomes
    .filter((i) => i.isActive)
    .reduce((sum, i) => sum + toMonthly(i.amount, i.frequency), 0);
}

export function getTotalMonthlyFixedExpenses(expenses: FixedExpense[]): number {
  return expenses
    .filter((e) => e.isActive)
    .reduce((sum, e) => sum + toMonthly(e.amount, e.frequency), 0);
}

export function getTotalMonthlyDebtPayments(debts: Debt[]): number {
  return debts.reduce((sum, d) => sum + d.monthlyPayment, 0);
}

export function getMonthlyNetBalance(
  incomes: Income[],
  expenses: FixedExpense[],
  debts: Debt[]
): number {
  return (
    getTotalMonthlyIncome(incomes) -
    getTotalMonthlyFixedExpenses(expenses) -
    getTotalMonthlyDebtPayments(debts)
  );
}

export function getTotalBurnRate(
  expenses: FixedExpense[],
  debts: Debt[]
): number {
  return getTotalMonthlyFixedExpenses(expenses) + getTotalMonthlyDebtPayments(debts);
}

export function projectCashflow(
  incomes: Income[],
  expenses: FixedExpense[],
  debts: Debt[],
  months: number = 12
): number[] {
  const totalIncome = getTotalMonthlyIncome(incomes);
  const totalFixed = getTotalMonthlyFixedExpenses(expenses);
  const projection: number[] = [];
  let cumulative = 0;

  for (let m = 0; m < months; m++) {
    const activeDebts = debts.filter((d) => {
      if (d.monthlyPayment <= 0) return false;
      const monthsLeft = d.remainingAmount / d.monthlyPayment;
      return monthsLeft > m;
    });
    const debtPayment = activeDebts.reduce((s, d) => s + d.monthlyPayment, 0);
    cumulative += totalIncome - totalFixed - debtPayment;
    projection.push(cumulative);
  }

  return projection;
}

export interface DebtTimeline {
  debtId: number;
  name: string;
  monthsToPayoff: number;
  payoffDate: string;
}

export function calculateDebtFreeTimeline(
  debts: Debt[],
  extraMonthly: number = 0
): DebtTimeline[] {
  const sorted = [...debts]
    .filter((d) => d.remainingAmount > 0)
    .sort((a, b) => (b.interestRate ?? 0) - (a.interestRate ?? 0));

  const remaining = sorted.map((d) => ({ ...d, left: d.remainingAmount }));
  const timelines: DebtTimeline[] = [];
  let month = 0;
  let freed = extraMonthly;

  while (remaining.some((d) => d.left > 0)) {
    month++;
    if (month > 600) break; // safety: 50 years max

    for (const d of remaining) {
      if (d.left <= 0) continue;
      d.left -= d.monthlyPayment;
    }

    // Apply freed cash to highest-rate debt still active
    const target = remaining.find((d) => d.left > 0);
    if (target && freed > 0) {
      target.left -= freed;
    }

    for (const d of remaining) {
      if (d.left <= 0 && !timelines.find((t) => t.debtId === d.id)) {
        const payoffDate = new Date();
        payoffDate.setMonth(payoffDate.getMonth() + month);
        timelines.push({
          debtId: d.id!,
          name: d.name,
          monthsToPayoff: month,
          payoffDate: payoffDate.toISOString().split('T')[0],
        });
        freed += d.monthlyPayment;
      }
    }
  }

  return timelines;
}

export function getUpcomingPayments(
  debts: Debt[],
  expenses: FixedExpense[],
  count: number = 5
): { name: string; amount: number; daysUntil: number; date: Date }[] {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const items: { name: string; amount: number; day: number }[] = [];

  for (const d of debts) {
    if (d.paymentDay) {
      items.push({ name: d.name, amount: d.monthlyPayment, day: d.paymentDay });
    }
  }

  for (const e of expenses) {
    if (e.isActive && e.paymentDay) {
      items.push({
        name: e.name,
        amount: toMonthly(e.amount, e.frequency),
        day: e.paymentDay,
      });
    }
  }

  return items
    .map((item) => {
      let date = new Date(currentYear, currentMonth, item.day);
      if (date <= today) {
        date = new Date(currentYear, currentMonth + 1, item.day);
      }
      const diff = date.getTime() - today.getTime();
      const daysUntil = Math.ceil(diff / (1000 * 60 * 60 * 24));
      return { ...item, daysUntil, date };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, count);
}
