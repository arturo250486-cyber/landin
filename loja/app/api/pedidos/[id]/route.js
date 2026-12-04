import { lerPedido, conferirPagamento, statusExibido } from '@/lib/pedidos';
import { ok, erro } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    let pedido = await lerPedido(id);
    if (!pedido) return ok({ erro: 'Pedido não encontrado.' }, { status: 404 });
    pedido = await conferirPagamento(pedido);
    return ok(
      {
        id: pedido.id,
        status: statusExibido(pedido),
        criadoEm: pedido.criadoEm,
        reservaAte: pedido.reservaAte,
        cliente: { nome: pedido.cliente.nome, entrega: pedido.cliente.entrega },
        itens: pedido.itens,
        pecas: pedido.pecas,
        subtotal: pedido.subtotal,
        frete: pedido.frete,
        total: pedido.total,
        pagamentoUrl: pedido.pagamento?.url || '',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    return erro(e);
  }
}
