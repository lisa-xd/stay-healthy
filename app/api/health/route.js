import { keyConfigured, jsonNoStore } from '@/lib/pornapi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return jsonNoStore({ ok: true, service: 'stay-healthy', keyConfigured: keyConfigured() });
}
