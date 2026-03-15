import dynamic from 'next/dynamic';

const SettingsClient = dynamic(() => import('./settings-client'), {
  ssr: false,
  loading: () => (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Impostazioni</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">Caricamento...</p>
    </div>
  ),
});

export default function SettingsPage() {
  return <SettingsClient />;
}
