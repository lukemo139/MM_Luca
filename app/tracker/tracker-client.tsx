'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { toSnakeCase, rowsToCamel } from '@/lib/case-utils';
import { formatCurrency, formatDate } from '@/lib/format';
import { toast } from 'sonner';
import {
  Plus,
  Trash2,
  Pencil,
  Upload,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import Papa from 'papaparse';
import type { ExpenseCategory, Transaction, BudgetRule } from '@/lib/types';
import { EXPENSE_CATEGORIES } from '@/lib/types';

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

const AUTO_CATEGORIZE: Record<string, ExpenseCategory> = {
  CONAD: 'food',
  ESSELUNGA: 'food',
  LIDL: 'food',
  COOP: 'food',
  EUROSPIN: 'food',
  SPOTIFY: 'subscriptions',
  NETFLIX: 'subscriptions',
  'AMAZON PRIME': 'subscriptions',
  DISNEY: 'subscriptions',
  ENI: 'transport',
  Q8: 'transport',
  BENZINA: 'transport',
  IP: 'transport',
  FARMACIA: 'health',
};

function autoCategorizetx(description: string): ExpenseCategory {
  const upper = description.toUpperCase();
  for (const [keyword, cat] of Object.entries(AUTO_CATEGORIZE)) {
    if (upper.includes(keyword)) return cat;
  }
  return 'other';
}

export default function TrackerPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const startOfMonth = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const endOfMonth = `${year}-${String(month + 1).padStart(2, '0')}-${new Date(year, month + 1, 0).getDate()}`;

  // Previous month boundaries
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const prevStart = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`;
  const prevEnd = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${new Date(prevYear, prevMonth + 1, 0).getDate()}`;

  // Trend: last 6 months start
  const sixMonthsAgo = new Date(year, month - 5, 1);
  const trendStartStr = sixMonthsAgo.toISOString().split('T')[0];

  // --- Supabase data fetching ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [prevTransactions, setPrevTransactions] = useState<Transaction[]>([]);
  const [allTxForTrend, setAllTxForTrend] = useState<Transaction[]>([]);

  // Budget rules: no budget_rules table in Supabase, keep as empty array
  // TODO: migrate budget_rules to Supabase if/when the table is created
  const budgetRules: BudgetRule[] = [];

  const fetchTransactions = useCallback(async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', startOfMonth)
      .lte('date', endOfMonth)
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching transactions:', error);
      return;
    }
    setTransactions(rowsToCamel<Transaction>(data ?? []));
  }, [startOfMonth, endOfMonth]);

  const fetchPrevTransactions = useCallback(async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', prevStart)
      .lte('date', prevEnd)
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching prev transactions:', error);
      return;
    }
    setPrevTransactions(rowsToCamel<Transaction>(data ?? []));
  }, [prevStart, prevEnd]);

  const fetchTrendTransactions = useCallback(async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', trendStartStr)
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching trend transactions:', error);
      return;
    }
    setAllTxForTrend(rowsToCamel<Transaction>(data ?? []));
  }, [trendStartStr]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    fetchPrevTransactions();
  }, [fetchPrevTransactions]);

  useEffect(() => {
    fetchTrendTransactions();
  }, [fetchTrendTransactions]);

  // Helper to refetch all transaction data after a CRUD operation
  async function refetchAll() {
    await Promise.all([
      fetchTransactions(),
      fetchPrevTransactions(),
      fetchTrendTransactions(),
    ]);
  }

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [txDate, setTxDate] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [isExpense, setIsExpense] = useState(true);
  const [category, setCategory] = useState<ExpenseCategory>('other');
  const [notes, setNotes] = useState('');

  function prevMonthNav() {
    setCurrentDate(new Date(year, month - 1, 1));
  }

  function nextMonthNav() {
    setCurrentDate(new Date(year, month + 1, 1));
  }

  const monthLabel = currentDate.toLocaleDateString('it-IT', {
    month: 'long',
    year: 'numeric',
  });

  // KPIs
  const totalSpent = transactions
    .filter((t) => t.amount < 0)
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const prevTotalSpent = prevTransactions
    .filter((t) => t.amount < 0)
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const vsPrev = prevTotalSpent > 0 ? ((totalSpent - prevTotalSpent) / prevTotalSpent) * 100 : 0;

  const totalBudget = budgetRules
    .filter((b) => b.isActive)
    .reduce((s, b) => s + b.monthlyLimit, 0);

  const budgetRemaining = totalBudget - totalSpent;

  // Filter & search
  const filteredTx = transactions
    .filter((t) => filterCategory === 'all' || t.category === filterCategory)
    .filter((t) => !searchQuery || t.description.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  // Category spending
  const categorySpending = transactions
    .filter((t) => t.amount < 0)
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] ?? 0) + Math.abs(t.amount);
      return acc;
    }, {});

  function resetForm() {
    setTxDate(new Date().toISOString().split('T')[0]);
    setDescription('');
    setAmount('');
    setIsExpense(true);
    setCategory('other');
    setNotes('');
    setEditing(null);
  }

  function openEdit(tx: Transaction) {
    setEditing(tx);
    setTxDate(tx.date);
    setDescription(tx.description);
    setAmount(String(Math.abs(tx.amount)));
    setIsExpense(tx.amount < 0);
    setCategory(tx.category);
    setNotes(tx.notes ?? '');
    setOpen(true);
  }

  async function handleSave() {
    if (!description || !amount) return;
    const finalAmount = isExpense
      ? -Math.abs(parseFloat(amount))
      : Math.abs(parseFloat(amount));

    if (editing?.id) {
      const changes = toSnakeCase({
        date: txDate,
        description,
        amount: finalAmount,
        category,
        notes: notes || undefined,
      });
      // Remove undefined values
      Object.keys(changes).forEach((k) => {
        if (changes[k] === undefined) delete changes[k];
      });

      const { error } = await supabase
        .from('transactions')
        .update(changes)
        .eq('id', editing.id);

      if (error) {
        console.error('Error updating transaction:', error);
        toast.error('Errore nell\'aggiornamento');
        return;
      }
      toast.success('Transazione aggiornata');
    } else {
      const newTx = toSnakeCase({
        date: txDate || new Date().toISOString().split('T')[0],
        description,
        amount: finalAmount,
        category,
        source: 'manual',
        isRecurring: false,
        notes: notes || undefined,
      });
      // Remove undefined values
      Object.keys(newTx).forEach((k) => {
        if (newTx[k] === undefined) delete newTx[k];
      });

      const { error } = await supabase
        .from('transactions')
        .insert(newTx);

      if (error) {
        console.error('Error inserting transaction:', error);
        toast.error('Errore nell\'inserimento');
        return;
      }
      toast.success('Transazione aggiunta');
    }
    resetForm();
    setOpen(false);
    await refetchAll();
  }

  async function handleDelete(id: number) {
    if (!confirm('Eliminare questa transazione?')) return;

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting transaction:', error);
      toast.error('Errore nell\'eliminazione');
      return;
    }
    toast.success('Transazione eliminata');
    await refetchAll();
  }

  // CSV Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [dateCol, setDateCol] = useState('');
  const [descCol, setDescCol] = useState('');
  const [amountCol, setAmountCol] = useState('');

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      complete: (result) => {
        const data = result.data as string[][];
        if (data.length > 0) {
          setCsvHeaders(data[0]);
          setCsvPreview(data.slice(1, 6));
          setDateCol('');
          setDescCol('');
          setAmountCol('');
          setCsvOpen(true);
        }
      },
      encoding: 'UTF-8',
    });
  }

  async function importCsv() {
    if (!dateCol || !descCol || !amountCol) {
      toast.error('Seleziona tutte le colonne');
      return;
    }

    const file = fileInputRef.current?.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      complete: async (result) => {
        const data = result.data as string[][];
        const headers = data[0];
        const dateIdx = headers.indexOf(dateCol);
        const descIdx = headers.indexOf(descCol);
        const amountIdx = headers.indexOf(amountCol);
        let imported = 0;

        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row[dateIdx] || !row[descIdx] || !row[amountIdx]) continue;

          // Parse Italian date format DD/MM/YYYY
          let dateStr = row[dateIdx].trim();
          if (dateStr.includes('/')) {
            const parts = dateStr.split('/');
            if (parts.length === 3) {
              dateStr = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
          }

          // Parse Italian amount format (1.234,56)
          const amountStr = row[amountIdx].trim().replace(/\./g, '').replace(',', '.');
          const parsedAmount = parseFloat(amountStr);
          if (isNaN(parsedAmount)) continue;

          const desc = row[descIdx].trim();
          const cat = autoCategorizetx(desc);

          const newTx = toSnakeCase({
            date: dateStr,
            description: desc,
            amount: parsedAmount,
            category: cat,
            source: 'csv-import',
            isRecurring: false,
          });

          const { error } = await supabase
            .from('transactions')
            .insert(newTx);

          if (error) {
            console.error('Error importing CSV row:', error);
            continue;
          }
          imported++;
        }

        toast.success(`${imported} transazioni importate`);
        setCsvOpen(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        await refetchAll();
      },
      encoding: 'UTF-8',
    });
  }

  // Trend chart: last 6 months
  const trendData: { month: string; [key: string]: number | string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - i, 1);
    const label = d.toLocaleDateString('it-IT', { month: 'short' });
    const entry: { month: string; [key: string]: number | string } = { month: label };
    EXPENSE_CATEGORIES.forEach((c) => {
      entry[c.label] = 0;
    });
    trendData.push(entry);
  }

  // Populate trend from actual data
  allTxForTrend
    .filter((t) => t.amount < 0)
    .forEach((t) => {
      const d = new Date(t.date);
      const monthDiff = (year - d.getFullYear()) * 12 + (month - d.getMonth());
      const idx = 5 - monthDiff;
      if (idx >= 0 && idx < 6) {
        const catLabel = EXPENSE_CATEGORIES.find((c) => c.value === t.category)?.label ?? 'Altro';
        trendData[idx][catLabel] = (Number(trendData[idx][catLabel]) || 0) + Math.abs(t.amount);
      }
    });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Tracker Mensile</h2>

      {/* Month picker */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={prevMonthNav}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium capitalize min-w-[160px] text-center">
          {monthLabel}
        </span>
        <Button variant="outline" size="sm" onClick={nextMonthNav}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Speso Questo Mese
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold font-mono text-negative">
              {formatCurrency(totalSpent)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Budget Rimanente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-2xl font-semibold font-mono"
              style={{ color: budgetRemaining >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}
            >
              {totalBudget > 0 ? formatCurrency(budgetRemaining) : '\u2014'}
            </p>
            {totalBudget === 0 && (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Nessun budget impostato</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              vs Mese Precedente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-2xl font-semibold font-mono"
              style={{ color: vsPrev <= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}
            >
              {prevTotalSpent > 0 ? `${vsPrev > 0 ? '+' : ''}${vsPrev.toFixed(1)}%` : '\u2014'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Actions bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <Button
          size="sm"
          onClick={() => {
            resetForm();
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" />
          Aggiungi transazione
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-4 w-4 mr-1" />
          Importa CSV
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleFileUpload}
        />

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            <Input
              placeholder="Cerca..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 w-[180px]"
            />
          </div>
          <Select value={filterCategory} onValueChange={(v) => v && setFilterCategory(v)}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutte</SelectItem>
              {EXPENSE_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Transactions table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Descrizione</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Importo</TableHead>
              <TableHead>Fonte</TableHead>
              <TableHead className="text-right">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTx.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-[hsl(var(--muted-foreground))] py-8">
                  Nessuna transazione per questo mese
                </TableCell>
              </TableRow>
            ) : (
              filteredTx.map((tx) => (
                <TableRow key={tx.id} className="hover:bg-[hsl(var(--secondary))] transition-all duration-150">
                  <TableCell className="text-sm">{formatDate(tx.date)}</TableCell>
                  <TableCell className="font-medium text-sm">{tx.description}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="text-xs cursor-pointer"
                      style={{
                        borderColor: CATEGORY_COLORS[tx.category],
                        color: CATEGORY_COLORS[tx.category],
                      }}
                    >
                      {EXPENSE_CATEGORIES.find((c) => c.value === tx.category)?.label}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className="text-right font-mono text-sm"
                    style={{ color: tx.amount >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}
                  >
                    {formatCurrency(tx.amount)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">
                      {tx.source === 'manual' ? 'Manuale' : 'CSV'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(tx)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-negative"
                        onClick={() => handleDelete(tx.id!)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Budget per category */}
      {Object.keys(categorySpending).length > 0 && (
        <div>
          <h3 className="text-sm font-medium mb-3">Spesa per Categoria</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {EXPENSE_CATEGORIES.filter((c) => categorySpending[c.value]).map((cat) => {
              const spent = categorySpending[cat.value] ?? 0;
              const budget = budgetRules.find((b) => b.category === cat.value && b.isActive);
              const limit = budget?.monthlyLimit ?? 0;
              const percent = limit > 0 ? (spent / limit) * 100 : 0;

              return (
                <Card
                  key={cat.value}
                  className="cursor-pointer hover:bg-[hsl(var(--secondary))] transition-all duration-150"
                  onClick={() => setFilterCategory(cat.value)}
                >
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{cat.label}</span>
                      <span className="text-sm font-mono">
                        {formatCurrency(spent)}
                        {limit > 0 && <span className="text-[hsl(var(--muted-foreground))]"> / {formatCurrency(limit)}</span>}
                      </span>
                    </div>
                    {limit > 0 && (
                      <div className="h-2 bg-[hsl(var(--secondary))] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(percent, 100)}%`,
                            backgroundColor:
                              percent < 70
                                ? 'var(--color-positive)'
                                : percent < 90
                                ? 'var(--color-warning)'
                                : 'var(--color-negative)',
                          }}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Trend chart */}
      {allTxForTrend.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Trend Ultimi 6 Mesi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#8E8E93' }}
                    axisLine={{ stroke: '#E5E5E7' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#8E8E93' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${(v / 1).toFixed(0)}`}
                  />
                  <Tooltip
                    formatter={(value, name) => [formatCurrency(Number(value)), String(name)]}
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #E5E5E7',
                      boxShadow: 'none',
                      fontSize: 13,
                    }}
                  />
                  <Legend />
                  {EXPENSE_CATEGORIES.slice(0, 7).map((cat) => (
                    <Bar
                      key={cat.value}
                      dataKey={cat.label}
                      stackId="a"
                      fill={CATEGORY_COLORS[cat.value]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit transaction dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifica Transazione' : 'Nuova Transazione'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Data</Label>
              <Input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Descrizione</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="es. Spesa al supermercato"
              />
            </div>
            <div>
              <Label>Importo</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1"
                />
                <Button
                  variant={isExpense ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsExpense(true)}
                >
                  Uscita
                </Button>
                <Button
                  variant={!isExpense ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsExpense(false)}
                >
                  Entrata
                </Button>
              </div>
            </div>
            <div>
              <Label>Categoria</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v as ExpenseCategory)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Note</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opzionale" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annulla</Button>
            <Button onClick={handleSave}>Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CSV Import dialog */}
      <Dialog open={csvOpen} onOpenChange={setCsvOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Importa estratto conto CSV</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Anteprima prime righe. Associa le colonne del CSV ai campi.
            </p>

            {/* Preview */}
            <div className="overflow-x-auto rounded border">
              <table className="text-xs w-full">
                <thead>
                  <tr>
                    {csvHeaders.map((h, i) => (
                      <th key={i} className="px-2 py-1 text-left border-b bg-[hsl(var(--secondary))]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvPreview.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j} className="px-2 py-1 border-b">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Column mapping */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Colonna Data</Label>
                <Select value={dateCol} onValueChange={(v) => v && setDateCol(v)}>
                  <SelectTrigger><SelectValue placeholder="Seleziona" /></SelectTrigger>
                  <SelectContent>
                    {csvHeaders.map((h) => (
                      <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Colonna Descrizione</Label>
                <Select value={descCol} onValueChange={(v) => v && setDescCol(v)}>
                  <SelectTrigger><SelectValue placeholder="Seleziona" /></SelectTrigger>
                  <SelectContent>
                    {csvHeaders.map((h) => (
                      <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Colonna Importo</Label>
                <Select value={amountCol} onValueChange={(v) => v && setAmountCol(v)}>
                  <SelectTrigger><SelectValue placeholder="Seleziona" /></SelectTrigger>
                  <SelectContent>
                    {csvHeaders.map((h) => (
                      <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCsvOpen(false)}>Annulla</Button>
            <Button onClick={importCsv}>Importa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
