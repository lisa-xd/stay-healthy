import { PROVIDERS, jsonNoStore } from '@/lib/providers';

export const runtime = 'nodejs';

export async function GET() {
  const list = PROVIDERS.filter((p) => p.id !== 'all').map((p) => ({ name: p.label, slug: p.id }));
  return jsonNoStore({
    items: list,
    pagination: { page: 1, per_page: list.length, total: list.length, total_pages: 1, has_prev: false, has_next: false },
  });
}
