// Venda feita no WhatsApp: gera o link de pagamento (peças reservadas por 24 h) ou já dá baixa se a cliente pagou.
import { exigirLogin } from '@/lib/auth';
import { criarPedido } from '@/lib/pedidos';
import { RESERVA_PAINEL_HORAS } from '@/lib/regras';
import { ok, erro, urlBase } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    await exigirLogin(request);
    const { cliente, itens, jaPago } = await request.json();
    const pedido = await criarPedido({
      cliente,
      itens,
      origem: 'painel',
      reservaMs: RESERVA_PAINEL_HORAS * 3600 * 1000,
      baseUrl: urlBase(request),
      jaPago: Boolean(jaPago),
    });
    return ok({ pedido });
  } catch (e) {
    return erro(e);
  }
}
