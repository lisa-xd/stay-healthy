import { API_BASE, EMBED_BASE, keyConfigured, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Safe client-facing diagnostics. Never return the API key itself.
export async function GET() {
  return jsonNoStore({
    keyConfigured: keyConfigured(),
    apiBase: API_BASE,
    embedBase: EMBED_BASE,
  });
}
