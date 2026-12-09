import { jsonNoStore } from '@/lib/providers';

export const runtime = 'nodejs';

export async function GET() {
  return jsonNoStore({ items: [], pagination: { page: 1, per_page: 20, total: 0, total_pages: 1, has_prev: false, has_next: false } });
}
