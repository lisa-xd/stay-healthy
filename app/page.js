import Site from '@/components/Site';
import { keyConfigured } from '@/lib/pornapi';

// The catalogue is public data fetched through the proxy; the page itself is
// static and the client hydrates the grid at runtime.
export const dynamic = 'force-dynamic';

export default function Page() {
  return <Site keyConfigured={keyConfigured()} />;
}
