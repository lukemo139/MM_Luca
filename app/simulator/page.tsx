import dynamic from 'next/dynamic';

const SimulatorClient = dynamic(() => import('./simulator-client'), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Simulatore Scenari</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">Caricamento...</p>
    </div>
  ),
});

export default function SimulatorPage() {
  return <SimulatorClient />;
}
