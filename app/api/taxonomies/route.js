import { PROVIDERS, jsonNoStore } from '@/lib/providers';

export const runtime = 'nodejs';

export async function GET() {
  const list = PROVIDERS.filter((p) => p.id !== 'all').map((p) => ({ name: p.label, slug: p.id }));
  return jsonNoStore({
    tags: { items: [], total: 0 },
    channels: { items: list, total: list.length },
    networks: { items: list, total: list.length },
    actors: { items: [], total: 0 },
  });
}
