import { exigirLogin } from '@/lib/auth';
import { listarPedidos, mudarStatus, conferirPagamento, lerPedido } from '@/lib/pedidos';
import { ok, erro } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await exigirLogin(request);
    const pedidos = await listarPedidos();
    // Confere no Mercado Pago os que ainda esperam pagamento (caso algum aviso tenha se perdido).
    const pendentes = pedidos.filter((p) => p.statusExibido === 'aguardando' && p.pagamento?.preferenciaId).slice(0, 10);
    if (pendentes.length) {
      const conferidos = await Promise.all(pendentes.map((p) => conferirPagamento(p)));
      for (const c of conferidos) {
        const i = pedidos.findIndex((p) => p.id === c.id);
        if (i >= 0 && c.status !== pedidos[i].status) pedidos[i] = { ...c, statusExibido: c.status };
      }
    }
    return ok({ pedidos }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return erro(e);
  }
}

export async function PATCH(request) {
  try {
    await exigirLogin(request);
    const { id, status } = await request.json();
    await mudarStatus(id, status);
    const pedido = await lerPedido(id);
    return ok({ pedido });
  } catch (e) {
    return erro(e);
  }
}
