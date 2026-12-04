import { criarPedido } from '@/lib/pedidos';
import { ok, erro, urlBase } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const corpo = await request.json();
    const pedido = await criarPedido({
      cliente: corpo.cliente,
      itens: corpo.itens,
      origem: 'site',
      baseUrl: urlBase(request),
    });
    return ok({ id: pedido.id, pagamentoUrl: pedido.pagamento?.url || '' });
  } catch (e) {
    return erro(e);
  }
}
