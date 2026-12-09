import { PROVIDERS, DEFAULT_SOURCE, jsonNoStore } from '@/lib/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return jsonNoStore({
    keyRequired: false,
    keyConfigured: true,
    defaultSource: DEFAULT_SOURCE,
    providers: PROVIDERS,
  });
}
