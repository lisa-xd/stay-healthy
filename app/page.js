import Site from '@/components/Site';
import { keyConfigured } from '@/lib/pornapi';

// Read keyConfigured at request time so redeploys/environment changes are
// reflected immediately; the client hydrates the catalogue grid at runtime.
export const dynamic = 'force-dynamic';

export default function Page() {
  return <Site keyConfigured={keyConfigured()} />;
}
