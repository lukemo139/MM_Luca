'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Landmark,
  Receipt,
  TrendingUp,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/debts', label: 'Debiti & Entrate', icon: Landmark },
  { href: '/tracker', label: 'Tracker Mensile', icon: Receipt },
  { href: '/simulator', label: 'Simulatore', icon: TrendingUp },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:flex-col md:w-[220px] md:min-h-screen border-r border-border bg-white fixed left-0 top-0 bottom-0 z-30">
      <div className="px-5 py-6">
        <h1 className="text-lg font-semibold text-[--foreground] tracking-tight">
          Cashflow
        </h1>
      </div>

      <nav className="flex-1 px-3">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                    isActive
                      ? 'bg-[hsl(var(--secondary))] text-[hsl(var(--foreground))]'
                      : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))]'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 pt-6 border-t border-border">
          <Link
            href="/settings"
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
              pathname.startsWith('/settings')
                ? 'bg-[hsl(var(--secondary))] text-[hsl(var(--foreground))]'
                : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))]'
            )}
          >
            <Settings className="h-4 w-4" />
            Impostazioni
          </Link>
        </div>
      </nav>

      <div className="px-5 py-4 border-t border-border">
        <p className="text-xs text-[hsl(var(--muted-foreground))]">
          Dati salvati localmente
        </p>
      </div>
    </aside>
  );
}
