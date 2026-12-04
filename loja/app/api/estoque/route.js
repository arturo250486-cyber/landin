import { produtosPublicos } from '@/lib/estoque';
import { ok, erro } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const produtos = await produtosPublicos();
    return ok({ produtos, em: Date.now() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return erro(e);
  }
}
