'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase';
import { toSnakeCase, rowsToCamel } from './case-utils';

export function useSupabaseTable<T extends { id?: number }>(tableName: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error(`Error fetching ${tableName}:`, error);
      return;
    }
    setRows(rowsToCamel<T>(data ?? []));
    setLoading(false);
  }, [tableName]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const insert = useCallback(
    async (item: Partial<T>) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id: _id, userId: _uid, ...rest } = item as Record<string, unknown>;
      const snake = toSnakeCase(rest as Record<string, unknown>);
      // Remove undefined values and user_id (not needed with RLS disabled)
      delete snake['user_id'];
      Object.keys(snake).forEach((k) => {
        if (snake[k] === undefined) delete snake[k];
      });

      const { data, error } = await supabase
        .from(tableName)
        .insert(snake)
        .select()
        .single();

      if (error) {
        console.error(`Error inserting into ${tableName}:`, error);
        throw error;
      }
      await fetch();
      return data;
    },
    [tableName, fetch]
  );

  const update = useCallback(
    async (id: number, changes: Partial<T>) => {
      const snake = toSnakeCase(changes as Record<string, unknown>);
      Object.keys(snake).forEach((k) => {
        if (snake[k] === undefined) delete snake[k];
      });

      const { error } = await supabase
        .from(tableName)
        .update(snake)
        .eq('id', id);

      if (error) {
        console.error(`Error updating ${tableName}:`, error);
        throw error;
      }
      await fetch();
    },
    [tableName, fetch]
  );

  const remove = useCallback(
    async (id: number) => {
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', id);

      if (error) {
        console.error(`Error deleting from ${tableName}:`, error);
        throw error;
      }
      await fetch();
    },
    [tableName, fetch]
  );

  const clear = useCallback(async () => {
    const { error } = await supabase
      .from(tableName)
      .delete()
      .neq('id', 0);

    if (error) {
      console.error(`Error clearing ${tableName}:`, error);
      throw error;
    }
    setRows([]);
  }, [tableName]);

  return { rows, loading, insert, update, remove, clear, refetch: fetch };
}

// Specialized hook for transactions with date filtering
export function useTransactions(startDate: string, endDate: string) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching transactions:', error);
      return;
    }
    setRows(data ?? []);
    setLoading(false);
  }, [startDate, endDate]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { rows: rowsToCamel<Record<string, unknown>>(rows), loading, refetch: fetch };
}
