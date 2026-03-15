'use client';

import { useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { toSnakeCase } from '@/lib/case-utils';
import { toast } from 'sonner';
import { Download, Upload, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const TABLE_MAP: Record<string, string> = {
  transactions: 'transactions',
  debts: 'debts',
  incomes: 'incomes',
  fixedExpenses: 'fixed_expenses',
};

const ALL_TABLES = ['incomes', 'debts', 'fixed_expenses', 'transactions', 'scenarios'];

export default function SettingsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function exportData() {
    const data = {
      incomes: (await supabase.from('incomes').select('*')).data,
      debts: (await supabase.from('debts').select('*')).data,
      fixed_expenses: (await supabase.from('fixed_expenses').select('*')).data,
      transactions: (await supabase.from('transactions').select('*')).data,
      scenarios: (await supabase.from('scenarios').select('*')).data,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cashflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup esportato');
  }

  async function importData(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm('Sovrascriverai tutti i dati attuali. Continuare?')) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const text = await file.text();
    try {
      const data = JSON.parse(text);

      for (const table of ALL_TABLES) {
        await supabase.from(table).delete().neq('id', 0);
      }

      if (data.incomes?.length) {
        const rows = data.incomes.map((r: Record<string, unknown>) => toSnakeCase(r));
        await supabase.from('incomes').insert(rows);
      }
      if (data.debts?.length) {
        const rows = data.debts.map((r: Record<string, unknown>) => toSnakeCase(r));
        await supabase.from('debts').insert(rows);
      }
      if ((data.fixed_expenses ?? data.fixedExpenses)?.length) {
        const source = data.fixed_expenses ?? data.fixedExpenses;
        const rows = source.map((r: Record<string, unknown>) => toSnakeCase(r));
        await supabase.from('fixed_expenses').insert(rows);
      }
      if (data.transactions?.length) {
        const rows = data.transactions.map((r: Record<string, unknown>) => toSnakeCase(r));
        await supabase.from('transactions').insert(rows);
      }
      if (data.scenarios?.length) {
        const rows = data.scenarios.map((r: Record<string, unknown>) => toSnakeCase(r));
        await supabase.from('scenarios').insert(rows);
      }

      toast.success('Dati importati con successo');
    } catch {
      toast.error('File non valido');
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function resetAll() {
    if (!confirm('Cancellare TUTTI i dati?')) return;
    if (!confirm('Sei sicuro? Questa azione non e reversibile.')) return;

    for (const table of ALL_TABLES) {
      await supabase.from(table).delete().neq('id', 0);
    }
    toast.success('Tutti i dati cancellati');
  }

  async function resetTable(table: string) {
    const supabaseTable = TABLE_MAP[table] ?? table;
    if (!confirm(`Cancellare tutti i dati dalla tabella "${table}"?`)) return;
    await supabase.from(supabaseTable).delete().neq('id', 0);
    toast.success(`Tabella "${table}" svuotata`);
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Impostazioni</h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Backup Dati</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={exportData}>
              <Download className="h-4 w-4 mr-2" />
              Esporta JSON
            </Button>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4 mr-2" />
              Importa JSON
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={importData}
            />
          </div>
          <p className="text-xs text-[hsl(var(--muted-foreground))]">
            L&apos;importazione sovrascrive tutti i dati attuali.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Reset Dati</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => resetTable('transactions')}>
              Reset Transazioni
            </Button>
            <Button variant="outline" size="sm" onClick={() => resetTable('debts')}>
              Reset Debiti
            </Button>
            <Button variant="outline" size="sm" onClick={() => resetTable('incomes')}>
              Reset Entrate
            </Button>
            <Button variant="outline" size="sm" onClick={() => resetTable('fixedExpenses')}>
              Reset Spese Fisse
            </Button>
          </div>

          <Separator />

          <Button variant="destructive" onClick={resetAll}>
            <Trash2 className="h-4 w-4 mr-2" />
            Cancella tutti i dati
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
