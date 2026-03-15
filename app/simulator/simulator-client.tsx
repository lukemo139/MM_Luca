'use client';

import { useState } from 'react';
import { useSupabaseTable } from '@/lib/use-supabase-table';
import {
  getMonthlyNetBalance,
  getTotalMonthlyIncome,
  getTotalMonthlyFixedExpenses,
  getTotalMonthlyDebtPayments,
  toMonthly,
  calculateDebtFreeTimeline,
} from '@/lib/calculations';
import { formatCurrency } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { TrendingUp, Scissors, PlusCircle, Target } from 'lucide-react';
import type { ScenarioType, Income, Debt, FixedExpense } from '@/lib/types';

type ActiveScenario = ScenarioType | null;

export default function SimulatorPage() {
  const { rows: incomes } = useSupabaseTable<Income>('incomes');
  const { rows: debts } = useSupabaseTable<Debt>('debts');
  const { rows: expenses } = useSupabaseTable<FixedExpense>('fixed_expenses');

  const [active, setActive] = useState<ActiveScenario>(null);

  const scenarios: {
    type: ScenarioType;
    label: string;
    desc: string;
    icon: typeof TrendingUp;
  }[] = [
    {
      type: 'investment',
      label: 'Investimento con Prestito',
      desc: 'Mi faccio prestare X per investire. Rientro?',
      icon: TrendingUp,
    },
    {
      type: 'cut-expenses',
      label: 'Taglio Spese',
      desc: 'Se taglio queste spese, quando sono a zero debiti?',
      icon: Scissors,
    },
    {
      type: 'new-expense',
      label: 'Nuova Spesa',
      desc: 'Posso permettermi questa spesa nuova?',
      icon: PlusCircle,
    },
    {
      type: 'target-income',
      label: 'Target Income',
      desc: 'Quanto devo guadagnare in piu per obiettivo X?',
      icon: Target,
    },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Simulatore Scenari</h2>

      {!active && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {scenarios.map((s) => (
            <Card
              key={s.type}
              className="cursor-pointer hover:bg-[hsl(var(--secondary))] transition-all duration-150"
              onClick={() => setActive(s.type)}
            >
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <s.icon className="h-5 w-5 text-info mt-0.5" />
                  <div>
                    <h3 className="font-medium text-sm">{s.label}</h3>
                    <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                      {s.desc}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {active === 'investment' && (
        <InvestmentScenario
          incomes={incomes}
          expenses={expenses}
          debts={debts}
          onBack={() => setActive(null)}
        />
      )}
      {active === 'cut-expenses' && (
        <CutExpensesScenario
          incomes={incomes}
          expenses={expenses}
          debts={debts}
          onBack={() => setActive(null)}
        />
      )}
      {active === 'new-expense' && (
        <NewExpenseScenario
          incomes={incomes}
          expenses={expenses}
          debts={debts}
          onBack={() => setActive(null)}
        />
      )}
      {active === 'target-income' && (
        <TargetIncomeScenario
          incomes={incomes}
          expenses={expenses}
          debts={debts}
          onBack={() => setActive(null)}
        />
      )}
    </div>
  );
}

// Shared props
interface ScenarioProps {
  incomes: Income[];
  expenses: FixedExpense[];
  debts: Debt[];
  onBack: () => void;
}

// === Scenario 1: Investment ===

function InvestmentScenario({ incomes, expenses, debts, onBack }: ScenarioProps) {
  const [loanAmount, setLoanAmount] = useState(5000);
  const [loanRate, setLoanRate] = useState(8);
  const [loanPayment, setLoanPayment] = useState(200);
  const [returnAmount, setReturnAmount] = useState(300);
  const [returnType, setReturnType] = useState<'fixed-monthly' | 'percentage' | 'lump-sum'>('fixed-monthly');
  const [returnStart, setReturnStart] = useState(3);
  const [timeframe, setTimeframe] = useState([36]);

  const months = timeframe[0];
  const data: { month: number; costo: number; ritorno: number }[] = [];
  let cumCost = 0;
  let cumReturn = 0;
  let breakEven: number | null = null;

  for (let m = 1; m <= months; m++) {
    cumCost += loanPayment;
    if (m > returnStart) {
      if (returnType === 'fixed-monthly') {
        cumReturn += returnAmount;
      } else if (returnType === 'percentage') {
        cumReturn += (loanAmount * (returnAmount / 100)) / 12;
      }
    }
    if (returnType === 'lump-sum' && m === months) {
      cumReturn = returnAmount;
    }
    data.push({ month: m, costo: Math.round(cumCost), ritorno: Math.round(cumReturn) });
    if (breakEven === null && cumReturn >= cumCost) {
      breakEven = m;
    }
  }

  const totalCost = cumCost;
  const totalReturn = cumReturn;
  const net = totalReturn - totalCost;
  const roi = totalCost > 0 ? ((net / totalCost) * 100) : 0;

  const currentBalance = getMonthlyNetBalance(incomes, expenses, debts);
  const newBalance = currentBalance - loanPayment;

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>Indietro</Button>
      <h3 className="text-lg font-semibold">Investimento con Prestito</h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm">Parametri</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Capitale prestito</Label>
              <Input type="number" value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>Tasso annuo %</Label>
              <Input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(Number(e.target.value))} />
            </div>
            <div>
              <Label>Rata mensile prestito</Label>
              <Input type="number" value={loanPayment} onChange={(e) => setLoanPayment(Number(e.target.value))} />
            </div>
            <div>
              <Label>Tipo ritorno</Label>
              <Select value={returnType} onValueChange={(v) => v && setReturnType(v as 'fixed-monthly' | 'percentage' | 'lump-sum')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed-monthly">Importo fisso mensile</SelectItem>
                  <SelectItem value="percentage">% annuo sul capitale</SelectItem>
                  <SelectItem value="lump-sum">Somma una tantum a fine</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Valore ritorno {returnType === 'percentage' ? '(% annuo)' : '(EUR)'}</Label>
              <Input type="number" value={returnAmount} onChange={(e) => setReturnAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>Inizio ritorno (dopo N mesi)</Label>
              <Input type="number" value={returnStart} onChange={(e) => setReturnStart(Number(e.target.value))} />
            </div>
            <div>
              <Label>Orizzonte: {months} mesi</Label>
              <Slider value={timeframe} onValueChange={(v) => setTimeframe(Array.isArray(v) ? v : [v])} min={6} max={60} step={1} />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Break-even</p>
                <p className="text-xl font-semibold font-mono">
                  {breakEven ? `Mese ${breakEven}` : 'Mai'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Profitto netto</p>
                <p className="text-xl font-semibold font-mono" style={{ color: net >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}>
                  {formatCurrency(net)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">ROI</p>
                <p className="text-xl font-semibold font-mono">{roi.toFixed(1)}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Costo totale</p>
                <p className="text-xl font-semibold font-mono text-negative">{formatCurrency(totalCost)}</p>
              </CardContent>
            </Card>
          </div>

          {/* Warning */}
          {newBalance < 0 && (
            <Card className="border-[var(--color-negative)]">
              <CardContent className="pt-4">
                <p className="text-sm font-medium text-negative">
                  Attenzione: il tuo saldo mensile diventerebbe {formatCurrency(newBalance)}
                </p>
              </CardContent>
            </Card>
          )}

          {!breakEven && (
            <Card className="border-[var(--color-warning)]">
              <CardContent className="pt-4">
                <p className="text-sm font-medium text-warning">
                  Non raggiungi il break-even entro {months} mesi
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Chart */}
      <Card>
        <CardContent className="pt-6">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#8E8E93' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#8E8E93' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v, name) => [formatCurrency(Number(v)), name === 'costo' ? 'Costo cumulativo' : 'Ritorno cumulativo']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E7', boxShadow: 'none', fontSize: 13 }}
                />
                <Legend />
                <Line type="monotone" dataKey="costo" stroke="#FF3B30" strokeWidth={2} dot={false} name="Costo cumulativo" />
                <Line type="monotone" dataKey="ritorno" stroke="#34C759" strokeWidth={2} dot={false} name="Ritorno cumulativo" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// === Scenario 2: Cut Expenses ===

function CutExpensesScenario({ expenses, debts, onBack }: ScenarioProps) {
  const nonEssential = expenses.filter((e) => !e.isEssential && e.isActive);
  const [cuts, setCuts] = useState<Record<number, number>>(
    Object.fromEntries(nonEssential.map((e) => [e.id!, e.amount]))
  );

  const totalSavings = nonEssential.reduce((s, e) => {
    const original = toMonthly(e.amount, e.frequency);
    const newAmt = toMonthly(cuts[e.id!] ?? e.amount, e.frequency);
    return s + (original - newAmt);
  }, 0);

  const currentTimeline = calculateDebtFreeTimeline(debts);
  const withCutsTimeline = calculateDebtFreeTimeline(debts, totalSavings);

  const currentMax = currentTimeline.length > 0 ? Math.max(...currentTimeline.map((t) => t.monthsToPayoff)) : 0;
  const withCutsMax = withCutsTimeline.length > 0 ? Math.max(...withCutsTimeline.map((t) => t.monthsToPayoff)) : 0;

  // Chart data
  const maxMonths = Math.max(currentMax, 60);
  const chartData: { month: number; attuale: number; conTagli: number }[] = [];
  const totalDebt = debts.reduce((s, d) => s + d.remainingAmount, 0);
  const monthlyPayments = getTotalMonthlyDebtPayments(debts);
  let debtCurrent = totalDebt;
  let debtCut = totalDebt;

  for (let m = 0; m <= maxMonths; m++) {
    chartData.push({
      month: m,
      attuale: Math.max(0, Math.round(debtCurrent)),
      conTagli: Math.max(0, Math.round(debtCut)),
    });
    debtCurrent -= monthlyPayments;
    debtCut -= monthlyPayments + totalSavings;
  }

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>Indietro</Button>
      <h3 className="text-lg font-semibold">Taglio Spese — Timeline Zero Debiti</h3>

      <Card>
        <CardHeader><CardTitle className="text-sm">Spese non essenziali</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {nonEssential.length === 0 ? (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">Nessuna spesa non essenziale</p>
          ) : (
            nonEssential.map((e) => (
              <div key={e.id} className="flex items-center gap-4">
                <span className="text-sm min-w-[120px]">{e.name}</span>
                <span className="text-xs text-[hsl(var(--muted-foreground))] min-w-[80px]">
                  Originale: {formatCurrency(e.amount)}
                </span>
                <Input
                  type="number"
                  step="0.01"
                  value={cuts[e.id!] ?? e.amount}
                  onChange={(ev) => setCuts({ ...cuts, [e.id!]: Number(ev.target.value) })}
                  className="w-[100px]"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCuts({ ...cuts, [e.id!]: 0 })}
                >
                  Elimina
                </Button>
              </div>
            ))
          )}
          {totalSavings > 0 && (
            <p className="text-sm font-medium mt-4">
              Risparmio mensile: <span className="text-positive font-mono">{formatCurrency(totalSavings)}</span>
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Situazione attuale</p>
            <p className="text-xl font-semibold font-mono">
              Zero debiti in {currentMax} mesi
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Con tagli</p>
            <p className="text-xl font-semibold font-mono text-positive">
              Zero debiti in {withCutsMax} mesi
            </p>
            {currentMax - withCutsMax > 0 && (
              <p className="text-xs text-positive">
                {currentMax - withCutsMax} mesi prima
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#8E8E93' }} tickLine={false} label={{ value: 'Mesi', position: 'bottom', offset: 0, style: { fontSize: 11, fill: '#8E8E93' } }} />
                <YAxis tick={{ fontSize: 12, fill: '#8E8E93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(v, name) => [formatCurrency(Number(v)), name === 'attuale' ? 'Senza tagli' : 'Con tagli']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E7', boxShadow: 'none', fontSize: 13 }}
                />
                <Legend />
                <Line type="monotone" dataKey="attuale" stroke="#FF3B30" strokeWidth={2} dot={false} name="Senza tagli" />
                <Line type="monotone" dataKey="conTagli" stroke="#34C759" strokeWidth={2} dot={false} name="Con tagli" />
                <ReferenceLine y={0} stroke="#8E8E93" strokeDasharray="4 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// === Scenario 3: New Expense ===

function NewExpenseScenario({ incomes, expenses, debts, onBack }: ScenarioProps) {
  const [expenseName, setExpenseName] = useState('');
  const [amount, setAmount] = useState(100);
  const [freq, setFreq] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [startMonth, setStartMonth] = useState(0);
  const [timeframe, setTimeframe] = useState([12]);

  const months = timeframe[0];
  const monthlyAmount = toMonthly(amount, freq);
  const currentBalance = getMonthlyNetBalance(incomes, expenses, debts);
  const newBalance = currentBalance - monthlyAmount;

  // Impact on debt timeline
  const currentTimeline = calculateDebtFreeTimeline(debts);
  const withExpenseTimeline = calculateDebtFreeTimeline(debts, -monthlyAmount);
  const currentMax = currentTimeline.length > 0 ? Math.max(...currentTimeline.map((t) => t.monthsToPayoff)) : 0;
  const withExpenseMax = withExpenseTimeline.length > 0 ? Math.max(...withExpenseTimeline.map((t) => t.monthsToPayoff)) : 0;
  const delayMonths = withExpenseMax - currentMax;

  // Traffic light
  const status =
    newBalance >= currentBalance * 0.2
      ? 'green'
      : newBalance >= 0
      ? 'orange'
      : 'red';

  // Chart
  const chartData: { month: number; senza: number; con: number }[] = [];
  let cumWithout = 0;
  let cumWith = 0;
  const totalIncome = getTotalMonthlyIncome(incomes);
  const totalExpensesAmt = getTotalMonthlyFixedExpenses(expenses);
  const totalDebtPay = getTotalMonthlyDebtPayments(debts);

  for (let m = 0; m < months; m++) {
    cumWithout += totalIncome - totalExpensesAmt - totalDebtPay;
    const extraExpense = m >= startMonth ? monthlyAmount : 0;
    cumWith += totalIncome - totalExpensesAmt - totalDebtPay - extraExpense;
    chartData.push({
      month: m + 1,
      senza: Math.round(cumWithout),
      con: Math.round(cumWith),
    });
  }

  const minIncome = monthlyAmount - currentBalance;

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>Indietro</Button>
      <h3 className="text-lg font-semibold">Nuova Spesa Ricorrente</h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm">Parametri</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nome spesa</Label>
              <Input value={expenseName} onChange={(e) => setExpenseName(e.target.value)} placeholder="es. Abbonamento palestra" />
            </div>
            <div>
              <Label>Importo</Label>
              <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>Frequenza</Label>
              <Select value={freq} onValueChange={(v) => v && setFreq(v as 'monthly' | 'quarterly' | 'annual')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensile</SelectItem>
                  <SelectItem value="quarterly">Trimestrale</SelectItem>
                  <SelectItem value="annual">Annuale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Inizio tra N mesi</Label>
              <Input type="number" value={startMonth} onChange={(e) => setStartMonth(Number(e.target.value))} />
            </div>
            <div>
              <Label>Orizzonte: {months} mesi</Label>
              <Slider value={timeframe} onValueChange={(v) => setTimeframe(Array.isArray(v) ? v : [v])} min={3} max={36} step={1} />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Saldo attuale</p>
                <p className="text-xl font-semibold font-mono">{formatCurrency(currentBalance)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Nuovo saldo</p>
                <p className="text-xl font-semibold font-mono" style={{ color: newBalance >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}>
                  {formatCurrency(newBalance)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Traffic light */}
          <Card style={{ borderColor: status === 'green' ? 'var(--color-positive)' : status === 'orange' ? 'var(--color-warning)' : 'var(--color-negative)' }}>
            <CardContent className="pt-4">
              <p className="text-sm font-medium" style={{ color: status === 'green' ? 'var(--color-positive)' : status === 'orange' ? 'var(--color-warning)' : 'var(--color-negative)' }}>
                {status === 'green' && 'Sostenibile'}
                {status === 'orange' && 'Stretto ma fattibile'}
                {status === 'red' && 'Non sostenibile'}
              </p>
              {status === 'red' && minIncome > 0 && (
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Puoi permettertelo se guadagni almeno {formatCurrency(minIncome)} in piu al mese
                </p>
              )}
            </CardContent>
          </Card>

          {delayMonths > 0 && (
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase">Impatto su debiti</p>
                <p className="text-sm">
                  Estinzione debiti si allunga di <span className="font-mono font-medium text-negative">{delayMonths} mesi</span>
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="areaWithout" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34C759" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#34C759" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="areaWith" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF9500" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#FF9500" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#8E8E93' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#8E8E93' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v, name) => [formatCurrency(Number(v)), name === 'senza' ? 'Senza spesa' : 'Con spesa']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E7', boxShadow: 'none', fontSize: 13 }}
                />
                <Legend />
                <ReferenceLine y={0} stroke="#8E8E93" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="senza" stroke="#34C759" fill="url(#areaWithout)" strokeWidth={2} name="Senza spesa" />
                <Area type="monotone" dataKey="con" stroke="#FF9500" fill="url(#areaWith)" strokeWidth={2} name="Con spesa" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// === Scenario 4: Target Income ===

function TargetIncomeScenario({ incomes, expenses, debts, onBack }: ScenarioProps) {
  const [targetState, setTargetState] = useState<'debt-free' | 'positive-cashflow' | 'savings-target'>('debt-free');
  const [targetDate, setTargetDate] = useState('');
  const [savingsTarget, setSavingsTarget] = useState(5000);

  const currentBalance = getMonthlyNetBalance(incomes, expenses, debts);
  const totalDebt = debts.reduce((s, d) => s + d.remainingAmount, 0);
  const totalDebtPayments = getTotalMonthlyDebtPayments(debts);

  const targetDateObj = targetDate ? new Date(targetDate) : null;
  const now = new Date();
  const monthsUntilTarget = targetDateObj
    ? Math.max(1, (targetDateObj.getFullYear() - now.getFullYear()) * 12 + (targetDateObj.getMonth() - now.getMonth()))
    : 12;

  let additionalNeeded = 0;
  let breakdown = '';

  if (targetState === 'debt-free') {
    const totalToRepay = totalDebt;
    const neededPerMonth = totalToRepay / monthsUntilTarget;
    additionalNeeded = Math.max(0, neededPerMonth - totalDebtPayments);
    breakdown = `Devi ripagare ${formatCurrency(totalDebt)} in ${monthsUntilTarget} mesi = ${formatCurrency(neededPerMonth)}/mese. Attualmente paghi ${formatCurrency(totalDebtPayments)}/mese.`;
  } else if (targetState === 'positive-cashflow') {
    additionalNeeded = Math.max(0, -currentBalance);
    breakdown = `Saldo attuale: ${formatCurrency(currentBalance)}. Serve almeno ${formatCurrency(additionalNeeded)} in piu.`;
  } else {
    const neededSavings = savingsTarget / monthsUntilTarget;
    additionalNeeded = Math.max(0, neededSavings - Math.max(0, currentBalance));
    breakdown = `Per risparmiare ${formatCurrency(savingsTarget)} in ${monthsUntilTarget} mesi serve ${formatCurrency(neededSavings)}/mese. Saldo attuale: ${formatCurrency(currentBalance)}.`;
  }

  // Alternative: cut non-essential + earn less
  const nonEssentialTotal = expenses
    .filter((e) => !e.isEssential && e.isActive)
    .reduce((s, e) => s + toMonthly(e.amount, e.frequency), 0);

  const alternativeIncome = Math.max(0, additionalNeeded - nonEssentialTotal);

  // Chart
  const chartData: { month: number; saldo: number }[] = [];
  let cum = 0;
  const projectedMonthly = currentBalance + additionalNeeded;
  for (let m = 1; m <= monthsUntilTarget; m++) {
    cum += projectedMonthly;
    chartData.push({ month: m, saldo: Math.round(cum) });
  }

  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" onClick={onBack}>Indietro</Button>
      <h3 className="text-lg font-semibold">Target Income</h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm">Parametri</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Obiettivo</Label>
              <Select value={targetState} onValueChange={(v) => v && setTargetState(v as 'debt-free' | 'positive-cashflow' | 'savings-target')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="debt-free">Zero debiti</SelectItem>
                  <SelectItem value="positive-cashflow">Cash flow positivo</SelectItem>
                  <SelectItem value="savings-target">Risparmiare un importo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {targetState === 'savings-target' && (
              <div>
                <Label>Importo target</Label>
                <Input type="number" value={savingsTarget} onChange={(e) => setSavingsTarget(Number(e.target.value))} />
              </div>
            )}
            <div>
              <Label>Data obiettivo</Label>
              <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-info">
            <CardContent className="pt-6 text-center">
              <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase mb-2">
                Devi guadagnare in piu al mese
              </p>
              <p className="text-3xl font-semibold font-mono text-info">
                {formatCurrency(additionalNeeded)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-[hsl(var(--muted-foreground))]">{breakdown}</p>
            </CardContent>
          </Card>

          {nonEssentialTotal > 0 && additionalNeeded > 0 && (
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-[hsl(var(--muted-foreground))] uppercase mb-1">Alternativa</p>
                <p className="text-sm">
                  Taglia {formatCurrency(Math.min(nonEssentialTotal, additionalNeeded))} di spese non essenziali
                  {alternativeIncome > 0 && <> + guadagna {formatCurrency(alternativeIncome)} in piu</>}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {chartData.length > 0 && targetDate && (
        <Card>
          <CardContent className="pt-6">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="areaTarget" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#007AFF" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#007AFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#8E8E93' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#8E8E93' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => [formatCurrency(Number(v)), 'Saldo cumulativo']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E7', boxShadow: 'none', fontSize: 13 }}
                  />
                  <ReferenceLine y={0} stroke="#8E8E93" strokeDasharray="4 4" />
                  <Area type="monotone" dataKey="saldo" stroke="#007AFF" fill="url(#areaTarget)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
