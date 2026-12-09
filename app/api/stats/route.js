import { upstreamGet, proxyJson } from '@/lib/pornapi';

export const runtime = 'nodejs';

export async function GET() {
  const result = await upstreamGet('/stats');
  return proxyJson(result, 'public, s-maxage=60, stale-while-revalidate=300');
}
