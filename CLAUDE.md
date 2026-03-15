# Cashflow Control

## Cosa e
Tool personale per gestione finanze: tracciamento debiti, budgeting mensile, simulazione scenari finanziari.

## Stack
- Next.js 14 (App Router, TypeScript)
- Tailwind CSS + shadcn/ui (base-ui, Tailwind v4)
- Supabase (PostgreSQL + Auth)
- Recharts per grafici
- Lucide React per icone
- Deploy su Vercel

## Design
Estetica Apple/Things 3: bianco, #f5f5f7, font Outfit, icone Lucide monocromatiche, no emoji, no shadow, bordi sottili. Vedi cashflow.md per palette colori completa.

## Architettura
- Dati su Supabase PostgreSQL con Row Level Security (user_id = auth.uid())
- Auth con email+password via Supabase Auth
- 5 tabelle: incomes, debts, fixed_expenses, transactions, scenarios
- DB usa snake_case, frontend usa camelCase (helpers in lib/case-utils.ts)
- Hook generico useSupabaseTable per CRUD
- Pagine caricate con dynamic import ssr:false

## Regole
- Formato valuta: italiano (1.234,56 EUR)
- Niente emoji
- Font: Outfit (Google Fonts)
- Palette colori: vedi cashflow.md
- Non passare mai user_id nelle insert (default auth.uid() in Supabase)
- Non passare id nelle insert (auto-generated)
