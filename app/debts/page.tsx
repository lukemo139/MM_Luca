import dynamic from 'next/dynamic';

const DebtsClient = dynamic(() => import('./debts-client'), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Debiti & Entrate</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">Caricamento...</p>
    </div>
  ),
});

export default function DebtsPage() {
  return <DebtsClient />;
}
