// Aviso do Mercado Pago. Não confiamos no aviso em si: buscamos o pagamento direto na API com o seu token.
import { buscarPagamento } from '@/lib/mercadopago';
import { confirmarPagamento, idValido } from '@/lib/pedidos';
import { ok } from '@/lib/api';

export const dynamic = 'force-dynamic';

async function tratar(request) {
  const url = new URL(request.url);
  let corpo = {};
  try {
    corpo = await request.json();
  } catch {}
  const tipo = corpo?.type || url.searchParams.get('type') || url.searchParams.get('topic');
  const id = corpo?.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id');
  if (tipo !== 'payment' || !id) return ok({ recebido: true });
  try {
    const pg = await buscarPagamento(id);
    const pedidoId = pg?.external_reference;
    if (pg?.status === 'approved' && idValido(pedidoId)) {
      await confirmarPagamento(pedidoId, {
        forma: 'mercadopago',
        pagamentoId: String(pg.id),
        tipo: pg.payment_type_id,
        valor: pg.transaction_amount,
        taxa: (pg.fee_details || []).reduce((t, f) => t + (Number(f.amount) || 0), 0),
      });
    }
    return ok({ recebido: true });
  } catch (e) {
    console.error('Webhook Mercado Pago', e);
    return ok({ erro: 'tentar de novo' }, { status: 500 });
  }
}

export const POST = tratar;
export const GET = tratar;
