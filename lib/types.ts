// === TYPES ===

export interface Income {
  id?: number;
  name: string;
  amount: number;
  frequency: Frequency;
  isActive: boolean;
  startDate: string;
  endDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Debt {
  id?: number;
  name: string;
  type: DebtType;
  creditor: string;
  originalAmount: number;
  remainingAmount: number;
  monthlyPayment: number;
  interestRate?: number;
  startDate: string;
  endDate?: string;
  paymentDay?: number;
  isPriority: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FixedExpense {
  id?: number;
  name: string;
  amount: number;
  category: ExpenseCategory;
  frequency: 'monthly' | 'quarterly' | 'annual';
  isEssential: boolean;
  paymentDay?: number;
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id?: number;
  date: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  subcategory?: string;
  source: 'manual' | 'csv-import';
  isRecurring: boolean;
  linkedDebtId?: number;
  notes?: string;
  createdAt: string;
}

export interface BudgetRule {
  id?: number;
  category: ExpenseCategory;
  monthlyLimit: number;
  isActive: boolean;
}

export interface Scenario {
  id?: number;
  name: string;
  type: ScenarioType;
  config: ScenarioConfig;
  result?: ScenarioResult;
  createdAt: string;
  updatedAt: string;
}

// === ENUMS ===

export type Frequency = 'monthly' | 'weekly' | 'biweekly' | 'annual' | 'one-time';

export type DebtType = 'loan' | 'personal' | 'credit-card' | 'overdraft';

export type ExpenseCategory =
  | 'housing'
  | 'transport'
  | 'food'
  | 'health'
  | 'subscriptions'
  | 'personal'
  | 'entertainment'
  | 'debt-payment'
  | 'other';

export type ScenarioType = 'investment' | 'cut-expenses' | 'new-expense' | 'target-income';

// === SCENARIO CONFIGS ===

export interface InvestmentScenarioConfig {
  type: 'investment';
  loanAmount: number;
  loanInterestRate: number;
  loanMonthlyPayment: number;
  expectedReturn: number;
  returnType: 'percentage' | 'fixed-monthly' | 'lump-sum';
  returnStartMonth: number;
  timeframeMonths: number;
}

export interface CutExpensesScenarioConfig {
  type: 'cut-expenses';
  expensesToCut: {
    expenseId: number;
    newAmount: number;
  }[];
  timeframeMonths: number;
}

export interface NewExpenseScenarioConfig {
  type: 'new-expense';
  name: string;
  amount: number;
  frequency: 'monthly' | 'quarterly' | 'annual';
  startMonth: number;
  timeframeMonths: number;
}

export interface TargetIncomeScenarioConfig {
  type: 'target-income';
  targetDate: string;
  targetState: 'debt-free' | 'positive-cashflow' | 'savings-target';
  savingsTarget?: number;
}

export type ScenarioConfig =
  | InvestmentScenarioConfig
  | CutExpensesScenarioConfig
  | NewExpenseScenarioConfig
  | TargetIncomeScenarioConfig;

export interface ScenarioResult {
  monthlyCashflow: number[];
  breakEvenMonth?: number;
  totalCost: number;
  totalReturn: number;
  netResult: number;
  debtFreeDate?: string;
  additionalIncomeNeeded?: number;
}

// === HELPERS ===

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'housing', label: 'Abitazione' },
  { value: 'transport', label: 'Trasporti' },
  { value: 'food', label: 'Alimentari' },
  { value: 'health', label: 'Salute' },
  { value: 'subscriptions', label: 'Abbonamenti' },
  { value: 'personal', label: 'Personale' },
  { value: 'entertainment', label: 'Svago' },
  { value: 'debt-payment', label: 'Rate debiti' },
  { value: 'other', label: 'Altro' },
];

export const DEBT_TYPES: { value: DebtType; label: string }[] = [
  { value: 'loan', label: 'Finanziamento' },
  { value: 'personal', label: 'Prestito personale' },
  { value: 'credit-card', label: 'Carta di credito' },
  { value: 'overdraft', label: 'Scoperto' },
];

export const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: 'monthly', label: 'Mensile' },
  { value: 'weekly', label: 'Settimanale' },
  { value: 'biweekly', label: 'Bisettimanale' },
  { value: 'annual', label: 'Annuale' },
  { value: 'one-time', label: 'Una tantum' },
];
