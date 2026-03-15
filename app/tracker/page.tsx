import dynamic from 'next/dynamic';

const TrackerClient = dynamic(() => import('./tracker-client'), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Tracker Mensile</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">Caricamento...</p>
    </div>
  ),
});

export default function TrackerPage() {
  return <TrackerClient />;
}
