import { useEffect, useState } from 'react';
import { Cloud, CloudOff, FlaskConical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { fetchApiHealth } from '@/lib/api';

export function ApiStatusBadge() {
  const [health, setHealth] = useState<{ online: boolean; devMode: boolean } | null>(null);

  useEffect(() => {
    fetchApiHealth().then(setHealth);
    const interval = setInterval(() => fetchApiHealth().then(setHealth), 60000);
    return () => clearInterval(interval);
  }, []);

  if (health === null) return null;

  if (health.devMode) {
    return (
      <Badge variant="secondary" className="gap-1 font-normal border-amber-200 bg-amber-50 text-amber-900">
        <FlaskConical className="h-3 w-3" />
        Dev mocks
      </Badge>
    );
  }

  return (
    <Badge variant={health.online ? 'success' : 'secondary'} className="gap-1 font-normal">
      {health.online ? <Cloud className="h-3 w-3" /> : <CloudOff className="h-3 w-3" />}
      {health.online ? 'Monte Carlo live' : 'Offline mode'}
    </Badge>
  );
}
