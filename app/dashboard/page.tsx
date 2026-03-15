import dynamic from 'next/dynamic';

const DashboardClient = dynamic(() => import('./dashboard-client'), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Dashboard</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">Caricamento...</p>
    </div>
  ),
});

export default function DashboardPage() {
  return <DashboardClient />;
}
