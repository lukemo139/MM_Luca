'use client';

import { useState } from 'react';
import { useSupabaseTable } from '@/lib/use-supabase-table';
import { supabase } from '@/lib/supabase';
import { toSnakeCase } from '@/lib/case-utils';
import { toMonthly } from '@/lib/calculations';
import { formatCurrency } from '@/lib/format';
import { toast } from 'sonner';
import { Plus, Trash2, Pencil, CreditCard } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type {
  Income,
  Debt,
  FixedExpense,
  DebtType,
  ExpenseCategory,
  Frequency,
} from '@/lib/types';
import { EXPENSE_CATEGORIES, DEBT_TYPES, FREQUENCIES } from '@/lib/types';

// === Income Tab ===

function IncomesTab() {
  const { rows: incomes, insert: insertIncome, update: updateIncome, remove: removeIncome } = useSupabaseTable<Income>('incomes');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [isActive, setIsActive] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [notes, setNotes] = useState('');

  function resetForm() {
    setName('');
    setAmount('');
    setFrequency('monthly');
    setIsActive(true);
    setStartDate('');
    setNotes('');
    setEditing(null);
  }

  function openEdit(income: Income) {
    setEditing(income);
    setName(income.name);
    setAmount(String(income.amount));
    setFrequency(income.frequency);
    setIsActive(income.isActive);
    setStartDate(income.startDate);
    setNotes(income.notes ?? '');
    setOpen(true);
  }

  async function handleSave() {
    if (!name || !amount) return;
    const data = {
      name,
      amount: parseFloat(amount),
      frequency,
      isActive,
      startDate: startDate || new Date().toISOString().split('T')[0],
      notes: notes || undefined,
    };

    if (editing?.id) {
      await updateIncome(editing.id, data);
      toast.success('Entrata aggiornata');
    } else {
      await insertIncome(data);
      toast.success('Entrata aggiunta');
    }
    resetForm();
    setOpen(false);
  }

  async function handleDelete(id: number) {
    if (!confirm('Eliminare questa entrata?')) return;
    await removeIncome(id);
    toast.success('Entrata eliminata');
  }

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          {incomes.length} entrate registrate
        </p>
        <Button
          size="sm"
          onClick={() => {
            resetForm();
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Aggiungi entrata
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead className="text-right">Importo</TableHead>
              <TableHead>Frequenza</TableHead>
              <TableHead>Stato</TableHead>
              <TableHead className="text-right">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incomes.map((income) => (
              <TableRow key={income.id} className="hover:bg-[hsl(var(--secondary))] transition-all duration-150">
                <TableCell className="font-medium">{income.name}</TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {formatCurrency(income.amount)}
                  {income.frequency !== 'monthly' && (
                    <span className="text-xs text-[hsl(var(--muted-foreground))] ml-1">
                      ({formatCurrency(toMonthly(income.amount, income.frequency))}/mese)
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">
                    {FREQUENCIES.find((f) => f.value === income.frequency)?.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={income.isActive ? 'default' : 'secondary'} className="text-xs">
                    {income.isActive ? 'Attiva' : 'Inattiva'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(income)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-negative"
                      onClick={() => handleDelete(income.id!)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifica Entrata' : 'Nuova Entrata'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="es. Stipendio" />
            </div>
            <div>
              <Label>Importo</Label>
              <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
            </div>
            <div>
              <Label>Frequenza</Label>
              <Select value={frequency} onValueChange={(v) => v && setFrequency(v as Frequency)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FREQUENCIES.map((f) => (
                    <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data inizio</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <Label>Note</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opzionale" />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>Attiva</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annulla</Button>
            <Button onClick={handleSave}>Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// === Debts Tab ===

function DebtsTab() {
  const { rows: debts, insert: insertDebt, update: updateDebt, remove: removeDebt } = useSupabaseTable<Debt>('debts');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const [name, setName] = useState('');
  const [type, setType] = useState<DebtType>('loan');
  const [creditor, setCreditor] = useState('');
  const [originalAmount, setOriginalAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [monthlyPayment, setMonthlyPayment] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentDay, setPaymentDay] = useState('');
  const [isPriority, setIsPriority] = useState(false);
  const [notes, setNotes] = useState('');

  function resetForm() {
    setName('');
    setType('loan');
    setCreditor('');
    setOriginalAmount('');
    setRemainingAmount('');
    setMonthlyPayment('');
    setInterestRate('');
    setStartDate('');
    setEndDate('');
    setPaymentDay('');
    setIsPriority(false);
    setNotes('');
    setEditing(null);
  }

  function openEdit(debt: Debt) {
    setEditing(debt);
    setName(debt.name);
    setType(debt.type);
    setCreditor(debt.creditor);
    setOriginalAmount(String(debt.originalAmount));
    setRemainingAmount(String(debt.remainingAmount));
    setMonthlyPayment(String(debt.monthlyPayment));
    setInterestRate(debt.interestRate != null ? String(debt.interestRate) : '');
    setStartDate(debt.startDate);
    setEndDate(debt.endDate ?? '');
    setPaymentDay(debt.paymentDay != null ? String(debt.paymentDay) : '');
    setIsPriority(debt.isPriority);
    setNotes(debt.notes ?? '');
    setOpen(true);
  }

  async function handleSave() {
    if (!name || !originalAmount || !monthlyPayment) return;
    const data = {
      name,
      type,
      creditor,
      originalAmount: parseFloat(originalAmount),
      remainingAmount: parseFloat(remainingAmount || originalAmount),
      monthlyPayment: parseFloat(monthlyPayment),
      interestRate: interestRate ? parseFloat(interestRate) : undefined,
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate: endDate || undefined,
      paymentDay: paymentDay ? parseInt(paymentDay) : undefined,
      isPriority,
      notes: notes || undefined,
    };

    if (editing?.id) {
      await updateDebt(editing.id, data);
      toast.success('Debito aggiornato');
    } else {
      await insertDebt(data);
      toast.success('Debito aggiunto');
    }
    resetForm();
    setOpen(false);
  }

  async function handleDelete(id: number) {
    if (!confirm('Eliminare questo debito?')) return;
    await removeDebt(id);
    toast.success('Debito eliminato');
  }

  async function handlePayment() {
    if (!payingDebt?.id || !payAmount) return;
    const amount = parseFloat(payAmount);
    const newRemaining = Math.max(0, payingDebt.remainingAmount - amount);
    await updateDebt(payingDebt.id, {
      remainingAmount: newRemaining,
    });
    await supabase.from('transactions').insert(toSnakeCase({
      date: new Date().toISOString().split('T')[0],
      description: `Pagamento ${payingDebt.name}`,
      amount: -amount,
      category: 'debt-payment',
      source: 'manual',
      isRecurring: false,
      linkedDebtId: payingDebt.id,
    }));
    toast.success(`Pagamento di ${formatCurrency(amount)} registrato`);
    setPayOpen(false);
    setPayingDebt(null);
    setPayAmount('');
  }

  // Waterfall chart data
  const waterfallData = debts
    .filter((d) => d.remainingAmount > 0 && d.monthlyPayment > 0)
    .map((d) => ({
      name: d.name,
      mesi: Math.ceil(d.remainingAmount / d.monthlyPayment),
      type: d.type,
    }))
    .sort((a, b) => a.mesi - b.mesi);

  const barColors: Record<string, string> = {
    loan: '#007AFF',
    personal: '#34C759',
    'credit-card': '#FF3B30',
    overdraft: '#FF9500',
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          {debts.length} debiti registrati
        </p>
        <Button
          size="sm"
          onClick={() => {
            resetForm();
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Aggiungi debito
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Creditore</TableHead>
              <TableHead className="text-right">Residuo</TableHead>
              <TableHead className="text-right">Rata/mese</TableHead>
              <TableHead>Progresso</TableHead>
              <TableHead className="text-right">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {debts.map((debt) => {
              const progress =
                ((debt.originalAmount - debt.remainingAmount) / debt.originalAmount) * 100;
              return (
                <TableRow key={debt.id} className="hover:bg-[hsl(var(--secondary))] transition-all duration-150">
                  <TableCell className="font-medium">
                    {debt.name}
                    {debt.isPriority && (
                      <Badge variant="secondary" className="ml-2 text-xs">Prioritario</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {DEBT_TYPES.find((t) => t.value === debt.type)?.label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{debt.creditor}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-negative">
                    {formatCurrency(debt.remainingAmount)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatCurrency(debt.monthlyPayment)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-[hsl(var(--secondary))] rounded-full overflow-hidden min-w-[60px]">
                        <div className="h-full rounded-full bg-positive" style={{ width: `${progress}%` }} />
                      </div>
                      <span className="text-xs text-[hsl(var(--muted-foreground))] w-10 text-right">
                        {progress.toFixed(0)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setPayingDebt(debt);
                          setPayAmount(String(debt.monthlyPayment));
                          setPayOpen(true);
                        }}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(debt)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-negative"
                        onClick={() => handleDelete(debt.id!)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Waterfall chart */}
      {waterfallData.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Timeline Estinzione Debiti
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterfallData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12, fill: '#8E8E93' }}
                    axisLine={{ stroke: '#E5E5E7' }}
                    tickLine={false}
                    label={{ value: 'Mesi', position: 'bottom', offset: 0, style: { fontSize: 11, fill: '#8E8E93' } }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#6E6E73' }}
                    axisLine={false}
                    tickLine={false}
                    width={120}
                  />
                  <Tooltip
                    formatter={(value) => [`${value} mesi`, 'Tempo rimanente']}
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #E5E5E7',
                      boxShadow: 'none',
                      fontSize: 13,
                    }}
                  />
                  <Bar dataKey="mesi" radius={[0, 4, 4, 0]}>
                    {waterfallData.map((entry, i) => (
                      <Cell key={i} fill={barColors[entry.type] ?? '#8E8E93'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifica Debito' : 'Nuovo Debito'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="es. Finanziamento Auto" />
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={type} onValueChange={(v) => v && setType(v as DebtType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DEBT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Creditore</Label>
              <Input value={creditor} onChange={(e) => setCreditor(e.target.value)} placeholder="es. Findomestic" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Importo originale</Label>
                <Input type="number" step="0.01" value={originalAmount} onChange={(e) => setOriginalAmount(e.target.value)} />
              </div>
              <div>
                <Label>Importo residuo</Label>
                <Input type="number" step="0.01" value={remainingAmount} onChange={(e) => setRemainingAmount(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Rata mensile</Label>
                <Input type="number" step="0.01" value={monthlyPayment} onChange={(e) => setMonthlyPayment(e.target.value)} />
              </div>
              <div>
                <Label>Tasso annuo %</Label>
                <Input type="number" step="0.1" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} placeholder="Opzionale" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data inizio</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div>
                <Label>Data fine</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Giorno pagamento (1-31)</Label>
              <Input type="number" min="1" max="31" value={paymentDay} onChange={(e) => setPaymentDay(e.target.value)} />
            </div>
            <div>
              <Label>Note</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opzionale" />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isPriority} onCheckedChange={setIsPriority} />
              <Label>Prioritario</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annulla</Button>
            <Button onClick={handleSave}>Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registra Pagamento — {payingDebt?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Residuo attuale: {formatCurrency(payingDebt?.remainingAmount ?? 0)}
            </p>
            <div>
              <Label>Importo pagamento</Label>
              <Input
                type="number"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Annulla</Button>
            <Button onClick={handlePayment}>Registra pagamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// === Fixed Expenses Tab ===

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  housing: '#007AFF',
  transport: '#FF9500',
  food: '#34C759',
  health: '#FF3B30',
  subscriptions: '#AF52DE',
  personal: '#5AC8FA',
  entertainment: '#FFCC00',
  'debt-payment': '#8E8E93',
  other: '#C7C7CC',
};

function ExpensesTab() {
  const { rows: expenses, insert: insertExpense, update: updateExpense, remove: removeExpense } = useSupabaseTable<FixedExpense>('fixed_expenses');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FixedExpense | null>(null);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('other');
  const [frequency, setFrequency] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [isEssential, setIsEssential] = useState(true);
  const [paymentDay, setPaymentDay] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);

  function resetForm() {
    setName('');
    setAmount('');
    setCategory('other');
    setFrequency('monthly');
    setIsEssential(true);
    setPaymentDay('');
    setNotes('');
    setIsActive(true);
    setEditing(null);
  }

  function openEdit(expense: FixedExpense) {
    setEditing(expense);
    setName(expense.name);
    setAmount(String(expense.amount));
    setCategory(expense.category);
    setFrequency(expense.frequency);
    setIsEssential(expense.isEssential);
    setPaymentDay(expense.paymentDay != null ? String(expense.paymentDay) : '');
    setNotes(expense.notes ?? '');
    setIsActive(expense.isActive);
    setOpen(true);
  }

  async function handleSave() {
    if (!name || !amount) return;
    const data = {
      name,
      amount: parseFloat(amount),
      category,
      frequency,
      isEssential,
      paymentDay: paymentDay ? parseInt(paymentDay) : undefined,
      isActive,
      notes: notes || undefined,
    };

    if (editing?.id) {
      await updateExpense(editing.id, data);
      toast.success('Spesa aggiornata');
    } else {
      await insertExpense(data);
      toast.success('Spesa aggiunta');
    }
    resetForm();
    setOpen(false);
  }

  async function handleDelete(id: number) {
    if (!confirm('Eliminare questa spesa?')) return;
    await removeExpense(id);
    toast.success('Spesa eliminata');
  }

  // Donut chart data
  const categoryTotals = expenses
    .filter((e) => e.isActive)
    .reduce<Record<string, number>>((acc, e) => {
      const monthly = toMonthly(e.amount, e.frequency);
      acc[e.category] = (acc[e.category] ?? 0) + monthly;
      return acc;
    }, {});

  const donutData = Object.entries(categoryTotals)
    .map(([cat, total]) => ({
      name: EXPENSE_CATEGORIES.find((c) => c.value === cat)?.label ?? cat,
      value: Math.round(total * 100) / 100,
      category: cat as ExpenseCategory,
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          {expenses.length} spese fisse
        </p>
        <Button
          size="sm"
          onClick={() => {
            resetForm();
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Aggiungi spesa fissa
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Importo</TableHead>
              <TableHead>Frequenza</TableHead>
              <TableHead>Essenziale</TableHead>
              <TableHead className="text-right">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id} className="hover:bg-[hsl(var(--secondary))] transition-all duration-150">
                <TableCell className="font-medium">
                  {expense.name}
                  {!expense.isActive && (
                    <Badge variant="secondary" className="ml-2 text-xs">Inattiva</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className="text-xs"
                    style={{ borderColor: CATEGORY_COLORS[expense.category], color: CATEGORY_COLORS[expense.category] }}
                  >
                    {EXPENSE_CATEGORIES.find((c) => c.value === expense.category)?.label}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {formatCurrency(expense.amount)}
                  {expense.frequency !== 'monthly' && (
                    <span className="text-xs text-[hsl(var(--muted-foreground))] ml-1">
                      ({formatCurrency(toMonthly(expense.amount, expense.frequency))}/mese)
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs">
                    {expense.frequency === 'monthly'
                      ? 'Mensile'
                      : expense.frequency === 'quarterly'
                      ? 'Trimestrale'
                      : 'Annuale'}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {expense.isEssential ? 'Si' : 'No'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(expense)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-negative"
                      onClick={() => handleDelete(expense.id!)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Category breakdown */}
      {donutData.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Distribuzione per Categoria
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {donutData.map((entry, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[entry.category]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [formatCurrency(Number(value)), 'Mensile']}
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid #E5E5E7',
                        boxShadow: 'none',
                        fontSize: 13,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2">
                {donutData.map((item) => (
                  <li key={item.category} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                      />
                      <span>{item.name}</span>
                    </div>
                    <span className="font-mono">{formatCurrency(item.value)}/mese</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifica Spesa' : 'Nuova Spesa Fissa'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="es. Affitto" />
            </div>
            <div>
              <Label>Importo</Label>
              <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <Label>Categoria</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v as ExpenseCategory)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.filter((c) => c.value !== 'debt-payment').map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Frequenza</Label>
              <Select value={frequency} onValueChange={(v) => v && setFrequency(v as 'monthly' | 'quarterly' | 'annual')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensile</SelectItem>
                  <SelectItem value="quarterly">Trimestrale</SelectItem>
                  <SelectItem value="annual">Annuale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Giorno pagamento (1-31)</Label>
              <Input type="number" min="1" max="31" value={paymentDay} onChange={(e) => setPaymentDay(e.target.value)} />
            </div>
            <div>
              <Label>Note</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opzionale" />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch checked={isEssential} onCheckedChange={setIsEssential} />
                <Label>Essenziale</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label>Attiva</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annulla</Button>
            <Button onClick={handleSave}>Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// === Main Page ===

export default function DebtsPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Debiti & Entrate</h2>
      <Tabs defaultValue="incomes">
        <TabsList>
          <TabsTrigger value="incomes">Entrate</TabsTrigger>
          <TabsTrigger value="debts">Debiti</TabsTrigger>
          <TabsTrigger value="expenses">Spese Fisse</TabsTrigger>
        </TabsList>
        <TabsContent value="incomes" className="mt-4">
          <IncomesTab />
        </TabsContent>
        <TabsContent value="debts" className="mt-4">
          <DebtsTab />
        </TabsContent>
        <TabsContent value="expenses" className="mt-4">
          <ExpensesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
