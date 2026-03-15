'use client';

import { useSupabaseTable } from '@/lib/use-supabase-table';
import type { Income, Debt, FixedExpense } from '@/lib/types';
import {
  getMonthlyNetBalance,
  getTotalMonthlyIncome,
  getTotalMonthlyFixedExpenses,
  getTotalMonthlyDebtPayments,
  getTotalBurnRate,
  projectCashflow,
  getUpcomingPayments,
} from '@/lib/calculations';
import { formatCurrency } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export default function DashboardClient() {
  const { rows: incomes } = useSupabaseTable<Income>('incomes');
  const { rows: debts } = useSupabaseTable<Debt>('debts');
  const { rows: expenses } = useSupabaseTable<FixedExpense>('fixed_expenses');

  const netBalance = getMonthlyNetBalance(incomes, expenses, debts);
  const totalIncome = getTotalMonthlyIncome(incomes);
  const totalExpenses = getTotalMonthlyFixedExpenses(expenses);
  const totalDebtPayments = getTotalMonthlyDebtPayments(debts);
  const totalDebt = debts.reduce((s, d) => s + d.remainingAmount, 0);
  const activeDebts = debts.filter((d) => d.remainingAmount > 0).length;
  const burnRate = getTotalBurnRate(expenses, debts);
  const dailyBurn = burnRate / 30;

  const projection = projectCashflow(incomes, expenses, debts, 12);
  const now = new Date();
  const chartData = projection.map((val, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i + 1, 1);
    return {
      month: d.toLocaleDateString('it-IT', { month: 'short', year: '2-digit' }),
      saldo: Math.round(val),
    };
  });

  const upcoming = getUpcomingPayments(debts, expenses);

  const sortedDebts = [...debts].sort((a, b) => {
    if (a.isPriority !== b.isPriority) return a.isPriority ? -1 : 1;
    return b.remainingAmount - a.remainingAmount;
  });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Dashboard</h2>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Saldo Mensile Netto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="text-2xl font-semibold font-mono"
              style={{ color: netBalance >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}
            >
              {formatCurrency(netBalance)}
            </p>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              Entrate: {formatCurrency(totalIncome)} | Uscite: {formatCurrency(totalExpenses + totalDebtPayments)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Debito Totale Residuo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold font-mono text-negative">
              {formatCurrency(totalDebt)}
            </p>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              {activeDebts} debiti attivi
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Burn Rate Mensile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold font-mono">
              {formatCurrency(burnRate)}
            </p>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              {formatCurrency(dailyBurn)}/giorno
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Mesi di Pista
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold font-mono">
              {netBalance >= 0 ? 'Cash flow positivo' : 'Deficit mensile'}
            </p>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              Al ritmo attuale
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart + Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Proiezione Cash Flow — 12 mesi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorPositive" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34C759" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#34C759" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorNegative" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF3B30" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#FF3B30" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                    tickFormatter={(v) => `${v >= 0 ? '' : '-'}${Math.abs(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(Number(value)), 'Saldo']}
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #E5E5E7',
                      boxShadow: 'none',
                      fontSize: 13,
                    }}
                  />
                  <ReferenceLine y={0} stroke="#8E8E93" strokeDasharray="4 4" />
                  <Area
                    type="monotone"
                    dataKey="saldo"
                    stroke={chartData[chartData.length - 1]?.saldo >= 0 ? '#34C759' : '#FF3B30'}
                    fill={chartData[chartData.length - 1]?.saldo >= 0 ? 'url(#colorPositive)' : 'url(#colorNegative)'}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Prossime Scadenze
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                Nessuna scadenza impostata
              </p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((item, i) => (
                  <li key={i} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">
                        {formatCurrency(item.amount)}
                      </p>
                    </div>
                    <Badge
                      variant={item.daysUntil <= 7 ? 'destructive' : 'secondary'}
                      className="text-xs"
                    >
                      Tra {item.daysUntil}g
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Debt Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Riepilogo Debiti
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sortedDebts.length === 0 ? (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Nessun debito registrato
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Residuo</TableHead>
                    <TableHead className="text-right">Rata</TableHead>
                    <TableHead>Progresso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedDebts.map((debt) => {
                    const progress =
                      ((debt.originalAmount - debt.remainingAmount) /
                        debt.originalAmount) *
                      100;
                    return (
                      <TableRow
                        key={debt.id}
                        className="cursor-pointer hover:bg-[hsl(var(--secondary))] transition-all duration-150"
                      >
                        <TableCell>
                          <Link
                            href="/debts"
                            className="font-medium hover:underline"
                          >
                            {debt.name}
                            {debt.isPriority && (
                              <Badge variant="secondary" className="ml-2 text-xs">
                                Prioritario
                              </Badge>
                            )}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {debt.type === 'loan'
                              ? 'Finanziamento'
                              : debt.type === 'personal'
                              ? 'Personale'
                              : debt.type === 'credit-card'
                              ? 'Carta'
                              : 'Scoperto'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-negative">
                          {formatCurrency(debt.remainingAmount)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {formatCurrency(debt.monthlyPayment)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-[hsl(var(--secondary))] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-positive"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-xs text-[hsl(var(--muted-foreground))] w-10 text-right">
                              {progress.toFixed(0)}%
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
